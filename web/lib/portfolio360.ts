import {
  GalleryItem,
  GalleryTab,
  PageContent,
  Portfolio360TabConfig,
} from "@/types/content";

export const PORTFOLIO_360_TAB_ID = "__360__";

export const DEFAULT_PORTFOLIO_360_CONFIG: Portfolio360TabConfig = {
  enabled: true,
  tabLabel: "360° Images",
  tabIcon: "fa-solid fa-street-view",
  heading: "360° Interactive Panorama & Virtual Staging",
  subtitle:
    "Explore side-by-side synchronized Before & After 360° scenes. Drag to look around, scroll to zoom, toggle Sync, or open fullscreen.",
  autoRotate: true,
  mappedCategoryIds: {},
};

export interface Resolved360Item {
  id: string;
  title: string;
  panoramaSrc: string;
  panoramaBeforeSrc?: string;
  categoryId: string;
  categoryName: string;
  ctaText?: string;
  ctaLink?: string;
}

export const DEFAULT_REAL_ESTATE_360_ITEMS: GalleryItem[] = [
  {
    id: "re-360-bedroom1",
    title: "360° Virtual Staging — Modern Bedroom",
    beforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492283/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1.jpg",
    afterSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492290/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1_final.jpg",
    beforeAlt: "Vacant bedroom 360 panorama before virtual staging",
    afterAlt: "Furnished modern bedroom 360 panorama after virtual staging",
    viewMode: "360",
    panoramaBeforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492283/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1.jpg",
    panoramaSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492290/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1_final.jpg",
  },
  {
    id: "re-360-masterbedroom",
    title: "360° Virtual Staging — Master Suite",
    beforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498160/onenine/migrated/portfolio/real_estate/360_virtual_staging/masterbedroom.jpg",
    afterSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498167/onenine/migrated/portfolio/real_estate/360_virtual_staging/masterbedroom_final.jpg",
    beforeAlt: "Empty master bedroom 360 panorama before staging",
    afterAlt: "Staged luxury master bedroom 360 panorama",
    viewMode: "360",
    panoramaBeforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498160/onenine/migrated/portfolio/real_estate/360_virtual_staging/masterbedroom.jpg",
    panoramaSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498167/onenine/migrated/portfolio/real_estate/360_virtual_staging/masterbedroom_final.jpg",
  },
  {
    id: "re-360-kitchen-living",
    title: "360° Virtual Staging — Kitchen & Living Room",
    beforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492296/onenine/migrated/portfolio/real_estate/360_virtual_staging/kitchen.livingroompano.jpg",
    afterSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492304/onenine/migrated/portfolio/real_estate/360_virtual_staging/kitchen.livingroompano_final.jpg",
    beforeAlt: "Empty kitchen and living room 360 panorama",
    afterAlt: "Virtually staged kitchen and living room 360 panorama",
    viewMode: "360",
    panoramaBeforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492296/onenine/migrated/portfolio/real_estate/360_virtual_staging/kitchen.livingroompano.jpg",
    panoramaSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492304/onenine/migrated/portfolio/real_estate/360_virtual_staging/kitchen.livingroompano_final.jpg",
  },
  {
    id: "re-360-open-living",
    title: "360° Virtual Staging — Open Plan Lounge",
    beforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498174/onenine/migrated/portfolio/real_estate/360_virtual_staging/Kitchen.Livingroompano1.jpg",
    afterSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498179/onenine/migrated/portfolio/real_estate/360_virtual_staging/Kitchen.Livingroompano1_final.jpg",
    beforeAlt: "Unfurnished open plan living area 360 panorama",
    afterAlt: "Staged open plan lounge and dining 360 panorama",
    viewMode: "360",
    panoramaBeforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498174/onenine/migrated/portfolio/real_estate/360_virtual_staging/Kitchen.Livingroompano1.jpg",
    panoramaSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498179/onenine/migrated/portfolio/real_estate/360_virtual_staging/Kitchen.Livingroompano1_final.jpg",
  },
  {
    id: "re-360-hallway",
    title: "360° Virtual Staging — Entryway & Hallway",
    beforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498186/onenine/migrated/portfolio/real_estate/360_virtual_staging/hallway.jpg",
    afterSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498191/onenine/migrated/portfolio/real_estate/360_virtual_staging/hallway_final.jpg",
    beforeAlt: "Empty hallway 360 panorama before staging",
    afterAlt: "Styled hallway and entryway 360 panorama",
    viewMode: "360",
    panoramaBeforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498186/onenine/migrated/portfolio/real_estate/360_virtual_staging/hallway.jpg",
    panoramaSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498191/onenine/migrated/portfolio/real_estate/360_virtual_staging/hallway_final.jpg",
  },
  {
    id: "re-360-enhance-1",
    title: "360° Panorama Enhancement — Interior Suite",
    beforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492224/onenine/migrated/portfolio/real_estate/360_enhancement/R0011258_20220813120525.jpg",
    afterSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492249/onenine/migrated/portfolio/real_estate/360_enhancement/R0011258_20220813120525_panoa.jpg",
    beforeAlt: "Raw 360 panorama capture before enhancement",
    afterAlt: "HDR color balanced 360 panorama after enhancement",
    viewMode: "360",
    panoramaBeforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492224/onenine/migrated/portfolio/real_estate/360_enhancement/R0011258_20220813120525.jpg",
    panoramaSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492249/onenine/migrated/portfolio/real_estate/360_enhancement/R0011258_20220813120525_panoa.jpg",
  },
  {
    id: "re-360-enhance-2",
    title: "360° Panorama Enhancement — Living & Window Pull",
    beforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492269/onenine/migrated/portfolio/real_estate/360_enhancement/R0011263_20220813120950.jpg",
    afterSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492276/onenine/migrated/portfolio/real_estate/360_enhancement/R0011263_20220813120950_panoa.jpg",
    beforeAlt: "Raw 360 interior panorama before window pull",
    afterAlt: "Balanced 360 interior panorama after HDR & window recovery",
    viewMode: "360",
    panoramaBeforeSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492269/onenine/migrated/portfolio/real_estate/360_enhancement/R0011263_20220813120950.jpg",
    panoramaSrc: "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492276/onenine/migrated/portfolio/real_estate/360_enhancement/R0011263_20220813120950_panoa.jpg",
  },
];

