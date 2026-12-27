// Morsomme meldinger etter hver runde. Ren logikk uten React, så den kan testes.
import type { BaseGameState, LoggedDart } from "@/games/core/types";

export type Tone = "roast" | "wasted" | "meh" | "single" | "good" | "great" | "bust" | "win";

type Scoring = "marks" | "points";

export interface Announcement {
  /** seq for siste pil i runden; unik nøkkel */
  seq: number;
  teamIndex: number;
  tone: Tone;
  emoji: string;
  text: string;
}

const MESSAGES: Record<Tone, string[]> = {
  roast: [
    "Tre bom! {spiller} sikter visst på tapetet.",
    "{spiller} treffer ikke låvedøra engang.",
    "Skiva henger der borte, {spiller}.",
    "Nydelige kast … for veggen.",
    "Var det vinden, {spiller}?",
    "{spiller} spiller visst et helt annet spill.",
    "Null treff. Ta en slurk og prøv igjen.",
    "Brillene, {spiller}! Hvor er brillene?",
    "Pilene ville visst ikke i dag.",
    "{spiller} gir motstanderne en gratis runde.",
  ],
  wasted: [
    "Treff, men på feil felt. Det teller ikke, {spiller}.",
    "{spiller} treffer lukkede felt med imponerende presisjon.",
    "Flott sikte, feil mål.",
  ],
  meh: [
    "Ett treff. Det er en start, {spiller}.",
    "{spiller} lever! Men bare så vidt.",
    "Bedre enn ingenting.",
    "En av tre. Statistikken er ikke på din side.",
    "Sakte, men sikkert, {spiller}.",
  ],
  single: [
    "Én pil, men den satt! Pent, {spiller}.",
    "{spiller} går for kvalitet foran kvantitet.",
    "To i veggen, men den ene var fin, {spiller}.",
  ],
  good: [
    "Pent, {spiller}!",
    "To treff! Nå begynner det å ligne noe.",
    "{spiller} har varmet opp.",
    "Solid runde!",
    "Der satt de, {spiller}!",
  ],
  great: [
    "Tre av tre! {spiller} er i fyr og flamme!",
    "Perfekt runde, {spiller}!",
    "Maskin! {spiller} bommer ikke.",
    "Proffnivå, {spiller}!",
    "Hvem slapp {spiller} løs?",
  ],
  bust: [], // finnes bare i poengspill
  win: ["{lag} har lukket alt og vinner!", "Kampen er over: {lag} vinner!", "Gratulerer, {lag}!"],
};

/** 501/301 måles i poeng per runde. {poeng} er rundens sum. */
const POINT_MESSAGES: Record<Tone, string[]> = {
  roast: [
    "Null poeng! {spiller} sikter visst på tapetet.",
    "{spiller} treffer ikke låvedøra engang.",
    "Skiva henger der borte, {spiller}.",
    "Tavleføreren takker for en lett runde, {spiller}.",
  ],
  wasted: [], // finnes bare i treffspill
  meh: ["{poeng} poeng. Det er en start, {spiller}.", "{poeng}. Bedre enn ingenting.", "Sakte, men sikkert, {spiller}: {poeng}."],
  single: [], // finnes bare i treffspill
  good: ["{poeng} poeng. Pent, {spiller}!", "Solid runde: {poeng}.", "{spiller} har varmet opp med {poeng}."],
  great: ["{poeng}! {spiller} er i fyr og flamme!", "Maskin! {spiller} tar {poeng}.", "Proffnivå, {spiller}: {poeng}!"],
  bust: ["Bust! {spiller} må prøve igjen.", "Bust! Runden til {spiller} strykes.", "For grådig, {spiller}. Bust!"],
  win: ["{spiller} sjekker ut! {lag} vinner!", "Kampen er over: {lag} vinner!", "Gratulerer, {lag}!"],
};

const EMOJI: Record<Tone, string> = { roast: "🙈", wasted: "🤷", meh: "😐", single: "🎯", good: "👍", great: "🔥", bust: "💥", win: "🏆" };

export function toneForTurn(darts: LoggedDart[], won: boolean, scoring: Scoring = "marks"): Tone {
  if (won) return "win";
  if (scoring === "points") {
    if (darts.some((d) => d.bust)) return "bust";
    const points = darts.reduce((n, d) => n + d.points, 0);
    if (points >= 100) return "great";
    if (points >= 40) return "good";
    return points > 0 ? "meh" : "roast";
  }
  // Meldingene handler om hvor mange piler som traff, ikke hvor mye hver pil var verdt
  const hits = darts.filter((d) => d.marks > 0);
  if (hits.length >= 3) return "great";
  if (hits.length === 2) return "good";
  if (hits.length === 1) return hits[0].marks > 1 ? "single" : "meh";
  return darts.some((d) => d.field !== 0) ? "wasted" : "roast";
}

/** Velg melding deterministisk ut fra seq, så alle skjermer viser den samme. */
export function pickMessage(
  tone: Tone,
  seq: number,
  names: { spiller: string; lag: string },
  scoring: Scoring = "marks",
  points = 0,
): string {
  const list = (scoring === "points" ? POINT_MESSAGES : MESSAGES)[tone];
  const template = list[(seq * 7 + 3) % list.length];
  return template.replaceAll("{spiller}", names.spiller).replaceAll("{lag}", names.lag).replaceAll("{poeng}", String(points));
}

/**
 * Siste runde som ble fullført med en pil med seq >= fromSeq, eller null.
 * En runde er fullført når laget har kastet alle pilene, ved bust, eller når kampen er vunnet.
 */
export function announcementSince(
  state: BaseGameState,
  fromSeq: number,
  dartsPerTurn: number,
  names: (teamIndex: number, playerId: string) => { spiller: string; lag: string },
  scoring: Scoring = "marks",
): Announcement | null {
  for (let i = state.log.length - 1; i >= fromSeq && i >= 0; i--) {
    const last = state.log[i];
    const isLastDart = i === state.log.length - 1;
    const won = isLastDart && state.finished;
    if (last.dartIndex !== dartsPerTurn - 1 && !last.bust && !won) continue;
    const darts = state.log.filter((d) => d.round === last.round && d.teamIndex === last.teamIndex);
    const tone = toneForTurn(darts, won, scoring);
    const points = darts.reduce((n, d) => n + d.points, 0);
    return {
      seq: last.seq,
      teamIndex: last.teamIndex,
      tone,
      emoji: EMOJI[tone],
      text: pickMessage(tone, last.seq, names(last.teamIndex, last.playerId), scoring, points),
    };
  }
  return null;
}
