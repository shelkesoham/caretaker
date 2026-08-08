import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../lib/api';

/**
 * One-shot loader for screens that fetch once on mount (recipient list,
 * booking history). Distinct from usePolling, which is for live data.
 */
export function useAsync<T>(fetcher: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const aliveRef = useRef(true);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(async () => {
    setLoading(true);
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
    void run();
    return () => {
      aliveRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, error, loading, refetch: run, setData };
}

/**
 * Wraps a user-triggered action (submit, cancel, emergency) with pending and
 * error state, so every button in the app handles failure the same way and
 * nothing double-fires while a request is in flight.
 */
export function useAction<TArgs extends unknown[], TResult>(
  action: (...args: TArgs) => Promise<TResult>,
) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | Error | null>(null);

  /**
   * The action is held in a ref and refreshed on every render.
   *
   * This is load-bearing, not a micro-optimisation. Callers pass an inline
   * arrow function that closes over current form state:
   *
   *     const send = useAction(async () => { await sendOtp(normalised); });
   *
   * `run` is memoised with an empty dep array so it stays stable, but that
   * means it would otherwise capture the FIRST render's closure forever — and
   * on first render every form field is still empty. The result was a form
   * that always submitted its initial values (an empty phone number, the
   * default tier, and so on) no matter what the user typed.
   *
   * Reading through a ref keeps `run` stable while always invoking the latest
   * closure. Same reasoning as fetcherRef in usePolling.
   */
  const actionRef = useRef(action);
  actionRef.current = action;

  const run = useCallback(async (...args: TArgs): Promise<TResult | undefined> => {
    setPending(true);
    setError(null);
    try {
      return await actionRef.current(...args);
    } catch (err) {
      setError(err as Error);
      return undefined;
    } finally {
      setPending(false);
    }
  }, []);

  return { run, pending, error, clearError: () => setError(null) };
}
