/**
 * Cold-start retry policy for the strict cloud gate.
 *
 * The Render free-tier API can take 25-60s to wake from sleep. A single
 * failed SSR fetch during that window must NOT show visitors the Under Work
 * screen (or fire an alert email): the client shows a branded loader and
 * re-probes the backend on this schedule. Only when every attempt fails
 * (~90s total) is the backend treated as genuinely down.
 */

/** Seconds after mount at which each probe attempt starts. */
export const BACKEND_RETRY_OFFSETS_S = [0, 5, 10, 20, 35, 55, 80] as const;

/** Hard cap for the whole retry window, including the last probe. */
export const BACKEND_RETRY_BUDGET_MS = 92_000;

/** Per-probe timeout cap (a waking Render instance answers or hangs). */
export const BACKEND_PROBE_TIMEOUT_MS = 12_000;

/** Only transient backend-unavailable failures are worth retrying. */
export function isRetryableBackendFailure(
  errorCode?: string | null,
  reasonCode?: string | null
): boolean {
  return errorCode === "BACKEND_UNAVAILABLE" || reasonCode === "BACKEND_UNAVAILABLE";
}

const SAFE_ENDPOINT_RE = /^\/[A-Za-z0-9\-_/]+$/;

/**
 * Probe the exact endpoint that failed when we know it (proves the data the
 * page needs is back, not just the process), otherwise the health check.
 */
export function resolveProbeEndpoint(endpoint?: string | null): string {
  if (endpoint && SAFE_ENDPOINT_RE.test(endpoint)) return endpoint;
  return "/health";
}

export function buildProbeUrl(apiUrl: string, endpoint?: string | null): string {
  return `${apiUrl.replace(/\/$/, "")}${resolveProbeEndpoint(endpoint)}`;
}

/** Timeout for a probe starting `elapsedMs` into the retry window. */
export function probeTimeoutMs(elapsedMs: number): number {
  const remaining = BACKEND_RETRY_BUDGET_MS - elapsedMs;
  return Math.max(1_000, Math.min(BACKEND_PROBE_TIMEOUT_MS, remaining));
}

/**
 * Delay before the next data-fetch attempt, or null when the retry
 * schedule is exhausted. `failedAttempts` counts attempts already made
 * (the first attempt runs immediately at offset 0), so after 1 failure
 * the next attempt is due at the 5s offset, after 2 at 10s, and so on.
 * Used by client gates that retry the actual data fetch (not just a
 * probe), so a backend that answers probes but fails the real request
 * still exhausts one bounded budget instead of looping remounts.
 */
export function nextBackendRetryDelayMs(
  failedAttempts: number,
  elapsedMs: number
): number | null {
  if (failedAttempts < 1 || failedAttempts >= BACKEND_RETRY_OFFSETS_S.length) {
    return null;
  }
  if (elapsedMs >= BACKEND_RETRY_BUDGET_MS) return null;
  const nextOffsetMs = BACKEND_RETRY_OFFSETS_S[failedAttempts] * 1000;
  return Math.max(0, nextOffsetMs - elapsedMs);
}
