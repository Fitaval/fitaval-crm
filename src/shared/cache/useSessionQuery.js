import { useState, useEffect, useCallback, useRef } from 'react';
import { sessionCache } from './sessionCache';

/**
 * Stale-While-Revalidate hook backed by sessionCache.
 * - Renders cached data immediately (no blocking spinner on back navigation or reload)
 * - Quietly revalidates in the background (deduplicated across concurrent callers)
 * - Preserves existing cached data on transient network errors
 * - Automatically updates when mutations call sessionCache.set / update / invalidate
 */
export function useSessionQuery(
  cacheKey,
  fetcher,
  { enabled = true, initialData = undefined, refetchOnWindowFocus = true, focusThrottleMs = 15000, staleTimeMs = 30000 } = {}
) {
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const lastFetchRef = useRef(0);

  const [data, setData] = useState(() => {
    const cached = sessionCache.get(cacheKey);
    return cached !== undefined ? cached : initialData;
  });
  const dataRef = useRef(data);
  dataRef.current = data;
  const [isLoading, setIsLoading] = useState(() => sessionCache.get(cacheKey) === undefined);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState(null);

  const revalidate = useCallback(async () => {
    if (!enabled || !cacheKey) return undefined;
    lastFetchRef.current = Date.now();
    setIsFetching(true);
    setError(null);
    try {
      const fresh = await sessionCache.fetchAndCache(cacheKey, () => fetcherRef.current());
      setData(fresh);
      return fresh;
    } catch (err) {
      setError(err);
      return undefined;
    } finally {
      setIsLoading(false);
      setIsFetching(false);
    }
  }, [cacheKey, enabled]);

  useEffect(() => {
    if (!enabled || !cacheKey) return undefined;

    const cached = sessionCache.get(cacheKey);
    if (cached !== undefined) {
      setData(cached);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }

    const unsub = sessionCache.subscribe(cacheKey, (next) => {
      if (next !== undefined) {
        setData(next);
        setIsLoading(false);
      } else {
        // Cache was invalidated by a mutation: silently refresh in background
        revalidate();
      }
    });

    if (!sessionCache.isFresh(cacheKey, staleTimeMs)) {
      revalidate();
    }

    if (!refetchOnWindowFocus || typeof window === 'undefined') {
      return unsub;
    }

    const onFocusOrVisible = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (Date.now() - lastFetchRef.current >= focusThrottleMs && !sessionCache.isFresh(cacheKey, staleTimeMs)) {
        revalidate();
      }
    };

    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      unsub();
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [cacheKey, enabled, revalidate, refetchOnWindowFocus, focusThrottleMs, staleTimeMs]);

  return {
    data,
    setData: (updater) =>
      sessionCache.update(cacheKey, (cached) => {
        const base = cached !== undefined ? cached : (dataRef.current !== undefined ? dataRef.current : initialData);
        return typeof updater === 'function' ? updater(base) : updater;
      }),
    isLoading,
    isFetching,
    error,
    refetch: revalidate,
  };
}
