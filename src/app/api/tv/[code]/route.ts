import { NextResponse } from "next/server";
import { normalizeGroupCode, normalizeMatchCode } from "@/lib/codes";
import { findGroupByTvCode } from "@/lib/groups";
import { groupVersion } from "@/lib/match-types";
import { getLatestMatch, getMatchByCode } from "@/lib/matches";

const headers = { "Cache-Control": "no-store" };
const notFound = () => NextResponse.json({ error: "Fant ikke koden" }, { status: 404, headers });

// Åpent polling-endepunkt for TV: koden er nøkkelen, og svaret er skrivebeskyttet.
// En kampkode gir den kampen, gruppas TV-kode gir den nyeste kampen i gruppa (eller ingen ennå).
// Delingslenken (shareToken) sendes aldri ut her.
export async function GET(req: Request, ctx: RouteContext<"/api/tv/[code]">) {
  const { code } = await ctx.params;
  const groupCode = normalizeGroupCode(code);
  const matchCode = normalizeMatchCode(code);
  const group = groupCode ? await findGroupByTvCode(groupCode) : null;
  const m = group ? await getLatestMatch(group.id) : matchCode ? await getMatchByCode(matchCode) : null;
  if (!m) return group ? NextResponse.json({ changed: false }, { headers }) : notFound();
  const since = new URL(req.url).searchParams.get("v");
  if (since === (group ? groupVersion(m) : m.version)) return NextResponse.json({ changed: false }, { headers });
  return NextResponse.json({ changed: true, match: { ...m, shareToken: null } }, { headers });
}