export function parsePortfolio360Config(
  pageData?: PageContent | null
): Portfolio360TabConfig {
  const sec = pageData?.sections?.find((s: any) => s.type === "tab_360_config");
  if (!sec) {
    return {
      ...DEFAULT_PORTFOLIO_360_CONFIG,
      mappedCategoryIds: {},
    };
  }
  return {
    enabled: sec.enabled !== false,
    tabLabel:
      typeof sec.tabLabel === "string" && sec.tabLabel.trim()
        ? sec.tabLabel.trim()
        : DEFAULT_PORTFOLIO_360_CONFIG.tabLabel,
    tabIcon:
      typeof sec.tabIcon === "string" && sec.tabIcon.trim()
        ? sec.tabIcon.trim()
        : DEFAULT_PORTFOLIO_360_CONFIG.tabIcon,
    heading:
      typeof sec.heading === "string" && sec.heading.trim()
        ? sec.heading.trim()
        : DEFAULT_PORTFOLIO_360_CONFIG.heading,
    subtitle:
      typeof sec.subtitle === "string" && sec.subtitle.trim()
        ? sec.subtitle.trim()
        : DEFAULT_PORTFOLIO_360_CONFIG.subtitle,
    autoRotate: sec.autoRotate !== false,
    tabOrder:
      typeof sec.tabOrder === "number" && Number.isFinite(sec.tabOrder)
        ? Math.max(0, Math.floor(sec.tabOrder))
        : undefined,
    mappedCategoryIds:
      sec.mappedCategoryIds && typeof sec.mappedCategoryIds === "object"
        ? { ...sec.mappedCategoryIds }
        : {},
  };
}

export function sortGalleryTabsByOrder(tabs: GalleryTab[]): GalleryTab[] {
  return [...(tabs || [])].sort((a, b) => {
    const orderA =
      typeof a.displayOrder === "number" ? a.displayOrder : Number.MAX_SAFE_INTEGER;
    const orderB =
      typeof b.displayOrder === "number" ? b.displayOrder : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return 0;
  });
}

export type OrderedPortfolioTabEntry =
  | { kind: "category"; id: string; tab: GalleryTab }
  | { kind: "360"; id: typeof PORTFOLIO_360_TAB_ID };

export function buildOrderedPortfolioTabEntries(
  tabs: GalleryTab[],
  config: Portfolio360TabConfig
): OrderedPortfolioTabEntry[] {
  const sorted = sortGalleryTabsByOrder(tabs);
  const entries: OrderedPortfolioTabEntry[] = sorted.map((tab) => ({
    kind: "category",
    id: tab.id,
    tab,
  }));

  if (config.enabled !== false) {
    const insertAt =
      typeof config.tabOrder === "number" && Number.isFinite(config.tabOrder)
        ? Math.max(0, Math.min(entries.length, Math.floor(config.tabOrder)))
        : entries.length;
    entries.splice(insertAt, 0, { kind: "360", id: PORTFOLIO_360_TAB_ID });
  }

  return entries;
}

