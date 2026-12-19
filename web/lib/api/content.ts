import { cache } from "react";
import { apiClient, clearClientApiCache } from "./client";
import { ApiError } from "./errors";
import { ENDPOINTS } from "./endpoints";
import { APP_CONFIG } from "@/constants/config";
import { getToken } from "@/lib/auth/token";
import { triggerBackgroundWarmup } from "./staleCache";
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
  source?: "live";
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

/**
 * Strict cloud-only policy: on backend failure we NEVER serve stale cache or
 * static fallback content. We only warm the backend in the background so the
 * visitor's Refresh (under-work state) succeeds once it is awake.
 */
function warmBackendOnFailure(endpoint: string): void {
  if (typeof window !== "undefined") return;
  const baseUrl = APP_CONFIG.apiUrl.replace(/\/$/, "");
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  triggerBackgroundWarmup(`${baseUrl}${cleanEndpoint}`);
}

export function notifyCmsUpdate(type: "services" | "pages" | "settings" | "gallery") {
  clearClientApiCache();
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new CustomEvent("lirisha_cms_update", { detail: { type } }));
    } catch {}
    // Purge Next.js ISR / fetch cache in the background so live pages reflect edits immediately
    const token = getToken();
    fetch("/api/revalidate", {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    }).catch(() => {});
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
      if (!includeHidden && list.length === 0) {
        return { data: null, status: "error", error: "Services catalog returned empty from backend", latencyMs };
      }
      return { data: list, status: "ok", source: "live", latencyMs };
    } catch (err) {
      const classified = classifyError(err);
      const latencyMs = classified.latencyMs ?? Date.now() - startedAt;
      if (classified.status === "error") warmBackendOnFailure(ENDPOINTS.SERVICES.BASE);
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

/**
 * Admin getters propagate backend failures (throw) instead of masking them
 * as empty data, so the CMS can show a real error and never lets an admin
 * "save" over content that merely failed to load. Public getters below keep
 * their existing non-throwing contract for the strict public gate.
 */
export async function getAdminServices(skipClientCache: boolean = true): Promise<ServiceCategory[]> {
  const res = await getServicesResult(skipClientCache, true);
  if (res.status !== "ok" || !res.data) {
    throw new Error(res.error || "Failed to load services from backend");
  }
  return res.data;
}

export const getServiceResultBySlug = dedupe(
  async (
    slug: string,
    skipClientCache: boolean = false,
    includeHidden: boolean = false
  ): Promise<FetchResult<ServiceCategory>> => {
    const startedAt = Date.now();
    const endpoint = ENDPOINTS.SERVICES.BY_SLUG(slug);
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
        return { data, status: "ok", source: "live", latencyMs };
      }
      return { data: null, status: "not_found", latencyMs };
    } catch (err) {
      const classified = classifyError(err);
      const latencyMs = classified.latencyMs ?? Date.now() - startedAt;
      if (classified.status === "error") warmBackendOnFailure(endpoint);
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
  const data = await apiClient.get<ResourceArticle[]>(ENDPOINTS.RESOURCES.BASE, {
    ...publicGetOptions(cacheKey),
    ...(category ? { params: { category } } : {}),
  });
  if (!Array.isArray(data)) throw new Error("Resources payload from backend was not a list");
  return data;
});

export const getResourceBySlug = dedupe(async (slug: string): Promise<ResourceArticle | null> => {
  const cacheKey = `resource:${slug}`;
  try {
    const data = await apiClient.get<ResourceArticle>(
      ENDPOINTS.RESOURCES.BY_SLUG(slug),
      publicGetOptions(cacheKey)
    );
    return data ?? null;
  } catch (err) {
    // A genuine 404 is "no such article"; anything else is a backend
    // failure the caller must see, not a silent empty result.
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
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
  const data = await apiClient.get<TestimonialItem[]>(
    ENDPOINTS.RESOURCES.TESTIMONIALS,
    publicGetOptions("testimonials")
  );
  if (!Array.isArray(data)) throw new Error("Testimonials payload from backend was not a list");
  return data;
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
      if (list.length === 0) {
        return { data: null, status: "error", error: "Gallery returned empty from backend", latencyMs };
      }
      return { data: list, status: "ok", source: "live", latencyMs };
    } catch (err) {
      const classified = classifyError(err);
      const latencyMs = classified.latencyMs ?? Date.now() - startedAt;
      if (classified.status === "error") warmBackendOnFailure(ENDPOINTS.GALLERY.BASE);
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

/**
 * Admin gallery load: an empty gallery is a legitimate state here (unlike
 * the public gate, where empty means failure), but a backend error throws.
 */
export async function getAdminGalleryTabs(skipClientCache: boolean = true): Promise<GalleryTab[]> {
  const tabs = await apiClient.get<GalleryTab[]>(
    ENDPOINTS.GALLERY.BASE,
    publicGetOptions("gallery:admin", skipClientCache)
  );
  if (!Array.isArray(tabs)) throw new Error("Gallery payload from backend was not a list");
  return tabs;
}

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

export const getPages = dedupe(async (): Promise<PageContent[]> => {
  const data = await apiClient.get<PageContent[]>(
    ENDPOINTS.PAGES.BASE,
    publicGetOptions("pages")
  );
  if (!Array.isArray(data)) throw new Error("Pages payload from backend was not a list");
  return data;
});

export const getPageContentResult = dedupe(
  async (slug: string, skipClientCache: boolean = false): Promise<FetchResult<PageContent>> => {
    const startedAt = Date.now();
    const endpoint = ENDPOINTS.PAGES.BY_SLUG(slug);
    try {
      const page = await apiClient.get<PageContent>(
        endpoint,
        publicGetOptions(`page:${slug}`, skipClientCache)
      );
      const latencyMs = Date.now() - startedAt;
      if (page && page.slug) {
        const cleanPage = sanitizePageContent(page);
        return { data: cleanPage, status: "ok", source: "live", latencyMs };
      }
      return { data: null, status: "not_found", latencyMs };
    } catch (err) {
      const classified = classifyError(err);
      const latencyMs = classified.latencyMs ?? Date.now() - startedAt;
      if (classified.status === "error") warmBackendOnFailure(endpoint);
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
        return { data: clean, status: "ok", source: "live", latencyMs };
      }
      warmBackendOnFailure(ENDPOINTS.SETTINGS.BASE);
      return {
        data: null,
        status: "error",
        error: "Settings payload returned empty from backend",
        latencyMs,
      };
    } catch (err) {
      const classified = classifyError(err);
      const latencyMs = classified.latencyMs ?? Date.now() - startedAt;
      warmBackendOnFailure(ENDPOINTS.SETTINGS.BASE);
      return {
        data: null,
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

/** Admin settings load: throws on backend failure/empty instead of returning {}. */
export async function getAdminSettings(skipClientCache: boolean = true): Promise<SiteSettingsMap> {
  const res = await getSettingsResult(skipClientCache);
  if (res.status !== "ok" || !res.data) {
    throw new Error(res.error || "Failed to load settings from backend");
  }
  return res.data;
}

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
