import type {
  GalleryTab,
  PageContent,
  ServiceCategory,
  SubServiceItem,
} from "@/types/content";
import type {
  BackendCheckDiagnostic,
  CloudCheckDiagnostic,
  FailedCloudImage,
  UnderWorkAlertInput,
} from "@/lib/alerts/underWorkMailer";
import type { FetchResult } from "@/lib/api/content";
import { is360GalleryItem, normalizeLegacyCloudUrl } from "@/lib/portfolio360";

const PROBE_CACHE_TTL_MS = 60_000;
const QUOTA_CACHE_TTL_MS = 5 * 60_000;
const PROBE_TIMEOUT_MS = 4_500;
const MAX_PROBED_URLS_PER_CHECK = 24;

interface ProbeCacheEntry {
  expiresAt: number;
  ok: boolean;
  status?: number;
  reason: string;
}

const probeCache = new Map<string, ProbeCacheEntry>();
let quotaCache: { expiresAt: number; blocked: boolean; error?: string } | null =
  null;

export function clearStrictProbeCaches(): void {
  probeCache.clear();
  quotaCache = null;
}

export function isStrictCloudImagesEnabled(): boolean {
  return process.env.NEXT_PUBLIC_STRICT_CLOUD_IMAGES !== "false";
}

function unwrapProxyUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("/api/panorama-proxy")) {
    try {
      const parsed = new URL(trimmed, "https://example.local");
      const inner = parsed.searchParams.get("url");
      if (inner) return inner.trim();
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    !lower ||
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower === "0.0.0.0" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a === 0
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Returns true only for valid remote HTTPS cloud image URLs
 * (Cloudinary, Supabase Storage, Dropbox, or remote HTTPS CDN).
 * Rejects relative paths (/Portfolio/..., /images/...), empty strings, data URIs, and localhost.
 */
export function isCloudImageUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const unwrapped = unwrapProxyUrl(rawUrl);
  if (!unwrapped) return false;
  if (
    unwrapped.startsWith("/") ||
    unwrapped.startsWith("data:") ||
    unwrapped.startsWith("blob:")
  ) {
    return false;
  }

  try {
    const parsed = new URL(unwrapped);
    if (parsed.protocol !== "https:") {
      return false;
    }
    if (isPrivateOrLocalHostname(parsed.hostname)) {
      return false;
    }
    return parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

export function is360ImageUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const lower = unwrapProxyUrl(rawUrl).toLowerCase();
  if (rawUrl.trim().startsWith("/api/panorama-proxy")) return true;
  return (
    lower.includes("/panorama360/") ||
    lower.includes("/360 ") ||
    lower.includes("/360_") ||
    lower.includes("360%20") ||
    lower.includes("360_virtual_staging") ||
    lower.includes("360_enhancement")
  );
}

function pushIfUrl(target: Set<string>, candidate: unknown): void {
  if (typeof candidate !== "string") return;
  const trimmed = normalizeLegacyCloudUrl(candidate);
  if (!trimmed) return;
  // Ignore FontAwesome / CSS icon class strings
  if (/^fa[a-z-]*\s/i.test(trimmed) || trimmed.startsWith("fa-")) return;
  // Exclude 360° panorama images from strict cloud gate checks
  if (is360ImageUrl(trimmed)) return;
  target.add(trimmed);
}

export function extractImageUrlsFromPage(
  page: PageContent | null | undefined
): string[] {
  if (!page) return [];
  const urls = new Set<string>();

  const hero = page.hero as Record<string, any> | undefined;
  if (hero && typeof hero === "object") {
    pushIfUrl(urls, hero.image);
    if (Array.isArray(hero.slides)) {
      for (const slide of hero.slides) {
        if (slide && typeof slide === "object") {
          pushIfUrl(urls, slide.image);
        }
      }
    }
  }

  if (Array.isArray(page.sections)) {
    for (const sec of page.sections) {
      if (!sec || typeof sec !== "object") continue;
      pushIfUrl(urls, sec.image);
      if (Array.isArray(sec.items)) {
        for (const item of sec.items) {
          if (!item || typeof item !== "object") continue;
          pushIfUrl(urls, item.image);
          pushIfUrl(urls, item.img);
          pushIfUrl(urls, item.beforeSrc);
          pushIfUrl(urls, item.afterSrc);
          pushIfUrl(urls, item.avatar);
          pushIfUrl(urls, item.imageSrc);
          pushIfUrl(urls, item.beforeImageSrc);
        }
      }
    }
  }

  return Array.from(urls);
}

export function extractImageUrlsFromService(
  service: ServiceCategory | null | undefined
): string[] {
  if (!service) return [];
  const urls = new Set<string>();
  pushIfUrl(urls, service.heroImage);
  pushIfUrl(urls, service.beforeSrc);
  pushIfUrl(urls, service.afterSrc);
  pushIfUrl(urls, service.panorama360Src);
  pushIfUrl(urls, service.panorama360BeforeSrc);

  if (Array.isArray(service.subServices)) {
    for (const sub of service.subServices) {
      if (sub && sub.isActive !== false) {
        pushIfUrl(urls, sub.beforeSrc);
        pushIfUrl(urls, sub.afterSrc);
        pushIfUrl(urls, sub.panorama360Src);
        pushIfUrl(urls, sub.panorama360BeforeSrc);
      }
    }
  }
  return Array.from(urls);
}

export function extractImageUrlsFromSubService(
  sub: SubServiceItem | null | undefined,
  parent?: ServiceCategory | null
): string[] {
  const urls = new Set<string>();
  if (sub) {
    pushIfUrl(urls, sub.beforeSrc);
    pushIfUrl(urls, sub.afterSrc);
    pushIfUrl(urls, sub.panorama360Src);
    pushIfUrl(urls, sub.panorama360BeforeSrc);
  }
  if (urls.size === 0 && parent) {
    pushIfUrl(urls, parent.beforeSrc);
    pushIfUrl(urls, parent.afterSrc);
    pushIfUrl(urls, parent.panorama360Src);
    pushIfUrl(urls, parent.panorama360BeforeSrc);
  }
  return Array.from(urls);
}

export function extractImageUrlsFromServices(
  services: ServiceCategory[] | null | undefined
): string[] {
  if (!Array.isArray(services)) return [];
  const urls = new Set<string>();
  for (const svc of services) {
    if (!svc || svc.isActive === false) continue;
    pushIfUrl(urls, svc.heroImage);
    pushIfUrl(urls, svc.beforeSrc);
    pushIfUrl(urls, svc.afterSrc);
  }
  return Array.from(urls);
}

export function extractImageUrlsFromGalleryTabs(
  tabs: GalleryTab[] | null | undefined
): string[] {
  if (!Array.isArray(tabs)) return [];
  const urls = new Set<string>();
  for (const tab of tabs) {
    if (!tab || !Array.isArray(tab.items)) continue;
    for (const item of tab.items) {
      if (!item || is360GalleryItem(item)) continue;
      pushIfUrl(urls, item.beforeSrc);
      pushIfUrl(urls, item.afterSrc);
    }
  }
  return Array.from(urls);
}

async function checkCloudinaryQuotaBlocked(
  bypassCache: boolean = false
): Promise<{ blocked: boolean; error?: string }> {
  if (typeof window !== "undefined") {
    return { blocked: false };
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    return { blocked: false };
  }

  if (!bypassCache && quotaCache && quotaCache.expiresAt > Date.now()) {
    return { blocked: quotaCache.blocked, error: quotaCache.error };
  }

  try {
    const authHeader = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/usage`,
      {
        headers: {
          Authorization: `Basic ${authHeader}`,
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      }
    );

    if (!response.ok) {
      // Do not falsely block site solely on Admin API rate limit unless 401/403
      if (response.status === 401 || response.status === 403) {
        const res = {
          blocked: true,
          error: `Cloudinary credentials rejected (HTTP ${response.status})`,
        };
        quotaCache = { expiresAt: Date.now() + QUOTA_CACHE_TTL_MS, ...res };
        return res;
      }
      return { blocked: false };
    }

    const raw = (await response.json().catch(() => null)) as
      | Record<string, any>
      | null;
    if (!raw) return { blocked: false };

    const creditsUsed = Number(raw.credits?.usage ?? 0);
    const creditsLimit = Number(raw.credits?.limit ?? 25) || 25;
    const usedPercent =
      raw.credits?.used_percent !== undefined
        ? Number(raw.credits.used_percent)
        : (creditsUsed / creditsLimit) * 100;

    const blocked = usedPercent >= 100;
    const res = {
      blocked,
      error: blocked
        ? `Cloudinary monthly credit quota reached (${usedPercent.toFixed(1)}%)`
        : undefined,
    };
    quotaCache = { expiresAt: Date.now() + QUOTA_CACHE_TTL_MS, ...res };
    return res;
  } catch {
    return { blocked: false };
  }
}

export async function probeCloudImageUrl(
  rawUrl: string,
  bypassCache: boolean = false
): Promise<{ ok: boolean; url: string; status?: number; reason: string }> {
  const targetUrl = unwrapProxyUrl(rawUrl);
  if (!isCloudImageUrl(targetUrl)) {
    return {
      ok: false,
      url: rawUrl,
      reason: "URL is not a valid HTTPS cloud image URL",
    };
  }

  if (!bypassCache) {
    const cached = probeCache.get(targetUrl);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        ok: cached.ok,
        url: rawUrl,
        status: cached.status,
        reason: cached.reason,
      };
    }
  }

  try {
    let res = await fetch(targetUrl, {
      method: "HEAD",
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });

    if (res.status === 405 || res.status === 501) {
      res = await fetch(targetUrl, {
        method: "GET",
        headers: { Range: "bytes=0-0" },
        cache: "no-store",
        redirect: "follow",
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      });
    }

    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    const isImageContentType =
      !contentType ||
      contentType.startsWith("image/") ||
      contentType.includes("octet-stream");

    if (!res.ok) {
      const entry: ProbeCacheEntry = {
        expiresAt: Date.now() + 15_000, // short cache on failure so refresh recovers quickly
        ok: false,
        status: res.status,
        reason: `HTTP ${res.status} ${res.statusText || "Error"}`.trim(),
      };
      probeCache.set(targetUrl, entry);
      return { ok: false, url: rawUrl, status: res.status, reason: entry.reason };
    }

    if (!isImageContentType) {
      const entry: ProbeCacheEntry = {
        expiresAt: Date.now() + 15_000,
        ok: false,
        status: res.status,
        reason: `Unexpected non-image Content-Type: ${contentType}`,
      };
      probeCache.set(targetUrl, entry);
      return { ok: false, url: rawUrl, status: res.status, reason: entry.reason };
    }

    const okEntry: ProbeCacheEntry = {
      expiresAt: Date.now() + PROBE_CACHE_TTL_MS,
      ok: true,
      status: res.status,
      reason: "OK",
    };
    probeCache.set(targetUrl, okEntry);
    return { ok: true, url: rawUrl, status: res.status, reason: "OK" };
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : "Network error probing cloud image";
    probeCache.set(targetUrl, {
      expiresAt: Date.now() + 15_000,
      ok: false,
      reason,
    });
    return { ok: false, url: rawUrl, reason };
  }
}

export async function verifyStrictCloudImages(
  urls: string[],
  options: {
    requireAtLeastOne?: boolean;
    bypassCache?: boolean;
    probeRemote?: boolean;
  } = {}
): Promise<CloudCheckDiagnostic> {
  const {
    requireAtLeastOne = true,
    bypassCache = false,
    probeRemote = typeof window === "undefined",
  } = options;

  const uniqueUrls = Array.from(
    new Set(
      urls
        .map((u) => normalizeLegacyCloudUrl(u))
        .filter((u) => Boolean(u) && !is360ImageUrl(u))
    )
  );

  if (uniqueUrls.length === 0) {
    if (requireAtLeastOne) {
      return {
        ok: false,
        totalChecked: 0,
        error: "No cloud image URLs were returned from the backend.",
      };
    }
    return { ok: true, totalChecked: 0 };
  }

  const nonCloudUrls = uniqueUrls.filter((u) => !isCloudImageUrl(u));
  if (isStrictCloudImagesEnabled() && nonCloudUrls.length > 0) {
    return {
      ok: false,
      totalChecked: uniqueUrls.length,
      nonCloudUrls,
      error: `${nonCloudUrls.length} image(s) are not served from cloud HTTPS storage.`,
    };
  }

  const usesCloudinary = uniqueUrls.some((u) =>
    u.toLowerCase().includes("res.cloudinary.com")
  );
  if (usesCloudinary && probeRemote) {
    const quota = await checkCloudinaryQuotaBlocked(bypassCache);
    if (quota.blocked) {
      return {
        ok: false,
        totalChecked: uniqueUrls.length,
        cloudinaryBlocked: true,
        error: quota.error || "Cloudinary quota exceeded or credentials blocked.",
      };
    }
  }

  if (!probeRemote) {
    return { ok: true, totalChecked: uniqueUrls.length };
  }

  const urlsToProbe = uniqueUrls
    .filter((u) => isCloudImageUrl(u))
    .slice(0, MAX_PROBED_URLS_PER_CHECK);

  const results = await Promise.all(
    urlsToProbe.map((u) => probeCloudImageUrl(u, bypassCache))
  );
  const failedUrls: FailedCloudImage[] = results
    .filter((r) => !r.ok)
    .map((r) => ({ url: r.url, reason: r.reason, status: r.status }));

  if (failedUrls.length > 0) {
    return {
      ok: false,
      totalChecked: urlsToProbe.length,
      failedUrls,
      error: `${failedUrls.length} cloud image(s) failed reachability check.`,
    };
  }

  return {
    ok: true,
    totalChecked: urlsToProbe.length,
  };
}

export interface BackendRequirementCheck {
  name: string;
  endpoint: string;
  result: FetchResult<unknown>;
  requireNonEmpty?: boolean;
}

export interface StrictGateEvaluation {
  ok: boolean;
  badge?: string;
  title?: string;
  message?: string;
  errorCode?: string;
  alertInput?: UnderWorkAlertInput;
  imageWarning?: CloudCheckDiagnostic;
}

function isResultPopulated(data: unknown): boolean {
  if (data === null || data === undefined) return false;
  if (Array.isArray(data)) return data.length > 0;
  if (typeof data === "object") return Object.keys(data).length > 0;
  return Boolean(data);
}

export async function evaluateStrictPageGate(params: {
  route: string;
  pageLabel: string;
  backendChecks: BackendRequirementCheck[];
  imageUrls: string[];
  requireCloudImages?: boolean;
  bypassCache?: boolean;
  triggerSource?: "ssr_gate" | "client_gate";
}): Promise<StrictGateEvaluation> {
  const {
    route,
    pageLabel,
    backendChecks,
    imageUrls,
    requireCloudImages = true,
    bypassCache = false,
    triggerSource = typeof window === "undefined" ? "ssr_gate" : "client_gate",
  } = params;

  for (const check of backendChecks) {
    const res = check.result;
    const missingData =
      check.requireNonEmpty !== false && !isResultPopulated(res.data);

    if (res.status === "error" || (res.status === "not_found" && check.requireNonEmpty !== false) || missingData) {
      const reasonCode =
        res.status === "error" ? "BACKEND_UNAVAILABLE" : "BACKEND_EMPTY_DATA";
      const errorMsg =
        res.error ||
        `${check.name} returned ${res.status === "not_found" ? "not found" : "empty data"} from backend.`;
      const backendDiagnostic: BackendCheckDiagnostic = {
        ok: false,
        endpoint: check.endpoint,
        status: res.status,
        error: errorMsg,
      };

      return {
        ok: false,
        badge: "SYSTEM // UNDER WORK",
        title: `${pageLabel} Is Currently Under Work`,
        message:
          "We could not verify live backend data for this page right now. Please click Refresh to retry or contact our 24/7 studio desk.",
        errorCode: reasonCode,
        alertInput: {
          route,
          triggerSource,
          reasonCode,
          errorCode: reasonCode,
          message: errorMsg,
          backendCheck: backendDiagnostic,
          cloudCheck: { ok: true, totalChecked: 0 },
        },
      };
    }
  }

  const cloudCheck = await verifyStrictCloudImages(imageUrls, {
    requireAtLeastOne: requireCloudImages,
    bypassCache,
    probeRemote: typeof window === "undefined",
  });

  // Never take down an entire page with "Under Work" because of an image load/check error;
  // individual images degrade gracefully in the UI. Log diagnostics for visibility.
  if (!cloudCheck.ok) {
    console.warn(
      `[strictContentGuard] Image check warning on ${route} (page still rendered): ${cloudCheck.error || "Cloud image warning"}`,
      {
        failedUrls: cloudCheck.failedUrls,
        nonCloudUrls: cloudCheck.nonCloudUrls,
        cloudinaryBlocked: cloudCheck.cloudinaryBlocked,
      }
    );
    return { ok: true, imageWarning: cloudCheck };
  }

  return { ok: true };
}
