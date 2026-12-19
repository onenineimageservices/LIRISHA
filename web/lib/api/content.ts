import { cache } from "react";
import { apiClient, clearClientApiCache } from "./client";
import { ApiError } from "./errors";
import { ENDPOINTS } from "./endpoints";
import { APP_CONFIG } from "@/constants/config";
import {
  readSsrStaleCache,
  triggerBackgroundWarmup,
  writeSsrStaleCache,
} from "./staleCache";
import { FALLBACK_SERVICES } from "./fallbackServices";
import {
  FALLBACK_GALLERY_TABS,
  FALLBACK_SETTINGS,
  getStaticFallbackPage,
  getStaticFallbackServiceBySlug,
} from "./fallbackPages";
import {
  sanitizePageContent,
  sanitizeSiteSettings,
} from "@/lib/strict/freshDataValidator";
import {
  ServiceCategory,
  ResourceArticle,
  TestimonialItem,
  GalleryTab,
  PageContent,
  SiteSettingsMap,
  AuditLogItem,
  AuditLogListResponse,
} from "@/types/content";

const PUBLIC_TIMEOUT_MS = 14_500;

const dedupe = <T extends (...args: any[]) => any>(fn: T): T => {
  if (typeof cache === "function" && typeof window === "undefined") {
    return cache(fn);
  }
  return fn;
};

export type FetchStatus = "ok" | "not_found" | "error";

export interface FetchResult<T> {
  data: T | null;
  status: FetchStatus;
  error?: string;
  source?: "live" | "stale_cache" | "static_fallback";
  stale?: boolean;
  latencyMs?: number;
}

function classifyError(err: unknown): {
  status: FetchStatus;
  message: string;
  latencyMs?: number;
} {
  if (err instanceof ApiError) {
    if (err.status === 404) {
      return { status: "not_found", message: err.message, latencyMs: err.latencyMs };
    }
    return { status: "error", message: err.message, latencyMs: err.latencyMs };
  }
  return {
    status: "error",
    message: err instanceof Error ? err.message : "Backend service unavailable",
  };
}

function resolveSsrFallback<T>(params: {
  cacheKey: string;
  endpoint: string;
  errorMsg: string;
  latencyMs?: number;
  staticFallback?: T | null;
}): FetchResult<T> | null {
  if (typeof window !== "undefined") return null;

  const baseUrl = APP_CONFIG.apiUrl.replace(/\/$/, "");
  const cleanEndpoint = params.endpoint.startsWith("/")
    ? params.endpoint
    : `/${params.endpoint}`;
  triggerBackgroundWarmup(`${baseUrl}${cleanEndpoint}`, params.cacheKey);

  const cached = readSsrStaleCache<T>(params.cacheKey);
  if (cached) {
    console.warn(
      `[SSR SWR] Serving stale_cache for ${params.endpoint} (ageMs=${cached.ageMs}, latencyMs=${params.latencyMs ?? 0}): ${params.errorMsg}`
    );
    return {
      data: cached.data,
      status: "ok",
      source: "stale_cache",
      stale: true,
      latencyMs: params.latencyMs,
    };
  }

  if (params.staticFallback !== undefined && params.staticFallback !== null) {
    console.warn(
      `[SSR SWR] Serving static_fallback for ${params.endpoint} (latencyMs=${params.latencyMs ?? 0}): ${params.errorMsg}`
    );
    return {
      data: params.staticFallback,
      status: "ok",
      source: "static_fallback",
      stale: true,
      latencyMs: params.latencyMs,
    };
  }

  return null;
}

export function notifyCmsUpdate(type: "services" | "pages" | "settings" | "gallery") {
  clearClientApiCache();
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new CustomEvent("lirisha_cms_update", { detail: { type } }));
    } catch {}
    // Purge Next.js ISR / fetch cache in the background so live pages reflect edits immediately
    fetch("/api/revalidate", { method: "POST" }).catch(() => {});
  }
}

