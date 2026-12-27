import { fieldName } from "@/games/core/engine";
import { closedCount, fieldStatusFor, isShut, type MickeyState } from "@/games/mickey-mouse/rules";
import { teamColor } from "@/lib/colors";
import { teamTitle, type MatchDTO } from "@/lib/match-types";
import { Marks } from "../Marks";

/** Bakgrunn for en rute: lukket = lagets farge, stengt = mørk. */
function cellBackground(status: "aapen" | "lukket" | "stengt", color: string, current: boolean) {
  if (status === "stengt") return "rgba(0,0,0,0.45)";
  if (status === "lukket") return `${color}40`;
  return current ? `${color}10` : undefined;
}

/** Med mange lag krympes merkene på mobil, så hele tavla får plass uten sidelengs rulling. */
function markSize(teams: number) {
  if (teams <= 4) return "text-lg";
  if (teams === 5) return "text-sm sm:text-lg";
  return teams === 6 ? "text-xs sm:text-lg" : "text-[0.55rem] sm:text-base";
}

/** Kompakt tavle for poengføring og delingssiden. */
export function MickeyBoard({ match, state, highlightTurn = true }: { match: MatchDTO; state: MickeyState; highlightTurn?: boolean }) {
  const current = highlightTurn && !state.finished ? state.turn.teamIndex : -1;
  const many = match.teams.length > 4;
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-panel">
      <table className="w-full table-fixed border-collapse text-center">
        <thead>
          <tr className="border-b border-line">
            <th className={`px-2 py-2 text-left ${many ? "w-14 max-sm:px-1 sm:w-20" : "w-16 sm:w-20"} text-xs font-medium text-muted`}>Lukket</th>
            {match.teams.map((t, i) => (
              <th
                key={t.id}
                className={`px-0.5 py-2 align-bottom sm:px-1 ${i === current ? "bg-white/[0.06]" : ""}`}
                style={i === current ? { boxShadow: `inset 0 3px 0 ${teamColor(i)}` } : undefined}
              >
                <div className="truncate text-sm font-semibold" style={{ color: teamColor(i) }}>
                  {teamTitle(t)}
                  {state.winnerTeamIndex === i && " 🏆"}
                </div>
                {t.players.length > 1 && (
                  <div className="truncate text-xs text-muted">
                    {t.players.map((p, pi) => (
                      <span key={p.id} className={i === current && p.id === state.turn.playerId ? "font-bold text-white" : ""}>
                        {pi > 0 && ", "}
                        {p.name}
                      </span>
                    ))}
                  </div>
                )}
                <div className="tabular text-2xl font-bold">
                  {closedCount(state.teams[i])}
                  <span className="text-sm font-medium text-muted">/{state.targets.length}</span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {state.targets.map((f) => {
            const shut = isShut(state, f);
            return (
              <tr key={f} className="border-b border-line/60 last:border-0">
                <td className={`py-1.5 text-left font-bold ${many ? "px-1 max-sm:text-xs sm:px-2" : "px-2"} tabular ${shut ? "text-muted line-through" : ""}`}>{fieldName(f)}</td>
                {match.teams.map((t, i) => {
                  const status = fieldStatusFor(state, i, f);
                  return (
                    <td key={t.id} className={`py-1.5 ${many ? "px-0 sm:px-1" : "px-1"} ${markSize(match.teams.length)}`} style={{ background: cellBackground(status, teamColor(i), i === current) }}>
                      <Marks count={state.teams[i].marks[f]} muted={shut} />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <Legend />
    </div>
  );
}

export function Legend({ big = false }: { big?: boolean }) {
  return (
    <div className={`flex flex-wrap items-center justify-center text-muted ${big ? "gap-x-[3vw]" : "gap-4 px-3 py-2 text-xs"}`}>
      <span>🎯 = ett treff, tre treff lukker feltet (T20 = tre på 20 eller ett på Trippel)</span>
      <span className="flex items-center gap-1.5">
        <span className={`rounded bg-white/30 ${big ? "h-[2.4vh] w-[2.4vh]" : "h-3 w-3"}`} /> Lukket
      </span>
      <span>
        <span className="line-through">20</span> Stengt (alle har lukket)
      </span>
    </div>
  );
}

/** Storskjermtavle: fyller hele skjermen, stor tekst og høy kontrast. */
export function MickeyTvBoard({ match, state }: { match: MatchDTO; state: MickeyState }) {
  const current = state.finished ? -1 : state.turn.teamIndex;
  const n = match.teams.length;
  const rows = state.targets.length;
  return (
    <div
      className="grid h-full min-h-0 w-full"
      style={{ gridTemplateColumns: `minmax(10vw, auto) repeat(${n}, minmax(0, 1fr))`, gridTemplateRows: `auto repeat(${rows}, minmax(0, 1fr))` }}
    >
      <div />
      {match.teams.map((t, i) => (
        <div
          key={t.id}
          className="mx-[0.4vw] flex min-w-0 flex-col items-center justify-end rounded-t-[1.5vh] px-[0.5vw] pb-[1vh] pt-[1.2vh]"
          style={i === current ? { background: `${teamColor(i)}26`, boxShadow: `inset 0 0.7vh 0 ${teamColor(i)}` } : undefined}
        >
          <div className="max-w-full truncate text-[clamp(1rem,min(3.6vh,6vw),4rem)] font-bold leading-tight" style={{ color: teamColor(i) }}>
            {teamTitle(t)}
            {state.winnerTeamIndex === i && " 🏆"}
          </div>
          {t.players.length > 1 && (
            <div className="max-w-full truncate text-[clamp(0.8rem,min(2.4vh,3.6vw),2.6rem)] leading-tight text-white/70">
              {t.players.map((p, pi) => (
                <span key={p.id} className={i === current && p.id === state.turn.playerId ? "font-bold text-white" : ""}>
                  {pi > 0 && ", "}
                  {p.name}
                </span>
              ))}
            </div>
          )}
          <div className="tabular text-[clamp(2rem,9vh,11rem)] font-black leading-none">
            {closedCount(state.teams[i])}
            <span className="text-[0.4em] font-bold text-white/50">/{rows}</span>
          </div>
        </div>
      ))}
      {state.targets.map((f) => {
        const shut = isShut(state, f);
        return [
          <div
            key={`l${f}`}
            className={`flex items-center justify-end border-t border-white/10 pr-[1.5vw] font-black tabular leading-none ${
              f > 25 ? "text-[clamp(0.9rem,min(4.5vh,5.5vw),5rem)]" : "text-[clamp(1rem,min(6vh,8vw),7rem)]"
            } ${shut ? "text-white/25 line-through decoration-[0.6vh]" : "text-white"}`}
          >
            {fieldName(f)}
          </div>,
          ...match.teams.map((t, i) => (
            <div
              key={`${f}-${t.id}`}
              className="mx-[0.4vw] flex items-center justify-center border-t border-white/10 text-[clamp(1rem,min(5.2vh,3.2vw),5.5rem)]"
              style={{ background: cellBackground(fieldStatusFor(state, i, f), teamColor(i), i === current) }}
            >
              <Marks count={state.teams[i].marks[f]} muted={shut} />
            </div>
          )),
        ];
      })}
    </div>
  );
}
