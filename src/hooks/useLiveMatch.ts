"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { codeFeed, defaultFeed, type MatchFeed } from "@/lib/live/feed";
import { groupVersion, type MatchDTO } from "@/lib/match-types";

/** Så lenge må kontakten være borte før vi varsler. Ett enkelt mislykket forsøk skal ikke blinke på TV-en. */
const STALE_AFTER_MS = 6000;

type SetMatch = (m: MatchDTO) => void;

/** Følger en feed. `staleSince` er tidspunktet for siste kontakt når den har vært borte en stund, ellers null. */
function useFeed(feed: MatchFeed, matchId: string, version: () => string, onMatch: SetMatch) {
  const [staleSince, setStaleSince] = useState<number | null>(null);
  useEffect(() => {
    let lastContact = Date.now();
    return feed.subscribe(matchId, version, onMatch, (ok) => {
      if (ok) {
        lastContact = Date.now();
        setStaleSince(null);
      } else if (Date.now() - lastContact >= STALE_AFTER_MS) setStaleSince(lastContact);
    });
  }, [feed, matchId, onMatch, version]);
  return staleSince;
}

/** Holder en kamp oppdatert via en MatchFeed. */
export function useLiveMatch(initial: MatchDTO, feed: MatchFeed = defaultFeed) {
  const [match, setMatch] = useState(initial);
  const latest = useRef(initial);
  const version = useCallback(() => latest.current.version, []);
  const onMatch = useCallback((m: MatchDTO) => {
    latest.current = m;
    setMatch(m);
  }, []);
  const staleSince = useFeed(feed, initial.id, version, onMatch);
  return { match, staleSince };
}

/** Den nyeste kampen i gruppa bak en fast TV-kode, eller null før den første kampen. */
export function useGroupMatch(initial: MatchDTO | null, code: string) {
  const [match, setMatch] = useState(initial);
  const latest = useRef(initial);
  const version = useCallback(() => (latest.current ? groupVersion(latest.current) : ""), []);
  const onMatch = useCallback((m: MatchDTO) => {
    latest.current = m;
    setMatch(m);
  }, []);
  const feed = useMemo(() => codeFeed(code), [code]);
  const staleSince = useFeed(feed, code, version, onMatch);
  return { match, staleSince };
}
