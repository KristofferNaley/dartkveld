"use client";
import { useState, useTransition } from "react";
import { GAMES, SELECTABLE_GAME_TYPES, type GameType } from "@/games";
import { teamColor } from "@/lib/colors";
import { formatName, LEGS_TO_WIN } from "@/lib/series";
import { Button, Card, ErrorText, inputClass } from "@/components/ui";
import { createMatchAction } from "./actions";

type User = { id: string; name: string };
type Player = { key: string; kind: "user"; userId: string; name: string } | { key: string; kind: "guest"; name: string };
type Team = { key: string; players: Player[] };

/** Ett spillkort per spill. «Rett ut»-variantene velges med utsjekk-knappene i stedet. */
const STRAIGHT_OUT_TYPES = new Set<string | undefined>(SELECTABLE_GAME_TYPES.map((g) => GAMES[g].straightOutType));
const GAME_CARDS = SELECTABLE_GAME_TYPES.filter((g) => !STRAIGHT_OUT_TYPES.has(g));
const CHECKOUTS = [
  { straight: false, name: "Dobbel ut", hint: "Siste pil må være en dobbel eller Bullseye. Offisiell regel." },
  { straight: true, name: "Rett ut", hint: "Hvilken som helst pil kan ta deg til 0." },
];

let counter = 0;
const key = () => `k${++counter}`;

type LastTeams = { userId: string | null; name: string }[][];

/** Lagene fra forrige kamp. Spillere som ikke lenger er med i gruppa, faller ut. */
function usableTeams(last: LastTeams | null, users: User[]): LastTeams {
  const names = new Map(users.map((u) => [u.id, u.name]));
  const teams = (last ?? [])
    .map((t) => t.filter((p) => p.userId === null || names.has(p.userId)).map((p) => ({ ...p, name: (p.userId && names.get(p.userId)) || p.name })))
    .filter((t) => t.length > 0);
  return teams.length >= 2 ? teams : [];
}