export const LEGACY_360_CLOUDINARY_MAP: Record<string, string> = {
  "/portfolio/real estate/360 virtual staging/bedroom1.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492283/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1.jpg",
  "/portfolio/real estate/360 virtual staging/bedroom1_final.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492290/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1_final.jpg",
  "/portfolio/real estate/360 virtual staging/masterbedroom.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498160/onenine/migrated/portfolio/real_estate/360_virtual_staging/masterbedroom.jpg",
  "/portfolio/real estate/360 virtual staging/masterbedroom_final.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498167/onenine/migrated/portfolio/real_estate/360_virtual_staging/masterbedroom_final.jpg",
  "/portfolio/real estate/360 virtual staging/kitchen.livingroompano.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492296/onenine/migrated/portfolio/real_estate/360_virtual_staging/kitchen.livingroompano.jpg",
  "/portfolio/real estate/360 virtual staging/kitchen.livingroompano_final.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492304/onenine/migrated/portfolio/real_estate/360_virtual_staging/kitchen.livingroompano_final.jpg",
  "/portfolio/real estate/360 virtual staging/kitchen.livingroompano1.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498174/onenine/migrated/portfolio/real_estate/360_virtual_staging/Kitchen.Livingroompano1.jpg",
  "/portfolio/real estate/360 virtual staging/kitchen.livingroompano1_final.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498179/onenine/migrated/portfolio/real_estate/360_virtual_staging/Kitchen.Livingroompano1_final.jpg",
  "/portfolio/real estate/360 virtual staging/hallway.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498186/onenine/migrated/portfolio/real_estate/360_virtual_staging/hallway.jpg",
  "/portfolio/real estate/360 virtual staging/hallway_final.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498191/onenine/migrated/portfolio/real_estate/360_virtual_staging/hallway_final.jpg",
  "/portfolio/real estate/360 enhancement/r0011258_20220813120525.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492224/onenine/migrated/portfolio/real_estate/360_enhancement/R0011258_20220813120525.jpg",
  "/portfolio/real estate/360 enhancement/r0011258_20220813120525_panoa.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492249/onenine/migrated/portfolio/real_estate/360_enhancement/R0011258_20220813120525_panoa.jpg",
  "/portfolio/real estate/360 enhancement/r0011263_20220813120950.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492269/onenine/migrated/portfolio/real_estate/360_enhancement/R0011263_20220813120950.jpg",
  "/portfolio/real estate/360 enhancement/r0011263_20220813120950_panoa.jpg":
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492276/onenine/migrated/portfolio/real_estate/360_enhancement/R0011263_20220813120950_panoa.jpg",
};

export function normalizeLegacyCloudUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  const mapped = LEGACY_360_CLOUDINARY_MAP[trimmed.toLowerCase()];
  return mapped || trimmed;
}

export function is360GalleryItem(item: GalleryItem): boolean {
  if (!item) return false;
  if (item.viewMode === "360") return true;
  if (item.panoramaSrc?.trim() || item.panoramaBeforeSrc?.trim()) return true;
  const afterLower = (item.afterSrc || "").toLowerCase();
  const beforeLower = (item.beforeSrc || "").toLowerCase();
  return (
    afterLower.includes("/360 ") ||
    afterLower.includes("/360_") ||
    beforeLower.includes("/360 ") ||
    beforeLower.includes("/360_")
  );
}

export function getNon360ItemsForTab(tab: GalleryTab): GalleryItem[] {
  return (tab?.items || []).filter((item) => !is360GalleryItem(item));
}

export function isRealEstateTab(tab: GalleryTab): boolean {
  const idLower = (tab.id || "").toLowerCase();
  const nameLower = (tab.name || "").toLowerCase();
  return idLower === "tab-real-estate" || nameLower.includes("real estate");
}

export function isCategoryMappedTo360(
  tab: GalleryTab,
  config: Portfolio360TabConfig
): boolean {
  const explicit = config.mappedCategoryIds?.[tab.id];
  if (typeof explicit === "boolean") {
    return explicit;
  }
  // Smart default before explicit mapping is saved:
  // Real Estate or any category named with 360 or containing explicit 360 items
  if (isRealEstateTab(tab)) return true;
  if ((tab.name || "").toLowerCase().includes("360")) return true;
  return (tab.items || []).some((item) => item.viewMode === "360" || Boolean(item.panoramaSrc?.trim()));
}

export function get360ItemsForTab(tab: GalleryTab): Resolved360Item[] {
  const explicitItems = (tab.items || []).filter(is360GalleryItem);
  const resolved: Resolved360Item[] = [];
  const seenSrcs = new Set<string>();

  for (const item of explicitItems) {
    const panoSrc = normalizeLegacyCloudUrl(
      item.panoramaSrc || item.afterSrc || item.panoramaBeforeSrc || item.beforeSrc || ""
    );
    if (!panoSrc) continue;
    const rawBefore = normalizeLegacyCloudUrl(
      item.panoramaBeforeSrc || item.beforeSrc || ""
    );
    const panoBefore = rawBefore && rawBefore !== panoSrc ? rawBefore : undefined;
    seenSrcs.add(panoSrc.toLowerCase());
    resolved.push({
      id: `${tab.id}::${item.id}`,
      title: item.title || "360° Panorama",
      panoramaSrc: panoSrc,
      panoramaBeforeSrc: panoBefore,
      categoryId: tab.id,
      categoryName: tab.name,
      ctaText: item.ctaText,
      ctaLink: item.ctaLink,
    });
  }

  return resolved;
}

export function getMapped360Items(
  tabs: GalleryTab[],
  config: Portfolio360TabConfig
): {
  mappedTabs: GalleryTab[];
  items: Resolved360Item[];
} {
  const mappedTabs = tabs.filter((tab) => isCategoryMappedTo360(tab, config));
  const items = mappedTabs.flatMap((tab) => get360ItemsForTab(tab));
  return { mappedTabs, items };
}
