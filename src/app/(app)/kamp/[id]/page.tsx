import { notFound } from "next/navigation";
import { z } from "zod";
import { isGameType } from "@/games";
import { getTvCode, memberRole } from "@/lib/groups";
import { canScore, getMatch } from "@/lib/matches";
import { requireUser } from "@/lib/session";
import { appUrl } from "@/lib/url";
import { MatchScreen } from "./MatchScreen";

export const metadata = { title: "Kamp" };

export default async function MatchPage({ params }: PageProps<"/kamp/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/kamp/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const match = await getMatch(id);
  const role = match && (await memberRole(match.groupId, user.id));
  if (!match || !role) notFound();
  if (!isGameType(match.gameType)) {
    return (
      <div className="mx-auto max-w-md py-10 text-center">
        <h1 className="text-2xl font-bold">Kamp #{match.number}</h1>
        <p className="mt-2 text-muted">Denne kampen er spilt med et spill som ikke finnes i appen lenger, så tavla kan ikke vises.</p>
      </div>
    );
  }
  return (
    <MatchScreen
      key={match.id} initial={match}
      canScore={canScore(match, user.id)} isOwner={match.ownerId === user.id || (match.ownerId === null && role === "admin")}
      appUrl={appUrl()} tvCode={(await getTvCode(match.groupId)) ?? match.code}
    />
  );
}
