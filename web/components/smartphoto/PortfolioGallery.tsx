"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { GalleryTab, PageContent } from "@/types/content";
import { getGalleryTabsResult, getPageContentResult } from "@/lib/api/content";
import { ImageComparisonSlider } from "./ImageComparisonSlider";
import { Panorama360Viewer } from "./Panorama360Viewer";
import { Panorama360Slot } from "./Panorama360Slot";
import { BrandLoader } from "@/components/ui/BrandLoader";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { useStrictGuard } from "@/components/strict/StrictPageGuard";
import { PageCTA } from "./PageCTA";
import { InnerPageHero } from "./InnerPageHero";
import { normalizeFaIcon } from "@/lib/icons";
import {
  PORTFOLIO_360_TAB_ID,
  parsePortfolio360Config,
  getMapped360Items,
  get360ItemsForTab,
  sortGalleryTabsByOrder,
  buildOrderedPortfolioTabEntries,
} from "@/lib/portfolio360";

interface PortfolioGalleryProps {
  initialTabs?: GalleryTab[];
  initialPage?: PageContent | null;
}

const DEFAULT_TAB_ICONS: Record<string, string> = {
  "real estate": "fa-solid fa-house-chimney",
  "clipping": "fa-solid fa-scissors",
  "portrait": "fa-solid fa-user-check",
  "fashion": "fa-solid fa-shirt",
  "wedding": "fa-solid fa-camera-retro",
  "jewelery": "fa-solid fa-gem",
  "jewelry": "fa-solid fa-gem",
  "product": "fa-solid fa-cart-shopping",
  "e-commerce": "fa-solid fa-cart-shopping",
  "ecommerce": "fa-solid fa-cart-shopping",
};

function resolveTabIcon(tab: GalleryTab, customIcons: Record<string, string>): string {
  if (customIcons[tab.id]) return customIcons[tab.id];
  const lower = (tab.name || "").toLowerCase();
  for (const key of Object.keys(DEFAULT_TAB_ICONS)) {
    if (lower.includes(key)) return DEFAULT_TAB_ICONS[key];
  }
  return "fa-solid fa-images";
}

