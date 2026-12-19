"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ImageComparisonSlider } from "./ImageComparisonSlider";
import { Panorama360Viewer } from "./Panorama360Viewer";
import { GalleryTab, ServiceCategory } from "@/types/content";
import { useStrictGuard } from "@/components/strict/StrictPageGuard";
import { is360GalleryItem, normalizeLegacyCloudUrl } from "@/lib/portfolio360";

export interface FeaturedPortfolioItem {
  id: string;
  category: string;
  title: string;
  summary: string;
  beforeSrc: string;
  afterSrc: string;
  beforeAlt: string;
  afterAlt: string;
  serviceHref: string;
  iconClass: string;
  viewMode?: "comparison" | "360";
}

export interface HomePortfolioShowcaseProps {
  initialItems?: FeaturedPortfolioItem[];
  initialGalleryTabs?: GalleryTab[];
  initialServices?: ServiceCategory[];
  badge?: string;
  headingLine1?: string;
  headingLine2?: string;
  subtitle?: string;
}

function resolveCategoryIcon(name: string): string {
  const lower = (typeof name === "string" ? name : "").toLowerCase();
  if (lower.includes("360")) return "fa-solid fa-street-view";
  if (lower.includes("hdr")) return "fa-solid fa-sun";
  if (lower.includes("window")) return "fa-regular fa-window-maximize";
  if (lower.includes("dusk") || lower.includes("twilight")) return "fa-solid fa-moon";
  if (lower.includes("declutter") || lower.includes("removal") && lower.includes("furniture")) return "fa-solid fa-eraser";
  if (lower.includes("staging")) return "fa-solid fa-couch";
  if (lower.includes("real estate")) return "fa-solid fa-house-chimney";
  if (lower.includes("clipping") || lower.includes("background") || lower.includes("cutout")) return "fa-solid fa-scissors";
  if (lower.includes("beauty") || lower.includes("magazine")) return "fa-solid fa-wand-magic-sparkles";
  if (lower.includes("portrait") || lower.includes("skin")) return "fa-solid fa-user-check";
  if (lower.includes("wedding")) return "fa-solid fa-camera-retro";
  if (lower.includes("fashion")) return "fa-solid fa-shirt";
  if (lower.includes("jewelry") || lower.includes("jewel")) return "fa-solid fa-gem";
  return "fa-solid fa-sliders";
}

function resolveSpecialtyLabel(title: string, tabName: string): string {
  const raw = (
    (typeof title === "string" && title.trim() ? title : "") ||
    (typeof tabName === "string" && tabName.trim() ? tabName : "") ||
    "Specialty"
  ).trim();
  const lower = raw.toLowerCase();
  if (lower.includes("hdr exposure")) return "HDR Blending";
  if (lower.includes("window pull")) return "Window Masking";
  if (lower.includes("day to dusk")) return "Day-to-Dusk";
  if (lower.includes("declutter")) return "Object Removal";
  if (lower.includes("virtual staging")) return "Virtual Staging";
  if (lower.includes("background removal")) return "Background Removal";
  if (lower.includes("footwear cutout")) return "Product Cutout";
  if (lower.includes("skin smoothing")) return "Skin Retouching";
  if (lower.includes("beauty")) return "Beauty Retouching";
  return raw
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s+Services?$/i, "")
    .trim();
}

