import { describe, expect, it } from "vitest";
import { MISS, type Dart, type Multiplier } from "@/games/core/types";
import { x01301 } from "@/games/x01/rules";
import { x01GangTable, x01PlayerStats, x01Visits, type X01StatMatch } from "./x01";

const d = (field: number, multiplier: Multiplier = 1): Dart => ({ field, multiplier });
const t20 = d(20, 3);
const miss = d(MISS);

function game(id: string, throws: Dart[], finished: boolean): X01StatMatch {
  return {
    id,
    finished,
    createdAt: new Date(`2026-12-0${id.slice(1)}T19:00:00Z`),
    winnerTeamId: finished ? "a" : null,
    players: [{ userId: "ola", teamId: "a" }],
    game: x01301,
    setup: { teams: [{ id: "a", name: "Lag 1", players: [{ id: "p1", name: "Ola" }] }, { id: "b", name: "Lag 2", players: [{ id: "p2", name: "Gjest" }] }] },
    throws,
    userOf: new Map([["p1", "ola"]]),
  };
}

// 180, bust på andre pil (121 igjen, 120 kastet gir 1), og så 121 ut
const won = game("m1", [t20, t20, t20, miss, miss, miss, t20, t20, t20, t20, t20, t20, d(11), d(25, 2)], true);

describe("statistikk for 501/301", () => {
  it("bust, 180 og utsjekk regnes med spillets regler", () => {
    const s = x01PlayerStats("ola", x01Visits([won]), [won]);
    expect(s).toMatchObject({ visits: 3, max180: 1, over100: 1, matches: 1, wins: 1 });
    expect(s.best?.points).toBe(180);
    expect(s.bestCheckout?.points).toBe(121);
    expect(s.bustRate).toBeCloseTo(1 / 3);
    expect(s.average).toBeCloseTo(301 / 3); // tre runder à tre piler, der én er strøket
  });

  it("gjester og runden som er i gang telles ikke", () => {
    const visits = x01Visits([game("m2", [d(20), d(20), d(20), t20, t20, t20, t20], false)]);
    expect(visits.map((v) => [v.userId, v.points])).toEqual([["ola", 60]]);
  });

  it("en kamp som ikke passer med reglene hoppes over", () => {
    expect(x01Visits([game("m3", [...won.throws, miss], true)])).toEqual([]);
  });

  it("form i kronologisk rekkefølge, og bare de som har spilt er i tabellen", () => {
    const open = game("m2", [d(20), d(20), d(20)], false);
    const visits = x01Visits([open, won]);
    expect(x01PlayerStats("ola", visits, [open, won]).form.map((f) => [f.matchId, f.won])).toEqual([["m1", true], ["m2", null]]);
    expect(x01GangTable([{ id: "ola", name: "Ola" }, { id: "ny", name: "Ny" }], visits, [open, won])).toHaveLength(1);
  });

  it("uten kast er alt null, ikke NaN", () => {
    expect(x01PlayerStats("ingen", [], [])).toMatchObject({ average: 0, firstNine: 0, bustRate: 0, best: null, bestCheckout: null });
  });
});
