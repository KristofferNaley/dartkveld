import { formatDart, roundsSummary } from "@/games/core/engine";
import { threeDartAverage, type X01State } from "@/games/x01/rules";
import { teamColor } from "@/lib/colors";
import { teamTitle, type MatchDTO } from "@/lib/match-types";

const avgFormat = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Snitt og siste runde for hvert lag. */
function teamSummaries(state: X01State) {
  const rounds = roundsSummary(state);
  return state.teams.map((team, i) => {
    const average = threeDartAverage(state, i);
    return {
      remaining: team.remaining,
      average: average === null ? "–" : avgFormat.format(average),
      last: rounds.map((r) => r.find((e) => e.teamIndex === i)).findLast((e) => e !== undefined),
    };
  });
}

function Players({ team, state, current }: { team: MatchDTO["teams"][number]; state: X01State; current: boolean }) {
  return team.players.map((p, pi) => (
    <span key={p.id} className={current && p.id === state.turn.playerId ? "font-bold text-white" : ""}>
      {pi > 0 && ", "}
      {p.name}
    </span>
  ));
}

/** Kompakt tavle for poengføring og delingssiden. */
export function X01Board({ match, state, highlightTurn = true }: { match: MatchDTO; state: X01State; highlightTurn?: boolean }) {
  const current = highlightTurn && !state.finished ? state.turn.teamIndex : -1;
  const teams = teamSummaries(state);
  return (
    <div className="grid grid-cols-2 gap-2">
      {match.teams.map((t, i) => {
        const s = teams[i];
        return (
          <div
            key={t.id}
            className="min-w-0 rounded-2xl border border-line bg-panel p-3 text-center"
            style={i === current ? { borderColor: teamColor(i), background: `${teamColor(i)}14` } : undefined}
          >
            <div className="truncate text-sm font-semibold" style={{ color: teamColor(i) }}>
              {teamTitle(t)}
              {state.winnerTeamIndex === i && " 🏆"}
            </div>
            {t.players.length > 1 && (
              <div className="truncate text-xs text-muted">
                <Players team={t} state={state} current={i === current} />
              </div>
            )}
            <div className="tabular my-1 text-5xl font-black sm:text-6xl">{s.remaining}</div>
            <div className="text-xs text-muted">Snitt {s.average}</div>
            <div className="mt-1 truncate text-xs text-muted">
              {s.last ? (
                <>
                  {s.last.darts.map((d) => formatDart(d)).join(" · ")}
                  {" = "}
                  <span className={s.last.bust ? "font-bold text-danger" : "font-bold text-white"}>{s.last.bust ? "Bust" : s.last.points}</span>
                </>
              ) : (
                "Ingen kast ennå"
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Storskjermtavle: poengene som står igjen, så stort som det er plass til. */
export function X01TvBoard({ match, state }: { match: MatchDTO; state: X01State }) {
  const current = state.finished ? -1 : state.turn.teamIndex;
  const n = match.teams.length;
  const cols = n <= 4 ? n : Math.ceil(n / 2);
  const rows = n <= 4 ? 1 : 2;
  const teams = teamSummaries(state);
  return (
    <div
      className="grid h-full min-h-0 w-full gap-[1vh]"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
    >
      {match.teams.map((t, i) => {
        const s = teams[i];
        return (
          <div
            key={t.id}
            className="flex min-h-0 min-w-0 flex-col items-center justify-center overflow-hidden rounded-[1.5vh] border border-white/10 px-[0.5vw]"
            style={i === current ? { background: `${teamColor(i)}26`, boxShadow: `inset 0 0.7vh 0 ${teamColor(i)}` } : undefined}
          >
            <div className="max-w-full truncate text-[clamp(1rem,min(4vh,7vw),4.5rem)] font-bold leading-tight" style={{ color: teamColor(i) }}>
              {teamTitle(t)}
              {state.winnerTeamIndex === i && " 🏆"}
            </div>
            {t.players.length > 1 && (
              <div className="max-w-full truncate text-[clamp(0.8rem,min(2.8vh,3.6vw),3rem)] leading-tight text-white/70">
                <Players team={t} state={state} current={i === current} />
              </div>
            )}
            <div className="tabular font-black leading-none" style={{ fontSize: `clamp(2rem, min(${36 / rows}vh, ${44 / cols}vw), 40rem)` }}>
              {s.remaining}
            </div>
            <div className="text-[clamp(0.8rem,min(2.8vh,3.6vw),3rem)] text-white/70">Snitt {s.average}</div>
            {s.last && (
              <div className="max-w-full truncate text-[clamp(0.8rem,min(2.8vh,3.6vw),3rem)] text-white/70">
                {s.last.darts.map((d) => formatDart(d)).join(" · ")}
                {" = "}
                <span className={s.last.bust ? "font-bold text-danger" : "font-bold text-white"}>{s.last.bust ? "Bust" : s.last.points}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
