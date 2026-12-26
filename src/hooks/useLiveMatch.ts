"use client";
import { useEffect, useRef, useState } from "react";
import { defaultFeed, type MatchFeed } from "@/lib/live/feed";
import type { MatchDTO } from "@/lib/match-types";

/** Så lenge må kontakten være borte før vi varsler. Ett enkelt mislykket forsøk skal ikke blinke på TV-en. */
const STALE_AFTER_MS = 6000;

/**
 * Holder en kamp oppdatert via en MatchFeed. `staleSince` er tidspunktet for siste kontakt
 * når den har vært borte en stund, ellers null.
 */
export function useLiveMatch(initial: MatchDTO, feed: MatchFeed = defaultFeed) {
  const [match, setMatch] = useState(initial);
  const [staleSince, setStaleSince] = useState<number | null>(null);
  const version = useRef(initial.version);

  useEffect(() => {
    let lastContact = Date.now();
    return feed.subscribe(
      initial.id,
      () => version.current,
      (m) => {
        version.current = m.version;
        setMatch(m);
      },
      (ok) => {
        if (ok) {
          lastContact = Date.now();
          setStaleSince(null);
        } else if (Date.now() - lastContact >= STALE_AFTER_MS) setStaleSince(lastContact);
      },
    );
  }, [feed, initial.id]);

  return { match, staleSince };
}
