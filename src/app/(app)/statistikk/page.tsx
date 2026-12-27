import { PageTitle } from "@/components/ui";
import { GamePills, parseStatGame, Pill, PlayerStatsView, STAT_GAMES, statHref, StatsTabs } from "@/components/stats/StatsViews";
import { X01StatsView } from "@/components/stats/X01StatsView";
import { mickeyMouse } from "@/games/mickey-mouse/rules";
import { requireGroup } from "@/lib/groups";
import { requireUser } from "@/lib/session";
import { headToHead, playerStats } from "@/lib/stats/compute";
import { loadStatsData, loadX01Data } from "@/lib/stats/queries";
import { x01PlayerStats, x01Visits } from "@/lib/stats/x01";

export const metadata = { title: "Statistikk" };

export default async function MyStatsPage({ searchParams }: PageProps<"/statistikk">) {
  const me = await requireUser("/statistikk");
  const group = await requireGroup(me.id);
  const sp = await searchParams;
  // Egen statistikk kan vises for bare den aktive gruppa eller for alle gruppene dine
  const all = sp.gruppe === "alle";
  const game = parseStatGame(sp.spill);
  const groupId = all ? null : group.id;
  return (
    <div>
      <PageTitle sub={`${STAT_GAMES[game]} · bare kast fra innloggede spillere`}>Statistikk</PageTitle>
      <StatsTabs active="meg" game={game} />
      <GamePills path="/statistikk" game={game} params={{ gruppe: all ? "alle" : undefined }} />
      <div className="mb-4 flex flex-wrap gap-2" aria-label="Utvalg">
        <Pill href={statHref("/statistikk", game)} active={!all}>{group.name}</Pill>
        <Pill href={statHref("/statistikk", game, { gruppe: "alle" })} active={all}>Alle gruppene mine</Pill>
      </div>
      {game === "mickey" ? <MyMickey userId={me.id} groupId={groupId} /> : <MyX01 userId={me.id} groupId={groupId} game={game} />}
    </div>
  );
}

async function MyMickey({ userId, groupId }: { userId: string; groupId: string | null }) {
  const data = await loadStatsData(mickeyMouse.type, groupId);
  return <PlayerStatsView stats={playerStats(userId, data.darts, data.matches, mickeyMouse.targets)} h2h={headToHead(userId, data.users, data.matches)} />;
}

async function MyX01({ userId, groupId, game }: { userId: string; groupId: string | null; game: "501" | "301" }) {
  const data = await loadX01Data(game, groupId);
  return <X01StatsView stats={x01PlayerStats(userId, x01Visits(data.matches), data.matches)} h2h={headToHead(userId, data.users, data.matches)} game={game} />;
}
