/**
 * Backend warmup only. Strict cloud-only policy: this module must never
 * store or serve cached CMS content — stale data is not a fallback.
 * When a live fetch fails, pages show the under-work state; warming the
 * backend in the background makes the visitor's Refresh succeed sooner.
 */
const GLOBAL_WARMUP_KEY = "__lirishaSsrWarmupTs";
const WARMUP_COOLDOWN_MS = 20_000;

function getWarmupStore(): Map<string, number> {
  const g = globalThis as Record<string, unknown>;
  if (!(g[GLOBAL_WARMUP_KEY] instanceof Map)) {
    g[GLOBAL_WARMUP_KEY] = new Map<string, number>();
  }
  return g[GLOBAL_WARMUP_KEY] as Map<string, number>;
}

export function triggerBackgroundWarmup(url: string): void {
  if (typeof window !== "undefined") return;
  const warmups = getWarmupStore();
  const now = Date.now();
  if (now - (warmups.get(url) || 0) < WARMUP_COOLDOWN_MS) return;
  warmups.set(url, now);
  void fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(35_000),
  }).catch(() => {
    // Ignore warmup failures; Refresh will retry the live fetch.
  });
}