function find360Item(
  tabsInput: GalleryTab[],
  servicesInput: ServiceCategory[]
): FeaturedPortfolioItem | null {
  const tabs = Array.isArray(tabsInput) ? tabsInput : [];
  const services = Array.isArray(servicesInput) ? servicesInput : [];
  // Prefer 360 Virtual Staging sub-service from backend services if available
  for (const svc of services) {
    if (!svc || svc.isActive === false || !Array.isArray(svc.subServices)) continue;
    const matchedSub =
      svc.subServices.find(
        (sub) =>
          sub &&
          typeof sub === "object" &&
          sub.isActive !== false &&
          /360.*virtual.*staging/i.test(
            `${typeof sub.id === "string" ? sub.id : ""} ${typeof sub.name === "string" ? sub.name : ""} ${typeof sub.link === "string" ? sub.link : ""}`
          )
      ) ||
      svc.subServices.find(
        (sub) =>
          sub &&
          typeof sub === "object" &&
          sub.isActive !== false &&
          (sub.enable360 === true ||
            /360/i.test(`${typeof sub.name === "string" ? sub.name : ""} ${typeof sub.id === "string" ? sub.id : ""}`)) &&
          Boolean(sub.panorama360Src || sub.afterSrc)
      );

    if (matchedSub) {
      const afterSrc = normalizeLegacyCloudUrl(matchedSub.panorama360Src || matchedSub.afterSrc || "");
      const beforeSrc = normalizeLegacyCloudUrl(matchedSub.panorama360BeforeSrc || matchedSub.beforeSrc || "");
      if (afterSrc) {
        return {
          id: "360-virtual-staging",
          category: "360° Virtual Staging",
          title: "360° Before & After Virtual Staging",
          summary:
            matchedSub.description ||
            "Inspect vacant vs. furnished 360° panoramas side-by-side with synchronized rotation and zoom—drag to look around, toggle Sync, or launch fullscreen.",
          beforeSrc,
          afterSrc,
          beforeAlt: `${typeof matchedSub.name === "string" && matchedSub.name ? matchedSub.name : "360 Virtual Staging"} before`,
          afterAlt: `${typeof matchedSub.name === "string" && matchedSub.name ? matchedSub.name : "360 Virtual Staging"} after`,
          serviceHref:
            typeof matchedSub.link === "string" && matchedSub.link && !/\/3$/.test(matchedSub.link)
              ? matchedSub.link.replace(/\.php$/, "")
              : "/real-estate/360-virtual-staging",
          iconClass: "fa-solid fa-street-view",
          viewMode: "360",
        };
      }
    }
  }

  // Fallback to any 360 item in galleryTabs
  for (const tab of tabs) {
    if (!tab || !Array.isArray(tab.items)) continue;
    const item360 = tab.items.find(
      (it) =>
        it &&
        typeof it === "object" &&
        /360/i.test(typeof it.title === "string" ? it.title : "") &&
        typeof it.afterSrc === "string" &&
        Boolean(it.afterSrc)
    );
    if (item360) {
      return {
        id: item360.id || "360-panorama",
        category: "360° Panorama",
        title: item360.title || "360° Before & After Panorama",
        summary:
          "Inspect before & after 360° panoramas side-by-side with synchronized rotation and zoom—drag to look around, toggle Sync, or launch fullscreen.",
        beforeSrc: normalizeLegacyCloudUrl(item360.beforeSrc || ""),
        afterSrc: normalizeLegacyCloudUrl(item360.afterSrc),
        beforeAlt: item360.beforeAlt || `${item360.title || "360 Panorama"} Before`,
        afterAlt: item360.afterAlt || `${item360.title || "360 Panorama"} After`,
        serviceHref:
          typeof item360.ctaLink === "string" && item360.ctaLink
            ? item360.ctaLink
            : "/real-estate/360-virtual-staging",
        iconClass: "fa-solid fa-street-view",
        viewMode: "360",
      };
    }
  }

  return null;
}

export function buildItemsFromBackend(
  tabsInput: GalleryTab[],
  services: ServiceCategory[]
): FeaturedPortfolioItem[] {
  const tabs = Array.isArray(tabsInput) ? tabsInput : [];
  const collected: FeaturedPortfolioItem[] = [];
  for (const tab of tabs) {
    if (!tab || typeof tab !== "object" || !Array.isArray(tab.items)) continue;
    const tabName =
      typeof tab.name === "string" && tab.name.trim() ? tab.name : "Portfolio";
    let addedForTab = 0;
    for (const item of tab.items) {
      if (
        !item ||
        typeof item !== "object" ||
        typeof item.beforeSrc !== "string" ||
        !item.beforeSrc ||
        typeof item.afterSrc !== "string" ||
        !item.afterSrc
      )
        continue;
      const itemTitle = typeof item.title === "string" ? item.title : "";
      if (is360GalleryItem(item) || /360/i.test(itemTitle)) continue;
      collected.push({
        id: item.id || `${tab.id || tabName}-${collected.length}`,
        category: resolveSpecialtyLabel(itemTitle, tabName),
        title: itemTitle || tabName,
        summary: `Live before & after ${tabName.toLowerCase()} transformation delivered with calibrated precision.`,
        beforeSrc: normalizeLegacyCloudUrl(item.beforeSrc),
        afterSrc: normalizeLegacyCloudUrl(item.afterSrc),
        beforeAlt: item.beforeAlt || `${itemTitle || tabName} Before`,
        afterAlt: item.afterAlt || `${itemTitle || tabName} After`,
        serviceHref:
          typeof item.ctaLink === "string" && item.ctaLink ? item.ctaLink : "/sample-images",
        iconClass: resolveCategoryIcon(itemTitle || tabName),
        viewMode: "comparison",
      });
      addedForTab += 1;
      if (addedForTab >= 2 || collected.length >= 6) break;
    }
    if (collected.length >= 6) break;
  }

  const item360 = find360Item(tabs, services);
  if (item360) {
    collected.push(item360);
  }
  return collected;
}

