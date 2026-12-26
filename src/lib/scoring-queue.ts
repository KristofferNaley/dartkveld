// Køen av kast og angringer på telefonen. Ren logikk uten React, delt med serveren, så den kan testes.
import type { Dart } from "@/games/core/types";

interface OpBase {
  /** Antall kast i kampen da endringen ble ført. Ligger fast, så et nytt forsøk gjelder samme pil. */
  seq: number;
  /** Endringen kan allerede være lagret, fordi et tidligere forsøk aldri fikk svar. */
  retry?: boolean;
}

export type Op = OpBase & ({ kind: "darts"; darts: Dart[] } | { kind: "undo"; /** Kastet som skal bort. Settes ved første sending. */ throwId?: number });

function sameDart(a: Dart, b: Dart): boolean {
  return a.field === b.field && a.multiplier === b.multiplier && !!a.ring === !!b.ring && (a.numberMarks ?? null) === (b.numberMarks ?? null);
}

/** Står akkurat disse pilene allerede på plassene fra og med seq? */
export function alreadySaved(throws: readonly Dart[], seq: number, darts: readonly Dart[]): boolean {
  const saved = throws.slice(seq, seq + darts.length);
  return saved.length === darts.length && saved.every((d, i) => sameDart(d, darts[i]));
}

/**
 * Legg køen oppå kastene serveren har bekreftet. Det som allerede er lagret hoppes over.
 * Stemmer ikke plassene, stopper vi der: serveren avgjør konflikten når endringen sendes.
 */
export function applyOps(throws: readonly Dart[], ops: readonly Op[]): Dart[] {
  const out = [...throws];
  for (const op of ops) {
    if (op.kind === "darts") {
      if (out.length === op.seq) out.push(...op.darts);
      else if (!alreadySaved(out, op.seq, op.darts)) break;
    } else if (out.length === op.seq) out.pop();
    else if (out.length !== op.seq - 1) break;
  }
  return out;
}

export function countDarts(ops: readonly Op[]): number {
  return ops.reduce((n, op) => n + (op.kind === "darts" ? op.darts.length : 0), 0);
}

const isDart = (d: unknown): d is Dart => typeof d === "object" && d !== null && "field" in d && "multiplier" in d;

/** Les en lagret kø. Alt i den kan være sendt før siden ble lastet på nytt, så det merkes som nytt forsøk. */
export function parseQueue(raw: string | null): Op[] {
  if (!raw) return [];
  try {
    const ops = JSON.parse(raw) as Op[];
    const valid =
      Array.isArray(ops) &&
      ops.every((op) => Number.isInteger(op?.seq) && (op.kind === "undo" || (op.kind === "darts" && Array.isArray(op.darts) && op.darts.every(isDart))));
    return valid ? ops.map((op) => ({ ...op, retry: true })) : [];
  } catch {
    return [];
  }
}
