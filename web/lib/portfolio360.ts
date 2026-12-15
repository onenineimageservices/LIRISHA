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
    beforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1.jpg",
    afterSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1_final.jpg",
    beforeAlt: "Vacant bedroom 360 panorama before virtual staging",
    afterAlt: "Furnished modern bedroom 360 panorama after virtual staging",
    viewMode: "360",
    panoramaBeforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1.jpg",
    panoramaSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1_final.jpg",
  },
  {
    id: "re-360-masterbedroom",
    title: "360° Virtual Staging — Master Suite",
    beforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/masterbedroom.jpg",
    afterSrc: "/Portfolio/Real Estate/360 Virtual Staging/masterbedroom_final.jpg",
    beforeAlt: "Empty master bedroom 360 panorama before staging",
    afterAlt: "Staged luxury master bedroom 360 panorama",
    viewMode: "360",
    panoramaBeforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/masterbedroom.jpg",
    panoramaSrc: "/Portfolio/Real Estate/360 Virtual Staging/masterbedroom_final.jpg",
  },
  {
    id: "re-360-kitchen-living",
    title: "360° Virtual Staging — Kitchen & Living Room",
    beforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/kitchen.livingroompano.jpg",
    afterSrc: "/Portfolio/Real Estate/360 Virtual Staging/kitchen.livingroompano_final.jpg",
    beforeAlt: "Empty kitchen and living room 360 panorama",
    afterAlt: "Virtually staged kitchen and living room 360 panorama",
    viewMode: "360",
    panoramaBeforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/kitchen.livingroompano.jpg",
    panoramaSrc: "/Portfolio/Real Estate/360 Virtual Staging/kitchen.livingroompano_final.jpg",
  },
  {
    id: "re-360-open-living",
    title: "360° Virtual Staging — Open Plan Lounge",
    beforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/Kitchen.Livingroompano1.jpg",
    afterSrc: "/Portfolio/Real Estate/360 Virtual Staging/Kitchen.Livingroompano1_final.jpg",
    beforeAlt: "Unfurnished open plan living area 360 panorama",
    afterAlt: "Staged open plan lounge and dining 360 panorama",
    viewMode: "360",
    panoramaBeforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/Kitchen.Livingroompano1.jpg",
    panoramaSrc: "/Portfolio/Real Estate/360 Virtual Staging/Kitchen.Livingroompano1_final.jpg",
  },
  {
    id: "re-360-hallway",
    title: "360° Virtual Staging — Entryway & Hallway",
    beforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/hallway.jpg",
    afterSrc: "/Portfolio/Real Estate/360 Virtual Staging/hallway_final.jpg",
    beforeAlt: "Empty hallway 360 panorama before staging",
    afterAlt: "Styled hallway and entryway 360 panorama",
    viewMode: "360",
    panoramaBeforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/hallway.jpg",
    panoramaSrc: "/Portfolio/Real Estate/360 Virtual Staging/hallway_final.jpg",
  },
  {
    id: "re-360-enhance-1",
    title: "360° Panorama Enhancement — Interior Suite",
    beforeSrc: "/Portfolio/Real Estate/360 Enhancement/R0011258_20220813120525.jpg",
    afterSrc: "/Portfolio/Real Estate/360 Enhancement/R0011258_20220813120525_panoa.jpg",
    beforeAlt: "Raw 360 panorama capture before enhancement",
    afterAlt: "HDR color balanced 360 panorama after enhancement",
    viewMode: "360",
    panoramaBeforeSrc: "/Portfolio/Real Estate/360 Enhancement/R0011258_20220813120525.jpg",
    panoramaSrc: "/Portfolio/Real Estate/360 Enhancement/R0011258_20220813120525_panoa.jpg",
  },
  {
    id: "re-360-enhance-2",
    title: "360° Panorama Enhancement — Living & Window Pull",
    beforeSrc: "/Portfolio/Real Estate/360 Enhancement/R0011263_20220813120950.jpg",
    afterSrc: "/Portfolio/Real Estate/360 Enhancement/R0011263_20220813120950_panoa.jpg",
    beforeAlt: "Raw 360 interior panorama before window pull",
    afterAlt: "Balanced 360 interior panorama after HDR & window recovery",
    viewMode: "360",
    panoramaBeforeSrc: "/Portfolio/Real Estate/360 Enhancement/R0011263_20220813120950.jpg",
    panoramaSrc: "/Portfolio/Real Estate/360 Enhancement/R0011263_20220813120950_panoa.jpg",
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

export function is360GalleryItem(item: GalleryItem): boolean {
  if (!item) return false;
  if (item.viewMode === "360") return true;
  if (item.panoramaSrc?.trim() || item.panoramaBeforeSrc?.trim()) return true;
  const afterLower = (item.afterSrc || "").toLowerCase();
  const beforeLower = (item.beforeSrc || "").toLowerCase();
  return afterLower.includes("/360 ") || beforeLower.includes("/360 ");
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
    const panoSrc = (item.panoramaSrc || item.afterSrc || item.panoramaBeforeSrc || item.beforeSrc || "").trim();
    if (!panoSrc) continue;
    const rawBefore = (item.panoramaBeforeSrc || item.beforeSrc || "").trim();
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

  // Ensure Real Estate always has the full curated 360° Virtual Staging & Enhancement gallery
  // even when the database only holds legacy items without the new 360° Virtual Staging pairs.
  if (isRealEstateTab(tab) && resolved.length < 2) {
    for (const def of DEFAULT_REAL_ESTATE_360_ITEMS) {
      const panoSrc = (def.panoramaSrc || def.afterSrc || "").trim();
      if (!panoSrc || seenSrcs.has(panoSrc.toLowerCase())) continue;
      seenSrcs.add(panoSrc.toLowerCase());
      resolved.push({
        id: `${tab.id}::${def.id}`,
        title: def.title,
        panoramaSrc: panoSrc,
        panoramaBeforeSrc: (def.panoramaBeforeSrc || def.beforeSrc || "").trim() || undefined,
        categoryId: tab.id,
        categoryName: tab.name,
      });
    }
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
