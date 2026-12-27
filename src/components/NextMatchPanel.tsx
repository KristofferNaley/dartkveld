"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { startNextAction } from "@/app/(app)/kamp/[id]/actions";
import { teamPlayers, type MatchDTO } from "@/lib/match-types";
import { nextStarter, seriesWinner } from "@/lib/series";
import { Button, buttonClass, ErrorText } from "./ui";

/** Etter en ferdig kamp: neste leg i serien, eller omkamp med de samme lagene. */
export function NextMatchPanel({ match, canScore }: { match: MatchDTO; canScore: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const continues = match.series !== null && seriesWinner(match.series) === null;

  if (match.next) {
    return (
      <Link href={`/kamp/${match.next.id}`} className={buttonClass({ size: "lg" }, "w-full")}>
        {continues ? "Gå til neste leg" : "Gå til omkampen"}
      </Link>
    );
  }
  if (!canScore) return null;
  const starter = match.teams[nextStarter(match.startTeam, match.teams.length)];
  return (
    <div className="space-y-2">
      <Button
        size="lg"
        className="w-full"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await startNextAction(match.id).catch(() => ({ error: "Får ikke kontakt. Prøv igjen." }));
            if (res?.error) setError(res.error);
          })
        }
      >
        {pending ? "Starter ..." : continues ? `Start leg ${match.series!.leg + 1}` : "Omkamp"}
      </Button>
      <p className="text-center text-sm text-muted">Samme lag. {teamPlayers(starter)} starter.</p>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