const publicGetOptions = (tag: string, skipClientCache: boolean = false) => ({
  timeoutMs: PUBLIC_TIMEOUT_MS,
  tags: ["cms", tag],
  skipClientCache,
});

/**
 * Service API Methods - Strictly backed by PostgreSQL backend data
 */
export const getServicesResult = dedupe(
  async (
    skipClientCache: boolean = false,
    includeHidden: boolean = false
  ): Promise<FetchResult<ServiceCategory[]>> => {
    const startedAt = Date.now();
    try {
      const data = await apiClient.get<ServiceCategory[]>(
        ENDPOINTS.SERVICES.BASE,
        {
          ...publicGetOptions(includeHidden ? "services:admin" : "services", skipClientCache),
          ...(includeHidden ? { params: { include_hidden: "1" } } : {}),
        }
      );
      const list = Array.isArray(data) ? data : [];
      const latencyMs = Date.now() - startedAt;
      if (!includeHidden && list.length > 0) {
        writeSsrStaleCache("services:all", list);
      }
      return { data: list, status: "ok", source: "live", latencyMs };
    } catch (err) {
      const classified = classifyError(err);
      const latencyMs = classified.latencyMs ?? Date.now() - startedAt;
      if (!includeHidden && classified.status === "error") {
        const swr = resolveSsrFallback<ServiceCategory[]>({
          cacheKey: "services:all",
          endpoint: ENDPOINTS.SERVICES.BASE,
          errorMsg: classified.message,
          latencyMs,
          staticFallback: FALLBACK_SERVICES,
        });
        if (swr) return swr;
      }
      return {
        data: null,
        status: classified.status,
        error: classified.message,
        latencyMs,
      };
    }
  }
);

export const getServices = dedupe(async (skipClientCache: boolean = false): Promise<ServiceCategory[]> => {
  const res = await getServicesResult(skipClientCache, false);
  return res.data ?? [];
});

export async function getAdminServices(skipClientCache: boolean = true): Promise<ServiceCategory[]> {
  const res = await getServicesResult(skipClientCache, true);
  return res.data ?? [];
}

export const getServiceResultBySlug = dedupe(
  async (
    slug: string,
    skipClientCache: boolean = false,
    includeHidden: boolean = false
  ): Promise<FetchResult<ServiceCategory>> => {
    const startedAt = Date.now();
    const endpoint = ENDPOINTS.SERVICES.BY_SLUG(slug);
    const cacheKey = `services:slug:${slug}`;
    try {
      const data = await apiClient.get<ServiceCategory>(
        endpoint,
        {
          ...publicGetOptions(`service:${slug}`, skipClientCache),
          ...(includeHidden ? { params: { include_hidden: "1" } } : {}),
        }
      );
      const latencyMs = Date.now() - startedAt;
      if (data && data.name) {
        if (!includeHidden) {
          writeSsrStaleCache(cacheKey, data);
        }
        return { data, status: "ok", source: "live", latencyMs };
      }
      return { data: null, status: "not_found", latencyMs };
    } catch (err) {
      const classified = classifyError(err);
      const latencyMs = classified.latencyMs ?? Date.now() - startedAt;
      if (!includeHidden && classified.status === "error") {
        const swr = resolveSsrFallback<ServiceCategory>({
          cacheKey,
          endpoint,
          errorMsg: classified.message,
          latencyMs,
          staticFallback: getStaticFallbackServiceBySlug(slug),
        });
        if (swr) return swr;
      }
      return {
        data: null,
        status: classified.status,
        error: classified.message,
        latencyMs,
      };
    }
  }
);

export const getServiceBySlug = dedupe(async (slug: string): Promise<ServiceCategory | null> => {
  const res = await getServiceResultBySlug(slug);
  return res.data;
});

export async function saveService(service: ServiceCategory): Promise<ServiceCategory> {
  const saved = await apiClient.put<ServiceCategory>(ENDPOINTS.SERVICES.BY_SLUG(service.id), service);
  notifyCmsUpdate("services");
  return saved;
}

