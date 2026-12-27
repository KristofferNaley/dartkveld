import { redirect } from "next/navigation";
import { isGameType } from "@/games";
import { normalizeGroupCode, normalizeMatchCode } from "@/lib/codes";
import { findGroupByTvCode } from "@/lib/groups";
import { getLatestMatch, getMatchByCode } from "@/lib/matches";
import { GroupTvScreen, TvScreen } from "../../kamp/[id]/vis/TvScreen";

export const metadata = { title: "Visningsmodus", robots: { index: false } };

// Åpen for alle med koden: skrivebeskyttet, ingen innlogging
export default async function TvByCodePage({ params }: PageProps<"/tv/[code]">) {
  const { code } = await params;
  const groupCode = normalizeGroupCode(code);
  const group = groupCode ? await findGroupByTvCode(groupCode) : null;
  if (groupCode && group) {
    const latest = await getLatestMatch(group.id);
    // Delingslenken hører ikke hjemme hos en anonym seer
    return <GroupTvScreen key={groupCode} initial={latest && { ...latest, shareToken: null }} code={groupCode} groupName={group.name} />;
  }
  const matchCode = normalizeMatchCode(code);
  const match = matchCode ? await getMatchByCode(matchCode) : null;
  if (!match || !isGameType(match.gameType)) redirect("/tv?feil=kode");
  return <TvScreen key={match.id} initial={{ ...match, shareToken: null }} readOnly />;
}
