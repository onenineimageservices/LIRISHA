"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { normalizeFaIcon } from "@/lib/icons";
import { getPageContentResult } from "@/lib/api/content";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { useStrictGuard } from "@/components/strict/StrictPageGuard";

export interface ServiceCardItem {
  id?: string | number;
  title: string;
  link: string;
  image: string;
  alt?: string;
  tagline?: string;
  subServices?: string[];
  iconClass?: string;
}

export interface ServicesScrollData {
  headingLine1?: string;
  headingLine2?: string;
  items?: ServiceCardItem[];
}

interface ServicesScrollProps {
  initialData?: ServicesScrollData;
}

export const ServicesScroll: React.FC<ServicesScrollProps> = ({ initialData }) => {
  const { reportStrictFailure } = useStrictGuard();
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [cards, setCards] = useState<ServiceCardItem[]>(() => {
    return initialData?.items && Array.isArray(initialData.items) ? initialData.items : [];
  });
  const [heading1, setHeading1] = useState<string>(
    initialData?.headingLine1 || "Our Professional"
  );
  const [heading2, setHeading2] = useState<string>(
    initialData?.headingLine2 || "Image Editing Services"
  );
  const [selectedFilter, setSelectedFilter] = useState<string>("all");
  const [syncDone, setSyncDone] = useState<boolean>(Boolean(initialData?.items));

  // Synchronize strictly from backend home page services_showcase data
  useEffect(() => {
    let isMounted = true;
    const syncFromBackend = (skipCache: boolean = false) => {
      getPageContentResult("home", skipCache)
        .then((res) => {
          if (!isMounted) return;
          if (res.status !== "ok" || !res.data) {
            reportStrictFailure({
              reasonCode: res.status === "error" ? "BACKEND_UNAVAILABLE" : "BACKEND_EMPTY_DATA",
              message: res.error || "Failed to load services showcase from backend.",
              backendCheck: { ok: false, endpoint: "/pages/home", status: res.status, error: res.error },
            });
            return;
          }
          const pageData = res.data;
          const showcase = pageData.sections?.find(
            (s: any) => s.type === "services_showcase"
          );
          if (showcase) {
            if (Array.isArray(showcase.items)) {
              setCards(showcase.items);
            }
            if (showcase.headingLine1) setHeading1(showcase.headingLine1);
            if (showcase.headingLine2) setHeading2(showcase.headingLine2);
          }
        })
        .catch((err) => {
          if (!isMounted) return;
          reportStrictFailure({
            reasonCode: "BACKEND_UNAVAILABLE",
            message: err instanceof Error ? err.message : "Failed to load services showcase.",
            backendCheck: { ok: false, endpoint: "/pages/home", error: String(err) },
          });
        })
        .finally(() => {
          if (isMounted) setSyncDone(true);
        });
    };

    if (!initialData?.items) {
      syncFromBackend();
    }

    const handleCmsUpdate = (e: any) => {
      if (!e.detail || e.detail.type === "pages" || e.detail.scope === "pages") {
        syncFromBackend(true);
      }
    };

    window.addEventListener("lirisha_cms_update", handleCmsUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener("lirisha_cms_update", handleCmsUpdate);
    };
  }, [initialData, reportStrictFailure]);

  if (cards.length === 0) {
    if (!syncDone) return null;
    return (
      <section className="py-12 sm:py-16 bg-[#FAF8FB] border-y border-[#E5DCE8]/80">
        <BackendMaintenanceState
          compact
          badge="SERVICES // UNDER WORK"
          title="Service Showcase Is Updating"
          message="Live service details are currently syncing with our backend servers. Please retry in a moment or reach out to our team."
        />
      </section>
    );
  }

  const visibleCards =
    selectedFilter === "all"
      ? cards
      : cards.filter((c, idx) => String(c.id || idx) === selectedFilter);

  return (
    <section className="py-12 sm:py-16 lg:py-24 bg-[#FAF8FB] border-y border-[#E5DCE8]/80 relative overflow-hidden">
      {/* Subtle Architectural Ambient Glows */}
      <div className="absolute -top-24 right-0 w-[400px] h-[400px] bg-[#331638]/[0.04] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 left-0 w-[380px] h-[380px] bg-[#6B3278]/[0.04] rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-10 reveal-header">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-[#331638] bg-[#F3E8F6] border border-[#DFC7E5] mb-3.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#331638]" />
              <span>Specialized Service Lines</span>
            </div>

            <h2 className="text-2xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-[#1B0B1E] tracking-tight leading-[1.15]">
              {heading1}{" "}
              <span className="bg-gradient-to-r from-[#331638] via-[#6B3278] to-[#9333EA] bg-clip-text text-transparent">
                {heading2}
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#5C4D61] mt-2.5 max-w-xl leading-relaxed">
              Precision post-production tailored to your studio standards. Select any specialty below to explore sample deliverables and turnaround options.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
            <Link
              href="/services"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-[#331638] hover:bg-[#4A2052] shadow-md shadow-[#331638]/20 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
            >
              <span>All Services Hub</span>
              <i className="fa-solid fa-arrow-right text-[10px]" />
            </Link>
          </div>
        </div>

        {/* Interactive Quick-Filter Bar */}
        {cards.length > 2 && (
          <div className="flex items-center gap-2 overflow-x-auto touch-pan-x -mx-4 px-4 sm:mx-0 sm:px-0 pb-2 mb-6 sm:mb-7 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedFilter("all")}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 shrink-0 active:scale-[0.97] ${
                selectedFilter === "all"
                  ? "bg-[#331638] text-white shadow-md shadow-[#331638]/25"
                  : "bg-white text-[#5C4D61] hover:text-[#331638] border border-[#E2DAE6] hover:border-[#331638]/40"
              }`}
            >
              <i className="fa-solid fa-grip text-[11px]" />
              <span>All Specialties ({cards.length})</span>
            </button>

            {cards.map((c, idx) => {
              const keyId = String(c.id || idx);
              const isSelected = selectedFilter === keyId;
              const shortTitle = c.title
                .replace(/ Services| Image Editing| Photo Post Processing/gi, "")
                .trim();

              return (
                <button
                  key={keyId}
                  type="button"
                  onClick={() => setSelectedFilter(isSelected ? "all" : keyId)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 shrink-0 active:scale-[0.97] ${
                    isSelected
                      ? "bg-[#331638] text-white shadow-md shadow-[#331638]/25"
                      : "bg-white text-[#5C4D61] hover:text-[#331638] border border-[#E2DAE6] hover:border-[#331638]/40"
                  }`}
                >
                  <i className={`${normalizeFaIcon(c.iconClass, "fa-solid fa-wand-magic-sparkles")} text-[11px]`} />
                  <span>{shortTitle}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Compact Clean-Image Architectural Cards (Zero Plum Scrim / Zero Tag Clutter) */}
        <div
          className={`grid gap-5 sm:gap-6 reveal-group ${
            visibleCards.length === 1
              ? "grid-cols-1 max-w-md mx-auto"
              : visibleCards.length === 2
              ? "grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto"
              : visibleCards.length === 4
              ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {visibleCards.map((card, idx) => {
            const cleanLink = card.link ? card.link.replace(/\.php$/, "") : "/services";
            const originalIndex = cards.findIndex((c) => c === card);
            const displayIndex = String((originalIndex >= 0 ? originalIndex : idx) + 1).padStart(2, "0");

            return (
              <Link
                key={card.id || idx}
                href={cleanLink}
                title={`Explore ${card.title}`}
                className="group industrial-card relative overflow-hidden rounded-2xl bg-white border border-[#E2DAE6] hover:border-[#331638]/55 shadow-[0_8px_28px_-12px_rgba(27,11,30,0.12)] hover:shadow-[0_22px_48px_-14px_rgba(51,22,56,0.22)] transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 active:scale-[0.99] flex flex-col"
              >
                {/* Unobstructed Showcase Image Frame (No Primary Color Fade Overlay) */}
                <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-[#F4EFF6] shrink-0 flex items-center justify-center">
                  {card.image?.trim() && !failedImages[String(card.id ?? idx)] ? (
                    <img
                      src={card.image}
                      alt={card.alt || card.title}
                      loading="lazy"
                      onError={() => {
                        setFailedImages((prev) => ({
                          ...prev,
                          [String(card.id ?? idx)]: true,
                        }));
                      }}
                      className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105"
                    />
                  ) : (
                    <i className={`${normalizeFaIcon(card.iconClass, "fa-solid fa-camera")} text-3xl text-[#331638]/40`} />
                  )}

                  {/* Compact Corner Index Pill */}
                  <span className="absolute top-3 left-3 font-mono text-[11px] font-bold tracking-wider px-2.5 py-1 rounded-lg bg-[#160819]/80 text-white backdrop-blur-sm border border-white/15 shadow-sm">
                    {displayIndex}
                  </span>

                  {/* Compact Corner Icon Badge */}
                  <span className="industrial-icon-socket absolute top-3 right-3 w-8 h-8 rounded-lg bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white flex items-center justify-center shadow-sm transition-all duration-200">
                    <i className={`${normalizeFaIcon(card.iconClass, "fa-solid fa-camera")} text-xs text-[#331638] group-hover:text-white transition-colors`} />
                  </span>
                </div>

                {/* Compact Card Body */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5 sm:gap-4">
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#1B0B1E] group-hover:text-[#331638] tracking-tight leading-snug mb-1.5 transition-colors">
                      {card.title}
                    </h3>
                    {card.tagline && (
                      <p className="text-xs sm:text-[13px] text-[#5C4D61] leading-relaxed line-clamp-2 !mb-0">
                        {card.tagline}
                      </p>
                    )}
                  </div>

                  {/* Clean Minimal Action Row */}
                  <div className="pt-3 border-t border-[#EFE9F2] flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-bold uppercase tracking-wider text-[#331638] inline-flex items-center gap-1.5">
                      <span>Explore Service</span>
                      <i className="fa-solid fa-arrow-right text-[10px] transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                    <i className="fa-solid fa-chevron-right text-[10px] text-[#7E6E85] group-hover:text-[#331638] transition-colors" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ServicesScroll;
