import { QueryClient } from '@tanstack/react-query';

const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 404, 409, 422, 429]);
const RQ_CACHE_PREFIX = 'repreaper_rq_cache_v1';
const RQ_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const RQ_MAX_ENTRIES = 60;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: RQ_CACHE_MAX_AGE_MS,
      networkMode: 'offlineFirst',
      retry: (failureCount, error) => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
        if (error?.status && NON_RETRYABLE_STATUSES.has(error.status)) return false;
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(800 * (2 ** attemptIndex), 3000),
      refetchOnMount: true,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
  },
});

let activeUserId = null;
let persistTimer = null;

function getCacheKey(userId) {
  return userId ? `${RQ_CACHE_PREFIX}:${userId}` : null;
}

function cancelPendingPersist() {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
}

function persistQueryCacheNow() {
  if (!activeUserId || typeof window === 'undefined' || !window.localStorage) return;
  const key = getCacheKey(activeUserId);
  if (!key) return;
  try {
    const now = Date.now();
    const queries = queryClient
      .getQueryCache()
      .getAll()
      .filter(
        (q) =>
          q.state.status === 'success' &&
          q.state.data !== undefined &&
          q.state.dataUpdatedAt > 0 &&
          now - q.state.dataUpdatedAt <= RQ_CACHE_MAX_AGE_MS
      )
      .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)
      .slice(0, RQ_MAX_ENTRIES)
      .map((q) => ({
        queryKey: q.queryKey,
        data: q.state.data,
        dataUpdatedAt: q.state.dataUpdatedAt,
      }));
    window.localStorage.setItem(key, JSON.stringify(queries));
  } catch {
    // Ignore quota/serialization errors
  }
}

function schedulePersistQueryCache() {
  if (!activeUserId || typeof window === 'undefined' || !window.localStorage) return;
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    persistQueryCacheNow();
  }, 500);
}

export function hydrateQueryCacheForUser(userId) {
  if (!userId) return;
  if (activeUserId === userId) return;

  cancelPendingPersist();
  queryClient.clear();
  activeUserId = userId;

  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(getCacheKey(userId));
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    const now = Date.now();
    for (const entry of parsed) {
      if (
        !entry ||
        !Array.isArray(entry.queryKey) ||
        entry.data === undefined ||
        !entry.dataUpdatedAt ||
        now - entry.dataUpdatedAt > RQ_CACHE_MAX_AGE_MS
      ) {
        continue;
      }
      queryClient.setQueryData(entry.queryKey, entry.data, {
        updatedAt: entry.dataUpdatedAt,
      });
    }
  } catch {
    // Ignore corrupted cache or storage errors
  }
}

export function clearPersistedQueryCache(userId = activeUserId) {
  cancelPendingPersist();
  const targetUserId = userId || activeUserId;
  activeUserId = null;
  queryClient.clear();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      if (targetUserId) {
        window.localStorage.removeItem(getCacheKey(targetUserId));
      }
      window.localStorage.removeItem(RQ_CACHE_PREFIX);
    } catch {
      // Ignore storage errors
    }
  }
}

if (typeof window !== 'undefined') {
  queryClient.getQueryCache().subscribe((event) => {
    if (!activeUserId) return;
    if (
      (event?.type === 'updated' && event.query?.state?.status === 'success') ||
      event?.type === 'removed'
    ) {
      schedulePersistQueryCache();
    }
  });
}

export default queryClient;
