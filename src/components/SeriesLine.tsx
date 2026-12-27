import { teamColor } from "@/lib/colors";
import { teamPlayers, type MatchDTO } from "@/lib/match-types";
import { formatName, seriesWinner } from "@/lib/series";

/** Stillingen i leg: «Best av 3 · leg 2 · Ola 1 – 0 Kari». Vises ikke for enkeltkamper. */
export function SeriesLine({ match, size = "compact" }: { match: Pick<MatchDTO, "series" | "teams">; size?: "compact" | "tv" }) {
  const { series, teams } = match;
  if (!series) return null;
  const tv = size === "tv";
  const winner = seriesWinner(series);
  return (
    <div
      className={`flex flex-wrap items-baseline justify-center gap-x-[0.8em] rounded-xl bg-white/[0.06] font-semibold ${
        tv ? "shrink-0 px-[2vw] py-[0.6vh] text-[clamp(0.9rem,3vh,3.4rem)] leading-tight" : "px-3 py-1.5 text-sm"
      }`}
    >
      <span className="text-muted">
        {formatName(series.legsToWin, teams.length)} · {winner === null ? `leg ${series.leg}` : "avgjort"}
      </span>
      {teams.map((t, i) => (
        <span key={t.id} className="flex min-w-0 items-baseline gap-[0.4em]">
          <span className="max-w-[28vw] truncate" style={{ color: teamColor(i) }}>
            {teamPlayers(t)}
          </span>
          <span className="tabular font-black text-white">{series.wins[i]}</span>
        </span>
      ))}
    </div>
  );
}
