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
import { useGroupMatch, useLiveMatch } from "@/hooks/useLiveMatch";
import { codeFeed, defaultFeed } from "@/lib/live/feed";
import { useWakeLock } from "@/hooks/useWakeLock";
import { formatTime } from "@/lib/format";
import { setupFromMatch, type MatchDTO } from "@/lib/match-types";

/** Én bestemt kamp, for innloggede eller med kampkode (readOnly). */
export function TvScreen({ initial, readOnly = false }: { initial: MatchDTO; readOnly?: boolean }) {
  const feed = useMemo(() => (readOnly ? codeFeed(initial.code) : defaultFeed), [readOnly, initial.code]);
  const { match, staleSince } = useLiveMatch(initial, feed);

  // Starter noen neste leg eller en omkamp mens vi viser denne kampen, følger skjermen med
  const router = useRouter();
  const hadNext = initial.next !== null;
  const next = match.next;
  useEffect(() => {
    if (next && !hadNext) router.replace(readOnly ? `/tv/${next.code}` : `/kamp/${next.id}/vis`);
  }, [next, hadNext, readOnly, router]);

  return <TvView match={match} staleSince={staleSince} code={match.code} readOnly={readOnly} />;
}

/** Den nyeste kampen i gruppa. Bytter kamp av seg selv når noen starter en ny. */
export function GroupTvScreen({ initial, code, groupName }: { initial: MatchDTO | null; code: string; groupName: string }) {
  const { match, staleSince } = useGroupMatch(initial, code);
  if (match) return <TvView key={match.id} match={match} staleSince={staleSince} code={code} readOnly />;
  return <TvWaiting groupName={groupName} staleSince={staleSince} />;
}

function TvWaiting({ groupName, staleSince }: { groupName: string; staleSince: number | null }) {
  useWakeLock();
  return (
    <main className="fixed inset-0 flex flex-col items-center justify-center gap-6 bg-black p-6 text-center text-white">
      <h1 className="text-4xl font-black sm:text-6xl">{groupName}</h1>
      <p className="text-xl text-white/70 sm:text-2xl">{staleSince === null ? "Tavla vises her når den første kampen starter." : "Ingen kontakt. Prøver igjen."}</p>
    </main>
  );
}

function TvView({ match, staleSince, code, readOnly }: { match: MatchDTO; staleSince: number | null; code: string; readOnly: boolean }) {
  const wake = useWakeLock();
  const game = getGame(match.gameType);
  const ui = getGameUi(match.gameType);
  const state = useMemo(() => replay(game, setupFromMatch(match), match.throws), [game, match]);
  const { announcement, dismiss } = useAnnouncement(match, state, game);
  const [chrome, setChrome] = useState(true);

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
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-[3vw] text-[min(2.2vh,3.2vw)] text-muted">
        {ui.TvLegend && <ui.TvLegend />}
        <span className="ml-auto text-[min(1.8vh,3vw)] text-white/60">
          Kamp #{match.number} · TV-kode {code}
        </span>
      </div>
      <AnnouncementToast announcement={announcement} size="tv" onDismiss={dismiss} />

      <div
        className={`absolute bottom-[1.5vh] right-[1.5vh] flex gap-2 transition-opacity ${chrome ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        {!wake.supported && <span className="rounded-lg bg-[#222] px-3 py-2 text-sm text-white/70">Skjermlås støttes ikke her</span>}
        <button
          type="button"
          className="rounded-lg bg-[#333] px-3 py-2 text-sm font-semibold hover:bg-[#444]"
          onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())}
        >
          Fullskjerm
        </button>
        {!readOnly && (
          <Link href={`/kamp/${match.id}`} className="rounded-lg bg-[#333] px-3 py-2 text-sm font-semibold hover:bg-[#444]">
            Til poengføring
          </Link>
        )}
      </div>
    </div>
  );
}
