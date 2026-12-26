"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { getGameUi } from "@/components/games/registry";
import { AnnouncementToast } from "@/components/AnnouncementToast";
import { SharePanel } from "@/components/SharePanel";
import { TurnBanner } from "@/components/TurnBanner";
import { buttonClass, ErrorText } from "@/components/ui";
import { useAnnouncement } from "@/hooks/useAnnouncement";
import { useScoring } from "@/hooks/useScoring";
import { teamPlayers, type MatchDTO } from "@/lib/match-types";
import { deleteMatchAction } from "./actions";

export function MatchScreen({
  initial,
  canScore,
  isOwner,
  appUrl,
}: {
  initial: MatchDTO;
  canScore: boolean;
  isOwner: boolean;
  appUrl: string;
}) {
  const { match, confirmed, state, game, throwDarts, undo, error, syncing, offline, waiting } = useScoring(initial);
  const [shareToken, setShareToken] = useState<string | null | undefined>(undefined);
  const [deleting, startDelete] = useTransition();
  const ui = getGameUi(match.gameType);
  const { announcement, dismiss } = useAnnouncement(match, state, game);
  const token = shareToken === undefined ? confirmed.shareToken : shareToken;
  const winner = state.winnerTeamIndex !== null ? teamPlayers(match.teams[state.winnerTeamIndex]) : null;

  const savedText = `Opprettet av ${match.ownerName} · ${syncing ? "Lagrer ..." : "Alle kast er lagret"}`;
  const tvLink = (
    <Link href={`/kamp/${match.id}/vis`} className={buttonClass({ variant: "secondary", size: "sm" }, "shrink-0 whitespace-nowrap")}>
      📺 Visningsmodus
    </Link>
  );
  const tvHelp = (
    <p className="rounded-xl bg-panel px-3 py-2 text-sm text-muted">
      📺 Vis på en TV uten innlogging: åpne <span className="font-semibold text-white">{appUrl.replace(/^https?:\/\//, "")}/tv</span> og skriv kampkoden{" "}
      <span className="tabular rounded-md bg-bg px-2 py-0.5 text-base font-black tracking-widest text-accent">{match.code}</span>
    </p>
  );

  // En ferdig kamp skal ikke gjenåpnes av et feiltrykk
  const confirmUndo = () => {
    if (state.finished && !confirm("Kampen er ferdig. Vil du angre siste kast og åpne den igjen? En delt lenke til resultatet slutter å virke.")) return;
    undo();
  };

  return (
    <div className="space-y-4 max-sm:-mt-5 max-sm:space-y-1.5">
      <AnnouncementToast announcement={announcement} onDismiss={dismiss} />
      {(offline || error) && (
        <div className="sticky top-[calc(3.75rem+env(safe-area-inset-top))] z-10 rounded-lg bg-bg xl:top-2">
          {offline ? (
            <p role="status" className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent">
              Får ikke kontakt.{" "}
              {waiting > 0 ? `${waiting} kast venter og sendes` : "Endringen sendes"} automatisk. Du kan føre videre.
            </p>
          ) : (
            <ErrorText>{error}</ErrorText>
          )}
        </div>
      )}

      {/* Mobil: én linje, så hele tastaturet får plass. Trykk på den for resten. */}
      <details className="group sm:hidden">
        <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 text-sm [&::-webkit-details-marker]:hidden">
          <h1 className="min-w-0 truncate font-bold">
            <span className="tabular text-muted">#{match.number}</span> {game.name}
          </h1>
          <span className="ml-auto shrink-0 text-muted">
            TV-kode <span className="tabular font-black tracking-widest text-accent">{match.code}</span>
          </span>
          <span className="text-xs text-muted transition group-open:rotate-180" aria-hidden>
            ▾
          </span>
        </summary>
        <div className="space-y-2 pt-1 pb-2">
          {tvHelp}
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted">{savedText}</p>
            {tvLink}
          </div>
        </div>
      </details>

      <div className="space-y-4 max-sm:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold">
              <span className="tabular text-muted">#{match.number}</span> {game.name}
            </h1>
            <p className="text-xs text-muted">{savedText}</p>
          </div>
          {tvLink}
        </div>
        {tvHelp}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="space-y-4 max-sm:space-y-2 lg:order-2">
          <TurnBanner match={match} state={state} />
          {canScore ? (
            <ui.Keypad
              disabled={state.finished}
              dartsLeft={state.finished ? 0 : game.dartsPerTurn - state.turn.dartIndex}
              canUndo={match.throws.length > 0}
              onDarts={throwDarts}
              onUndo={confirmUndo}
            />
          ) : (
            <p className="rounded-xl bg-panel p-3 text-sm text-muted">Du ser på kampen. Bare deltakere og eier kan føre poeng.</p>
          )}
          {confirmed.status === "finished" && !syncing && (
            <SharePanel
              matchId={match.id}
              appUrl={appUrl}
              token={token}
              isOwner={isOwner}
              title={`${winner} vant ${game.name}`}
              onTokenChange={setShareToken}
            />
          )}
        </div>
        <div className="lg:order-1">
          <ui.Board match={match} state={state} />
        </div>
      </div>

      {isOwner && (
        <div className="pt-6 text-center">
          <button
            type="button"
            disabled={deleting}
            className="text-sm text-muted underline hover:text-danger"
            onClick={() => {
              if (confirm("Slette kampen og alle kast? Dette kan ikke angres.")) startDelete(async () => void (await deleteMatchAction(match.id)));
            }}
          >
            Slett kamp
          </button>
        </div>
      )}
    </div>
  );
}
