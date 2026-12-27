import { describe, expect, it } from "vitest";
import { replay } from "@/games/core/engine";
import { MISS, type Dart, type MatchSetup } from "@/games/core/types";
import { x01301 } from "@/games/x01/rules";
import { formatName, nextStarter, seriesWinner } from "./series";

const miss: Dart = { field: MISS, multiplier: 1 };
const setup = (startTeam?: number): MatchSetup => ({
  startTeam,
  teams: ["a", "b", "c"].map((id) => ({ id, name: id, players: [{ id: `${id}1`, name: id }, { id: `${id}2`, name: id }] })),
});

describe("serier", () => {
  it("navn: best av gjelder to lag, ellers først til", () => {
    expect([1, 2, 3].map((n) => formatName(n, 2))).toEqual(["Enkeltkamp", "Best av 3", "Best av 5"]);
    expect(formatName(2, 3)).toBe("Først til 2");
  });

  it("vinneren er laget som har nok leg", () => {
    expect(seriesWinner({ legsToWin: 2, leg: 2, wins: [1, 1] })).toBeNull();
    expect(seriesWinner({ legsToWin: 2, leg: 3, wins: [1, 2] })).toBe(1);
  });

  it("neste lag starter, på rundgang", () => {
    expect([0, 1, 2].map((s) => nextStarter(s, 3))).toEqual([1, 2, 0]);
  });
});

describe("startlag", () => {
  const turnAfter = (n: number, start?: number) => replay(x01301, setup(start), Array.from({ length: n }, () => miss)).turn;

  it("turen går videre fra laget som starter, og runden øker først når alle har kastet", () => {
    expect(turnAfter(0, 1)).toMatchObject({ teamIndex: 1, round: 0, playerId: "b1" });
    expect(turnAfter(3, 1)).toMatchObject({ teamIndex: 2, round: 0, playerId: "c1" });
    expect(turnAfter(6, 1)).toMatchObject({ teamIndex: 0, round: 0, playerId: "a1" });
    expect(turnAfter(9, 1)).toMatchObject({ teamIndex: 1, round: 1, playerId: "b2" });
  });

  it("uten startlag begynner det første laget", () => {
    expect(turnAfter(0)).toMatchObject({ teamIndex: 0, round: 0 });
    expect(turnAfter(9)).toMatchObject({ teamIndex: 0, round: 1 });
  });

  it("ugyldig startlag avvises", () => {
    expect(() => turnAfter(0, 3)).toThrow("Ugyldig startlag");
  });
});
