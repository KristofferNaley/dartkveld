"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { getGameUi } from "@/components/games/registry";
import { AnnouncementToast } from "@/components/AnnouncementToast";
import { NextMatchPanel } from "@/components/NextMatchPanel";
import { SeriesLine } from "@/components/SeriesLine";
import { SharePanel } from "@/components/SharePanel";
import { TurnBanner } from "@/components/TurnBanner";
import { Button, buttonClass, ErrorText } from "@/components/ui";
import { useAnnouncement } from "@/hooks/useAnnouncement";
import { useScoring } from "@/hooks/useScoring";
import { useWakeLock } from "@/hooks/useWakeLock";
import { teamPlayers, type MatchDTO } from "@/lib/match-types";
import { deleteMatchAction, setAbandonedAction } from "./actions";

export function MatchScreen({
  initial,
  canScore,
  isOwner,
  appUrl,
  tvCode,
}: {
  initial: MatchDTO;
  canScore: boolean;
  isOwner: boolean;
  appUrl: string;
  /** Gruppas faste TV-kode */
  tvCode: string;
}) {
  const { refresh, match, confirmed, state, game, throwDarts, undo, error, syncing, offline, waiting } = useScoring(initial);
  // Lenken etter et trykk her. Den gjelder bare så lenge serveren har samme lenke som da. Åpnes og avsluttes kampen på nytt, er lenken en ny.
  const [changedToken, setChangedToken] = useState<{ replaces: string | null; token: string | null } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, startAction] = useTransition();
  // Telefonen skal ikke slukke mellom kastene
  useWakeLock(canScore && match.status === "active" && !state.finished);
  const ui = getGameUi(match.gameType);
  const { announcement, dismiss } = useAnnouncement(match, state, game);
  const token = changedToken && changedToken.replaces === confirmed.shareToken ? changedToken.token : confirmed.shareToken;
  const abandoned = confirmed.status === "abandoned";
  const winner = state.winnerTeamIndex !== null ? teamPlayers(match.teams[state.winnerTeamIndex]) : null;

  const savedText = `Opprettet av ${match.ownerName} · ${syncing ? "Lagrer ..." : "Alle kast er lagret"}`;
  const tvLink = (
    <Link href={`/kamp/${match.id}/vis`} className={buttonClass({ variant: "secondary", size: "sm" }, "shrink-0 whitespace-nowrap")}>
      📺 Visningsmodus
    </Link>
  );
  const tvHelp = (
    <p className="rounded-xl bg-panel px-3 py-2 text-sm text-muted">
      📺 Vis på en TV uten innlogging: åpne <span className="font-semibold text-white">{appUrl.replace(/^https?:\/\//, "")}/tv</span> og skriv TV-koden{" "}
      <span className="tabular rounded-md bg-bg px-2 py-0.5 text-base font-black tracking-widest text-accent">{tvCode}</span>. Den er fast for gruppa, og TV-en
      viser alltid den nyeste kampen. Spiller dere flere samtidig, viser <span className="tabular font-semibold text-white">{match.code}</span> bare denne.
    </p>
  );

  // En ferdig kamp skal ikke gjenåpnes av et feiltrykk
  const confirmUndo = () => {
    if (state.finished && !confirm("Kampen er ferdig. Vil du angre siste kast og åpne den igjen? En delt lenke til resultatet slutter å virke.")) return;
    undo();
  };

  const setAbandoned = (value: boolean) =>
    startAction(async () => {
      setActionError(null);
      const res = await setAbandonedAction(match.id, value).catch(() => ({ error: "Får ikke kontakt. Prøv igjen." }));
      if (res.error) setActionError(res.error);
      await refresh();
    });

  return (
    <div className="space-y-4 max-sm:-mt-5 max-sm:space-y-1.5">
      <AnnouncementToast announcement={announcement} onDismiss={dismiss} />
      {(offline || error) && (
        <div className="sticky top-[calc(3.75rem+env(safe-area-inset-top))] z-10 rounded-lg bg-bg xl:top-2">
          {offline ? (
            <p role="status" className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent">
              Får ikke kontakt.{" "}
              {waiting > 0 ? `${waiting} kast venter og sendes` : "Endringen sendes"} automatisk. Du kan føre videre.
            </p>
          ) : (
            <ErrorText>{error}</ErrorText>
          )}
        </div>
      )}

      {/* Mobil: én linje, så hele tastaturet får plass. Trykk på den for resten. */}
      <details className="group sm:hidden">
        <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 text-sm [&::-webkit-details-marker]:hidden">
          <h1 className="min-w-0 truncate font-bold">
            <span className="tabular text-muted">#{match.number}</span> {game.name}
          </h1>
          <span className="ml-auto shrink-0 text-muted">
            TV-kode <span className="tabular font-black tracking-widest text-accent">{tvCode}</span>
          </span>
          <span className="text-xs text-muted transition group-open:rotate-180" aria-hidden>
            ▾
          </span>
        </summary>
        <div className="space-y-2 pt-1 pb-2">
          {tvHelp}
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted">{savedText}</p>
            {tvLink}
          </div>
        </div>
      </details>

      <div className="space-y-4 max-sm:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold">
              <span className="tabular text-muted">#{match.number}</span> {game.name}
            </h1>
            <p className="text-xs text-muted">{savedText}</p>
          </div>
          {tvLink}
        </div>
        {tvHelp}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="space-y-4 max-sm:space-y-2 lg:order-2">
          <SeriesLine match={match} />
          <TurnBanner match={match} state={state} />
          {confirmed.status === "finished" && !syncing && <NextMatchPanel match={confirmed} canScore={canScore} />}
          {abandoned ? (
            <div className="space-y-3 rounded-xl bg-panel p-3 text-sm text-muted">
              <p>Kampen ble avsluttet uten vinner. Den teller ikke som spilt, men kastene er med i statistikken.</p>
              {canScore && (
                <Button variant="secondary" disabled={busy} onClick={() => setAbandoned(false)}>
                  Gjenåpne kampen
                </Button>
              )}
            </div>
          ) : canScore ? (
            <ui.Keypad
              disabled={state.finished}
              dartsLeft={state.finished ? 0 : game.dartsPerTurn - state.turn.dartIndex}
              canUndo={match.throws.length > 0 && !match.next}
              onDarts={throwDarts}
              onUndo={confirmUndo}
            />
          ) : (
            <p className="rounded-xl bg-panel p-3 text-sm text-muted">Du ser på kampen. Bare deltakere og eier kan føre poeng.</p>
          )}
          {confirmed.status === "finished" && !syncing && (
            <SharePanel
              matchId={match.id}
              appUrl={appUrl}
              token={token}
              isOwner={isOwner}
              title={`${winner} vant ${game.name}`}
              onTokenChange={(t) => setChangedToken({ replaces: confirmed.shareToken, token: t })}
            />
          )}
        </div>
        <div className="lg:order-1">
          <ui.Board match={match} state={state} />
        </div>
      </div>

      <div className="space-y-2 pt-6">
        <ErrorText>{actionError}</ErrorText>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-3">
          {canScore && confirmed.status === "active" && !state.finished && (
            <button
              type="button"
              disabled={busy || syncing}
              className="min-h-11 text-sm text-muted underline hover:text-white disabled:opacity-40"
              onClick={() => {
                if (confirm("Avslutte kampen uten vinner? Kastene beholdes, og kampen kan åpnes igjen.")) setAbandoned(true);
              }}
            >
              Avslutt uten vinner
            </button>
          )}
          {isOwner && (
            <button
              type="button"
              disabled={busy}
              className="min-h-11 text-sm text-muted underline hover:text-danger disabled:opacity-40"
              onClick={() => {
                if (!confirm("Slette kampen og alle kast? Dette kan ikke angres.")) return;
                startAction(async () => {
                  setActionError(null);
                  const res = await deleteMatchAction(match.id).catch(() => ({ error: "Får ikke kontakt. Prøv igjen." }));
                  if (res?.error) setActionError(res.error);
                });
              }}
            >
              Slett kamp
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
