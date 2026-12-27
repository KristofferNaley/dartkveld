import "server-only";
import { and, asc, eq, inArray, isNotNull } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { dartThrow, groupMember, match, player, team, user } from "@/db/schema";
import type { Dart } from "@/games/core/types";
import { getGame, type GameType } from "@/games";
import type { StatDart, StatMatch, StatUser } from "./compute";
import type { X01StatMatch } from "./x01";

function loadUsers(groupId: string | null): Promise<StatUser[]> {
  if (!groupId) return db.select({ id: user.id, name: user.name }).from(user).orderBy(asc(user.name));
  return db
    .select({ id: user.id, name: user.name })
    .from(groupMember)
    .innerJoin(user, eq(user.id, groupMember.userId))
    .where(eq(groupMember.groupId, groupId))
    .orderBy(asc(user.name));
}

/**
 * Henter alle kast fra registrerte brukere for ett spill, i én gruppe (groupId) eller i alle
 * (groupId = null). For en vennegjeng er dette noen titusen rader i året, så alt regnes ut
 * i minnet per forespørsel. Med groupId er det bare gruppas medlemmer som er med i listen.
 */
export const loadStatsData = cache(async (gameType: string, groupId: string | null) => {
  const inGroup = groupId ? eq(match.groupId, groupId) : undefined;
  const [users, dartRows, matchRows] = await Promise.all([
    loadUsers(groupId),
    db
      .select({
        matchId: dartThrow.matchId,
        userId: player.userId,
        round: dartThrow.round,
        dartIndex: dartThrow.dartIndex,
        field: dartThrow.field,
        multiplier: dartThrow.multiplier,
        ring: dartThrow.ring,
        numberMarks: dartThrow.numberMarks,
        createdAt: dartThrow.createdAt,
      })
      .from(dartThrow)
      .innerJoin(player, eq(player.id, dartThrow.playerId))
      .innerJoin(match, eq(match.id, dartThrow.matchId))
      .where(and(eq(match.gameType, gameType), isNotNull(player.userId), inGroup)),
    db
      .select({
        id: match.id,
        status: match.status,
        createdAt: match.createdAt,
        winnerTeamId: match.winnerTeamId,
        userId: player.userId,
        teamId: player.teamId,
      })
      .from(match)
      .innerJoin(player, eq(player.matchId, match.id))
      .where(and(eq(match.gameType, gameType), isNotNull(player.userId), inGroup)),
  ]);

  const matches = new Map<string, StatMatch>();
  for (const r of matchRows) {
    let m = matches.get(r.id);
    if (!m) {
      m = { id: r.id, finished: r.status === "finished", createdAt: r.createdAt, winnerTeamId: r.winnerTeamId, players: [] };
      matches.set(r.id, m);
    }
    m.players.push({ userId: r.userId!, teamId: r.teamId });
  }

  return {
    users,
    darts: dartRows.map((d) => ({ ...d, userId: d.userId! })) as StatDart[],
    matches: [...matches.values()],
  };
});

/** Kampene i 501 eller 301 med alle kast, også gjestenes: poengene og bust avhenger av hele rekkefølgen. */
export const loadX01Data = cache(async (start: "501" | "301", groupId: string | null) => {
  const types: GameType[] = start === "501" ? ["x01-501", "x01-501-rett"] : ["x01-301", "x01-301-rett"];
  const [users, rows] = await Promise.all([
    loadUsers(groupId),
    db.query.match.findMany({
      where: and(inArray(match.gameType, types), groupId ? eq(match.groupId, groupId) : undefined),
      orderBy: [asc(match.createdAt)],
      with: {
        teams: { orderBy: [asc(team.position)], with: { players: { orderBy: [asc(player.position)] } } },
        throws: { orderBy: [asc(dartThrow.seq)], columns: { field: true, multiplier: true } },
      },
    }),
  ]);
  const matches: X01StatMatch[] = rows.map((r) => {
    const players = r.teams.flatMap((t) => t.players.flatMap((p) => (p.userId ? [{ id: p.id, userId: p.userId, teamId: t.id }] : [])));
    return {
      id: r.id,
      finished: r.status === "finished",
      createdAt: r.createdAt,
      winnerTeamId: r.winnerTeamId,
      players,
      game: getGame(r.gameType),
      setup: {
        startTeam: r.startTeam,
        teams: r.teams.map((t) => ({ id: t.id, name: t.name, players: t.players.map((p) => ({ id: p.id, name: p.nameSnapshot })) })),
      },
      throws: r.throws.map((t) => ({ field: t.field, multiplier: t.multiplier as Dart["multiplier"] })),
      userOf: new Map(players.map((p) => [p.id, p.userId])),
    };
  });
  return { users, matches };
});
