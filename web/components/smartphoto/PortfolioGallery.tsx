"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { GalleryTab, PageContent } from "@/types/content";
import { getGalleryTabs, getPageContent } from "@/lib/api/content";
import { ImageComparisonSlider } from "./ImageComparisonSlider";
import { Panorama360Viewer } from "./Panorama360Viewer";
import { Panorama360Slot } from "./Panorama360Slot";
import { BrandLoader } from "@/components/ui/BrandLoader";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { PageCTA } from "./PageCTA";
import { InnerPageHero } from "./InnerPageHero";
import { normalizeFaIcon } from "@/lib/icons";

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
  const [tabs, setTabs] = useState<GalleryTab[]>(initialTabs || []);
  const [pageData, setPageData] = useState<PageContent | null>(initialPage || null);
  const [loading, setLoading] = useState(false);
  const [activeTabId, setActiveTabId] = useState<string>(
    initialTabs && initialTabs.length > 0 ? initialTabs[0].id : "tab-sm1"
  );

  useEffect(() => {
    let isMounted = true;

    const fetchPage = () => {
      getPageContent("sample-images")
        .then((data) => {
          if (isMounted && data) setPageData(data);
        })
        .catch(() => {});
    };

    const fetchTabs = () => {
      getGalleryTabs()
        .then(async (data) => {
          if (isMounted && data && data.length > 0) {
            setTabs(data);
            setActiveTabId((prev) =>
              prev && data.some((t) => t.id === prev) ? prev : data[0].id
            );
          } else {
            try {
              const res = await fetch("/sample_gallery_clean.json");
              if (res.ok) {
                const sampleTabs = await res.json();
                if (isMounted && sampleTabs && sampleTabs.length > 0) {
                  setTabs(sampleTabs);
                  setActiveTabId(sampleTabs[0].id);
                }
              }
            } catch (err) {
              console.warn("Could not load sample_gallery_clean.json:", err);
            }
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
        fetchPage();
      }
      if (!e.detail || e.detail.type === "gallery") {
        fetchTabs();
      }
    };
    window.addEventListener("lirisha_cms_update", handleCmsUpdate);

    return () => {
      isMounted = false;
      window.removeEventListener("lirisha_cms_update", handleCmsUpdate);
    };
  }, [initialTabs, initialPage]);

  const activeTab =
    tabs.find((t) => t.id === activeTabId) ||
    tabs[0] || { id: "default", name: "Gallery", items: [] };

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
              {tabs.length > 0 && (
                <div className="bg-white rounded-2xl p-2 sm:p-2.5 border border-[#E5DCE8] shadow-sm">
                  <div className="flex items-center justify-start lg:justify-center flex-nowrap lg:flex-wrap gap-2 overflow-x-auto touch-pan-x scrollbar-none pb-1 lg:pb-0">
                    {tabs.map((tab) => {
                      const isActive = tab.id === activeTab.id;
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
                      getGalleryTabs()
                        .then((data) => {
                          if (data && data.length > 0) {
                            setTabs(data);
                            setActiveTabId(data[0].id);
                          }
                        })
                        .finally(() => setLoading(false));
                    }}
                  />
                </div>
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