export async function deleteService(id: string): Promise<{ id: string }> {
  const res = await apiClient.delete<{ id: string }>(ENDPOINTS.SERVICES.BY_SLUG(id));
  notifyCmsUpdate("services");
  return res;
}

export async function reorderServices(
  items: { id: string; displayOrder: number }[]
): Promise<ServiceCategory[]> {
  const updated = await apiClient.put<ServiceCategory[]>(ENDPOINTS.SERVICES.REORDER, { items });
  notifyCmsUpdate("services");
  return Array.isArray(updated) ? updated : [];
}

/**
 * Resources API Methods (Articles, Blogs, Case Studies)
 */
export const getResources = dedupe(async (category?: string): Promise<ResourceArticle[]> => {
  const cacheKey = `resources:${category || "all"}`;
  try {
    const data = await apiClient.get<ResourceArticle[]>(ENDPOINTS.RESOURCES.BASE, {
      ...publicGetOptions(cacheKey),
      ...(category ? { params: { category } } : {}),
    });
    if (Array.isArray(data) && data.length > 0) {
      writeSsrStaleCache(cacheKey, data);
    }
    return data;
  } catch {
    return readSsrStaleCache<ResourceArticle[]>(cacheKey)?.data ?? [];
  }
});

export const getResourceBySlug = dedupe(async (slug: string): Promise<ResourceArticle | null> => {
  const cacheKey = `resource:${slug}`;
  try {
    const data = await apiClient.get<ResourceArticle>(
      ENDPOINTS.RESOURCES.BY_SLUG(slug),
      publicGetOptions(cacheKey)
    );
    if (data) writeSsrStaleCache(cacheKey, data);
    return data;
  } catch {
    return readSsrStaleCache<ResourceArticle>(cacheKey)?.data ?? null;
  }
});

export async function saveResource(resource: ResourceArticle): Promise<ResourceArticle> {
  const saved = await apiClient.put<ResourceArticle>(
    ENDPOINTS.RESOURCES.BY_SLUG(resource.id),
    resource
  );
  clearClientApiCache();
  return saved;
}

export async function deleteResource(id: string): Promise<{ id: string }> {
  const res = await apiClient.delete<{ id: string }>(ENDPOINTS.RESOURCES.BY_SLUG(id));
  clearClientApiCache();
  return res;
}

/**
 * Testimonials API Method
 */
export const getTestimonials = dedupe(async (): Promise<TestimonialItem[]> => {
  try {
    const data = await apiClient.get<TestimonialItem[]>(
      ENDPOINTS.RESOURCES.TESTIMONIALS,
      publicGetOptions("testimonials")
    );
    if (Array.isArray(data) && data.length > 0) {
      writeSsrStaleCache("testimonials:all", data);
    }
    return data;
  } catch {
    return readSsrStaleCache<TestimonialItem[]>("testimonials:all")?.data ?? [];
  }
});

export async function saveTestimonial(testimonial: TestimonialItem): Promise<TestimonialItem> {
  const saved = await apiClient.put<TestimonialItem>(
    `${ENDPOINTS.RESOURCES.TESTIMONIALS}/${testimonial.id}`,
    testimonial
  );
  clearClientApiCache();
  return saved;
}

export async function deleteTestimonial(id: string): Promise<{ id: string }> {
  const res = await apiClient.delete<{ id: string }>(
    `${ENDPOINTS.RESOURCES.TESTIMONIALS}/${id}`
  );
  clearClientApiCache();
  return res;
}

/**
 * Gallery API Method
 */
