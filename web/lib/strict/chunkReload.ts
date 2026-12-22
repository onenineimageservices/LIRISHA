/**
 * Chunk load failure handling for the root error boundary.
 *
 * A single JS chunk can fail to load in in-app browsers (for example the
 * Facebook webview) or right after a deploy, even though the site and the
 * backend are healthy. Showing the Under Work screen for that is wrong:
 * one silent reload almost always fetches the chunk fine. The reload is
 * guarded through sessionStorage so it happens at most once per route
 * inside a short window. A second failure inside the window is a real
 * problem, so the caller falls through to Under Work plus the alert.
 */

export const CHUNK_RELOAD_STORAGE_PREFIX = "lirisha_chunk_reload_v1:";
export const CHUNK_RELOAD_WINDOW_MS = 2 * 60 * 1000;

const CHUNK_ERROR_PATTERNS: RegExp[] = [
  /loading chunk [\w-]+ failed/i,
  /loading css chunk [\w-]+ failed/i,
  /failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /importing a module script failed/i,
  /failed to load module script/i,
];

export function isChunkLoadError(
  error: { name?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  if (error.name === "ChunkLoadError") return true;
  const message = error.message ?? "";
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

export interface ChunkReloadStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

/**
 * Returns true exactly once per route inside the window and records the
 * attempt. Returns false when a reload was already tried recently, which
 * means the caller should show Under Work instead of reloading again.
 * Storage failures return false so a broken storage can never loop.
 */
export function claimChunkReload(
  route: string,
  storage: ChunkReloadStorage,
  now: number = Date.now()
): boolean {
  try {
    const key = `${CHUNK_RELOAD_STORAGE_PREFIX}${route}`;
    const raw = storage.getItem(key);
    const previousAt = raw ? Number(raw) : NaN;
    if (Number.isFinite(previousAt) && now - previousAt < CHUNK_RELOAD_WINDOW_MS) {
      return false;
    }
    storage.setItem(key, String(now));
    return true;
  } catch {
    return false;
  }
}
