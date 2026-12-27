"use client";
import { useEffect, useState } from "react";
import type { BaseGameState, Game } from "@/games/core/types";
import { announcementSince, type Announcement } from "@/lib/announcements";
import { playerName, teamPlayers, type MatchDTO } from "@/lib/match-types";

const SHOW_MS = 3800;
/** Vinneren får stå lenger, men må vike så sluttstillingen synes. */
const SHOW_WIN_MS = 10_000;

/**
 * Viser en melding når en runde fullføres. Ingen melding ved første lasting eller ved angre.
 * Bruker «juster state under rendering»-mønsteret i stedet for refs.
 */
export function useAnnouncement(match: MatchDTO, state: BaseGameState, game: Pick<Game, "dartsPerTurn" | "scoring">) {
  const [prevLen, setPrevLen] = useState(state.log.length);
  const [current, setCurrent] = useState<Announcement | null>(null);

  if (state.log.length !== prevLen) {
    setPrevLen(state.log.length);
    if (state.log.length > prevLen) {
      const a = announcementSince(
        state,
        prevLen,
        game.dartsPerTurn,
        (ti, pid) => ({ lag: teamPlayers(match.teams[ti]), spiller: playerName(match, pid) }),
        game.scoring,
      );
      if (a) setCurrent(a);
    } else {
      setCurrent(null); // angre skjuler meldingen
    }
  }

  useEffect(() => {
    if (!current) return;
    const t = setTimeout(() => setCurrent(null), current.tone === "win" ? SHOW_WIN_MS : SHOW_MS);
    return () => clearTimeout(t);
  }, [current]);

  return { announcement: current, dismiss: () => setCurrent(null) };
}
