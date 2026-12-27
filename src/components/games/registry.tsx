import type { ComponentType } from "react";
import type { BaseGameState, Dart } from "@/games/core/types";
import { closedCount, type MickeyState } from "@/games/mickey-mouse/rules";
import { suggestCheckout } from "@/games/x01/checkout";
import type { X01State } from "@/games/x01/rules";
import type { MatchDTO } from "@/lib/match-types";
import { Keypad, type KeypadProps } from "../Keypad";
import { Legend, MickeyBoard, MickeyTvBoard } from "./mickey-mouse/MickeyBoard";
import { X01Board, X01TvBoard } from "./x01/X01Board";
import { X01Keypad } from "./x01/X01Keypad";

type BoardProps = { match: MatchDTO; state: BaseGameState };

export interface GameUi {
  /** Kompakt tavle (poengføring, delingsside) */
  Board: ComponentType<BoardProps & { highlightTurn?: boolean }>;
  /** Fullskjermtavle for TV/AirPlay */
  TvBoard: ComponentType<BoardProps>;
  TvLegend?: ComponentType;
  Keypad: ComponentType<KeypadProps>;
  /** Tallet som vises ved «kaster nå», f.eks. poeng igjen */
  turnScore?(state: BaseGameState): number;
  /** Forslag til piler som avslutter kampen i denne runden */
  checkout?(state: BaseGameState): Dart[] | null;
  /** Kort stilling per lag, f.eks. for delingssiden og OG-bildet */
  scoreText(state: BaseGameState, teamIndex: number): string;
  /** Hva stillingen betyr, f.eks. «felt lukket» eller «poeng igjen» */
  scoreLabel: string;
}

const mickeyUi: GameUi = {
    Board: (p) => <MickeyBoard {...p} state={p.state as MickeyState} />,
    TvBoard: (p) => <MickeyTvBoard {...p} state={p.state as MickeyState} />,
    TvLegend: () => <Legend big />,
    Keypad,
    scoreText: (s, i) => `${closedCount((s as MickeyState).teams[i])}/${(s as MickeyState).targets.length}`,
    scoreLabel: "felt lukket",
};

const x01Ui: GameUi = {
  Board: (p) => <X01Board {...p} state={p.state as X01State} />,
  TvBoard: (p) => <X01TvBoard {...p} state={p.state as X01State} />,
  Keypad: X01Keypad,
  turnScore: (s) => (s as X01State).teams[s.turn.teamIndex].remaining,
  checkout: (s) => {
    const { teams, turn, straightOut } = s as X01State;
    return suggestCheckout(teams[turn.teamIndex].remaining, 3 - turn.dartIndex, straightOut);
  },
  scoreText: (s, i) => String((s as X01State).teams[i].remaining),
  scoreLabel: "poeng igjen",
};

/** Visningskomponenter per spill. Nye spill registreres her ved siden av src/games/index.ts. */
export const GAME_UI: Record<string, GameUi> = {
  "mickey-mouse": mickeyUi,
  "x01-501": x01Ui,
  "x01-301": x01Ui,
  "x01-501-rett": x01Ui,
  "x01-301-rett": x01Ui,
};

export function getGameUi(type: string): GameUi {
  const ui = GAME_UI[type];
  if (!ui) throw new Error(`Mangler visning for spilltype ${type}`);
  return ui;
}