export function NewMatchForm({ users, me, last }: { users: User[]; me: User; last: LastTeams | null }) {
  const [card, setCard] = useState<GameType>("mickey-mouse");
  const [straightOut, setStraightOut] = useState(false);
  const [teams, setTeams] = useState<Team[]>(() => [
    { key: key(), players: [{ key: key(), kind: "user", userId: me.id, name: me.name }] },
    { key: key(), players: [] },
  ]);
  const [legsToWin, setLegsToWin] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const straightOutType = GAMES[card].straightOutType as GameType | undefined;
  const gameType = straightOut && straightOutType ? straightOutType : card;
  const game = GAMES[gameType];

  const previous = usableTeams(last, users);
  const chosen = new Set(teams.flatMap((t) => t.players.flatMap((p) => (p.kind === "user" ? [p.userId] : []))));

  function update(index: number, fn: (t: Team) => Team) {
    setTeams((ts) => ts.map((t, i) => (i === index ? { ...fn(t) } : t)));
  }

  function moveUp(index: number) {
    setTeams((ts) => {
      const next = [...ts];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }

  function submit() {
    setError(null);
    const payload = {
      gameType,
      legsToWin,
      teams: teams.map((t) => ({
        players: t.players.map((p) => (p.kind === "user" ? { kind: "user", userId: p.userId } : { kind: "guest", name: p.name })),
      })),
    };
    startTransition(async () => {
      const res = await createMatchAction(payload);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="space-y-5">
      <Card>
        <h2 className="mb-3 font-semibold">Spill</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {GAME_CARDS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setCard(g)}
              className={`touch-pad rounded-xl border p-4 text-left ${g === card ? "border-accent bg-accent/10" : "border-line bg-bg"}`}
            >
              <div className="font-semibold">{GAMES[g].name}</div>
              <div className="mt-1 text-sm text-muted">{GAMES[g].description}</div>
            </button>
          ))}
          <div className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">Around the Clock kommer senere.</div>
        </div>
        {straightOutType && (
          <div className="mt-4">
            <h3 className="mb-2 text-sm font-semibold">Utsjekk</h3>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Utsjekk">
              {CHECKOUTS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  role="radio"
                  aria-checked={straightOut === c.straight}
                  onClick={() => setStraightOut(c.straight)}
                  className={`touch-pad rounded-xl border p-3 text-left ${straightOut === c.straight ? "border-accent bg-accent/10" : "border-line bg-bg"}`}
                >
                  <div className="font-semibold">{c.name}</div>
                  <div className="mt-1 text-sm text-muted">{c.hint}</div>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="mt-4">
          <h3 className="mb-2 text-sm font-semibold">Lengde</h3>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Lengde">
            {LEGS_TO_WIN.map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={legsToWin === n}
                onClick={() => setLegsToWin(n)}
                className={`touch-pad min-h-12 rounded-xl border px-2 text-sm font-semibold ${legsToWin === n ? "border-accent bg-accent/10" : "border-line bg-bg"}`}
              >
                {formatName(n, teams.length)}
              </button>
            ))}
          </div>
          {legsToWin > 1 && <p className="mt-2 text-sm text-muted">Første lag med {legsToWin} vunne leg vinner. Laget som starter, bytter for hvert leg.</p>}
        </div>
      </Card>

      {previous.length > 0 && previous.length <= game.maxTeams && (
        <button
          type="button"
          onClick={() =>
            setTeams(
              previous.map((t) => ({
                key: key(),
                players: t.map(({ userId, name }) => (userId ? { key: key(), kind: "user", userId, name } : { key: key(), kind: "guest", name })),
              })),
            )
          }
          className="touch-pad w-full rounded-xl border border-line bg-panel-2 px-4 py-3 text-left hover:bg-line"
        >
          <span className="block font-semibold">Samme lag som sist</span>
          <span className="mt-0.5 block text-sm text-muted">{previous.map((t) => t.map((p) => p.name).join(" & ")).join(" mot ")}</span>
        </button>
      )}

      <p className="text-sm text-muted">Lag 1 kaster først. Bruk «Flytt opp» for å bytte rekkefølge.</p>

      <div className="grid gap-4 md:grid-cols-2">
        {teams.map((team, ti) => (
          <TeamEditor
            key={team.key}
            team={team}
            index={ti}
            users={users.filter((u) => !chosen.has(u.id))}
            canRemove={teams.length > game.minTeams}
            onChange={(fn) => update(ti, fn)}
            onMoveUp={() => moveUp(ti)}
            onRemove={() => setTeams((ts) => ts.filter((_, i) => i !== ti))}
          />
        ))}
      </div>

      {teams.length < game.maxTeams && (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => setTeams((ts) => [...ts, { key: key(), players: [] }])}
        >
          + Legg til lag
        </Button>
      )}

      <ErrorText>{error}</ErrorText>
      <Button size="lg" className="w-full" onClick={submit} disabled={pending || teams.some((t) => t.players.length === 0)}>
        {pending ? "Starter ..." : "Start kamp"}
      </Button>
    </div>
  );
}

function TeamEditor({
  team,
  index,
  users,
  canRemove,
  onChange,
  onMoveUp,
  onRemove,
}: {
  team: Team;
  index: number;
  users: User[];
  canRemove: boolean;
  onChange: (fn: (t: Team) => Team) => void;
  onMoveUp: () => void;
  onRemove: () => void;
}) {
  const [guest, setGuest] = useState("");
  const addPlayer = (p: Player) => onChange((t) => ({ ...t, players: [...t.players, p] }));

  return (
    <Card className="space-y-3" >
      <div className="flex items-center gap-2">
        <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: teamColor(index) }} />
        <h3 className="flex-1 text-lg font-bold">Lag {index + 1}</h3>
        {index > 0 && (
          <Button variant="ghost" size="sm" onClick={onMoveUp} aria-label={`Flytt Lag ${index + 1} opp`}>
            ↑ Flytt opp
          </Button>
        )}
        {canRemove && (
          <Button variant="ghost" size="sm" onClick={onRemove} aria-label="Fjern lag">
            Fjern
          </Button>
        )}
      </div>

      {team.players.length > 0 ? (
        <ol className="space-y-1.5">
          {team.players.map((p, pi) => (
            <li key={p.key} className="flex items-center gap-2 rounded-lg bg-bg px-3">
              <span className="w-5 text-sm text-muted">{pi + 1}.</span>
              <span className="flex-1 truncate py-2.5">{p.name}</span>
              {p.kind === "guest" && <span className="text-xs text-muted">gjest</span>}
              {pi > 0 && (
                <button
                  type="button"
                  className="touch-pad h-11 w-11 shrink-0 text-muted hover:text-white"
                  aria-label={`Flytt ${p.name} opp`}
                  onClick={() =>
                    onChange((t) => {
                      const players = [...t.players];
                      [players[pi - 1], players[pi]] = [players[pi], players[pi - 1]];
                      return { ...t, players };
                    })
                  }
                >
                  ↑
                </button>
              )}
              <button
                type="button"
                className="touch-pad -mr-2 h-11 w-11 shrink-0 text-muted hover:text-danger"
                aria-label={`Fjern ${p.name}`}
                onClick={() => onChange((t) => ({ ...t, players: t.players.filter((x) => x.key !== p.key) }))}
              >
                ✕
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted">Ingen spillere ennå.</p>
      )}
      {team.players.length > 1 && <p className="text-xs text-muted">Spillerne kaster etter tur i denne rekkefølgen.</p>}

      {users.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={`Legg til spiller på Lag ${index + 1}`}>
          {users.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => addPlayer({ key: key(), kind: "user", userId: u.id, name: u.name })}
              className="touch-pad min-h-11 max-w-full truncate rounded-full border border-line bg-panel-2 px-4 font-semibold hover:bg-line active:bg-accent active:text-accent-ink"
            >
              + {u.name}
            </button>
          ))}
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const name = guest.trim();
          if (!name) return;
          addPlayer({ key: key(), kind: "guest", name });
          setGuest("");
        }}
      >
        <input value={guest} maxLength={40} onChange={(e) => setGuest(e.target.value)} placeholder="Gjest (bare navn)" className={inputClass} />
        <Button type="submit" variant="secondary" className="h-12 shrink-0" disabled={!guest.trim()}>
          Legg til
        </Button>
      </form>
    </Card>
  );
}
