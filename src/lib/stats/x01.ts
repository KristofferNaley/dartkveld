/**
 * Statistikk for 501 og 301, regnet ut fra kastlistene med spillets egne regler. Rene funksjoner uten database.
 *
 * - Snitt: poeng per tre piler. En bust teller som tre piler og null poeng, som på tavla.
 * - Første 9: samme snitt for spillerens tre første runder i hver kamp.
 * - Utsjekk: poengene spilleren tok i runden som vant kampen.
 * - Bare registrerte brukere har statistikk. Gjester er med i utregningen av kampen, men telles ikke.
 */
import { replay, roundsSummary, type TeamRound } from "@/games/core/engine";
import type { BaseGameState, Dart, Game, MatchSetup } from "@/games/core/types";
import { matchRecord, type StatMatch, type StatUser } from "./compute";

export interface X01StatMatch extends StatMatch {
  game: Game<BaseGameState>;
  setup: MatchSetup;
  throws: Dart[];
  /** Fra spiller i kampen til bruker. Gjester mangler. */
  userOf: Map<string, string>;
}

export interface X01Visit {
  matchId: string;
  userId: string;
  createdAt: Date;
  points: number;
  /** Piler som teller i snittet: 3 ved bust, ellers de som ble kastet */
  darts: number;
  bust: boolean;
  /** Runden vant kampen */
  checkout: boolean;
  /** Spillerens runde i kampen (0, 1, 2 ...) */
  index: number;
}

export interface X01FormPoint {
  matchId: string;
  date: Date;
  average: number;
  won: boolean | null;
}

export interface X01PlayerStats {
  userId: string;
  visits: number;
  average: number;
  firstNine: number;
  best: X01Visit | null;
  bestCheckout: X01Visit | null;
  max180: number;
  over140: number;
  over100: number;
  bustRate: number;
  matches: number;
  wins: number;
  winRate: number;
  form: X01FormPoint[];
}

/** Alle runder kastet av registrerte brukere. Runden som er i gang er ikke med. */
export function x01Visits(matches: X01StatMatch[]): X01Visit[] {
  const out: X01Visit[] = [];
  for (const m of matches) {
    let state: BaseGameState;
    try {
      state = replay(m.game, m.setup, m.throws);
    } catch {
      continue; // kastene passer ikke med reglene (f.eks. fra en eldre regelversjon)
    }
    const played = new Map<string, number>();
    const entries: TeamRound[] = roundsSummary(state).flat();
    for (const r of entries) {
      const userId = m.userOf.get(r.playerId);
      const checkout = state.finished && r === entries.at(-1);
      if (!userId || (!r.bust && !checkout && r.darts.length < m.game.dartsPerTurn)) continue;
      const index = played.get(userId) ?? 0;
      played.set(userId, index + 1);
      out.push({ matchId: m.id, userId, createdAt: m.createdAt, points: r.points, darts: r.bust ? 3 : r.darts.length, bust: !!r.bust, checkout, index });
    }
  }
  return out;
}

const ratio = (a: number, b: number) => (b > 0 ? a / b : 0);
const averageOf = (visits: X01Visit[]) => ratio(visits.reduce((n, v) => n + v.points, 0), visits.reduce((n, v) => n + v.darts, 0)) * 3;
const highest = (visits: X01Visit[]) => visits.reduce<X01Visit | null>((a, b) => (a === null || b.points > a.points ? b : a), null);

export function x01PlayerStats(userId: string, allVisits: X01Visit[], matches: StatMatch[], formLength = 10): X01PlayerStats {
  const visits = allVisits.filter((v) => v.userId === userId);
  const perMatch = new Map<string, X01Visit[]>();
  for (const v of visits) perMatch.set(v.matchId, [...(perMatch.get(v.matchId) ?? []), v]);
  const byId = new Map(matches.map((m) => [m.id, m]));
  const form = [...perMatch.entries()]
    .map(([matchId, vs]) => {
      const m = byId.get(matchId);
      const me = m?.players.find((p) => p.userId === userId);
      return { matchId, date: vs[0].createdAt, average: averageOf(vs), won: m?.finished ? m.winnerTeamId === me?.teamId : null };
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(-formLength);
  const best = highest(visits);
  return {
    userId,
    visits: visits.length,
    average: averageOf(visits),
    firstNine: averageOf(visits.filter((v) => v.index < 3)),
    best: best && best.points > 0 ? best : null,
    bestCheckout: highest(visits.filter((v) => v.checkout)),
    max180: visits.filter((v) => v.points === 180).length,
    over140: visits.filter((v) => v.points >= 140 && v.points < 180).length,
    over100: visits.filter((v) => v.points >= 100 && v.points < 140).length,
    bustRate: ratio(visits.filter((v) => v.bust).length, visits.length),
    ...matchRecord(userId, matches),
    form,
  };
}

export interface X01GangRow extends X01PlayerStats {
  user: StatUser;
}

/** Tabell over alle i gruppa som har kastet eller spilt, sortert på snitt. */
export function x01GangTable(users: StatUser[], visits: X01Visit[], matches: StatMatch[]): X01GangRow[] {
  return users
    .map((user) => ({ user, ...x01PlayerStats(user.id, visits, matches) }))
    .filter((r) => r.visits > 0 || r.matches > 0)
    .sort((a, b) => b.average - a.average || b.winRate - a.winRate || a.user.name.localeCompare(b.user.name, "nb"));
}
