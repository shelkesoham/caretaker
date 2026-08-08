import { useCallback, useEffect, useRef, useState } from 'react';

interface PollingOptions {
  /** Stop polling entirely (e.g. booking reached a terminal status). */
  enabled?: boolean;
  /** Skip the leading call — rare; defaults to fetching immediately. */
  skipInitial?: boolean;
}

interface PollingResult<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
  refetch: () => Promise<void>;
}

/**
 * The app's entire real-time layer until Phase 8 brings WebSockets.
 *
 * Three things this deliberately handles:
 *  1. Clears its interval on unmount. At a 3s cadence a leak is noticeable fast.
 *  2. Pauses while the tab is hidden. Neon and Upstash are both on free tiers
 *     and both have already shown timeout blips under load (see the Phase 4
 *     and 5 summaries) — a backgrounded tab polling all day makes that worse.
 *  3. Ignores responses that arrive after unmount or after `enabled` flipped
 *     off, so a slow request can't resurrect stale state.
 */
export function usePolling<T>(
  fetcher: () => Promise<T>,
  intervalMs: number,
  { enabled = true, skipInitial = false }: PollingOptions = {},
): PollingResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(enabled && !skipInitial);

  // Held in a ref so changing the fetcher identity every render (the common
  // case with inline arrow functions) doesn't restart the interval.
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const aliveRef = useRef(true);

  const run = useCallback(async () => {
    try {
      const result = await fetcherRef.current();
      if (!aliveRef.current) return;
      setData(result);
      setError(null);
    } catch (err) {
      if (!aliveRef.current) return;
      setError(err as Error);
    } finally {
      if (aliveRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    if (!enabled) {
      setLoading(false);
      return () => {
        aliveRef.current = false;
      };
    }

    if (!skipInitial) void run();

    let timer: number | undefined;

    const start = () => {
      if (timer !== undefined) return;
      timer = window.setInterval(() => void run(), intervalMs);
    };
    const stop = () => {
      if (timer === undefined) return;
      window.clearInterval(timer);
      timer = undefined;
    };

    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        void run(); // catch up immediately on return, then resume
        start();
      }
    };

    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      aliveRef.current = false;
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, intervalMs, run, skipInitial]);

  return { data, error, loading, refetch: run };
}
