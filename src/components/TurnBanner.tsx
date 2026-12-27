import { getGameUi } from "@/components/games/registry";
import { formatDart } from "@/games/core/engine";
import type { BaseGameState, LoggedDart } from "@/games/core/types";
import { teamColor } from "@/lib/colors";
import { playerName, teamPlayers, teamTitle, type MatchDTO } from "@/lib/match-types";

export function currentTurnDarts(state: BaseGameState): LoggedDart[] {
  const { round, teamIndex } = state.turn;
  return state.log.filter((d) => d.round === round && d.teamIndex === teamIndex);
}

export function lastCompletedTurn(state: BaseGameState): LoggedDart[] {
  const current = currentTurnDarts(state);
  const before = state.log.slice(0, state.log.length - current.length);
  const last = before.at(-1);
  if (!last) return [];
  return before.filter((d) => d.round === last.round && d.teamIndex === last.teamIndex);
}

/** Hvem kaster nå, og pilene så langt i runden. size="tv" gir storskjermversjon. */
export function TurnBanner({ match, state, size = "compact" }: { match: MatchDTO; state: BaseGameState; size?: "compact" | "tv" }) {
  const tv = size === "tv";
  if (match.status === "abandoned") {
    return (
      <div className={`rounded-2xl bg-white/[0.06] text-center font-black text-muted ${tv ? "py-[1.5vh] text-[clamp(1.5rem,6vh,7rem)]" : "p-4 text-xl"}`}>
        Avsluttet uten vinner
      </div>
    );
  }
  if (state.finished && state.winnerTeamIndex !== null) {
    const w = state.winnerTeamIndex;
    return (
      <div className={`rounded-2xl text-center ${tv ? "py-[1.5vh]" : "border border-line bg-panel p-4"}`} style={{ background: `${teamColor(w)}22` }}>
        <div className={tv ? "text-[clamp(1.5rem,7vh,8rem)] font-black" : "text-2xl font-black"} style={{ color: teamColor(w) }}>
          🏆 {teamPlayers(match.teams[w])} vant{match.series ? ` leg ${match.series.leg}` : ""}!
        </div>
      </div>
    );
  }
  const { teamIndex, playerId, round } = state.turn;
  const darts = currentTurnDarts(state);
  const color = teamColor(teamIndex);
  const previous = lastCompletedTurn(state);
  const player = playerName(match, playerId);
  const title = teamTitle(match.teams[teamIndex]);
  const showPlayer = player !== title;
  const slots = [0, 1, 2].map((i) => darts[i]);
  const score = getGameUi(match.gameType).turnScore?.(state);
  const checkout = getGameUi(match.gameType).checkout?.(state);

  // Med poengsum i banneret er det trangt på mobil. Navnet på den som kaster er viktigst.
  const onlyPlayer = !tv && score !== undefined && showPlayer;

  return (
    <div
      className={`flex items-center gap-3 rounded-2xl ${tv ? "px-[2vw] py-[1.2vh] portrait:flex-wrap portrait:px-[4vw]" : "border p-3"}`}
      style={{ borderColor: color, background: `${color}1a` }}
    >
      <div className={`min-w-0 flex-1 ${tv ? "portrait:basis-full" : ""}`}>
        <div className={tv ? "text-[clamp(0.9rem,min(2.6vh,4vw),3rem)] text-white/70" : "truncate text-xs text-muted"}>Runde {round + 1} · kaster nå</div>
        <div className={`truncate font-black leading-tight ${tv ? "text-[clamp(1.2rem,min(5.5vh,9vw),6rem)]" : "text-xl"}`}>
          <span style={{ color }}>{onlyPlayer ? player : title}</span>
          {showPlayer && !onlyPlayer && <span className="text-white"> · {player}</span>}
        </div>
        {checkout && (
          <div className={`truncate font-bold text-accent ${tv ? "text-[clamp(1rem,3.4vh,3.8rem)] leading-tight" : "mt-0.5 text-sm"}`}>
            {tv && "Utsjekk: "}
            {checkout.map((d) => formatDart(d)).join(" · ")}
          </div>
        )}
        {!tv && !checkout && previous.length > 0 && (
          <div className="mt-0.5 truncate text-xs text-muted">
            Forrige: {previous.some((d) => d.bust) && <span className="font-bold text-danger">Bust · </span>}
            {playerName(match, previous[0].playerId)} {previous.map((d) => formatDart(d)).join(", ")}
          </div>
        )}
      </div>
      {score !== undefined && (
        <div className="shrink-0 text-center">
          <div className={`tabular font-black leading-none ${tv ? "text-[clamp(1.5rem,7vh,8rem)]" : "text-3xl"}`}>{score}</div>
          <div className={tv ? "text-[clamp(0.8rem,2vh,2rem)] text-white/70" : "text-xs text-muted"}>igjen</div>
        </div>
      )}
      <div className="flex gap-1.5">
        {slots.map((d, i) => (
          <div
            key={i}
            className={`tabular flex items-center justify-center rounded-lg border font-bold ${
              tv ? "h-[min(8vh,14vw)] min-w-[min(9vh,16vw)] px-[1vh] text-[clamp(1rem,min(4vh,6vw),4.5rem)]" : "h-11 min-w-9 px-1.5 text-sm sm:min-w-11"
            } ${d ? "border-white/30 bg-white/10" : i === darts.length ? "border-dashed" : "border-white/10 text-white/30"}`}
            style={!d && i === darts.length ? { borderColor: color } : undefined}
          >
            {d ? formatDart(d) : "–"}
          </div>
        ))}
      </div>
    </div>
  );
}
