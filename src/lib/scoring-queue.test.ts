import { describe, expect, it } from "vitest";
import type { Dart } from "@/games/core/types";
import { alreadySaved, applyOps, countDarts, parseQueue, type Op } from "./scoring-queue";

const d = (field: number, multiplier: Dart["multiplier"] = 1): Dart => ({ field, multiplier });

describe("alreadySaved", () => {
  it("kjenner igjen piler som ble lagret uten at svaret kom fram", () => {
    expect(alreadySaved([d(20), d(19)], 1, [d(19)])).toBe(true);
    expect(alreadySaved([d(20), d(0), d(0)], 1, [d(0), d(0)])).toBe(true);
    expect(alreadySaved([d(20), d(19), d(18)], 1, [d(19)])).toBe(true); // en annen har ført videre
  });
  it("godtar ikke en annen pil, eller en plass som er tom", () => {
    expect(alreadySaved([d(20), d(19, 3)], 1, [d(19)])).toBe(false);
    expect(alreadySaved([d(20)], 1, [d(19)])).toBe(false);
    expect(alreadySaved([d(20), d(0)], 1, [d(0), d(0)])).toBe(false);
    expect(alreadySaved([{ ...d(20, 3), ring: true, numberMarks: 2 }], 0, [{ ...d(20, 3), ring: true }])).toBe(false);
  });
});

describe("applyOps", () => {
  it("legger kast og angring oppå det bekreftede", () => {
    expect(applyOps([d(20)], [{ kind: "darts", seq: 1, darts: [d(19)] }, { kind: "undo", seq: 2 }, { kind: "darts", seq: 1, darts: [d(18)] }])).toEqual([d(20), d(18)]);
  });
  it("viser ikke samme pil to ganger når den alt er lagret", () => {
    const ops: Op[] = [{ kind: "darts", seq: 1, darts: [d(19)] }, { kind: "darts", seq: 2, darts: [d(18)] }];
    expect(applyOps([d(20), d(19)], ops)).toEqual([d(20), d(19), d(18)]);
  });
  it("angrer ikke en gang til når angringen alt er lagret", () => {
    expect(applyOps([d(20)], [{ kind: "undo", seq: 2 }])).toEqual([d(20)]);
  });
  it("stopper ved konflikt", () => {
    expect(applyOps([d(20), d(1)], [{ kind: "darts", seq: 1, darts: [d(19)] }, { kind: "darts", seq: 2, darts: [d(18)] }])).toEqual([d(20), d(1)]);
  });
});

describe("parseQueue", () => {
  it("merker alt som nytt forsøk, og forkaster ugyldig innhold", () => {
    expect(parseQueue(JSON.stringify([{ kind: "darts", seq: 0, darts: [d(20)] }]))).toEqual([{ kind: "darts", seq: 0, darts: [d(20)], retry: true }]);
    expect(parseQueue(null)).toEqual([]);
    expect(parseQueue("{")).toEqual([]);
    expect(parseQueue('[{"kind":"darts","seq":0}]')).toEqual([]);
    expect(parseQueue("[null]")).toEqual([]);
  });
});

it("teller piler, ikke angringer", () => {
  expect(countDarts([{ kind: "darts", seq: 0, darts: [d(0), d(0)] }, { kind: "undo", seq: 2 }])).toBe(2);
});
