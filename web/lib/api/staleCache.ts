interface StaleCacheEntry<T = unknown> {
  data: T;
  storedAt: number;
}

const GLOBAL_CACHE_KEY = "__lirishaSsrSwrCache";
const GLOBAL_WARMUP_KEY = "__lirishaSsrWarmupTs";
const WARMUP_COOLDOWN_MS = 20_000;
const SETTINGS_MAX_STALE_MS = 5 * 60_000; // 5 min max for global settings/footer
const DEFAULT_MAX_STALE_MS = 30 * 60_000; // 30 min max for other CMS payloads

function getCacheStore(): Map<string, StaleCacheEntry> {
  const g = globalThis as Record<string, unknown>;
  if (!(g[GLOBAL_CACHE_KEY] instanceof Map)) {
    g[GLOBAL_CACHE_KEY] = new Map<string, StaleCacheEntry>();
  }
  return g[GLOBAL_CACHE_KEY] as Map<string, StaleCacheEntry>;
}

function getWarmupStore(): Map<string, number> {
  const g = globalThis as Record<string, unknown>;
  if (!(g[GLOBAL_WARMUP_KEY] instanceof Map)) {
    g[GLOBAL_WARMUP_KEY] = new Map<string, number>();
  }
  return g[GLOBAL_WARMUP_KEY] as Map<string, number>;
}

export function writeSsrStaleCache<T>(key: string, data: T): void {
  if (typeof window !== "undefined") return;
  if (data === null || data === undefined) return;
  if (Array.isArray(data) && data.length === 0) return;
  if (typeof data === "object" && !Array.isArray(data) && Object.keys(data).length === 0) {
    return;
  }
  getCacheStore().set(key, { data, storedAt: Date.now() });
}

export function readSsrStaleCache<T>(
  key: string
): { data: T; ageMs: number } | null {
  if (typeof window !== "undefined") return null;
  const entry = getCacheStore().get(key);
  if (!entry) return null;
  const ageMs = Math.max(0, Date.now() - entry.storedAt);
  const maxAgeMs = key.startsWith("settings") ? SETTINGS_MAX_STALE_MS : DEFAULT_MAX_STALE_MS;
  if (ageMs > maxAgeMs) {
    getCacheStore().delete(key);
    return null;
  }
  return {
    data: entry.data as T,
    ageMs,
  };
}

export function clearSsrStaleCache(prefix?: string): void {
  const store = getCacheStore();
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

export function triggerBackgroundWarmup(
  url: string,
  cacheKey?: string,
  onSuccess?: (data: unknown) => void
): void {
  if (typeof window !== "undefined") return;
  const warmups = getWarmupStore();
  const now = Date.now();
  const last = warmups.get(url) || 0;
  if (now - last < WARMUP_COOLDOWN_MS) return;
  warmups.set(url, now);

  void fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(35_000),
  })
    .then(async (res) => {
      if (!res.ok) return;
      const json = (await res.json().catch(() => null)) as { data?: unknown } | null;
      if (json && json.data !== undefined && cacheKey) {
        writeSsrStaleCache(cacheKey, json.data);
        onSuccess?.(json.data);
      }
    })
    .catch(() => {
      // Ignore background warmup failures; next request will retry if needed.
    });
}
