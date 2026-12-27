"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { deleteMatch, MatchError, setAbandoned, setSharing, startNextMatch } from "@/lib/matches";
import { requireUser } from "@/lib/session";

const id = z.uuid();

export async function setSharingAction(matchId: string, enabled: boolean): Promise<{ token?: string | null; error?: string }> {
  const user = await requireUser();
  if (!id.safeParse(matchId).success) return { error: "Ugyldig kamp" };
  try {
    return { token: await setSharing(matchId, user.id, enabled) };
  } catch (err) {
    if (err instanceof MatchError) return { error: err.message };
    throw err;
  }
}

/** Starter neste leg eller en omkamp og sender brukeren dit. */
export async function startNextAction(matchId: string): Promise<{ error?: string }> {
  const user = await requireUser();
  if (!id.safeParse(matchId).success) return { error: "Ugyldig kamp" };
  let next: string;
  try {
    next = await startNextMatch(matchId, user.id);
  } catch (err) {
    if (err instanceof MatchError) return { error: err.message };
    throw err;
  }
  redirect(`/kamp/${next}`);
}

export async function setAbandonedAction(matchId: string, abandoned: boolean): Promise<{ error?: string }> {
  const user = await requireUser();
  if (!id.safeParse(matchId).success) return { error: "Ugyldig kamp" };
  try {
    await setAbandoned(matchId, user.id, abandoned);
    return {};
  } catch (err) {
    if (err instanceof MatchError) return { error: err.message };
    throw err;
  }
}

export async function deleteMatchAction(matchId: string): Promise<{ error?: string }> {
  const user = await requireUser();
  if (!id.safeParse(matchId).success) return { error: "Ugyldig kamp" };
  try {
    await deleteMatch(matchId, user.id);
  } catch (err) {
    if (err instanceof MatchError) return { error: err.message };
    throw err;
  }
  redirect("/");
}
