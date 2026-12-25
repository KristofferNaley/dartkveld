import { describe, expect, it } from "vitest";
import { replay, roundsSummary, undoLast } from "../core/engine";
import { ANY_DOUBLE, BULL, GameRuleError, MISS, type Dart, type MatchSetup, type Multiplier } from "../core/types";
import { threeDartAverage, x01301, x01301Straight, x01501, type X01State } from "./rules";

const d = (field: number, multiplier: Multiplier = 1): Dart => ({ field, multiplier });
const miss = d(MISS);
const T20 = d(20, 3);

const setup: MatchSetup = {
  teams: [
    { id: "a", name: "Lag 1", players: [{ id: "a1", name: "Ola" }, { id: "a2", name: "Per" }] },
    { id: "b", name: "Lag 2", players: [{ id: "b1", name: "Kari" }] },
  ],
};

const play = (darts: Dart[], game = x01301): X01State => replay(game, setup, darts);

/** Lag 1 står på 121 etter én runde (180), lag 2 har bommet og lag 1 er på tur igjen. */
const at121 = [T20, T20, T20, miss, miss, miss];

describe("nedtelling", () => {
  it("starter på 501 og 301", () => {
    expect(play([], x01501).teams.map((t) => t.remaining)).toEqual([501, 501]);
    expect(play([]).teams.map((t) => t.remaining)).toEqual([301, 301]);
  });

  it("trekker fra tallet ganger ringen, Bull 25 og Bullseye 50", () => {
    const s = play([d(20), d(19, 2), d(18, 3), d(BULL), d(BULL, 2), miss]);
    expect(s.teams.map((t) => t.remaining)).toEqual([301 - 112, 301 - 75]);
  });

  it("rett start: første pil teller uten dobbel", () => {
    expect(play([d(5)]).teams[0].remaining).toBe(296);
  });

  it("spillerne på laget bytter på runde for runde", () => {
    expect(play(at121).turn).toMatchObject({ round: 1, teamIndex: 0, playerId: "a2" });
  });
});

describe("utsjekk", () => {
  it("dobbel til 0 vinner med en gang", () => {
    const s = play([...at121, T20, d(19, 3), d(2, 2)]); // 121 = 60 + 57 + D2
    expect(s).toMatchObject({ finished: true, winnerTeamIndex: 0 });
    expect(s.teams[0].remaining).toBe(0);
  });

  it("Bullseye teller som dobbel", () => {
    const s = play([...at121, T20, d(11), d(BULL, 2)]); // 121 = 60 + 11 + 50
    expect(s).toMatchObject({ finished: true, winnerTeamIndex: 0 });
  });

  it("ingen kast etter at kampen er vunnet", () => {
    expect(() => play([...at121, T20, d(11), d(BULL, 2), miss])).toThrow(GameRuleError);
  });
});

describe("bust", () => {
  const expectBust = (s: X01State) => {
    expect(s.finished).toBe(false);
    expect(s.teams[0].remaining).toBe(121);
    expect(s.turn).toMatchObject({ teamIndex: 1, dartIndex: 0 });
  };

  it("mer enn man har igjen stryker hele runden", () => {
    const s = play([...at121, T20, d(11), T20]); // 121 - 60 - 11 = 50, så 60
    expectBust(s);
    expect(s.log.slice(6).map((x) => [x.points, x.bust])).toEqual([[0, true], [0, true], [0, true]]);
  });

  it("1 igjen er bust", () => {
    expectBust(play([...at121, T20, T20])); // 121 - 120 = 1, tredje pil kastes ikke
  });

  it("0 uten dobbel er bust", () => {
    expectBust(play([...at121, T20, d(19, 3), d(4)])); // 121 - 60 - 57 - 4 = 0 på single
    expectBust(play([...at121, T20, d(12, 3), d(BULL)])); // 121 - 60 - 36 - 25 = 0 på grønn bull
  });

  it("turen går videre selv om det bare er kastet én pil", () => {
    // Andre pil gir bust (1 igjen). Deretter kaster lag 2 sine tre, og lag 1 står fortsatt på 121.
    const s = play([...at121, T20, T20, miss, miss, miss]);
    expect(s.turn).toMatchObject({ round: 2, teamIndex: 0, dartIndex: 0 });
    expect(s.visitStart).toBe(121);
  });

  it("angre etter bust henter tilbake runden", () => {
    const s = undoLast(x01301, setup, [...at121, T20, T20]);
    expect(s.teams[0].remaining).toBe(61);
    expect(s.turn).toMatchObject({ teamIndex: 0, dartIndex: 1 });
    expect(s.log.at(-1)).toMatchObject({ points: 60 });
    expect(s.log.at(-1)?.bust).toBeUndefined();
  });

  it("rundeoversikten merker bust med null poeng", () => {
    const rounds = roundsSummary(play([...at121, T20, T20]));
    expect(rounds[1][0]).toMatchObject({ points: 0, bust: true });
    expect(rounds[0][0]).toMatchObject({ points: 180 });
  });
});

describe("snitt", () => {
  it("regnes per tre piler", () => {
    expect(threeDartAverage(play([T20, T20, T20]), 0)).toBe(180);
    expect(threeDartAverage(play([d(20)]), 0)).toBe(60);
    expect(threeDartAverage(play([]), 0)).toBeNull();
  });

  it("en bust teller som tre piler uten poeng", () => {
    expect(threeDartAverage(play([...at121, T20, T20]), 0)).toBe(90);
  });
});

describe("ugyldige kast", () => {
  it.each([d(BULL, 3), d(ANY_DOUBLE), d(21), { field: 20, multiplier: 3, ring: true } as Dart, d(MISS, 2)])("avviser %o", (dart) => {
    expect(() => play([dart])).toThrow(GameRuleError);
  });
});

describe("rett ut", () => {
  const straight = (darts: Dart[]) => play([...at121, ...darts], x01301Straight);

  it("0 på en single vinner", () => {
    const s = straight([T20, T20, d(1)]); // 121 - 60 - 60 - 1
    expect(s).toMatchObject({ finished: true, winnerTeamIndex: 0 });
  });

  it("det er lov å stå igjen med 1", () => {
    const s = straight([T20, T20]);
    expect(s.teams[0].remaining).toBe(1);
    expect(s.turn).toMatchObject({ teamIndex: 0, dartIndex: 2 });
    expect(s.log.at(-1)?.bust).toBeUndefined();
  });

  it("mer enn man har igjen er fortsatt bust", () => {
    const s = straight([T20, T20, d(2)]);
    expect(s.teams[0].remaining).toBe(121);
    expect(s.turn).toMatchObject({ teamIndex: 1, dartIndex: 0 });
  });
});
