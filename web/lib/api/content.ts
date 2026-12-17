import { cache } from "react";
import { apiClient, clearClientApiCache } from "./client";
import { ApiError } from "./errors";
import { ENDPOINTS } from "./endpoints";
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
}

function classifyError(err: unknown): { status: FetchStatus; message: string } {
  if (err instanceof ApiError) {
    if (err.status === 404) {
      return { status: "not_found", message: err.message };
    }
    return { status: "error", message: err.message };
  }
  return {
    status: "error",
    message: err instanceof Error ? err.message : "Backend service unavailable",
  };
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
    try {
      const data = await apiClient.get<ServiceCategory[]>(
        ENDPOINTS.SERVICES.BASE,
        {
          ...publicGetOptions(includeHidden ? "services:admin" : "services", skipClientCache),
          ...(includeHidden ? { params: { include_hidden: "1" } } : {}),
        }
      );
      return { data: Array.isArray(data) ? data : [], status: "ok" };
    } catch (err) {
      const classified = classifyError(err);
      return { data: null, status: classified.status, error: classified.message };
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
    try {
      const data = await apiClient.get<ServiceCategory>(
        ENDPOINTS.SERVICES.BY_SLUG(slug),
        {
          ...publicGetOptions(`service:${slug}`, skipClientCache),
          ...(includeHidden ? { params: { include_hidden: "1" } } : {}),
        }
      );
      if (data && data.name) {
        return { data, status: "ok" };
      }
      return { data: null, status: "not_found" };
    } catch (err) {
      const classified = classifyError(err);
      return { data: null, status: classified.status, error: classified.message };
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
  try {
    return await apiClient.get<ResourceArticle[]>(ENDPOINTS.RESOURCES.BASE, {
      ...publicGetOptions(`resources:${category || "all"}`),
      ...(category ? { params: { category } } : {}),
    });
  } catch {
    return [];
  }
});

export const getResourceBySlug = dedupe(async (slug: string): Promise<ResourceArticle | null> => {
  try {
    return await apiClient.get<ResourceArticle>(
      ENDPOINTS.RESOURCES.BY_SLUG(slug),
      publicGetOptions(`resource:${slug}`)
    );
  } catch {
    return null;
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
    return await apiClient.get<TestimonialItem[]>(
      ENDPOINTS.RESOURCES.TESTIMONIALS,
      publicGetOptions("testimonials")
    );
  } catch {
    return [];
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
    try {
      const tabs = await apiClient.get<GalleryTab[]>(
        ENDPOINTS.GALLERY.BASE,
        publicGetOptions("gallery", skipClientCache)
      );
      return { data: Array.isArray(tabs) ? tabs : [], status: "ok" };
    } catch (err) {
      const classified = classifyError(err);
      return { data: null, status: classified.status, error: classified.message };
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
    try {
      const page = await apiClient.get<PageContent>(
        ENDPOINTS.PAGES.BY_SLUG(slug),
        publicGetOptions(`page:${slug}`, skipClientCache)
      );
      if (page && page.slug) {
        return { data: page, status: "ok" };
      }
      return { data: null, status: "not_found" };
    } catch (err) {
      const classified = classifyError(err);
      return { data: null, status: classified.status, error: classified.message };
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
    try {
      const data = await apiClient.get<SiteSettingsMap>(
        ENDPOINTS.SETTINGS.BASE,
        publicGetOptions("settings", skipClientCache)
      );
      if (data && typeof data === "object" && Object.keys(data).length > 0) {
        return { data, status: "ok" };
      }
      return {
        data: data && typeof data === "object" ? data : {},
        status: "error",
        error: "Settings payload returned empty from backend",
      };
    } catch (err) {
      const classified = classifyError(err);
      return { data: null, status: classified.status, error: classified.message };
    }
  }
);

export const getSettings = dedupe(async (skipClientCache: boolean = false): Promise<SiteSettingsMap> => {
  const res = await getSettingsResult(skipClientCache);
  return res.data ?? {};
});

export const getSetting = dedupe(async (key: string): Promise<string> => {
  try {
    const res = await apiClient.get<{ key: string; value: string }>(
      ENDPOINTS.SETTINGS.BY_KEY(key),
      publicGetOptions(`setting:${key}`)
    );
    return res.value || "";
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