export const getGalleryTabsResult = dedupe(
  async (skipClientCache: boolean = false): Promise<FetchResult<GalleryTab[]>> => {
    const startedAt = Date.now();
    try {
      const tabs = await apiClient.get<GalleryTab[]>(
        ENDPOINTS.GALLERY.BASE,
        publicGetOptions("gallery", skipClientCache)
      );
      const list = Array.isArray(tabs) ? tabs : [];
      const latencyMs = Date.now() - startedAt;
      if (list.length > 0) {
        writeSsrStaleCache("gallery:all", list);
      }
      return { data: list, status: "ok", source: "live", latencyMs };
    } catch (err) {
      const classified = classifyError(err);
      const latencyMs = classified.latencyMs ?? Date.now() - startedAt;
      if (classified.status === "error") {
        const swr = resolveSsrFallback<GalleryTab[]>({
          cacheKey: "gallery:all",
          endpoint: ENDPOINTS.GALLERY.BASE,
          errorMsg: classified.message,
          latencyMs,
          staticFallback: FALLBACK_GALLERY_TABS,
        });
        if (swr) return swr;
      }
      return {
        data: null,
        status: classified.status,
        error: classified.message,
        latencyMs,
      };
    }
  }
);

export const getGalleryTabs = dedupe(async (): Promise<GalleryTab[]> => {
  const res = await getGalleryTabsResult();
  return res.data ?? [];
});

export async function saveGalleryTab(tab: GalleryTab): Promise<GalleryTab> {
  const saved = await apiClient.put<GalleryTab>(ENDPOINTS.GALLERY.BY_ID(tab.id), tab);
  notifyCmsUpdate("gallery");
  return saved;
}

export async function deleteGalleryTab(id: string): Promise<{ id: string }> {
  const res = await apiClient.delete<{ id: string }>(ENDPOINTS.GALLERY.BY_ID(id));
  notifyCmsUpdate("gallery");
  return res;
}

export async function reorderGalleryTabs(
  items: { id: string; displayOrder: number }[]
): Promise<GalleryTab[]> {
  const updated = await apiClient.put<GalleryTab[]>(ENDPOINTS.GALLERY.REORDER, { items });
  notifyCmsUpdate("gallery");
  return Array.isArray(updated) ? updated : [];
}

/**
 * Dynamic Pages CMS Method
 */
