import { describe, expect, it } from "vitest";
import { formatDart } from "../core/engine";
import { suggestCheckout } from "./checkout";
import { dartScore, isDouble } from "./rules";

const text = (remaining: number, darts = 3, straight = false) => suggestCheckout(remaining, darts, straight)?.map(formatDart).join(" ") ?? null;

describe("forslag til utsjekk", () => {
  it("dobbel ut: alle forslag går opp og slutter på en dobbel", () => {
    const impossible: number[] = [];
    for (let n = 2; n <= 180; n++) {
      const darts = suggestCheckout(n, 3);
      if (!darts) {
        impossible.push(n);
        continue;
      }
      expect(darts.reduce((sum, d) => sum + dartScore(d), 0)).toBe(n);
      expect(isDouble(darts.at(-1)!)).toBe(true);
    }
    // 170 er høyeste mulige utsjekk, og disse under den går ikke
    expect(impossible).toEqual([159, 162, 163, 165, 166, 168, 169, ...Array.from({ length: 10 }, (_, i) => 171 + i)]);
  });

  it("kjente utsjekker", () => {
    expect(text(170)).toBe("T20 T20 Bullseye");
    expect(text(100)).toBe("T20 D20");
    expect(text(40)).toBe("D20");
  });

  it("tar hensyn til hvor mange piler som er igjen", () => {
    expect(text(100, 2)).toBe("T20 D20");
    expect(text(100, 1)).toBeNull();
    expect(text(50, 1)).toBe("Bullseye");
  });

  it("rett ut trenger ingen dobbel", () => {
    expect(text(1)).toBeNull();
    expect(text(1, 3, true)).toBe("1");
    expect(text(180, 3, true)).toBe("T20 T20 T20");
    expect(text(181, 3, true)).toBeNull();
  });
});
