/** Forslag til utsjekk i 501 og 301. Ren logikk uten UI. */
import { BULL, type Dart, type Multiplier } from "../core/types";
import { dartScore, isDouble } from "./rules";

/** Doblene i den rekkefølgen de er best å stå igjen på: D16 og D20 først, siden en bom innenfor ofte gir ny dobbel. */
const DOUBLES = [20, 16, 18, 12, 8, 10, 14, 4, 6, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1];

const DARTS: Dart[] = [...Array.from({ length: 20 }, (_, i) => 20 - i), BULL].flatMap((field) =>
  ((field === BULL ? [1, 2] : [1, 2, 3]) as Multiplier[]).map((multiplier) => ({ field, multiplier })),
);

/** Hvor vanskelig pila er. Lavere er bedre. */
function cost(dart: Dart, last: boolean, straightOut: boolean): number {
  if (dart.field === BULL) return dart.multiplier === 2 ? 8 : 4;
  if (last && !straightOut) return 3 + DOUBLES.indexOf(dart.field) * 0.1;
  const low = (20 - dart.field) * 0.02;
  return dart.multiplier === 1 ? 1 + low : dart.multiplier === 3 ? 3 + low * 5 : 5 + low;
}

interface Route {
  darts: Dart[];
  cost: number;
}

const cache = new Map<string, Route | null>();

function best(remaining: number, dartsLeft: number, straightOut: boolean): Route | null {
  if (remaining <= 0 || dartsLeft === 0 || remaining > dartsLeft * 60) return null;
  const key = `${remaining}|${dartsLeft}|${straightOut}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  let found: Route | null = null;
  for (const dart of DARTS) {
    const left = remaining - dartScore(dart);
    let route: Route | null = null;
    if (left === 0) {
      if (straightOut || isDouble(dart)) route = { darts: [dart], cost: cost(dart, true, straightOut) };
    } else {
      const rest = best(left, dartsLeft - 1, straightOut);
      if (rest) route = { darts: [dart, ...rest.darts], cost: rest.cost + cost(dart, false, straightOut) };
    }
    if (route && (!found || route.cost < found.cost)) found = route;
  }
  cache.set(key, found);
  return found;
}

/** Pilene som tar stillingen til 0 med de pilene som er igjen i runden, eller null når det ikke går. */
export function suggestCheckout(remaining: number, dartsLeft: number, straightOut = false): Dart[] | null {
  const route = best(remaining, dartsLeft, straightOut);
  if (!route) return null;
  // Høyeste pil først, som på vanlige utsjekktabeller. Siste pil må stå, siden den kan være en dobbel.
  const setup = route.darts.slice(0, -1).sort((a, b) => dartScore(b) - dartScore(a));
  return [...setup, route.darts[route.darts.length - 1]];
}
