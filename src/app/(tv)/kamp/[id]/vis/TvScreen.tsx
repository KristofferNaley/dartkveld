"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getGame } from "@/games";
import { replay } from "@/games/core/engine";
import { getGameUi } from "@/components/games/registry";
import { SeriesLine } from "@/components/SeriesLine";
import { TurnBanner } from "@/components/TurnBanner";
import { AnnouncementToast } from "@/components/AnnouncementToast";
import { useAnnouncement } from "@/hooks/useAnnouncement";
import { useLiveMatch } from "@/hooks/useLiveMatch";
import { codeFeed, defaultFeed } from "@/lib/live/feed";
import { useWakeLock } from "@/hooks/useWakeLock";
import { formatTime } from "@/lib/format";
import { setupFromMatch, type MatchDTO } from "@/lib/match-types";

export function TvScreen({ initial, readOnly = false }: { initial: MatchDTO; readOnly?: boolean }) {
  const feed = useMemo(() => (readOnly ? codeFeed(initial.code) : defaultFeed), [readOnly, initial.code]);
  const { match, staleSince } = useLiveMatch(initial, feed);
  const wake = useWakeLock();
  const game = getGame(match.gameType);
  const ui = getGameUi(match.gameType);
  const state = useMemo(() => replay(game, setupFromMatch(match), match.throws), [game, match]);
  const { announcement, dismiss } = useAnnouncement(match, state, game);
  const [chrome, setChrome] = useState(true);

  // Starter noen neste leg eller en omkamp mens vi viser denne kampen, følger skjermen med
  const router = useRouter();
  const hadNext = initial.next !== null;
  const next = match.next;
  useEffect(() => {
    if (next && !hadNext) router.replace(readOnly ? `/tv/${next.code}` : `/kamp/${next.id}/vis`);
  }, [next, hadNext, readOnly, router]);

  // Skjul knappene etter litt, vis dem igjen ved bevegelse/trykk
  useEffect(() => {
    let t = setTimeout(() => setChrome(false), 4000);
    const show = () => {
      setChrome(true);
      clearTimeout(t);
      t = setTimeout(() => setChrome(false), 4000);
    };
    window.addEventListener("pointermove", show);
    window.addEventListener("pointerdown", show);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointermove", show);
      window.removeEventListener("pointerdown", show);
    };
  }, []);

  return (
    <div className="fixed inset-0 flex flex-col gap-[1.2vh] bg-black p-[1.5vh] text-white">
      {staleSince !== null && (
        <div role="alert" className="shrink-0 rounded-[1.5vh] bg-danger px-[2vw] py-[1vh] text-center text-[clamp(1rem,3.6vh,4rem)] font-bold leading-tight text-black">
          Ingen kontakt. Stillingen er fra kl. {formatTime(staleSince)}
        </div>
      )}
      <TurnBanner match={match} state={state} size="tv" />
      <SeriesLine match={match} size="tv" />
      <div className="min-h-0 flex-1">
        <ui.TvBoard match={match} state={state} />
      </div>
      {ui.TvLegend && <ui.TvLegend />}
      <AnnouncementToast announcement={announcement} size="tv" onDismiss={dismiss} />
      <div className="pointer-events-none absolute bottom-[1.5vh] right-[1.5vh] text-[1.6vh] text-white/50">
        Kamp #{match.number} · kode {match.code} · opprettet av {match.ownerName}
      </div>

      <div
        className={`absolute right-[1.5vh] top-[1.5vh] flex gap-2 transition-opacity ${chrome ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        {!wake.supported && <span className="rounded-lg bg-white/10 px-3 py-2 text-sm text-white/70">Skjermlås støttes ikke her</span>}
        <button
          type="button"
          className="rounded-lg bg-white/15 px-3 py-2 text-sm font-semibold hover:bg-white/25"
          onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())}
        >
          Fullskjerm
        </button>
        {!readOnly && (
          <Link href={`/kamp/${match.id}`} className="rounded-lg bg-white/15 px-3 py-2 text-sm font-semibold hover:bg-white/25">
            Til poengføring
          </Link>
        )}
      </div>
    </div>
  );
}
