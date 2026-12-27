"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getGame } from "@/games";
import { replay } from "@/games/core/engine";
import { GameRuleError, type Dart } from "@/games/core/types";
import { defaultFeed, type MatchFeed } from "@/lib/live/feed";
import { setupFromMatch, type MatchDTO } from "@/lib/match-types";
import { applyOps, countDarts, parseQueue, type Op } from "@/lib/scoring-queue";

const REQUEST_TIMEOUT_MS = 10_000;
const MAX_RETRY_MS = 10_000;
const storageKey = (matchId: string) => `dart-ko-${matchId}`;

/** Køen ligger også i localStorage, så kastene overlever at telefonen laster siden på nytt. */
function storeQueue(matchId: string, ops: Op[]) {
  try {
    if (ops.length) localStorage.setItem(storageKey(matchId), JSON.stringify(ops));
    else localStorage.removeItem(storageKey(matchId));
  } catch {
    // Privat modus eller fullt lager: køen lever da bare i minnet
  }
}

function loadQueue(matchId: string): Op[] {
  try {
    return parseQueue(localStorage.getItem(storageKey(matchId)));
  } catch {
    return [];
  }
}

/**
 * Poengføring med optimistisk visning. Endringer legges i en kø og sendes én og én
 * med forventet løpenummer, så to telefoner aldri kan føre «oppå» hverandre.
 * Mister vi nettet, blir køen liggende og sendes på nytt. Serveren kjenner igjen det som alt er lagret.
 */
export function useScoring(initial: MatchDTO, feed: MatchFeed = defaultFeed) {
  const [confirmed, setConfirmed] = useState(initial);
  const [queue, setQueue] = useState<Op[]>([]);
  const [error, setError] = useState<string | null>(null);
  const confirmedRef = useRef(initial);
  const queueRef = useRef<Op[]>([]);
  const busyRef = useRef(false);
  const offlineRef = useRef(false);
  const [offline, setOfflineState] = useState(false);

  const game = getGame(initial.gameType);
  const setup = useMemo(() => setupFromMatch(confirmed), [confirmed]);
  const { match, state } = useMemo(() => {
    try {
      const throws = applyOps(confirmed.throws, queue);
      return { match: { ...confirmed, throws }, state: replay(game, setup, throws) };
    } catch {
      // En annen enhet har ført noe som gjør køen ugyldig. Vis det serveren har til konflikten er avgjort.
      return { match: confirmed, state: replay(game, setup, confirmed.throws) };
    }
  }, [confirmed, game, queue, setup]);

  const updateQueue = useCallback(
    (ops: Op[]) => {
      queueRef.current = ops;
      setQueue(ops);
      storeQueue(initial.id, ops);
    },
    [initial.id],
  );

  const setOffline = useCallback((value: boolean) => {
    offlineRef.current = value;
    setOfflineState(value);
  }, []);

  const accept = useCallback((m: MatchDTO) => {
    confirmedRef.current = m;
    setConfirmed(m);
  }, []);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/kamper/${initial.id}`, { cache: "no-store" }).catch(() => null);
    if (res?.ok) {
      const data = (await res.json()) as { match?: MatchDTO };
      if (data.match) accept(data.match);
    }
  }, [accept, initial.id]);

  const pump = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      while (queueRef.current.length > 0) {
        let op = queueRef.current[0];
        if (op.kind === "undo" && op.throwId === undefined && confirmedRef.current.throws.length === op.seq) {
          op = { ...op, throwId: confirmedRef.current.lastThrowId ?? undefined };
          updateQueue([op, ...queueRef.current.slice(1)]);
        }
        const url = `/api/kamper/${initial.id}/${op.kind === "undo" ? "angre" : "kast"}`;
        const body = { expectedSeq: op.seq, retry: op.retry, ...(op.kind === "undo" ? { throwId: op.throwId } : { darts: op.darts }) };
        let res: Response | null = null;
        let data: { match?: MatchDTO; error?: string } | null = null;
        try {
          res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          });
          data = (await res.json()) as { match?: MatchDTO; error?: string };
        } catch {
          // Håndteres under: uten et lesbart svar vet vi ikke om endringen ble lagret
        }
        if (!res || res.status >= 500 || res.status === 408 || res.status === 429 || (res.ok && !data?.match)) {
          updateQueue(queueRef.current.map((o) => ({ ...o, retry: true })));
          setOffline(true);
          return;
        }
        setOffline(false);
        if (!res.ok || !data?.match) {
          const lost = countDarts(queueRef.current);
          updateQueue([]);
          setError(`${lost === 0 ? "Angringen" : lost === 1 ? "Ett kast" : `${lost} kast`} ble ikke lagret. ${data?.error ?? "Sjekk tavla."}`);
          if (data?.match) accept(data.match);
          else await refresh();
          return;
        }
        // Oppdater bekreftet state og kø samtidig, så visningen ikke blinker
        accept(data.match);
        updateQueue(queueRef.current.slice(1));
      }
    } finally {
      busyRef.current = false;
    }
  }, [accept, initial.id, refresh, setOffline, updateQueue]);

  // Uten kontakt: prøv igjen med økende mellomrom, og med en gang telefonen melder at nettet er tilbake
  useEffect(() => {
    if (!offline) return;
    let stopped = false;
    let delay = 1000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      timer = setTimeout(async () => {
        await pump();
        delay = Math.min(delay * 2, MAX_RETRY_MS);
        if (!stopped && offlineRef.current) schedule();
      }, delay);
    };
    const now = () => void pump();
    schedule();
    window.addEventListener("online", now);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("online", now);
    };
  }, [offline, pump]);

  // Kast som ikke rakk å bli sendt før siden ble lastet på nytt
  useEffect(() => {
    const saved = loadQueue(initial.id);
    if (saved.length === 0 || queueRef.current.length > 0) return;
    updateQueue(saved);
    void pump();
  }, [initial.id, pump, updateQueue]);

  const enqueue = useCallback(
    (op: Op) => {
      setError(null);
      updateQueue([...queueRef.current, offlineRef.current ? { ...op, retry: true } : op]);
      void pump();
    },
    [pump, updateQueue],
  );

  const throwDarts = useCallback(
    (darts: Dart[]) => {
      try {
        darts.reduce((s, d) => (s.finished ? s : game.apply(s, d)), state);
      } catch (err) {
        setError(err instanceof GameRuleError ? err.message : "Ugyldig kast");
        return;
      }
      enqueue({ kind: "darts", seq: match.throws.length, darts });
    },
    [enqueue, game, match.throws.length, state],
  );

  const undo = useCallback(() => {
    if (match.throws.length === 0) return;
    enqueue({ kind: "undo", seq: match.throws.length });
  }, [enqueue, match.throws.length]);

  // Live-oppdateringer fra andre enheter, bare når vi ikke selv har noe på vei
  useEffect(() => {
    return feed.subscribe(
      initial.id,
      () => confirmedRef.current.version,
      (m) => {
        if (queueRef.current.length === 0 && !busyRef.current) accept(m);
      },
    );
  }, [accept, feed, initial.id]);

  return { refresh, match, confirmed, state, game, throwDarts, undo, error, syncing: queue.length > 0, offline, waiting: countDarts(queue) };
}
