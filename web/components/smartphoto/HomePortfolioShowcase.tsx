"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ImageComparisonSlider } from "./ImageComparisonSlider";
import { Panorama360Viewer } from "./Panorama360Viewer";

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

const FEATURED_COMPARISONS: FeaturedPortfolioItem[] = [
  {
    id: "hdr-blending",
    category: "HDR Blending",
    title: "HDR Exposure Blending",
    summary:
      "Hand-blended multi-bracket exposures with natural highlight recovery, crisp exterior contrast, and zero artificial halos.",
    beforeSrc: "/Portfolio/Real Estate/HDR Blending/07-Front Facade.JPG",
    afterSrc: "/Portfolio/Real Estate/HDR Blending/07-Front Facade_1.jpg",
    beforeAlt: "Raw exterior bracketed exposure before HDR blending",
    afterAlt: "Balanced property exterior after manual HDR blending",
    serviceHref: "/real-estate/hdr-blending",
    iconClass: "fa-solid fa-sun",
  },
  {
    id: "virtual-staging",
    category: "Virtual Staging",
    title: "Virtual Staging",
    summary:
      "Photorealistic 3D designer furnishings scaled to room geometry with matched natural window light and floor shadows.",
    beforeSrc: "/Portfolio/Real Estate/Virtual Staging/3-Bedroom.jpg",
    afterSrc: "/Portfolio/Real Estate/Virtual Staging/3-Bedroom_final.jpg",
    beforeAlt: "Empty bedroom interior before virtual staging",
    afterAlt: "Furnished modern bedroom after 3D virtual staging",
    serviceHref: "/real-estate/virtual-staging-and-renovation",
    iconClass: "fa-solid fa-couch",
  },
  {
    id: "day-to-dusk",
    category: "Day-to-Dusk",
    title: "Day-to-Dusk Conversion",
    summary:
      "Transform flat daytime exteriors into warm twilight hero shots with glowing interior lamps and dusk sky gradients.",
    beforeSrc: "/Portfolio/Real Estate/Day to Dusk/Real Estate11.jpg",
    afterSrc: "/Portfolio/Real Estate/Day to Dusk/Real Estate11_1.jpg",
    beforeAlt: "Daytime house exterior before twilight conversion",
    afterAlt: "Evening twilight conversion with warm interior glow",
    serviceHref: "/real-estate/day-to-dusk-conversion",
    iconClass: "fa-solid fa-moon",
  },
  {
    id: "object-removal",
    category: "Object Removal",
    title: "Object Removal & Declutter",
    summary:
      "Cleanly remove boxes, furniture, cords, and personal clutter while reconstructing seamless carpet, tile, and wall textures.",
    beforeSrc:
      "/Portfolio/Real Estate/Digital Declutter/w-63_Downstairs eating area and Living room.jpg",
    afterSrc:
      "/Portfolio/Real Estate/Digital Declutter/w-63_Downstairs eating area and Living room_final.jpg",
    beforeAlt: "Living room with boxes and clutter before object removal",
    afterAlt: "Clean open living space after digital object removal",
    serviceHref: "/real-estate/digital-declutter-item-removal",
    iconClass: "fa-solid fa-eraser",
  },
  {
    id: "window-masking",
    category: "Window Masking",
    title: "Window Masking & Pulls",
    summary:
      "Recover blown-out window panes using precision luminosity masking so scenic exterior views stay clear and natural.",
    beforeSrc: "/Portfolio/Real Estate/HDR Blending/56 Hanson St Internals-9.jpg",
    afterSrc: "/Portfolio/Real Estate/HDR Blending/56 Hanson St Internals-9a.jpg",
    beforeAlt: "Overexposed interior windows before window masking",
    afterAlt: "Clear exterior hillside view restored after window masking",
    serviceHref: "/real-estate/image-enhancement",
    iconClass: "fa-regular fa-window-maximize",
  },
  {
    id: "perspective-correction",
    category: "Perspective Correction",
    title: "Perspective Correction",
    summary:
      "Straighten converging verticals, door frames, and wide-angle lens distortion for true architectural geometry.",
    beforeSrc: "/Portfolio/Real Estate/HDR Blending/56 Hanson St Internals-12.jpg",
    afterSrc: "/Portfolio/Real Estate/HDR Blending/56 Hanson St Internals-12a.jpg",
    beforeAlt: "Wide-angle interior before vertical perspective alignment",
    afterAlt: "Aligned architectural verticals and balanced interior after correction",
    serviceHref: "/real-estate/perspective-correction",
    iconClass: "fa-solid fa-crop-simple",
  },
  {
    id: "360-virtual-staging",
    category: "360° Virtual Staging",
    title: "360° Before & After Virtual Staging",
    summary:
      "Inspect vacant vs. furnished 360° panoramas side-by-side with synchronized rotation and zoom—drag to look around, toggle Sync, or launch fullscreen.",
    beforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1.jpg",
    afterSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1_final.jpg",
    beforeAlt: "Empty bedroom 360 panorama before virtual staging",
    afterAlt: "Furnished modern bedroom 360 panorama after virtual staging",
    serviceHref: "/real-estate/360-virtual-staging",
    iconClass: "fa-solid fa-street-view",
    viewMode: "360",
  },
];

export const HomePortfolioShowcase: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>("all");

  const visibleItems =
    selectedId === "all"
      ? FEATURED_COMPARISONS
      : FEATURED_COMPARISONS.filter((item) => item.id === selectedId);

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
              <span>Interactive Before &amp; After Portfolio</span>
            </div>

            <h2
              id="home-portfolio-heading"
              className="font-display text-2xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-[#1B0B1E] tracking-tight leading-[1.15]"
            >
              Inspect Real{" "}
              <span className="bg-gradient-to-r from-[#331638] via-[#6B3278] to-[#9333EA] bg-clip-text text-transparent">
                Before &amp; After Precision
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#5C4D61] mt-2.5 max-w-xl leading-relaxed mb-0">
              Drag any slider across our core post-production specialties—from HDR blending and virtual staging to window masking, perspective correction, and 360° Before &amp; After panoramas.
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
            <span>All {FEATURED_COMPARISONS.length} Specialties</span>
          </button>

          {FEATURED_COMPARISONS.map((item) => {
            const isSelected = selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(isSelected ? "all" : item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-[#331638] text-white shadow-md shadow-[#331638]/25"
                    : "bg-white text-[#5C4D61] hover:text-[#331638] border border-[#E2DAE6] hover:border-[#331638]/40"
                }`}
              >
                <i className={`${item.iconClass} text-[11px]`} />
                <span>{item.category}</span>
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
