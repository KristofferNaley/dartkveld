import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { dartThrow, groupMember, match, player, team, user } from "@/db/schema";
import { replay } from "@/games/core/engine";
import { GameRuleError, type Dart } from "@/games/core/types";
import { GAMES, getGame, isGameType } from "@/games";
import { newMatchCode } from "./codes";
import { alreadySaved } from "./scoring-queue";
import { nextStarter, seriesWinner, type Series } from "./series";
import { setupFromMatch, type MatchDTO } from "./match-types";
import type { NewMatchInput } from "./validation";

export class MatchError extends Error {
  constructor(
    public status: number,
    message: string,
    public match?: MatchDTO,
  ) {
    super(message);
  }
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = typeof db | Tx;

const next = alias(match, "next_match");

const DELETED_OWNER = "slettet bruker";

export function teamNameFor(index: number): string {
  return `Lag ${index + 1}`;
}

export function newShareToken(): string {
  return randomBytes(18).toString("base64url");
}

/** Vunne leg per lag til og med dette leget. Null for en enkeltkamp. */
async function fetchSeries(ex: Executor, row: typeof match.$inferSelect, teams: number): Promise<Series | null> {
  if (row.legsToWin <= 1 || !row.seriesId) return null;
  const rows = await ex
    .select({ position: team.position, wins: sql<number>`count(*)::int` })
    .from(match)
    .innerJoin(team, eq(team.id, match.winnerTeamId))
    .where(and(eq(match.seriesId, row.seriesId), eq(match.status, "finished"), lte(match.leg, row.leg)))
    .groupBy(team.position);
  const wins = Array.from({ length: teams }, (_, i) => rows.find((r) => r.position === i)?.wins ?? 0);
  return { legsToWin: row.legsToWin, leg: row.leg, wins };
}

async function fetchMatch(ex: Executor, where: ReturnType<typeof eq>): Promise<MatchDTO | null> {
  const row = await ex.query.match.findFirst({
    where,
    with: {
      owner: { columns: { name: true } },
      teams: {
        orderBy: [asc(team.position)],
        with: { players: { orderBy: [asc(player.position)], with: { user: { columns: { name: true } } } } },
      },
      throws: { orderBy: [asc(dartThrow.seq)], columns: { id: true, field: true, multiplier: true, ring: true, numberMarks: true } },
    },
  });
  if (!row) return null;
  const last = row.throws.at(-1);
  const series = await fetchSeries(ex, row, row.teams.length);
  const [next] = await ex.select({ id: match.id, code: match.code }).from(match).where(eq(match.previousMatchId, row.id));
  return {
    id: row.id,
    number: row.number,
    groupId: row.groupId,
    code: row.code,
    gameType: row.gameType,
    status: row.status,
    ownerId: row.ownerId,
    ownerName: row.owner?.name ?? DELETED_OWNER,
    shareToken: row.shareToken,
    createdAt: row.createdAt.toISOString(),
    finishedAt: row.finishedAt?.toISOString() ?? null,
    teams: row.teams.map((t) => ({
      id: t.id,
      name: t.name,
      players: t.players.map((p) => ({ id: p.id, userId: p.userId, name: p.user?.name ?? p.guestName ?? p.nameSnapshot })),
    })),
    startTeam: row.startTeam,
    series,
    next: next ?? null,
    throws: row.throws.map((t) => ({
      field: t.field,
      multiplier: t.multiplier as Dart["multiplier"],
      ...(t.ring ? { ring: true, ...(t.numberMarks ? { numberMarks: t.numberMarks } : {}) } : {}),
    })),
    lastThrowId: last?.id ?? null,
    version: `${row.throws.length}.${last?.id ?? 0}.${row.status}.${row.shareToken ? 1 : 0}.${next?.id ?? 0}`,
  };
}

export function getMatch(id: string, ex: Executor = db) {
  return fetchMatch(ex, eq(match.id, id));
}

export function getMatchByShareToken(token: string) {
  return fetchMatch(db, eq(match.shareToken, token));
}

export function getMatchByCode(code: string) {
  return fetchMatch(db, eq(match.code, code));
}

/** Den nyeste kampen i en gruppe. TV-en med gruppas faste kode viser den. */
export async function getLatestMatch(groupId: string) {
  const [row] = await db
    .select({ id: match.id })
    .from(match)
    .where(and(eq(match.groupId, groupId), inArray(match.gameType, Object.keys(GAMES))))
    .orderBy(desc(match.createdAt), desc(match.number))
    .limit(1);
  return row ? getMatch(row.id) : null;
}

/** Lagene fra den siste kampen brukeren var med på i gruppa, til «samme lag som sist». */
export async function lastTeams(groupId: string, userId: string): Promise<{ userId: string | null; name: string }[][] | null> {
  const [row] = await db
    .select({ id: match.id })
    .from(match)
    .innerJoin(player, eq(player.matchId, match.id))
    .where(and(eq(match.groupId, groupId), eq(player.userId, userId)))
    .orderBy(desc(match.createdAt), desc(match.number))
    .limit(1);
  const m = row ? await getMatch(row.id) : null;
  return m?.teams.map((t) => t.players.map(({ userId, name }) => ({ userId, name }))) ?? null;
}

export function isParticipant(m: MatchDTO, userId: string): boolean {
  return m.teams.some((t) => t.players.some((p) => p.userId === userId));
}

export function canScore(m: MatchDTO, userId: string): boolean {
  return m.ownerId === userId || isParticipant(m, userId);
}

export function matchState(m: MatchDTO) {
  return replay(getGame(m.gameType), setupFromMatch(m), m.throws);
}

/**
 * Lås kampen, sjekk tilgang og versjon, og kjør endringen i én transaksjon.
 * `isDone` svarer på om endringen alt er lagret (nytt forsøk etter nettbrudd). Da gjøres ingenting.
 */
async function mutate(
  matchId: string,
  userId: string,
  expectedSeq: number,
  fn: (tx: Tx, m: MatchDTO) => Promise<void>,
  isDone?: (tx: Tx, m: MatchDTO) => boolean | Promise<boolean>,
): Promise<MatchDTO> {
  return db.transaction(async (tx) => {
    const locked = await tx.select({ id: match.id }).from(match).where(eq(match.id, matchId)).for("update");
    if (locked.length === 0) throw new MatchError(404, "Fant ikke kampen");
    const m = (await getMatch(matchId, tx))!;
    if (!canScore(m, userId)) throw new MatchError(403, "Bare deltakere og eier kan føre poeng");
    if (await isDone?.(tx, m)) return m;
    if (m.throws.length !== expectedSeq) {
      throw new MatchError(409, "Kampen ble oppdatert fra en annen enhet. Sjekk tavla og prøv igjen.", m);
    }
    await fn(tx, m);
    return (await getMatch(matchId, tx))!;
  });
}

export async function registerDarts(matchId: string, userId: string, expectedSeq: number, darts: Dart[], retry = false) {
  const register = async (tx: Tx, m: MatchDTO) => {
    if (m.status !== "active") throw new MatchError(400, m.status === "abandoned" ? "Kampen er avbrutt. Gjenåpne den for å føre videre." : "Kampen er ferdig");
    const game = getGame(m.gameType);
    let state = matchState(m);
    const rows: (typeof dartThrow.$inferInsert)[] = [];
    for (const dart of darts) {
      if (state.finished) break; // resten av pilene etter vinnerkastet ignoreres
      const turn = state.turn;
      try {
        state = game.apply(state, dart);
      } catch (err) {
        if (err instanceof GameRuleError) throw new MatchError(400, err.message);
        throw err;
      }
      rows.push({
        matchId,
        playerId: turn.playerId,
        seq: state.log.length - 1,
        round: turn.round,
        dartIndex: turn.dartIndex,
        field: dart.field,
        multiplier: dart.multiplier,
        ring: dart.ring === true,
        numberMarks: dart.ring && dart.numberMarks ? dart.numberMarks : null,
      });
      // Runden er over (tre piler eller bust). Eventuelle flere piler i samme kall skal ikke gå til neste lag.
      if (state.turn.dartIndex === 0) break;
    }
    if (rows.length) await tx.insert(dartThrow).values(rows);
    if (state.finished && state.winnerTeamIndex !== null) {
      await tx
        .update(match)
        .set({
          status: "finished",
          finishedAt: new Date(),
          winnerTeamId: m.teams[state.winnerTeamIndex].id,
          shareToken: newShareToken(),
        })
        .where(eq(match.id, matchId));
    }
  };
  return mutate(matchId, userId, expectedSeq, register, (_tx, m) => retry && alreadySaved(m.throws, expectedSeq, darts));
}

export async function undoLastDart(matchId: string, userId: string, expectedSeq: number, throwId?: number, retry = false) {
  const undo = async (tx: Tx, m: MatchDTO) => {
    if (throwId !== undefined && throwId !== m.lastThrowId) {
      throw new MatchError(409, "Kampen ble oppdatert fra en annen enhet. Sjekk tavla og prøv igjen.", m);
    }
    if (m.throws.length === 0) throw new MatchError(400, "Ingen kast å angre");
    if (m.status === "abandoned") throw new MatchError(400, "Kampen er avbrutt. Gjenåpne den for å angre.");
    // Et annet utfall her ville endret stillingen i serien og hvem som starter
    if (m.next) throw new MatchError(400, "Neste kamp er alt startet. Slett den først.");
    await tx.delete(dartThrow).where(and(eq(dartThrow.matchId, matchId), eq(dartThrow.seq, m.throws.length - 1)));
    if (m.status === "finished") {
      // Kampen er ikke lenger avgjort. Delingslenken trekkes tilbake og lages på nytt når kampen avsluttes.
      await tx
        .update(match)
        .set({ status: "active", finishedAt: null, winnerTeamId: null, shareToken: null })
        .where(eq(match.id, matchId));
    }
  };
  return mutate(matchId, userId, expectedSeq, undo, async (tx) => {
    if (!retry || throwId === undefined) return false;
    const rows = await tx.select({ id: dartThrow.id }).from(dartThrow).where(and(eq(dartThrow.matchId, matchId), eq(dartThrow.id, throwId)));
    return rows.length === 0;
  });
}

/** Plassen i en serie. Mangler den, er det første leg eller en enkeltkamp. */
interface Placement {
  startTeam: number;
  previousMatchId: string;
  series?: { id: string; leg: number };
}

export async function createMatch(ownerId: string, groupId: string, input: NewMatchInput): Promise<string> {
  return db.transaction((tx) => insertMatch(tx, ownerId, groupId, input));
}

async function insertMatch(tx: Tx, ownerId: string, groupId: string, input: NewMatchInput, placement?: Placement): Promise<string> {
  const userIds = input.teams.flatMap((t) => t.players.flatMap((p) => (p.kind === "user" ? [p.userId] : [])));
  // Registrerte spillere må være med i gruppa kampen opprettes i
  const users = userIds.length
    ? await tx
        .select({ id: user.id, name: user.name })
        .from(groupMember)
        .innerJoin(user, eq(user.id, groupMember.userId))
        .where(and(eq(groupMember.groupId, groupId), inArray(groupMember.userId, userIds)))
    : [];
  const names = new Map(users.map((u) => [u.id, u.name]));
  for (const id of userIds) if (!names.has(id)) throw new MatchError(400, "Alle spillere må være med i gruppa");

  const values = {
    gameType: input.gameType,
    ownerId,
    groupId,
    startTeam: placement?.startTeam ?? 0,
    previousMatchId: placement?.previousMatchId ?? null,
    legsToWin: input.legsToWin,
    leg: placement?.series?.leg ?? 1,
    seriesId: input.legsToWin > 1 ? (placement?.series?.id ?? randomUUID()) : null,
  };
  // Kampkoden er unik. Kollisjoner er sjeldne (32^5), men prøv på nytt hvis det skjer.
  let m: { id: string } | undefined;
  for (let attempt = 0; !m; attempt++) {
    const rows = await tx
      .insert(match)
      .values({ ...values, code: newMatchCode() })
      .onConflictDoNothing({ target: match.code })
      .returning({ id: match.id });
    m = rows[0];
    if (!m && attempt >= 5) throw new MatchError(500, "Kunne ikke lage kampkode");
  }
  const matchId = m.id;
  for (const [ti, t] of input.teams.entries()) {
    // Lagene heter alltid Lag 1, Lag 2 ... (deltakerne vises ved siden av)
    const [tr] = await tx.insert(team).values({ matchId, name: teamNameFor(ti), position: ti }).returning({ id: team.id });
    await tx.insert(player).values(
      t.players.map((p, pi) => ({
        matchId,
        teamId: tr.id,
        position: pi,
        userId: p.kind === "user" ? p.userId : null,
        guestName: p.kind === "guest" ? p.name : null,
        nameSnapshot: p.kind === "user" ? names.get(p.userId)! : p.name,
      })),
    );
  }
  return matchId;
}

/** Lås kampen og hent den, for endringer som ikke gjelder kast. */
async function lockForPlayer(tx: Tx, matchId: string, userId: string): Promise<MatchDTO> {
  await tx.select({ id: match.id }).from(match).where(eq(match.id, matchId)).for("update");
  const m = await getMatch(matchId, tx);
  if (!m) throw new MatchError(404, "Fant ikke kampen");
  if (!canScore(m, userId)) throw new MatchError(403, "Bare deltakere og eier kan gjøre dette");
  return m;
}

/**
 * Starter neste leg i serien, eller en omkamp når kampen eller serien er avgjort. Lagene er de samme,
 * og neste lag begynner. Er den alt startet fra en annen telefon, returneres den som finnes.
 */
export async function startNextMatch(matchId: string, userId: string): Promise<string> {
  return db.transaction(async (tx) => {
    const m = await lockForPlayer(tx, matchId, userId);
    if (m.next) return m.next.id;
    if (m.status !== "finished") throw new MatchError(400, "Kampen er ikke ferdig");
    if (!isGameType(m.gameType)) throw new MatchError(400, "Spillet finnes ikke lenger");
    const [row] = await tx.select({ seriesId: match.seriesId }).from(match).where(eq(match.id, matchId));
    const continues = m.series !== null && row.seriesId !== null && seriesWinner(m.series) === null;
    const teams = m.teams.map((t) => ({
      players: t.players.map((p) => (p.userId ? { kind: "user" as const, userId: p.userId } : { kind: "guest" as const, name: p.name })),
    }));
    const legsToWin = (m.series?.legsToWin ?? 1) as NewMatchInput["legsToWin"];
    return insertMatch(tx, userId, m.groupId, { gameType: m.gameType, legsToWin, teams }, {
      startTeam: nextStarter(m.startTeam, m.teams.length),
      previousMatchId: matchId,
      series: continues ? { id: row.seriesId!, leg: m.series!.leg + 1 } : undefined,
    });
  });
}

/** Avslutter en pågående kamp uten vinner, eller åpner den igjen. Kastene beholdes. */
export async function setAbandoned(matchId: string, userId: string, abandoned: boolean) {
  await db.transaction(async (tx) => {
    const m = await lockForPlayer(tx, matchId, userId);
    if (m.status !== (abandoned ? "active" : "abandoned")) throw new MatchError(400, "Kampen ble endret fra en annen enhet");
    await tx
      .update(match)
      .set(abandoned ? { status: "abandoned", finishedAt: new Date() } : { status: "active", finishedAt: null })
      .where(eq(match.id, matchId));
  });
}

/** Eieren styrer kampen. Er eieren slettet, tar gruppeadmin over. */
function managedBy(userId: string) {
  return or(
    eq(match.ownerId, userId),
    and(
      isNull(match.ownerId),
      inArray(
        match.groupId,
        db.select({ id: groupMember.groupId }).from(groupMember).where(and(eq(groupMember.userId, userId), eq(groupMember.role, "admin"))),
      ),
    ),
  );
}

export async function deleteMatch(matchId: string, userId: string) {
  // Et slettet leg midt i serien ville endret stillingen i legene etter
  const [later] = await db
    .select({ id: next.id })
    .from(match)
    .innerJoin(next, and(eq(next.previousMatchId, match.id), eq(next.seriesId, match.seriesId)))
    .where(eq(match.id, matchId));
  if (later) throw new MatchError(400, "Serien har gått videre. Slett det siste leget først.");
  const res = await db.delete(match).where(and(eq(match.id, matchId), managedBy(userId))).returning({ id: match.id });
  if (res.length === 0) throw new MatchError(403, "Bare eieren kan slette kampen");
}

export async function setSharing(matchId: string, userId: string, enabled: boolean) {
  const res = await db
    .update(match)
    .set({ shareToken: enabled ? newShareToken() : null })
    .where(and(eq(match.id, matchId), managedBy(userId), eq(match.status, "finished")))
    .returning({ token: match.shareToken });
  if (res.length === 0) throw new MatchError(403, "Bare eieren kan endre deling av en ferdig kamp");
  return res[0].token;
}

/** Alle kampene i en gruppe, nyeste først. «mine» og «isOwner» gjelder innlogget bruker. */
export async function listMatchesForGroup(groupId: string, userId: string, limit = 50) {
  const rows = await db.query.match.findMany({
    where: eq(match.groupId, groupId),
    orderBy: [desc(match.createdAt)],
    limit,
    with: {
      owner: { columns: { name: true } },
      teams: {
        orderBy: [asc(team.position)],
        with: { players: { orderBy: [asc(player.position)], with: { user: { columns: { name: true } } } } },
      },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    number: r.number,
    ownerName: r.owner?.name ?? DELETED_OWNER,
    gameType: r.gameType,
    leg: r.leg,
    legsToWin: r.legsToWin,
    status: r.status,
    createdAt: r.createdAt,
    finishedAt: r.finishedAt,
    winnerTeamId: r.winnerTeamId,
    isOwner: r.ownerId === userId,
    teams: r.teams.map((t) => ({
      id: t.id,
      name: t.name,
      mine: t.players.some((p) => p.userId === userId),
      players: t.players.map((p) => p.user?.name ?? p.guestName ?? p.nameSnapshot),
    })),
  }));
}

/** Seire og kamper for en bruker, i én gruppe eller (groupId = null) i alle. */
export async function statsForUser(userId: string, groupId: string | null) {
  const [row] = await db
    .select({
      played: sql<number>`count(distinct ${match.id})::int`,
      won: sql<number>`count(distinct ${match.id}) filter (where ${match.winnerTeamId} = ${player.teamId})::int`,
    })
    .from(player)
    .innerJoin(match, eq(match.id, player.matchId))
    .where(and(eq(player.userId, userId), eq(match.status, "finished"), groupId ? eq(match.groupId, groupId) : undefined));
  const played = row?.played ?? 0;
  const won = row?.won ?? 0;
  return { played, won, winRate: played ? won / played : 0 };
}