export const getPages = dedupe(async (): Promise<PageContent[]> => {
  try {
    const data = await apiClient.get<PageContent[]>(
      ENDPOINTS.PAGES.BASE,
      publicGetOptions("pages")
    );
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
});

export const getPageContentResult = dedupe(
  async (slug: string, skipClientCache: boolean = false): Promise<FetchResult<PageContent>> => {
    const startedAt = Date.now();
    const endpoint = ENDPOINTS.PAGES.BY_SLUG(slug);
    const cacheKey = `pages:slug:${slug}`;
    try {
      const page = await apiClient.get<PageContent>(
        endpoint,
        publicGetOptions(`page:${slug}`, skipClientCache)
      );
      const latencyMs = Date.now() - startedAt;
      if (page && page.slug) {
        const cleanPage = sanitizePageContent(page);
        writeSsrStaleCache(cacheKey, cleanPage);
        return { data: cleanPage, status: "ok", source: "live", latencyMs };
      }
      return { data: null, status: "not_found", latencyMs };
    } catch (err) {
      const classified = classifyError(err);
      const latencyMs = classified.latencyMs ?? Date.now() - startedAt;
      if (classified.status === "error") {
        const swr = resolveSsrFallback<PageContent>({
          cacheKey,
          endpoint,
          errorMsg: classified.message,
          latencyMs,
          staticFallback: getStaticFallbackPage(slug),
        });
        if (swr && swr.data) {
          return { ...swr, data: sanitizePageContent(swr.data) };
        }
        if (swr) return swr;
      }
      return {
        data: null,
        status: classified.status,
        error: classified.message,
        latencyMs,
      };
    }
  }
);

export const getPageContent = dedupe(async (slug: string): Promise<PageContent | null> => {
  const res = await getPageContentResult(slug);
  return res.data;
});

export async function savePageContent(page: PageContent): Promise<PageContent> {
  const saved = await apiClient.put<PageContent>(ENDPOINTS.PAGES.BY_SLUG(page.slug), page);
  notifyCmsUpdate("pages");
  return saved;
}

/**
 * Site Settings & Branding API Methods
 */
export const getSettingsResult = dedupe(
  async (skipClientCache: boolean = false): Promise<FetchResult<SiteSettingsMap>> => {
    const startedAt = Date.now();
    try {
      const data = await apiClient.get<SiteSettingsMap>(
        ENDPOINTS.SETTINGS.BASE,
        publicGetOptions("settings", skipClientCache)
      );
      const latencyMs = Date.now() - startedAt;
      if (data && typeof data === "object" && Object.keys(data).length > 0) {
        const { clean, rejectedKeys } = sanitizeSiteSettings(data);
        if (rejectedKeys.length > 0) {
          console.warn(
            `[freshDataValidator] Sanitized ${rejectedKeys.length} legacy setting(s) from /settings:`,
            rejectedKeys
          );
        }
        writeSsrStaleCache("settings:all", clean);
        return { data: clean, status: "ok", source: "live", latencyMs };
      }
      const swr = resolveSsrFallback<SiteSettingsMap>({
        cacheKey: "settings:all",
        endpoint: ENDPOINTS.SETTINGS.BASE,
        errorMsg: "Settings payload returned empty from backend",
        latencyMs,
        staticFallback: FALLBACK_SETTINGS,
      });
      if (swr) {
        return { ...swr, data: sanitizeSiteSettings(swr.data).clean };
      }
      return {
        data: sanitizeSiteSettings(FALLBACK_SETTINGS).clean,
        status: "error",
        error: "Settings payload returned empty from backend",
        latencyMs,
      };
    } catch (err) {
      const classified = classifyError(err);
      const latencyMs = classified.latencyMs ?? Date.now() - startedAt;
      const swr = resolveSsrFallback<SiteSettingsMap>({
        cacheKey: "settings:all",
        endpoint: ENDPOINTS.SETTINGS.BASE,
        errorMsg: classified.message,
        latencyMs,
        staticFallback: FALLBACK_SETTINGS,
      });
      if (swr) {
        return { ...swr, data: sanitizeSiteSettings(swr.data).clean };
      }
      return {
        data: sanitizeSiteSettings(FALLBACK_SETTINGS).clean,
        status: classified.status,
        error: classified.message,
        latencyMs,
      };
    }
  }
);

export const getSettings = dedupe(async (skipClientCache: boolean = false): Promise<SiteSettingsMap> => {
  const res = await getSettingsResult(skipClientCache);
  return sanitizeSiteSettings(res.data).clean;
});

export const getSetting = dedupe(async (key: string): Promise<string> => {
  try {
    const res = await apiClient.get<{ key: string; value: string }>(
      ENDPOINTS.SETTINGS.BY_KEY(key),
      publicGetOptions(`setting:${key}`)
    );
    const { clean } = sanitizeSiteSettings({ [key]: { value: res.value || "" } });
    return clean[key]?.value || "";
  } catch {
    return "";
  }
});

export async function saveSettings(settings: Record<string, any>): Promise<SiteSettingsMap> {
  const saved = await apiClient.put<SiteSettingsMap>(ENDPOINTS.SETTINGS.BASE, { settings });
  notifyCmsUpdate("settings");
  return saved;
}

export async function saveSingleSetting(key: string, value: string, metadata?: any): Promise<any> {
  const saved = await apiClient.put<any>(ENDPOINTS.SETTINGS.BY_KEY(key), { value, metadata });
  notifyCmsUpdate("settings");
  return saved;
}

/**
 * Audit Logs API Methods (bdata, adata, actor, system IP address)
 */
export async function getAuditLogs(params?: {
  entity_type?: string;
  entity_id?: string;
  action?: string;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<AuditLogListResponse> {
  return await apiClient.get<AuditLogListResponse>(ENDPOINTS.LOGS.BASE, { params });
}

export async function getAuditLogById(id: number): Promise<AuditLogItem> {
  return await apiClient.get<AuditLogItem>(ENDPOINTS.LOGS.BY_ID(id));
}
