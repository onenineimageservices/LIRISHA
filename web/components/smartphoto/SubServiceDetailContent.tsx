"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ServiceCategory, SubServiceItem } from "@/types/content";
import { getServiceResultBySlug } from "@/lib/api/content";
import { ImageComparisonSlider } from "./ImageComparisonSlider";
import { Panorama360Viewer } from "./Panorama360Viewer";
import { Panorama360Slot } from "./Panorama360Slot";
import { PageCTA } from "./PageCTA";
import { InnerPageHero } from "./InnerPageHero";
import { SITE_BRAND_NAME, SITE_URL } from "@/lib/seo";
import { BrandLoader } from "@/components/ui/BrandLoader";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { StrictPageGuard } from "@/components/strict/StrictPageGuard";
import {
  isCloudImageUrl,
  isStrictCloudImagesEnabled,
} from "@/lib/strict/strictContentGuard";
import type { UnderWorkAlertInput } from "@/lib/alerts/underWorkMailer";

interface SubServiceDetailProps {
  categorySlug: string;
  subServiceSlug: string;
  title: string;
  tagline?: string;
  description: string;
  beforeSrc?: string;
  afterSrc?: string;
  features?: string[];
  parentCategory?: ServiceCategory;
}

export const SubServiceDetailContent: React.FC<SubServiceDetailProps> = ({
  categorySlug,
  subServiceSlug,
  title,
  tagline,
  description,
  beforeSrc,
  afterSrc,
  features,
  parentCategory: initialParentCategory,
}) => {
  const [parentCategory, setParentCategory] = useState<ServiceCategory | null>(
    initialParentCategory || null
  );
  const [backendLoading, setBackendLoading] = useState<boolean>(!initialParentCategory);
  const [backendFailure, setBackendFailure] = useState<{
    errorCode: string;
    message: string;
    alertPayload: UnderWorkAlertInput;
  } | null>(null);

  const loadParentCategory = React.useCallback(
    (skipCache: boolean = false) => {
      if (!categorySlug) return;
      setBackendLoading(true);
      setBackendFailure(null);
      getServiceResultBySlug(categorySlug, skipCache)
        .then((res) => {
          if (res.status === "ok" && res.data) {
            setParentCategory(res.data);
            setBackendFailure(null);
          } else {
            const reasonCode =
              res.status === "error" ? "BACKEND_UNAVAILABLE" : "BACKEND_EMPTY_DATA";
            const msg =
              res.error ||
              `Service '${categorySlug}' could not be loaded from backend.`;
            setBackendFailure({
              errorCode: reasonCode,
              message: msg,
              alertPayload: {
                route: `/${categorySlug}/${subServiceSlug}`,
                triggerSource: "client_gate",
                reasonCode,
                errorCode: reasonCode,
                message: msg,
                backendCheck: {
                  ok: false,
                  endpoint: `/services/${categorySlug}`,
                  status: res.status,
                  error: msg,
                },
              },
            });
          }
        })
        .catch((err) => {
          const msg =
            err instanceof Error ? err.message : "Failed to connect to backend.";
          setBackendFailure({
            errorCode: "BACKEND_UNAVAILABLE",
            message: msg,
            alertPayload: {
              route: `/${categorySlug}/${subServiceSlug}`,
              triggerSource: "client_gate",
              reasonCode: "BACKEND_UNAVAILABLE",
              errorCode: "BACKEND_UNAVAILABLE",
              message: msg,
              backendCheck: {
                ok: false,
                endpoint: `/services/${categorySlug}`,
                error: msg,
              },
            },
          });
        })
        .finally(() => {
          setBackendLoading(false);
        });
    },
    [categorySlug, subServiceSlug]
  );

  useEffect(() => {
    if (!initialParentCategory && categorySlug) {
      loadParentCategory(false);
    }
  }, [categorySlug, initialParentCategory, loadParentCategory]);

  // Match subservice dynamically from database
  const matchedSubService = parentCategory?.subServices?.find((s) => {
    if (!s) return false;
    const linkSlug = s.link ? s.link.split("/").filter(Boolean).pop()?.replace(/\.php$/, "") : "";
    return (
      s.id === subServiceSlug ||
      linkSlug === subServiceSlug ||
      s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === subServiceSlug
    );
  });

  const resolvedTitle = matchedSubService?.name || title;
  const resolvedDescription = matchedSubService?.description || description;
  const resolvedFeatures =
    matchedSubService?.features && matchedSubService.features.length > 0
      ? matchedSubService.features
      : features;
  const resolvedTagline =
    matchedSubService?.tagline ||
    tagline ||
    `Professional ${resolvedTitle} with 12-24h turnaround and 100% satisfaction guarantee.`;

  const defaultBefore =
    matchedSubService?.beforeSrc || beforeSrc || parentCategory?.beforeSrc || "";
  const defaultAfter =
    matchedSubService?.afterSrc || afterSrc || parentCategory?.afterSrc || "";

  const parentName = parentCategory?.name || "Services";
  const parentSlug = parentCategory?.slug || categorySlug;
  const parentIcon = parentCategory?.iconClass || "fa-solid fa-layer-group";
  const siblingSubServices = (parentCategory?.subServices || []).filter(
    (s) => s.isActive !== false
  );
  const isNamed360 = /\b360\b|360°/i.test(resolvedTitle || "");
  const is360Enabled =
    matchedSubService?.enable360 === true ||
    (matchedSubService?.enable360 !== false && isNamed360);
  const explicit360Src = matchedSubService?.panorama360Src?.trim() || "";
  const explicit360BeforeSrc = matchedSubService?.panorama360BeforeSrc?.trim() || "";
  const sub360Src = explicit360Src || (is360Enabled ? defaultAfter : "");
  const sub360BeforeSrc =
    explicit360BeforeSrc || (is360Enabled && !explicit360Src ? defaultBefore : "");
  const hasSub360 = Boolean(is360Enabled && (sub360Src || sub360BeforeSrc));
  const subPlacement360 =
    matchedSubService?.panorama360Placement || (isNamed360 ? "replace" : "tab");
  const [viewerMode, setViewerMode] = useState<"360" | "comparison">(
    hasSub360 ? "360" : "comparison"
  );
  useEffect(() => {
    setViewerMode(hasSub360 ? "360" : "comparison");
  }, [hasSub360]);
  const subUrl = `${SITE_URL}/${parentSlug.replace(/^\/+/, "")}/${subServiceSlug.replace(/^\/+/, "")}`;
  const subServiceJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: resolvedTitle,
        serviceType: resolvedTitle,
        description: resolvedDescription,
        url: subUrl,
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
          {
            "@type": "ListItem",
            position: 2,
            name: parentName,
            item: `${SITE_URL}/${parentSlug.replace(/^\/+/, "")}`,
          },
          { "@type": "ListItem", position: 3, name: resolvedTitle, item: subUrl },
        ],
      },
    ],
  };

  if (backendLoading && !parentCategory) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center bg-white">
        <BrandLoader
          size="lg"
          message="Verifying Live Service & Cloud Media..."
          subMessage="Syncing sub-service data from backend"
        />
      </div>
    );
  }

  if (backendFailure || !parentCategory) {
    const errMsg =
      backendFailure?.message ||
      `Backend service data for '${categorySlug}' is unavailable.`;
    return (
      <BackendMaintenanceState
        badge="SERVICE // UNDER WORK"
        title={`${resolvedTitle || "Service"} Is Currently Under Work`}
        message="We could not verify live service data and cloud images from our backend servers right now. Please click Refresh to try again."
        errorCode={backendFailure?.errorCode || "BACKEND_UNAVAILABLE"}
        onRetry={() => loadParentCategory(true)}
        alertPayload={
          backendFailure?.alertPayload || {
            route: `/${categorySlug}/${subServiceSlug}`,
            triggerSource: "client_gate",
            reasonCode: "BACKEND_UNAVAILABLE",
            errorCode: "BACKEND_UNAVAILABLE",
            message: errMsg,
            backendCheck: {
              ok: false,
              endpoint: `/services/${categorySlug}`,
              error: errMsg,
            },
          }
        }
      />
    );
  }

  const requiredCloudImages = [
    defaultBefore,
    defaultAfter,
    hasSub360 ? sub360Src : "",
    hasSub360 ? sub360BeforeSrc : "",
  ].filter(Boolean);

  const nonCloudImages = isStrictCloudImagesEnabled()
    ? requiredCloudImages.filter((u) => !isCloudImageUrl(u))
    : [];

  if (requiredCloudImages.length === 0 || nonCloudImages.length > 0) {
    const reasonCode =
      nonCloudImages.length > 0 ? "CLOUD_IMAGE_INVALID" : "CLOUD_IMAGE_MISSING";
    const errMsg =
      nonCloudImages.length > 0
        ? `Non-cloud image URLs on /${categorySlug}/${subServiceSlug}: ${nonCloudImages.join(", ")}`
        : `No cloud images found for /${categorySlug}/${subServiceSlug}.`;
    return (
      <BackendMaintenanceState
        badge="CLOUD MEDIA // UNDER WORK"
        title={`${resolvedTitle || "Service"} Is Currently Under Work`}
        message="Live cloud media assets are temporarily unavailable or syncing. Please click Refresh in a moment."
        errorCode={reasonCode}
        onRetry={() => loadParentCategory(true)}
        alertPayload={{
          route: `/${categorySlug}/${subServiceSlug}`,
          triggerSource: "client_gate",
          reasonCode,
          errorCode: reasonCode,
          message: errMsg,
          backendCheck: { ok: true, endpoint: `/services/${categorySlug}` },
          cloudCheck: {
            ok: false,
            totalChecked: requiredCloudImages.length,
            nonCloudUrls: nonCloudImages,
            error: errMsg,
          },
        }}
      />
    );
  }

  return (
    <StrictPageGuard pageLabel={resolvedTitle}>
    <div className="subservice-page-inner bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(subServiceJsonLd) }}
      />
      {/* 1. MODERN INDUSTRIAL HERO BANNER */}
      <InnerPageHero
        parentBreadcrumb={{ label: parentName, href: `/${parentSlug}` }}
        breadcrumbCurrent={resolvedTitle}
        badge={matchedSubService?.heroBadge || parentName}
        badgeIcon={parentIcon}
        title={resolvedTitle}
        description={resolvedTagline}
        actions={
          <>
            <Link
              href={matchedSubService?.heroPrimaryCtaLink || "/contact-us"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-white hover:bg-[#FAF5FB] text-[#331638] text-xs sm:text-sm font-bold uppercase tracking-wider shadow-xl shadow-black/25 transition-all hover:-translate-y-0.5 active:scale-[0.97]"
            >
              <span>{matchedSubService?.heroPrimaryCtaText || "Order Free Sample Edit"}</span>
              <i className="fa-solid fa-arrow-right text-[11px]" />
            </Link>
            <Link
              href={matchedSubService?.heroSecondaryCtaLink || "/sample-images"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 text-xs sm:text-sm font-bold uppercase tracking-wider backdrop-blur-md transition-all hover:-translate-y-0.5 active:scale-[0.97]"
            >
              <span>{matchedSubService?.heroSecondaryCtaText || "Sample Gallery"}</span>
            </Link>
          </>
        }
      />

      {/* 2. MAIN CONTENT & BEFORE/AFTER */}
      <section className="py-10 sm:py-16 bg-white border-b border-[#E5DCE8]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {(() => {
            const is360ViewActive =
              hasSub360 && (subPlacement360 === "replace" || viewerMode === "360");
            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
                <div className={is360ViewActive ? "lg:col-span-12" : "lg:col-span-6"}>
                  <span className="text-[#331638] text-xs font-bold uppercase tracking-widest">
                    {matchedSubService?.overviewEyebrow || "Service Overview"}
                  </span>
                  <h2 className="text-2xl md:text-4xl font-extrabold text-[#1B0B1E] mt-1.5 mb-4 leading-tight">
                    {matchedSubService?.overviewHeading ||
                      `High-Quality, Consistent ${resolvedTitle} Solutions`}
                  </h2>
                  <p className="text-[#5C4D61] text-sm sm:text-base leading-relaxed mb-4">
                    {resolvedDescription}
                  </p>
                  <p className="text-[#6B5B70] text-sm leading-relaxed mb-6">
                    {matchedSubService?.secondaryDesc ||
                      "Our specialized editing team delivers handcrafted quality adhering strictly to your color standards, file format specifications, and turnaround timelines."}
                  </p>

                  {/* Key Features */}
                  {resolvedFeatures && resolvedFeatures.length > 0 && (
                    <div className="mb-6">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B5B70] mb-3">
                        {matchedSubService?.featuresHeading || "Key Deliverables & Capabilities:"}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {resolvedFeatures.map((f, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm text-[#1B0B1E]">
                            <i className="fa-solid fa-circle-check text-[#331638] text-xs shrink-0"></i>
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5 sm:gap-3 mt-6">
                    <Link
                      href={matchedSubService?.overviewPrimaryCtaLink || "/contact-us"}
                      className="btn-brand-primary px-6 py-3 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-md w-full sm:w-auto"
                    >
                      {matchedSubService?.overviewPrimaryCtaText || "Order Free Sample Edit"}
                      <i className="fa-solid fa-arrow-right text-xs"></i>
                    </Link>
                    <Link
                      href={matchedSubService?.overviewSecondaryCtaLink || "/sample-images"}
                      className="btn-brand-secondary px-6 py-3 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 w-full sm:w-auto"
                    >
                      {matchedSubService?.overviewSecondaryCtaText || "View Sample Gallery"}
                    </Link>
                  </div>
                </div>

                {/* Comparison Slider / Expanded Dual 360° Interactive Viewer */}
                <div className={is360ViewActive ? "lg:col-span-12 w-full" : "lg:col-span-6"}>
                  <div className="group bg-[#FAF8FB] p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-[#E5DCE8] shadow-sm flex flex-col items-center w-full">
                    {hasSub360 && subPlacement360 !== "replace" && (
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
                          src={sub360Src || sub360BeforeSrc}
                          beforeSrc={sub360Src ? sub360BeforeSrc : undefined}
                          title={resolvedTitle}
                          heightClass="h-[340px] sm:h-[440px] lg:h-[520px]"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="w-full max-w-[520px]">
                          <ImageComparisonSlider
                            beforeSrc={defaultBefore}
                            afterSrc={defaultAfter}
                            beforeAlt={`${resolvedTitle} Before`}
                            afterAlt={`${resolvedTitle} After`}
                            beforeLabel={matchedSubService?.beforeBadge || "BEFORE"}
                            afterLabel={matchedSubService?.afterBadge || "AFTER"}
                            title={resolvedTitle}
                          />
                        </div>
                        <div className="flex justify-between w-full mt-3 text-[11px] sm:text-xs text-[#5C4D61] px-1 sm:px-2 font-medium gap-2">
                          <span>{matchedSubService?.slideLeftHint || "◀ Slide Left: BEFORE"}</span>
                          <span>{matchedSubService?.slideRightHint || "Slide Right: AFTER ▶"}</span>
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

      {/* 3. RELATED SIBLING SUB-SERVICES */}
      <Panorama360Slot sectionKey={`subservice:${subServiceSlug}`} />
      <section className="py-10 sm:py-14 bg-[#FAF8FB] border-b border-[#E5DCE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
            <div>
              <h3 className="text-xl md:text-2xl font-extrabold text-[#1B0B1E]">
                {matchedSubService?.siblingsHeading || `More in ${parentName}`}
              </h3>
              <p className="text-xs md:text-sm text-[#5C4D61] mt-1">
                {matchedSubService?.siblingsSubtitle ||
                  "Explore complementary post-production services from our dedicated studio team."}
              </p>
            </div>
            <Link
              href={`/${parentSlug}`}
              className="text-xs font-bold uppercase tracking-wider text-[#331638] hover:underline"
            >
              {matchedSubService?.siblingsLinkText || `View All ${parentName} Services`} &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {siblingSubServices.slice(0, 3).map((sub) => (
              <div
                key={sub.id}
                className="group bg-white p-5 rounded-2xl border border-[#E5DCE8] shadow-xs hover:shadow-[0_16px_36px_-12px_rgba(51,22,56,0.14)] hover:border-[#331638]/40 transition-all hover:-translate-y-1 flex flex-col justify-between"
              >
                <div>
                  <h4 className="font-bold text-[#1B0B1E] group-hover:text-[#331638] transition-colors text-base mb-2">{sub.name}</h4>
                  <p className="text-xs text-[#5C4D61] leading-relaxed mb-4">{sub.description}</p>
                </div>
                <Link
                  href={sub.link ? sub.link.replace(/\.php$/, '') : `/${parentSlug}/${sub.id}`}
                  className="text-xs font-bold text-[#331638] hover:underline inline-flex items-center gap-1"
                >
                  Learn More &rarr;
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. UNIFIED PROFESSIONAL CTA */}
      <PageCTA
        badge={matchedSubService?.ctaBadge || "Risk-Free Pilot Project"}
        badgeIcon="fa-solid fa-wand-magic-sparkles"
        title={matchedSubService?.ctaTitle || `Ready to Get Started with ${resolvedTitle}?`}
        description={
          matchedSubService?.ctaDescription ||
          "Send your raw files today for an instant free sample edit and personalized volume rate estimate."
        }
        buttonText={matchedSubService?.ctaButtonText || "Get Free Quote & Sample"}
        buttonLink={matchedSubService?.ctaButtonLink || "/contact-us"}
        secondaryButtonText={matchedSubService?.ctaSecondaryText || "View Sample Gallery"}
        secondaryButtonLink={matchedSubService?.ctaSecondaryLink || "/sample-images"}
      />
    </div>
    </StrictPageGuard>
  );
};
