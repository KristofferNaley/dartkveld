import { notFound } from "next/navigation";
import { z } from "zod";
import { isGameType } from "@/games";
import { isMember } from "@/lib/groups";
import { getMatch } from "@/lib/matches";
import { requireUser } from "@/lib/session";
import { TvScreen } from "./TvScreen";

export const metadata = { title: "Visningsmodus" };

export default async function TvPage({ params }: PageProps<"/kamp/[id]/vis">) {
  const { id } = await params;
  const user = await requireUser(`/kamp/${id}/vis`);
  if (!z.uuid().safeParse(id).success) notFound();
  const match = await getMatch(id);
  if (!match || !isGameType(match.gameType) || !(await isMember(match.groupId, user.id))) notFound();
  return <TvScreen key={match.id} initial={match} />;
}
