import { notFound, redirect } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { GamePills, parseStatGame, PlayerStatsView, STAT_GAMES, statHref, StatsTabs } from "@/components/stats/StatsViews";
import { X01StatsView } from "@/components/stats/X01StatsView";
import { mickeyMouse } from "@/games/mickey-mouse/rules";
import { listGroupMembers, requireGroup } from "@/lib/groups";
import { requireUser } from "@/lib/session";
import { headToHead, playerStats } from "@/lib/stats/compute";
import { loadStatsData, loadX01Data } from "@/lib/stats/queries";
import { x01PlayerStats, x01Visits } from "@/lib/stats/x01";

export const metadata = { title: "Statistikk" };

export default async function PlayerStatsPage({ params, searchParams }: PageProps<"/statistikk/spiller/[id]">) {
  const { id } = await params;
  const me = await requireUser(`/statistikk/spiller/${id}`);
  const game = parseStatGame((await searchParams).spill);
  if (id === me.id) redirect(statHref("/statistikk", game));
  const group = await requireGroup(me.id);
  const person = (await listGroupMembers(group.id)).find((u) => u.id === id);
  if (!person) notFound();
  return (
    <div>
      <PageTitle sub={`${group.name} · ${STAT_GAMES[game]}`}>{person.name}</PageTitle>
      <StatsTabs active="spiller" game={game} />
      <GamePills path={`/statistikk/spiller/${person.id}`} game={game} />
      {game === "mickey" ? <Mickey userId={person.id} groupId={group.id} /> : <X01 userId={person.id} groupId={group.id} game={game} />}
    </div>
  );
}

async function Mickey({ userId, groupId }: { userId: string; groupId: string }) {
  const data = await loadStatsData(mickeyMouse.type, groupId);
  return <PlayerStatsView stats={playerStats(userId, data.darts, data.matches, mickeyMouse.targets)} h2h={headToHead(userId, data.users, data.matches)} />;
}

async function X01({ userId, groupId, game }: { userId: string; groupId: string; game: "501" | "301" }) {
  const data = await loadX01Data(game, groupId);
  return <X01StatsView stats={x01PlayerStats(userId, x01Visits(data.matches), data.matches)} h2h={headToHead(userId, data.users, data.matches)} game={game} />;
}
