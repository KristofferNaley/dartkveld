// Serialiserbare typer som deles mellom server og klient.
import type { Dart, MatchSetup } from "@/games/core/types";
import type { Series } from "./series";

export interface MatchPlayerDTO {
  id: string;
  name: string;
  userId: string | null;
}

export interface MatchTeamDTO {
  id: string;
  name: string;
  players: MatchPlayerDTO[];
}

export interface MatchDTO {
  id: string;
  /** Kort kampnummer (#42) */
  number: number;
  /** Gruppa kampen hører til */
  groupId: string;
  /** Kampkode som lar en TV vise kampen på /tv */
  code: string;
  gameType: string;
  /** «abandoned»: avsluttet uten vinner */
  status: "active" | "finished" | "abandoned";
  /** Null når den som opprettet kampen er slettet */
  ownerId: string | null;
  /** Navnet til den som opprettet kampen */
  ownerName: string;
  shareToken: string | null;
  createdAt: string;
  finishedAt: string | null;
  teams: MatchTeamDTO[];
  /** Laget som kaster først (0-basert) */
  startTeam: number;
  /** Stillingen i leg, eller null for en enkeltkamp */
  series: Series | null;
  /** Neste leg eller omkamp, når den er startet */
  next: { id: string; code: string } | null;
  /** Alle kast i rekkefølge. Klienten utleder kampstate med samme spillmodul som serveren. */
  throws: Dart[];
  /** Id-en til siste kast. Angre peker på den, så et nytt forsøk aldri fjerner et annet kast. */
  lastThrowId: number | null;
  /** Endres ved hvert kast, angre og statusendring. Brukes av polling. */
  version: string;
}

/** Versjonen er bare unik innen en kamp. En skjerm som følger gruppa, må også vite hvilken kamp det er. */
export const groupVersion = (m: Pick<MatchDTO, "id" | "version">) => `${m.id}:${m.version}`;

export function setupFromMatch(m: Pick<MatchDTO, "teams" | "startTeam">): MatchSetup {
  return {
    startTeam: m.startTeam,
    teams: m.teams.map((t) => ({ id: t.id, name: t.name, players: t.players.map((p) => ({ id: p.id, name: p.name })) })),
  };
}

export function playerName(m: Pick<MatchDTO, "teams">, playerId: string): string {
  for (const t of m.teams) for (const p of t.players) if (p.id === playerId) return p.name;
  return "Ukjent";
}

/** Navnet på laget på tavla. Har laget bare én spiller, er det spillerens navn. */
export function teamTitle(team: Pick<MatchTeamDTO, "name" | "players">): string {
  return team.players.length === 1 ? team.players[0].name : team.name;
}

/** Deltakerne på et lag som tekst, f.eks. «Ola & Kari». Brukes i setninger og lister. */
export function teamPlayers(team: Pick<MatchTeamDTO, "players">): string {
  return team.players.map((p) => p.name).join(" & ");
}
