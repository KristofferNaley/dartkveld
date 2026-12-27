/**
 * 501 og 301. Rene funksjoner uten UI- eller databaseavhengighet.
 *
 * Følger DRA Rule Book 2026 (6.2 og 6.3) og WDF Playing and Tournament Rules rev. 20 (kap. 2):
 * - Rett start: alle treff innenfor dobbelringen teller fra første pil.
 * - Dobbel ut: siste pil må gå i en dobbel som gir nøyaktig 0. Bullseye (50) teller som dobbel 25.
 * - Bust: mer poeng enn man har igjen, 1 igjen, eller 0 uten dobbel. Hele runden strykes, stillingen
 *   går tilbake til det den var før runden, og turen går videre uten at resten av pilene kastes.
 * - Rett ut (egne spilltyper, ikke offisiell regel): hvilken som helst pil kan ta stillingen til 0, og
 *   det er lov å stå igjen med 1. Bare mer poeng enn man har igjen er bust.
 * - Utsjekk avslutter runden og kampen. En kamp er ett leg, og flere leg henger sammen i en serie (se src/lib/series.ts).
 */
import { advanceTurn, firstTurn, validateDart, validateSetup } from "../core/engine";
import {
  BULL,
  GameRuleError,
  MISS,
  type BaseGameState,
  type Dart,
  type Field,
  type Game,
  type MatchSetup,
  type Multiplier,
} from "../core/types";

export const X01_TARGETS: readonly Field[] = [...Array.from({ length: 20 }, (_, i) => i + 1), BULL];

export interface X01TeamState {
  remaining: number;
}

export interface X01State extends BaseGameState {
  startScore: number;
  /** Rett ut: hvilken som helst pil kan ta stillingen til 0 */
  straightOut: boolean;
  teams: X01TeamState[];
  /** Det laget som kaster nå hadde igjen før runden. Dit går stillingen tilbake ved bust. */
  visitStart: number;
}

/** Poengene pila gir: tallet ganger ringen. Bull er 25, Bullseye 50, bom 0. */
export function dartScore(dart: Dart): number {
  return dart.field === MISS ? 0 : dart.field * dart.multiplier;
}

/** Bullseye har multiplier 2 og teller derfor som dobbel. */
export function isDouble(dart: Dart): boolean {
  return dart.field !== MISS && dart.multiplier === 2;
}

/** Poengsnitt per tre piler. En bust teller som tre piler og null poeng, selv om den kom på første pil. */
export function threeDartAverage(state: X01State, teamIndex: number): number | null {
  let points = 0;
  let darts = 0;
  const bustRounds = new Set<number>();
  for (const d of state.log) {
    if (d.teamIndex !== teamIndex) continue;
    if (d.bust) {
      bustRounds.add(d.round);
      continue;
    }
    points += d.points;
    darts++;
  }
  darts += bustRounds.size * 3;
  return darts ? (points / darts) * 3 : null;
}

function createX01(startScore: number, straightOut = false): Game<X01State> {
  const type = `x01-${startScore}`;
  return {
    type: straightOut ? `${type}-rett` : type,
    name: straightOut ? `${startScore} rett ut` : String(startScore),
    description: `Tell ned fra ${startScore} til 0. Velg dobbel ut eller rett ut.`,
    straightOutType: straightOut ? undefined : `${type}-rett`,
    scoring: "points",
    minTeams: 2,
    maxTeams: 8,
    dartsPerTurn: 3,
    targets: X01_TARGETS,

    multipliersFor(field: Field): readonly Multiplier[] {
      return field === BULL ? [1, 2] : [1, 2, 3];
    },

    init(setup: MatchSetup): X01State {
      validateSetup(this, setup);
      return {
        setup,
        turn: firstTurn(setup),
        log: [],
        finished: false,
        winnerTeamIndex: null,
        startScore,
        straightOut,
        visitStart: startScore,
        teams: setup.teams.map(() => ({ remaining: startScore })),
      };
    },

    apply(state: X01State, dart: Dart): X01State {
      if (state.finished) throw new GameRuleError("Kampen er ferdig");
      if (dart.ring || dart.numberMarks !== undefined) throw new GameRuleError("Ugyldig kast");
      validateDart(this, dart);

      const { turn } = state;
      const score = dartScore(dart);
      const left = state.teams[turn.teamIndex].remaining - score;
      const bust = left < 0 || (!straightOut && (left === 1 || (left === 0 && !isDouble(dart))));

      const teams = state.teams.map((t, i) => (i === turn.teamIndex ? { remaining: bust ? state.visitStart : left } : t));
      const entry = {
        ...dart,
        seq: state.log.length,
        round: turn.round,
        dartIndex: turn.dartIndex,
        teamIndex: turn.teamIndex,
        playerId: turn.playerId,
        marks: 0,
        points: score,
      };
      let log = [...state.log, entry];
      // Ved bust strykes også pilene som er kastet tidligere i runden
      if (bust) {
        log = log.map((d) => (d.round === turn.round && d.teamIndex === turn.teamIndex ? { ...d, points: 0, bust: true } : d));
      }

      if (left === 0 && !bust) return { ...state, teams, log, finished: true, winnerTeamIndex: turn.teamIndex };

      const next = advanceTurn(state.setup, bust ? { ...turn, dartIndex: this.dartsPerTurn - 1 } : turn, this.dartsPerTurn);
      const visitStart = next.dartIndex === 0 ? teams[next.teamIndex].remaining : state.visitStart;
      return { ...state, teams, log, turn: next, visitStart };
    },
  };
}

export const x01501 = createX01(501);
export const x01301 = createX01(301);
export const x01501Straight = createX01(501, true);
export const x01301Straight = createX01(301, true);
