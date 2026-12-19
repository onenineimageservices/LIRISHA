"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ServiceCategory } from "@/types/content";
import { ImageComparisonSlider } from "./ImageComparisonSlider";
import { Panorama360Viewer } from "./Panorama360Viewer";
import { Panorama360Slot } from "./Panorama360Slot";
import { PageCTA } from "./PageCTA";
import { InnerPageHero } from "./InnerPageHero";
import { normalizeFaIcon } from "@/lib/icons";
import { normalizeLegacyCloudUrl } from "@/lib/portfolio360";
import { SITE_BRAND_NAME, SITE_URL } from "@/lib/seo";
import { serializeJsonLd } from "@/lib/jsonLd";
import {
  DEFAULT_SERVICE_DETAIL_CONFIG,
  interpolateServiceName,
  type ServiceDetailConfig,
} from "@/lib/serviceDetailConfig";


interface ServiceDetailProps {
  service: ServiceCategory;
  detailConfig?: ServiceDetailConfig;
}

export const ServiceDetailContent: React.FC<ServiceDetailProps> = ({
  service,
  detailConfig,
}) => {
  const cfg = detailConfig || DEFAULT_SERVICE_DETAIL_CONFIG;
  const metricCards = [
    { label: cfg.turnaroundLabel, value: service.turnaroundTime, accent: true },
    { label: cfg.formatLabel, value: cfg.formatValue, accent: false },
    { label: cfg.qualityLabel, value: cfg.qualityValue, accent: true },
    ...(cfg.extraMetrics || [])
      .filter((m) => m?.label?.trim() || m?.value?.trim())
      .map((m) => ({ label: m.label, value: m.value, accent: true })),
  ];
  const visibleSubServices = (service.subServices || []).filter((sub) => sub.isActive !== false);
  const isNamed360 = /\b360\b|360°/i.test(service.name || "");
  const is360Enabled =
    service.enable360 === true || (service.enable360 !== false && isNamed360);
  const explicit360Src = normalizeLegacyCloudUrl(service.panorama360Src);
  const explicit360BeforeSrc = normalizeLegacyCloudUrl(service.panorama360BeforeSrc);
  const resolved360Src = explicit360Src || (is360Enabled ? normalizeLegacyCloudUrl(service.afterSrc) : "");
  const resolved360BeforeSrc =
    explicit360BeforeSrc ||
    (is360Enabled && !explicit360Src ? normalizeLegacyCloudUrl(service.beforeSrc) : "");
  const has360 = Boolean(is360Enabled && (resolved360Src || resolved360BeforeSrc));
  const placement360 = service.panorama360Placement || (isNamed360 ? "replace" : "tab");
  const [viewerMode, setViewerMode] = React.useState<"360" | "comparison">(
    has360 && (placement360 === "tab" || placement360 === "replace") ? "360" : "comparison"
  );
  const serviceUrl = `${SITE_URL}/${(service.slug || service.id).replace(/^\/+/, "")}`;
  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: service.name,
        serviceType: service.name,
        description: service.fullDesc || service.tagline || service.shortDesc,
        url: serviceUrl,
        areaServed: "Worldwide",
        provider: {
          "@type": "ProfessionalService",
          name: SITE_BRAND_NAME,
          url: SITE_URL,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Services", item: `${SITE_URL}/services` },
          { "@type": "ListItem", position: 3, name: service.name, item: serviceUrl },
        ],
      },
    ],
  };

  return (
    <div className="service-detail-page bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(serviceJsonLd) }}
      />
      {/* 1. COMPACT INDUSTRIAL HERO BANNER */}
      <InnerPageHero
        parentBreadcrumb={{ label: "Services", href: "/services" }}
        breadcrumbCurrent={service.name}
        badge={cfg.heroBadge}
        badgeIcon={service.iconClass}
        title={service.name}
        description={service.tagline}
        actions={
          <>
            <Link
              href={cfg.heroPrimaryCtaLink || "/contact-us"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-white hover:bg-[#FAF5FB] text-[#331638] text-xs sm:text-sm font-bold uppercase tracking-wider shadow-xl shadow-black/25 transition-all hover:-translate-y-0.5 active:scale-[0.97]"
            >
              <span>{cfg.heroPrimaryCtaText}</span>
              <i className="fa-solid fa-arrow-right text-[11px]" />
            </Link>
            <Link
              href={cfg.heroSecondaryCtaLink || "/sample-images"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 text-xs sm:text-sm font-bold uppercase tracking-wider backdrop-blur-md transition-all hover:-translate-y-0.5 active:scale-[0.97]"
            >
              <span>{cfg.heroSecondaryCtaText}</span>
            </Link>
          </>
        }
      />

      {/* 2. OVERVIEW & BEFORE/AFTER SHOWCASE */}
      <section className="py-10 sm:py-16 bg-white border-b border-[#E5DCE8]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {(() => {
            const is360ViewActive =
              has360 && (placement360 === "replace" || (placement360 === "tab" && viewerMode === "360"));
            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
                <div className={is360ViewActive ? "lg:col-span-12" : "lg:col-span-6"}>
                  <span className="text-[#331638] text-xs font-bold uppercase tracking-widest">
                    {cfg.overviewBadge}
                  </span>
                  <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#1B0B1E] mt-1.5 mb-4 tracking-tight leading-tight">
                    {cfg.overviewHeading}
                  </h2>
                  <p className="text-[#5C4D61] text-sm sm:text-base leading-relaxed mb-4">
                    {service.fullDesc}
                  </p>
                  <p className="text-[#6B5B70] text-sm leading-relaxed mb-6">
                    {cfg.secondaryDesc}
                  </p>

                  {/* Metrics Pills */}
                  <div className={`grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 mb-6 ${is360ViewActive ? "max-w-2xl" : ""}`}>
                    {metricCards.map((mc, mIdx) => (
                      <div
                        key={mIdx}
                        className={`bg-[#FAF8FB] p-3 sm:p-3.5 rounded-xl border border-[#E5DCE8] text-center ${
                          metricCards.length === 3 && mIdx === 2 ? "col-span-2 sm:col-span-1" : ""
                        }`}
                      >
                        <div className="text-[11px] sm:text-xs text-[#5C4D61] font-medium">{mc.label}</div>
                        <div className={`text-sm sm:text-base font-bold ${mc.accent ? "text-[#331638]" : "text-[#1B0B1E]"}`}>
                          {mc.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5 sm:gap-3">
                    <Link
                      href={cfg.overviewPrimaryCtaLink || "/contact-us"}
                      className="btn-brand-primary px-6 py-3 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-md w-full sm:w-auto"
                    >
                      {cfg.overviewPrimaryCtaText}
                      <i className="fa-solid fa-arrow-right text-xs"></i>
                    </Link>
                    <Link
                      href={cfg.overviewSecondaryCtaLink || "/sample-images"}
                      className="btn-brand-secondary px-6 py-3 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 w-full sm:w-auto"
                    >
                      {cfg.overviewSecondaryCtaText}
                    </Link>
                  </div>
                </div>

                {/* Comparison Slider / Expanded Dual 360° Interactive Viewer */}
                <div className={is360ViewActive ? "lg:col-span-12 w-full" : "lg:col-span-6"}>
                  <div className="group bg-[#FAF8FB] p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-[#E5DCE8] shadow-sm flex flex-col items-center w-full">
                    {has360 && placement360 === "tab" && (
                      <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#E5DCE8] shadow-2xs mb-3.5">
                        <button
                          type="button"
                          onClick={() => setViewerMode("360")}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                            viewerMode === "360"
                              ? "bg-[#331638] text-white shadow-sm"
                              : "text-[#5C4D61] hover:text-[#331638]"
                          }`}
                        >
                          <i className="fa-solid fa-street-view text-[11px]" />
                          <span>360° Panorama</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewerMode("comparison")}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                            viewerMode === "comparison"
                              ? "bg-[#331638] text-white shadow-sm"
                              : "text-[#5C4D61] hover:text-[#331638]"
                          }`}
                        >
                          <i className="fa-solid fa-sliders text-[11px]" />
                          <span>Before &amp; After</span>
                        </button>
                      </div>
                    )}

                    {is360ViewActive ? (
                      <div className="w-full">
                        <Panorama360Viewer
                          src={resolved360Src || resolved360BeforeSrc}
                          beforeSrc={resolved360Src ? resolved360BeforeSrc || undefined : undefined}
                          title={service.name}
                          heightClass="h-[340px] sm:h-[440px] lg:h-[520px]"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="w-full max-w-[520px]">
                          <ImageComparisonSlider
                            beforeSrc={service.beforeSrc}
                            afterSrc={service.afterSrc}
                            beforeAlt={service.beforeAlt}
                            afterAlt={service.afterAlt}
                            beforeLabel={cfg.beforeBadge}
                            afterLabel={cfg.afterBadge}
                            title={service.name}
                          />
                        </div>
                        <div className="flex justify-between w-full mt-3 text-[11px] sm:text-xs text-[#5C4D61] px-1 sm:px-2 font-medium gap-2">
                          <span>{cfg.slideLeftHint}</span>
                          <span>{cfg.slideRightHint}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {has360 && placement360 === "below" && (
        <section className="py-10 sm:py-14 bg-white border-b border-[#E5DCE8]/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3E8F6] border border-[#DFC7E5] text-[#331638] text-xs font-bold uppercase tracking-wider mb-2">
                  <i className="fa-solid fa-street-view text-[11px]" />
                  <span>Interactive 360° Preview</span>
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1B0B1E] tracking-tight !mb-0">
                  Explore {service.name} in 360°
                </h2>
              </div>
            </div>
            <div className="p-2.5 sm:p-4 rounded-3xl bg-[#FAF8FB] border border-[#E5DCE8] shadow-sm">
              <Panorama360Viewer
                src={resolved360Src || resolved360BeforeSrc}
                beforeSrc={resolved360Src ? resolved360BeforeSrc || undefined : undefined}
                title={service.name}
                heightClass="h-[340px] sm:h-[460px] lg:h-[520px]"
              />
            </div>
          </div>
        </section>
      )}

      {/* 3. SUB-SERVICES BREAKDOWN */}
      <Panorama360Slot sectionKey={`service:${service.slug}`} />
      <section className="py-12 sm:py-16 bg-[#FAF8FB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-[#331638] text-xs font-bold uppercase tracking-widest">
              {cfg.subServicesBadge}
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-[#1B0B1E] mt-1.5 mb-3">
              {interpolateServiceName(cfg.subServicesHeading, service.name)}
            </h2>
            <p className="text-[#5C4D61] text-sm md:text-base">
              {cfg.subServicesSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleSubServices.map((sub) => {
              const subUrl = sub.link
                ? sub.link.replace(/\.php$/, '')
                : `/${service.slug}/${sub.id}`;
              return (
                <div
                  key={sub.id || sub.name}
                  className="group industrial-card bg-white p-6 rounded-2xl border border-[#E2DAE6] shadow-sm hover:shadow-[0_18px_40px_-12px_rgba(51,22,56,0.18)] hover:border-[#331638]/55 transition-all hover:-translate-y-1 flex flex-col justify-between"
                >
                  <div>
                    <div className="industrial-icon-socket w-11 h-11 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white flex items-center justify-center text-base mb-4 transition-all duration-200 shadow-sm shrink-0">
                      <i className={`${normalizeFaIcon(sub.iconClass, 'fa-solid fa-wand-magic-sparkles')} text-[#331638] group-hover:text-white transition-colors`}></i>
                    </div>
                    <h3 className="text-lg font-bold text-[#1B0B1E] mb-2">
                      <Link href={subUrl} className="hover:text-[#331638] transition-colors">
                        {sub.name}
                      </Link>
                    </h3>
                    <p className="text-[#5C4D61] text-sm leading-relaxed mb-4">
                      {sub.description}
                    </p>
                    {sub.features && sub.features.length > 0 && (
                      <ul className="space-y-1.5 mb-6 text-xs text-[#5C4D61]">
                        {sub.features.map((feat, fi) => (
                          <li key={fi} className="flex items-center gap-2">
                            <i className="fa-solid fa-circle-check text-[#331638] text-[10px]"></i>
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-[#E5DCE8]/70 mt-2">
                    <Link
                      href={subUrl}
                      className="text-xs font-bold text-[#331638] hover:underline inline-flex items-center gap-1.5"
                    >
                      {cfg.subCardPrimaryLinkText} &rarr;
                    </Link>
                    <Link
                      href="/contact-us"
                      className="text-xs font-semibold text-[#5C4D61] hover:text-[#331638]"
                    >
                      {cfg.subCardSecondaryLinkText}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. TECHNICAL DELIVERABLES & SPECS */}
      <section className="py-12 sm:py-16 bg-white border-t border-[#E5DCE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-center">
            <div className="lg:col-span-6">
              <h2 className="text-2xl md:text-3xl font-extrabold text-[#1B0B1E] mb-4">
                {cfg.deliverablesHeading}
              </h2>
              <p className="text-[#5C4D61] text-sm leading-relaxed mb-6">
                {cfg.deliverablesSubtitle}
              </p>

              <div className="space-y-3">
                {service.deliverables.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3.5 rounded-xl bg-[#FAF8FB] border border-[#E5DCE8]">
                    <i className="fa-solid fa-file-image text-[#331638] text-lg shrink-0"></i>
                    <span className="text-sm font-semibold text-[#1B0B1E]">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-gradient-to-br from-[#1A0A1D] to-[#331638] text-white p-6 sm:p-8 rounded-2xl sm:rounded-3xl relative overflow-hidden border border-white/10 shadow-xl">
                <div className="relative z-10">
                  <h3 className="text-xl sm:text-2xl font-bold mb-2">{cfg.specCardHeading}</h3>
                  <p className="text-[#D7C8DB] text-sm leading-relaxed mb-6">
                    {cfg.specCardDescription}
                  </p>
                  <Link
                    href={cfg.specCardButtonLink || "/contact-us"}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-[#F3E8FF] text-[#331638] font-bold text-sm shadow-md transition-all"
                  >
                    <span>{cfg.specCardButtonText}</span>
                    <i className="fa-solid fa-arrow-right text-xs"></i>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. UNIFIED PROFESSIONAL BOTTOM CTA */}
      <PageCTA
        badge={cfg.bottomCtaBadge}
        badgeIcon="fa-solid fa-wand-magic-sparkles"
        title={interpolateServiceName(cfg.bottomCtaTitle, service.name)}
        description={cfg.bottomCtaDescription}
        buttonText={cfg.bottomCtaPrimaryText}
        buttonLink={cfg.bottomCtaPrimaryLink}
        secondaryButtonText={cfg.bottomCtaSecondaryText}
        secondaryButtonLink={cfg.bottomCtaSecondaryLink}
      />
    </div>
  );
};