export const PortfolioGallery: React.FC<PortfolioGalleryProps> = ({
  initialTabs,
  initialPage,
}) => {
  const { reportStrictFailure } = useStrictGuard();
  const [tabs, setTabs] = useState<GalleryTab[]>(() =>
    sortGalleryTabsByOrder(initialTabs || [])
  );
  const [pageData, setPageData] = useState<PageContent | null>(initialPage || null);
  const [loading, setLoading] = useState(false);
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    const initialOrdered = buildOrderedPortfolioTabEntries(
      initialTabs || [],
      parsePortfolio360Config(initialPage)
    );
    return initialOrdered[0]?.id || "tab-sm1";
  });
  const [selected360CategoryId, setSelected360CategoryId] = useState<string>("all");
  const [selected360SceneId, setSelected360SceneId] = useState<string>("");
  const viewerStageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const requestedTab = params.get("tab")?.trim();
    if (!requestedTab) return;
    if (requestedTab === "360" || requestedTab === PORTFOLIO_360_TAB_ID) {
      setActiveTabId(PORTFOLIO_360_TAB_ID);
    } else if (tabs.some((t) => t.id === requestedTab)) {
      setActiveTabId(requestedTab);
    }
  }, [tabs]);

  useEffect(() => {
    let isMounted = true;

    const fetchPage = (skipCache: boolean = false) => {
      getPageContentResult("sample-images", skipCache)
        .then((res) => {
          if (!isMounted) return;
          if (res.status === "ok" && res.data) {
            setPageData(res.data);
          } else if (res.status === "error") {
            reportStrictFailure({
              reasonCode: "BACKEND_UNAVAILABLE",
              message: res.error || "Failed to load sample-images page metadata.",
              backendCheck: { ok: false, endpoint: "/pages/sample-images", status: res.status, error: res.error },
            });
          }
        })
        .catch(() => {});
    };

    const fetchTabs = (skipCache: boolean = false) => {
      getGalleryTabsResult(skipCache)
        .then((res) => {
          if (!isMounted) return;
          if (res.status === "ok" && res.data && res.data.length > 0) {
            const orderedData = sortGalleryTabsByOrder(res.data);
            setTabs(orderedData);
            setActiveTabId((prev) =>
              prev === PORTFOLIO_360_TAB_ID || (prev && orderedData.some((t) => t.id === prev))
                ? prev
                : orderedData[0].id
            );
          } else {
            reportStrictFailure({
              reasonCode: res.status === "error" ? "BACKEND_UNAVAILABLE" : "BACKEND_EMPTY_DATA",
              message: res.error || "Portfolio gallery tabs returned empty from backend.",
              backendCheck: { ok: false, endpoint: "/gallery", status: res.status, error: res.error },
            });
          }
        })
        .finally(() => {
          if (isMounted) setLoading(false);
        });
    };

    if (!initialPage) {
      fetchPage();
    }

    if (!initialTabs || initialTabs.length === 0) {
      setLoading(true);
      fetchTabs();
    }

    const handleCmsUpdate = (e: any) => {
      if (!e.detail || e.detail.type === "pages") {
        fetchPage(true);
      }
      if (!e.detail || e.detail.type === "gallery") {
        fetchTabs(true);
      }
    };
    window.addEventListener("lirisha_cms_update", handleCmsUpdate);

    return () => {
      isMounted = false;
      window.removeEventListener("lirisha_cms_update", handleCmsUpdate);
    };
  }, [initialTabs, initialPage]);

  const sortedTabs = useMemo(() => sortGalleryTabsByOrder(tabs), [tabs]);
  const tab360Config = useMemo(() => parsePortfolio360Config(pageData), [pageData]);
  const show360Tab = tab360Config.enabled !== false;

  const orderedTabEntries = useMemo(
    () => buildOrderedPortfolioTabEntries(sortedTabs, tab360Config),
    [sortedTabs, tab360Config]
  );

  const { mappedTabs: mapped360Tabs, items: all360Items } = useMemo(
    () => getMapped360Items(sortedTabs, tab360Config),
    [sortedTabs, tab360Config]
  );

  const is360TabActive = show360Tab && activeTabId === PORTFOLIO_360_TAB_ID;

  const filtered360Items = useMemo(() => {
    if (selected360CategoryId === "all") return all360Items;
    return all360Items.filter((item) => item.categoryId === selected360CategoryId);
  }, [all360Items, selected360CategoryId]);

  const active360Index = useMemo(() => {
    if (filtered360Items.length === 0) return -1;
    const found = filtered360Items.findIndex((item) => item.id === selected360SceneId);
    return found >= 0 ? found : 0;
  }, [filtered360Items, selected360SceneId]);

  const active360Scene =
    active360Index >= 0 ? filtered360Items[active360Index] : null;

  useEffect(() => {
    if (
      selected360CategoryId !== "all" &&
      !mapped360Tabs.some((t) => t.id === selected360CategoryId)
    ) {
      setSelected360CategoryId("all");
    }
  }, [mapped360Tabs, selected360CategoryId]);

  const handleSelect360Scene = (sceneId: string) => {
    setSelected360SceneId(sceneId);
    if (viewerStageRef.current) {
      const rect = viewerStageRef.current.getBoundingClientRect();
      if (rect.top < 72 || rect.top > window.innerHeight * 0.6) {
        viewerStageRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  const handleStep360Scene = (delta: number) => {
    if (filtered360Items.length <= 1 || active360Index < 0) return;
    const nextIndex =
      (active360Index + delta + filtered360Items.length) % filtered360Items.length;
    setSelected360SceneId(filtered360Items[nextIndex].id);
  };

  const activeTab =
    sortedTabs.find((t) => t.id === activeTabId) ||
    sortedTabs[0] || { id: "default", name: "Gallery", items: [] };

  const totalComparisons = tabs.reduce((sum, t) => sum + (t.items?.length || 0), 0);

  // Extract dynamic hero, summary stats, gallery UI labels, tab icons/descriptions & CTA from sample-images page record
  const heroBadge = pageData?.hero?.badge || "Retouching Portfolio & Deliverables";
  const heroIcon = pageData?.hero?.icon || "fa-solid fa-images";
  const heroTitle = pageData?.hero?.title || "Sample Image Gallery";
  const heroSubtitle =
    pageData?.hero?.tagline ||
    "Explore side-by-side interactive before-and-after comparisons across our professional post-production specialties.";
  const breadcrumbHomeLabel = pageData?.hero?.breadcrumbHomeLabel || "Home";
  const breadcrumbCurrentLabel =
    pageData?.hero?.breadcrumbCurrentLabel || "Sample Images & Portfolio";

  const summaryStatsSec = pageData?.sections?.find((s: any) => s.type === "summary_stats");
  const showSummaryStats = summaryStatsSec?.visible !== false;
  const stat1Value = summaryStatsSec?.stat1Value?.trim()
    ? summaryStatsSec.stat1Value
    : String(tabs.length || 9);
  const stat1Label = summaryStatsSec?.stat1Label || "Specialties";
  const stat2Value = summaryStatsSec?.stat2Value?.trim()
    ? summaryStatsSec.stat2Value
    : String(totalComparisons || "30+");
  const stat2Label = summaryStatsSec?.stat2Label || "Comparisons";
  const stat3Value = summaryStatsSec?.stat3Value || "12–24h";
  const stat3Label = summaryStatsSec?.stat3Label || "Turnaround";

  const tabIconsSection = pageData?.sections?.find((s: any) => s.type === "tab_icons");
  const customTabIcons: Record<string, string> = tabIconsSection?.icons || {};

  const tabDescriptionsSection = pageData?.sections?.find(
    (s: any) => s.type === "tab_descriptions"
  );
  const customTabDescriptions: Record<string, string> =
    tabDescriptionsSection?.descriptions || {};

  const gallerySettingsSec = pageData?.sections?.find(
    (s: any) => s.type === "gallery_settings"
  );
  const defaultCategorySubtitle =
    gallerySettingsSec?.categorySubtitle ||
    "Drag the horizontal handle on any card below to inspect Before vs. After precision";
  const categoryCtaText =
    gallerySettingsSec?.categoryCtaText || "Request Free Sample Edit";
  const categoryCtaLink = gallerySettingsSec?.categoryCtaLink || "/contact-us";
  const cardCompareLabel =
    gallerySettingsSec?.cardCompareLabel || "⇄ Slide to Compare";
  const beforeBadgeLabel = gallerySettingsSec?.beforeLabel || "BEFORE";
  const afterBadgeLabel = gallerySettingsSec?.afterLabel || "AFTER";
  const defaultCardCtaText = gallerySettingsSec?.cardCtaText || "Try Free";
  const defaultCardCtaLink = gallerySettingsSec?.cardCtaLink || "/contact-us";
  const emptyStateMessage =
    gallerySettingsSec?.emptyStateMessage ||
    "No sample comparison items found for this service category.";

  const activeCategorySubtitle =
    customTabDescriptions[activeTab.id]?.trim() || defaultCategorySubtitle;

  const ctaSection = pageData?.sections?.find((s: any) => s.type === "cta");
  const showCta = ctaSection?.visible !== false;
  const ctaBadge = ctaSection?.badge || "Free Pilot Assessment";
  const ctaBadgeIcon = normalizeFaIcon(ctaSection?.badgeIcon, "fa-solid fa-wand-magic-sparkles");
  const ctaTitle = ctaSection?.title || "Want to Test Our Quality on Your Own Images?";
  const ctaDescription =
    ctaSection?.description ||
    "Send us up to 5 raw photos today for a complimentary sample edit calibrated to your exact studio guidelines.";
  const ctaBtnText = ctaSection?.buttonText || "Claim 5 Free Edits";
  const ctaBtnLink = ctaSection?.buttonLink || "/contact-us";
  const ctaSecondaryText = ctaSection?.secondaryButtonText || "Explore All Services";
  const ctaSecondaryLink = ctaSection?.secondaryButtonLink || "/services";

  return (
    <div className="portfolio-page bg-[#FAF8FB]">
      {/* 1. COMPACT INDUSTRIAL HERO BANNER */}
      <InnerPageHero
        breadcrumbCurrent={breadcrumbCurrentLabel}
        badge={heroBadge}
        badgeIcon={heroIcon}
        title={heroTitle}
        description={heroSubtitle}
        metaPills={
          showSummaryStats ? (
            <div className="flex flex-wrap items-center gap-2.5">
              {[
                { val: stat1Value, lbl: stat1Label },
                { val: stat2Value, lbl: stat2Label },
                { val: stat3Value, lbl: stat3Label },
              ].map((st, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 font-mono text-xs text-white"
                >
                  <strong className="text-[#E9D5FF]">{st.val}</strong>
                  <span className="text-[#C7B3CC] text-[11px]">{st.lbl}</span>
                </span>
              ))}
            </div>
          ) : undefined
        }
      />

      {/* 2. MAIN GALLERY TABS & COMPARISON GRID */}
      <Panorama360Slot sectionKey="gallery:top" />
      <section className="py-8 sm:py-12 md:py-16 min-h-[500px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="py-20 flex justify-center">
              <BrandLoader size="lg" message="Loading sample galleries..." />
            </div>
          ) : (
            <div className="space-y-7 sm:space-y-10">
              {/* Interactive Category Pill Tabs */}
              {orderedTabEntries.length > 0 && (
                <div className="bg-white rounded-2xl p-2 sm:p-2.5 border border-[#E5DCE8] shadow-sm">
                  <div className="flex items-center justify-start lg:justify-center flex-nowrap lg:flex-wrap gap-2 overflow-x-auto touch-pan-x scrollbar-none pb-1 lg:pb-0">
                    {orderedTabEntries.map((entry) => {
                      if (entry.kind === "360") {
                        return (
                          <button
                            key={PORTFOLIO_360_TAB_ID}
                            type="button"
                            onClick={() => setActiveTabId(PORTFOLIO_360_TAB_ID)}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none ${
                              is360TabActive
                                ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
                                : "bg-[#FAF5FB] text-[#331638] hover:bg-[#F3E8F6] border border-[#DFC7E5]"
                            }`}
                          >
                            <i
                              className={`${normalizeFaIcon(
                                tab360Config.tabIcon,
                                "fa-solid fa-street-view"
                              )} text-xs ${
                                is360TabActive ? "text-[#E9D5FF]" : "text-[#331638]"
                              }`}
                            ></i>
                            <span>{tab360Config.tabLabel}</span>
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                                is360TabActive
                                  ? "bg-white/20 text-white"
                                  : "bg-white text-[#331638] border border-[#DFC7E5]"
                              }`}
                            >
                              {all360Items.length}
                            </span>
                          </button>
                        );
                      }

                      const tab = entry.tab;
                      const isActive = !is360TabActive && tab.id === activeTab.id;
                      const tabIcon = resolveTabIcon(tab, customTabIcons);
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTabId(tab.id)}
                          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none ${
                            isActive
                              ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
                              : "bg-[#FAF8FB] text-[#5C4D61] hover:bg-[#F7F1F8] hover:text-[#331638] border border-[#E5DCE8]"
                          }`}
                        >
                          <i
                            className={`${tabIcon} text-xs ${
                              isActive ? "text-[#E9D5FF]" : "text-[#331638]"
                            }`}
                          ></i>
                          <span>{tab.name}</span>
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                              isActive
                                ? "bg-white/20 text-white"
                                : "bg-white text-[#5C4D61] border border-[#E5DCE8]"
                            }`}
                          >
                            {tab.items?.length || 0}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {is360TabActive ? (
                <div className="space-y-6 sm:space-y-8">
                  {/* 360° Tab Header Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5DCE8]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#F3E8F6] border border-[#DFC7E5] text-[#331638] flex items-center justify-center text-base shadow-2xs shrink-0">
                        <i
                          className={normalizeFaIcon(
                            tab360Config.tabIcon,
                            "fa-solid fa-street-view"
                          )}
                        ></i>
                      </div>
                      <div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-[#1B0B1E] tracking-tight !mb-0">
                          {tab360Config.heading || tab360Config.tabLabel}
                        </h2>
                        <p className="text-xs text-[#5C4D61] !mb-0">
                          {tab360Config.subtitle ||
                            "Explore interactive 360° panoramas & before-and-after virtual staging."}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={categoryCtaLink}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-full text-xs font-bold text-[#331638] bg-[#F7F1F8] hover:bg-[#331638] hover:text-white border border-[#E5D4E8] transition-all shrink-0"
                    >
                      <span>{categoryCtaText}</span>
                      <i className="fa-solid fa-arrow-right text-[10px]"></i>
                    </Link>
                  </div>

                  {/* Mapped Category Filter Pills */}
                  {mapped360Tabs.length > 0 && (
                    <div className="flex items-center gap-2 overflow-x-auto touch-pan-x scrollbar-none pb-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSelected360CategoryId("all");
                          setSelected360SceneId("");
                        }}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                          selected360CategoryId === "all"
                            ? "bg-[#331638] text-white shadow-sm"
                            : "bg-white text-[#5C4D61] hover:text-[#331638] border border-[#E5DCE8]"
                        }`}
                      >
                        <i className="fa-solid fa-layer-group text-[11px]"></i>
                        <span>All Mapped Categories</span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                            selected360CategoryId === "all"
                              ? "bg-white/20 text-white"
                              : "bg-[#FAF8FB] text-[#5C4D61] border border-[#E5DCE8]"
                          }`}
                        >
                          {all360Items.length}
                        </span>
                      </button>

                      {mapped360Tabs.map((mTab) => {
                        const isCatSelected = selected360CategoryId === mTab.id;
                        const catItemsCount = get360ItemsForTab(mTab).length;
                        return (
                          <button
                            key={mTab.id}
                            type="button"
                            onClick={() => {
                              setSelected360CategoryId(mTab.id);
                              setSelected360SceneId("");
                            }}
                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                              isCatSelected
                                ? "bg-[#331638] text-white shadow-sm"
                                : "bg-white text-[#5C4D61] hover:text-[#331638] border border-[#E5DCE8]"
                            }`}
                          >
                            <i
                              className={`${resolveTabIcon(mTab, customTabIcons)} text-[11px]`}
                            ></i>
                            <span>{mTab.name}</span>
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                                isCatSelected
                                  ? "bg-white/20 text-white"
                                  : "bg-[#FAF8FB] text-[#5C4D61] border border-[#E5DCE8]"
                              }`}
                            >
                              {catItemsCount}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Active Latest 360° Interactive Viewer Showcase */}
                  {active360Scene ? (
                    <div
                      ref={viewerStageRef}
                      className="scroll-mt-24 space-y-6"
                    >
                      <div className="bg-white p-3.5 sm:p-5 lg:p-6 rounded-2xl sm:rounded-3xl border border-[#E5DCE8] shadow-sm space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3E8F6] text-[#331638] border border-[#DFC7E5] text-[11px] font-bold shrink-0">
                              <i className="fa-solid fa-street-view text-[10px]" />
                              <span>{active360Scene.categoryName}</span>
                            </span>
                            <h3 className="text-base sm:text-lg font-extrabold text-[#1B0B1E] !mb-0 truncate">
                              {active360Scene.title}
                            </h3>
                            {active360Scene.panoramaBeforeSrc && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider shrink-0">
                                <i className="fa-solid fa-link text-[9px]" />
                                <span>Dual Synced Before &amp; After</span>
                              </span>
                            )}
                          </div>

                          {filtered360Items.length > 1 && (
                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                              <span className="text-xs font-mono font-bold text-[#5C4D61] px-2.5 py-1 rounded-lg bg-[#FAF8FB] border border-[#E5DCE8]">
                                {active360Index + 1} / {filtered360Items.length}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleStep360Scene(-1)}
                                title="Previous 360° Scene"
                                aria-label="Previous 360° Scene"
                                className="w-8 h-8 rounded-full bg-[#FAF8FB] hover:bg-[#331638] text-[#331638] hover:text-white border border-[#E5DCE8] flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <i className="fa-solid fa-chevron-left text-[11px]" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStep360Scene(1)}
                                title="Next 360° Scene"
                                aria-label="Next 360° Scene"
                                className="w-8 h-8 rounded-full bg-[#FAF8FB] hover:bg-[#331638] text-[#331638] hover:text-white border border-[#E5DCE8] flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <i className="fa-solid fa-chevron-right text-[11px]" />
                              </button>
                            </div>
                          )}
                        </div>

                        <Panorama360Viewer
                          key={active360Scene.id}
                          src={active360Scene.panoramaSrc}
                          beforeSrc={active360Scene.panoramaBeforeSrc}
                          title={active360Scene.title}
                          heightClass="h-[340px] sm:h-[440px] lg:h-[520px]"
                          autoRotate={tab360Config.autoRotate !== false}
                        />

                        <div className="pt-2 border-t border-[#E5DCE8]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                          <span className="text-[#5C4D61] font-medium flex items-center gap-2">
                            <i className="fa-solid fa-hand-pointer text-[#331638]" />
                            <span>
                              Drag to rotate 360° &bull; Scroll to zoom &bull; Use Sync, Reset, or Fullscreen in the toolbar
                            </span>
                          </span>
                          <Link
                            href={active360Scene.ctaLink || defaultCardCtaLink}
                            className="font-bold text-[#331638] hover:underline inline-flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
                          >
                            <span>{active360Scene.ctaText || defaultCardCtaText}</span>
                            <i className="fa-solid fa-arrow-right text-[10px]" />
                          </Link>
                        </div>
                      </div>

                      {/* 360° Scenes Thumbnail Strip */}
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <h4 className="text-sm sm:text-base font-extrabold text-[#1B0B1E] !mb-0 flex items-center gap-2">
                            <i className="fa-solid fa-images text-[#331638]" />
                            <span>360° Portfolio Scenes ({filtered360Items.length})</span>
                          </h4>
                          <span className="text-xs text-[#5C4D61]">
                            Select any 360° image below to load it in the interactive viewer above
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                          {filtered360Items.map((scene) => {
                            const isSelected = scene.id === active360Scene.id;
                            return (
                              <button
                                key={scene.id}
                                type="button"
                                onClick={() => handleSelect360Scene(scene.id)}
                                className={`group text-left rounded-2xl overflow-hidden border transition-all duration-200 cursor-pointer flex flex-col ${
                                  isSelected
                                    ? "bg-[#FAF5FB] border-[#331638] ring-2 ring-[#331638]/25 shadow-md"
                                    : "bg-white border-[#E5DCE8] hover:border-[#331638]/45 hover:shadow-md"
                                }`}
                              >
                                <div className="relative w-full aspect-[2/1] bg-[#160819] overflow-hidden">
                                  <img
                                    src={scene.panoramaSrc}
                                    alt={scene.title}
                                    loading="lazy"
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-[#160819]/60 via-transparent to-transparent" />
                                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#160819]/80 backdrop-blur-sm border border-white/20 text-white text-[10px] font-bold">
                                      <i className="fa-solid fa-street-view text-[#D8B4FE] text-[9px]" />
                                      <span>{scene.panoramaBeforeSrc ? "Before + After 360°" : "360°"}</span>
                                    </span>
                                  </div>
                                  {isSelected && (
                                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#331638] text-white border border-[#E9D5FF]/40 text-[10px] font-bold uppercase tracking-wider shadow-sm">
                                      Viewing
                                    </span>
                                  )}
                                </div>
                                <div className="p-3 flex-1 flex flex-col justify-between gap-1">
                                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B3278]">
                                    {scene.categoryName}
                                  </span>
                                  <span
                                    className="text-xs sm:text-[13px] font-extrabold text-[#1B0B1E] line-clamp-2 leading-snug"
                                    title={scene.title}
                                  >
                                    {scene.title}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white rounded-3xl border border-[#E5DCE8] p-10 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xl mx-auto">
                        <i className="fa-solid fa-street-view" />
                      </div>
                      <h3 className="text-lg font-extrabold text-[#1B0B1E] !mb-0">
                        No 360° Images Mapped Here Yet
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5C4D61] max-w-md mx-auto">
                        {mapped360Tabs.length === 0
                          ? "No portfolio categories are currently mapped to appear in the 360° Images tab."
                          : "The selected mapped category does not have any 360° panorama images configured yet."}
                      </p>
                      {selected360CategoryId !== "all" && all360Items.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelected360CategoryId("all")}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#331638] text-white text-xs font-bold cursor-pointer"
                        >
                          Show All Mapped 360° Scenes
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Active Category Header Bar */}
                  {activeTab && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5DCE8]">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#F3E8F6] border border-[#DFC7E5] text-[#331638] flex items-center justify-center text-base shadow-2xs">
                          <i className={resolveTabIcon(activeTab, customTabIcons)}></i>
                        </div>
                        <div>
                          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1B0B1E] tracking-tight !mb-0">
                            {activeTab.name}
                          </h2>
                          <p className="text-xs text-[#5C4D61] !mb-0">
                            {activeCategorySubtitle}
                          </p>
                        </div>
                      </div>
                      <Link
                        href={categoryCtaLink}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-full text-xs font-bold text-[#331638] bg-[#F7F1F8] hover:bg-[#331638] hover:text-white border border-[#E5D4E8] transition-all"
                      >
                        <span>{categoryCtaText}</span>
                        <i className="fa-solid fa-arrow-right text-[10px]"></i>
                      </Link>
                    </div>
                  )}

                  {/* Gallery Grid */}
                  {activeTab && activeTab.items && activeTab.items.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-7">
                      {activeTab.items.map((item, index) => (
                        <div
                          key={item.id || index}
                          className="group bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#E5DCE8] shadow-sm hover:shadow-[0_18px_40px_-12px_rgba(51,22,56,0.16)] hover:border-[#331638]/40 transition-all duration-300 hover:-translate-y-1 flex flex-col"
                        >
                          <div className="flex items-center justify-between gap-2 mb-3 min-w-0">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF8FB] text-[#331638] border border-[#E5DCE8] text-[10.5px] font-bold min-w-0">
                              <i className={`${resolveTabIcon(activeTab, customTabIcons)} text-[#331638] text-[10px] shrink-0`}></i>
                              <span className="truncate max-w-[130px] sm:max-w-[140px]">{activeTab.name}</span>
                            </span>
                            <span className="text-[10.5px] font-semibold text-[#6B5B70] shrink-0">
                              {item.viewMode === "360" ? "360° Drag to Explore" : cardCompareLabel}
                            </span>
                          </div>

                          <div className="w-full mb-4 rounded-2xl overflow-hidden border border-[#E5DCE8]">
                            {item.viewMode === "360" ? (
                              <Panorama360Viewer
                                src={item.panoramaSrc || item.afterSrc}
                                beforeSrc={item.panoramaBeforeSrc}
                                title={item.title}
                                heightClass="h-[240px] sm:h-[270px]"
                                autoRotate={false}
                                comparisonLayout="toggle"
                              />
                            ) : (
                              <ImageComparisonSlider
                                beforeSrc={item.beforeSrc}
                                afterSrc={item.afterSrc}
                                beforeAlt={item.beforeAlt || `${item.title} Before`}
                                afterAlt={item.afterAlt || `${item.title} After`}
                                beforeLabel={beforeBadgeLabel}
                                afterLabel={afterBadgeLabel}
                              />
                            )}
                          </div>

                          <div className="mt-auto pt-3 border-t border-[#E5DCE8]/70 flex items-center justify-between gap-3">
                            <h3
                              className="text-[#1B0B1E] font-bold text-sm md:text-[15px] leading-snug !mb-0 truncate"
                              title={item.title}
                            >
                              {item.title}
                            </h3>
                            <Link
                              href={item.ctaLink || defaultCardCtaLink}
                              className="text-xs font-bold text-[#331638] hover:underline whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                            >
                              <span>{item.ctaText || defaultCardCtaText}</span>
                              <i className="fa-solid fa-arrow-right text-[10px]"></i>
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-8">
                      <BackendMaintenanceState
                        compact
                        badge="GALLERY // UNDER WORK"
                        title="Portfolio Samples Are Updating"
                        message={emptyStateMessage}
                        onRetry={() => {
                          setLoading(true);
                          getGalleryTabsResult(true)
                            .then((res) => {
                              if (res.status === "ok" && res.data && res.data.length > 0) {
                                const ordered = sortGalleryTabsByOrder(res.data);
                                setTabs(ordered);
                                setActiveTabId(ordered[0].id);
                              }
                            })
                            .finally(() => setLoading(false));
                        }}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 3. UNIFIED PROFESSIONAL CTA SECTION */}
      <Panorama360Slot sectionKey="gallery:bottom" />
      {showCta && (
        <PageCTA
          badge={ctaBadge}
          badgeIcon={ctaBadgeIcon}
          title={ctaTitle}
          description={ctaDescription}
          buttonText={ctaBtnText}
          buttonLink={ctaBtnLink}
          secondaryButtonText={ctaSecondaryText}
          secondaryButtonLink={ctaSecondaryLink}
        />
      )}
    </div>
  );
};