export const HomePortfolioShowcase: React.FC<HomePortfolioShowcaseProps> = ({
  initialItems,
  initialGalleryTabs,
  initialServices,
  badge = "Interactive Before & After Portfolio",
  headingLine1 = "Inspect Real",
  headingLine2 = "Before & After Precision",
  subtitle = "Drag any slider across our core post-production specialties—from HDR blending and virtual staging to window masking, perspective correction, and 360° Before & After panoramas.",
}) => {
  const { reportStrictFailure } = useStrictGuard();
  const [selectedId, setSelectedId] = useState<string>("all");

  const comparisons = useMemo<FeaturedPortfolioItem[]>(() => {
    const validInitialItems = (Array.isArray(initialItems) ? initialItems : []).filter(
      (item): item is FeaturedPortfolioItem =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.title === "string" &&
        item.title.trim().length > 0 &&
        typeof item.beforeSrc === "string" &&
        Boolean(item.beforeSrc) &&
        typeof item.afterSrc === "string" &&
        Boolean(item.afterSrc)
    );
    if (validInitialItems.length > 0) {
      return validInitialItems;
    }
    if (
      (Array.isArray(initialGalleryTabs) && initialGalleryTabs.length > 0) ||
      (Array.isArray(initialServices) && initialServices.length > 0)
    ) {
      return buildItemsFromBackend(
        initialGalleryTabs || [],
        initialServices || []
      );
    }
    return [];
  }, [initialItems, initialGalleryTabs, initialServices]);

  useEffect(() => {
    if (comparisons.length === 0) {
      reportStrictFailure({
        reasonCode: "BACKEND_EMPTY_DATA",
        message: "Home portfolio comparisons are empty from backend gallery.",
        backendCheck: { ok: false, endpoint: "/gallery", error: "No portfolio items available" },
      });
    }
  }, [comparisons.length, reportStrictFailure]);

  const filterPills = useMemo(() => {
    const seen = new Set<string>();
    const pills: { key: string; label: string; iconClass: string }[] = [];
    for (const item of comparisons) {
      const label = (item.category || item.title || "Specialty").trim();
      const key = label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        pills.push({ key, label, iconClass: item.iconClass });
      }
    }
    return pills;
  }, [comparisons]);

  if (comparisons.length === 0) {
    return null;
  }

  const visibleItems =
    selectedId === "all"
      ? comparisons
      : comparisons.filter(
          (item) =>
            (item.category || item.title || "").trim().toLowerCase() ===
            selectedId
        );

  const isSpotlight = visibleItems.length === 1;
  const is360Spotlight = isSpotlight && visibleItems[0]?.viewMode === "360";

  return (
    <section
      id="before-after-portfolio"
      aria-labelledby="home-portfolio-heading"
      className="py-12 sm:py-16 lg:py-24 bg-white border-y border-[#E5DCE8]/80 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-10 reveal-header">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-[#331638] bg-[#F3E8F6] border border-[#DFC7E5] mb-3.5">
              <i className="fa-solid fa-sliders text-[10px]" />
              <span>{badge}</span>
            </div>

            <h2
              id="home-portfolio-heading"
              className="font-display text-2xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-[#1B0B1E] tracking-tight leading-[1.15]"
            >
              {headingLine1}{" "}
              <span className="bg-gradient-to-r from-[#331638] via-[#6B3278] to-[#9333EA] bg-clip-text text-transparent">
                {headingLine2}
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#5C4D61] mt-2.5 max-w-xl leading-relaxed mb-0">
              {subtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <Link
              href="/sample-images"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-[#331638] hover:bg-[#4A2052] shadow-md shadow-[#331638]/20 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
            >
              <span>Full Portfolio Gallery</span>
              <i className="fa-solid fa-arrow-right text-[10px]" />
            </Link>
            <Link
              href="/contact-us"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider text-[#331638] bg-white hover:bg-[#F7F1F8] border border-[#E2D6E7] hover:border-[#331638] transition-all duration-200 active:scale-[0.97]"
            >
              <span>Try 5 Free Edits</span>
            </Link>
          </div>
        </div>

        {/* Specialty Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter before and after examples by specialty"
          className="flex items-center gap-2 overflow-x-auto touch-pan-x -mx-4 px-4 sm:mx-0 sm:px-0 pb-2 mb-6 sm:mb-8 scrollbar-none"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedId === "all"}
            onClick={() => setSelectedId("all")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
              selectedId === "all"
                ? "bg-[#331638] text-white shadow-md shadow-[#331638]/25"
                : "bg-white text-[#5C4D61] hover:text-[#331638] border border-[#E2DAE6] hover:border-[#331638]/40"
            }`}
          >
            <i className="fa-solid fa-grip text-[11px]" />
            <span>All {comparisons.length} Specialties</span>
          </button>

          {filterPills.map((pill) => {
            const isSelected = selectedId === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(isSelected ? "all" : pill.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-[#331638] text-white shadow-md shadow-[#331638]/25"
                    : "bg-white text-[#5C4D61] hover:text-[#331638] border border-[#E2DAE6] hover:border-[#331638]/40"
                }`}
              >
                <i className={`${pill.iconClass} text-[11px]`} />
                <span>{pill.label}</span>
              </button>
            );
          })}
        </div>

        {/* Interactive Comparison Grid */}
        <div
          className={
            is360Spotlight
              ? "w-full"
              : isSpotlight
                ? "max-w-3xl mx-auto"
                : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-7"
          }
        >
          {visibleItems.map((item) => {
            const is360 = item.viewMode === "360";
            return (
              <article
                key={item.id}
                className={`group bg-[#FAF8FB] p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#E2DAE6] shadow-[0_8px_28px_-12px_rgba(27,11,30,0.10)] hover:shadow-[0_20px_44px_-14px_rgba(51,22,56,0.18)] hover:border-[#331638]/45 transition-all duration-300 flex flex-col ${
                  is360 && !isSpotlight ? "md:col-span-2 lg:col-span-3" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-[#331638] border border-[#E5DCE8] text-[11px] font-bold">
                      <i className={`${item.iconClass} text-[10px]`} />
                      <span>{item.category}</span>
                    </span>
                    {is360 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                        <i className="fa-solid fa-link text-[9px]" />
                        <span>Synced Before &amp; After 360°</span>
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-[#6B5B70]">
                    {is360 ? "360° Drag, Zoom & Sync" : "⇄ Drag to Compare"}
                  </span>
                </div>

                <div className="w-full mb-4 rounded-2xl overflow-hidden border border-[#E5DCE8]">
                  {is360 ? (
                    <Panorama360Viewer
                      src={item.afterSrc}
                      beforeSrc={item.beforeSrc}
                      title={item.title}
                      heightClass="h-[320px] sm:h-[400px] lg:h-[460px]"
                      autoRotate={true}
                    />
                  ) : (
                    <ImageComparisonSlider
                      beforeSrc={item.beforeSrc}
                      afterSrc={item.afterSrc}
                      beforeAlt={item.beforeAlt}
                      afterAlt={item.afterAlt}
                      beforeLabel="BEFORE"
                      afterLabel="AFTER"
                    />
                  )}
                </div>

                <div className="flex-1 flex flex-col justify-between gap-3">
                  <div className={is360 ? "flex flex-col lg:flex-row lg:items-center justify-between gap-2" : ""}>
                    <div>
                      <h3 className="font-display text-base sm:text-lg font-extrabold text-[#1B0B1E] group-hover:text-[#331638] tracking-tight mb-1.5 transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#5C4D61] leading-relaxed mb-0 max-w-3xl">
                        {item.summary}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EFE9F2] flex flex-wrap items-center justify-between gap-3">
                    <Link
                      href={item.serviceHref}
                      className="text-xs font-bold uppercase tracking-wider text-[#331638] hover:text-[#4A2052] inline-flex items-center gap-1.5"
                    >
                      <span>Explore {item.category}</span>
                      <i className="fa-solid fa-arrow-right text-[10px] transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                    <div className="flex items-center gap-4">
                      {is360 && (
                        <Link
                          href="/sample-images?tab=360"
                          className="text-[11px] font-bold text-[#331638] hover:underline whitespace-nowrap inline-flex items-center gap-1"
                        >
                          <span>More 360° Scenes</span>
                          <i className="fa-solid fa-arrow-right text-[9px]" />
                        </Link>
                      )}
                      <Link
                        href="/contact-us"
                        className="text-[11px] font-bold text-[#6B3278] hover:underline whitespace-nowrap"
                      >
                        Free Sample
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default HomePortfolioShowcase;
