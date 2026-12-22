"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { getPageContentResult, getSettingsResult } from "@/lib/api/content";
import { PageContent } from "@/types/content";
import { PageCTA } from "./PageCTA";
import { InnerPageHero } from "./InnerPageHero";
import { PricingShowcase } from "./PricingShowcase";
import { normalizeFaIcon } from "@/lib/icons";
import { useShowPricing } from "@/context/GeoPricingContext";
import { BrandLoader } from "@/components/ui/BrandLoader";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { StrictPageGuard } from "@/components/strict/StrictPageGuard";
import {
  extractImageUrlsFromPage,
  isCloudImageUrl,
  isStrictCloudImagesEnabled,
} from "@/lib/strict/strictContentGuard";
import type { UnderWorkAlertInput } from "@/lib/alerts/underWorkMailer";

export interface FeaturePageProps {
  pageType:
    | "security"
    | "quality"
    | "247-coverage"
    | "pricing"
    | "benefits"
    | "turnaround-time"
    | "compliant-software"
    | "adobe-specialized-artists"
    | "sitemap"
    | "glossary"
    | "privacy-policy"
    | "accessories";
}

type CmsItem = Record<string, any>;

const isRecord = (v: unknown): v is CmsItem =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v);
const nonEmptyString = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0;
const validItems = (v: unknown): CmsItem[] =>
  Array.isArray(v) ? v.filter(isRecord) : [];
const sectionList = (page: PageContent | null): CmsItem[] =>
  validItems((page as CmsItem | null)?.sections);
const findSection = (page: PageContent | null, types: string[]): CmsItem | undefined =>
  sectionList(page).find((sec) => types.includes(sec.type));

/**
 * A CMS page is only renderable with a real title plus real body content
 * (sections / pricing tiers / SLA tiers / stages / policy text; the sitemap
 * page is a route index and needs only its CMS title). Anything else is a
 * gate failure — never a hardcoded-copy fallback.
 */
function hasRenderableCmsContent(page: PageContent | null, pageType: string): boolean {
  if (!page) return false;
  const title = page.hero?.title || page.title;
  if (!nonEmptyString(title)) return false;
  if (pageType === "sitemap") return true;
  const sections = validItems(findSection(page, ["qa_sections", "policy_sections", "protocols", "sections"])?.items)
    .filter((it) => nonEmptyString(it.title) && nonEmptyString(it.content));
  const tiers = validItems(findSection(page, ["pricing_tiers"])?.tiers)
    .filter((t) => nonEmptyString(t.name) && nonEmptyString(t.price));
  const sla = validItems(findSection(page, ["sla_tiers"])?.items)
    .filter((it) => nonEmptyString(it.title) && nonEmptyString(it.content));
  const stages = validItems(findSection(page, ["stages"])?.items)
    .filter((it) => nonEmptyString(it.title));
  const legacyPolicy = findSection(page, ["policy_text"])?.content;
  return (
    sections.length > 0 ||
    tiers.length > 0 ||
    sla.length > 0 ||
    stages.length > 0 ||
    nonEmptyString(legacyPolicy)
  );
}

export const FeaturePageContent: React.FC<FeaturePageProps> = ({ pageType }) => {
  const showPricing = useShowPricing();
  const [dynamicPage, setDynamicPage] = useState<PageContent | null>(null);
  const [verifying, setVerifying] = useState<boolean>(true);
  const [strictError, setStrictError] = useState<{
    errorCode: string;
    message: string;
    alertPayload: UnderWorkAlertInput;
  } | null>(null);

  const verifyAndLoad = useCallback(
    (skipCache: boolean = false) => {
      setVerifying(true);
      setStrictError(null);
      Promise.all([
        getPageContentResult(pageType, skipCache),
        getSettingsResult(skipCache),
      ])
        .then(([pageRes, settingsRes]) => {
          if (settingsRes.status !== "ok") {
            const msg =
              settingsRes.error || "Backend settings unavailable.";
            setStrictError({
              errorCode: "BACKEND_UNAVAILABLE",
              message: msg,
              alertPayload: {
                route: `/${pageType}`,
                triggerSource: "client_gate",
                reasonCode: "BACKEND_UNAVAILABLE",
                errorCode: "BACKEND_UNAVAILABLE",
                message: msg,
                backendCheck: {
                  ok: false,
                  endpoint: "/settings",
                  status: settingsRes.status,
                  error: msg,
                },
              },
            });
            return;
          }

          if (pageRes.status === "error") {
            const msg =
              pageRes.error || `Failed to load page '${pageType}' from backend.`;
            setStrictError({
              errorCode: "BACKEND_UNAVAILABLE",
              message: msg,
              alertPayload: {
                route: `/${pageType}`,
                triggerSource: "client_gate",
                reasonCode: "BACKEND_UNAVAILABLE",
                errorCode: "BACKEND_UNAVAILABLE",
                message: msg,
                backendCheck: {
                  ok: false,
                  endpoint: `/pages/${pageType}`,
                  status: pageRes.status,
                  error: msg,
                },
              },
            });
            return;
          }

          if (pageRes.status === "not_found" || !pageRes.data) {
            const msg =
              pageRes.error ||
              `Page '${pageType}' was not found in the backend CMS.`;
            setStrictError({
              errorCode: "BACKEND_EMPTY_DATA",
              message: msg,
              alertPayload: {
                route: `/${pageType}`,
                triggerSource: "client_gate",
                reasonCode: "BACKEND_EMPTY_DATA",
                errorCode: "BACKEND_EMPTY_DATA",
                message: msg,
                backendCheck: {
                  ok: false,
                  endpoint: `/pages/${pageType}`,
                  status: pageRes.status,
                  error: msg,
                },
              },
            });
            return;
          }

          if (!hasRenderableCmsContent(pageRes.data, pageType)) {
            const msg = `Page '${pageType}' returned empty or incomplete CMS content.`;
            setStrictError({
              errorCode: "BACKEND_EMPTY_DATA",
              message: msg,
              alertPayload: {
                route: `/${pageType}`,
                triggerSource: "client_gate",
                reasonCode: "BACKEND_EMPTY_DATA",
                errorCode: "BACKEND_EMPTY_DATA",
                message: msg,
                backendCheck: {
                  ok: false,
                  endpoint: `/pages/${pageType}`,
                  status: pageRes.status,
                  error: msg,
                },
              },
            });
            return;
          }

          if (pageRes.data) {
            const imgs = extractImageUrlsFromPage(pageRes.data);
            const nonCloud = isStrictCloudImagesEnabled()
              ? imgs.filter((u) => !isCloudImageUrl(u))
              : [];
            if (nonCloud.length > 0) {
              const msg = `Non-cloud image URL(s) detected on /${pageType}: ${nonCloud.join(", ")}`;
              setStrictError({
                errorCode: "CLOUD_IMAGE_INVALID",
                message: msg,
                alertPayload: {
                  route: `/${pageType}`,
                  triggerSource: "client_gate",
                  reasonCode: "CLOUD_IMAGE_INVALID",
                  errorCode: "CLOUD_IMAGE_INVALID",
                  message: msg,
                  backendCheck: { ok: true, endpoint: `/pages/${pageType}` },
                  cloudCheck: {
                    ok: false,
                    totalChecked: imgs.length,
                    nonCloudUrls: nonCloud,
                    error: msg,
                  },
                },
              });
              return;
            }
            setDynamicPage(pageRes.data);
          }
        })
        .catch((err) => {
          const msg =
            err instanceof Error ? err.message : "Backend verification error.";
          setStrictError({
            errorCode: "BACKEND_UNAVAILABLE",
            message: msg,
            alertPayload: {
              route: `/${pageType}`,
              triggerSource: "client_gate",
              reasonCode: "BACKEND_UNAVAILABLE",
              errorCode: "BACKEND_UNAVAILABLE",
              message: msg,
              backendCheck: {
                ok: false,
                endpoint: `/pages/${pageType}`,
                error: msg,
              },
            },
          });
        })
        .finally(() => {
          setVerifying(false);
        });
    },
    [pageType]
  );

  useEffect(() => {
    verifyAndLoad(false);

    const handleCmsUpdate = (e: any) => {
      if (!e.detail || e.detail.type === "pages") {
        verifyAndLoad(true);
      }
    };
    window.addEventListener("lirisha_cms_update", handleCmsUpdate);

    return () => {
      window.removeEventListener("lirisha_cms_update", handleCmsUpdate);
    };
  }, [verifyAndLoad]);

  // Extract dynamic sections (supporting sections, qa_sections, policy_sections, protocols, pricing_tiers, sla_tiers).
  // Malformed CMS items are filtered out; there is no hardcoded fallback copy.
  const dynamicSectionsObj = findSection(dynamicPage, [
    "qa_sections",
    "policy_sections",
    "protocols",
    "sections",
  ]);
  const pricingTiersObj = findSection(dynamicPage, ["pricing_tiers"]);
  const slaTiersObj = findSection(dynamicPage, ["sla_tiers"]);
  const legacyPolicy = findSection(dynamicPage, ["policy_text"])?.content;

  const resolvedSections = validItems(dynamicSectionsObj?.items).filter(
    (it) => nonEmptyString(it.title) && nonEmptyString(it.content)
  );
  const sectionsToRender =
    resolvedSections.length > 0
      ? resolvedSections
      : nonEmptyString(legacyPolicy)
      ? [{ title: "Privacy Statement", content: legacyPolicy, icon: "fa-solid fa-lock" }]
      : [];

  const resolvedPricingTiers: any[] | null = (() => {
    const tiers = validItems(pricingTiersObj?.tiers).filter(
      (t) => nonEmptyString(t.name) && nonEmptyString(t.price)
    );
    return tiers.length > 0 ? tiers : null;
  })();

  const resolvedSlaTiers: CmsItem[] | null = (() => {
    const items = validItems(slaTiersObj?.items).filter(
      (it) => nonEmptyString(it.title) && nonEmptyString(it.content)
    );
    return items.length > 0 ? items : null;
  })();

  const ctaObj = findSection(dynamicPage, ["cta"]);

  // Stages for Quality page (CMS only)
  const stagesObj = findSection(dynamicPage, ["stages"]);
  const resolvedStages = (() => {
    const items = validItems(stagesObj?.items).filter((it) =>
      nonEmptyString(it.title)
    );
    return items.length > 0 ? items : null;
  })();

  const resolvedHeroIcon =
    dynamicPage?.hero?.icon ||
    (dynamicPage?.hero?.image && dynamicPage.hero.image.includes("fa-")
      ? dynamicPage.hero.image
      : "fa-solid fa-layer-group");

  const current = {
    title: dynamicPage?.hero?.title || dynamicPage?.title || "",
    description:
      dynamicPage?.hero?.tagline ||
      dynamicPage?.hero?.subtitle ||
      dynamicPage?.metaDescription ||
      "",
    badge:
      dynamicPage?.hero?.badge ||
      pageType.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    icon: resolvedHeroIcon,
    sections: sectionsToRender,
  };

  if (verifying) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center bg-white">
        <BrandLoader
          size="lg"
          message="Verifying Live Backend Data..."
          subMessage="Syncing page content from servers"
        />
      </div>
    );
  }

  if (strictError) {
    return (
      <BackendMaintenanceState
        badge="SYSTEM // UNDER WORK"
        title={`${current.title || current.badge} Is Currently Under Work`}
        message="We are syncing live content from our backend servers and cloud media storage. Please click Refresh in a moment or contact our studio desk."
        errorCode={strictError.errorCode}
        onRetry={() => verifyAndLoad(true)}
        alertPayload={strictError.alertPayload}
      />
    );
  }

  return (
    <StrictPageGuard pageLabel={current.title}>
    <div className="feature-page-inner bg-white">
      {/* 1. MODERN INDUSTRIAL HERO BANNER */}
      <InnerPageHero
        breadcrumbCurrent={current.title}
        badge={current.badge}
        badgeIcon={current.icon}
        title={current.title}
        description={current.description}
      />

      {/* 2. QUALITY PROCESS STAGES (If Quality Page) */}
      {resolvedStages && resolvedStages.length > 0 && (
        <section className="pt-14 pb-8 bg-[#FAF8FB] border-b border-[#E5DCE8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="w-full">
              <div className="text-center mb-10">
                <span className="inline-flex items-center gap-2 text-xs uppercase font-extrabold tracking-wider text-[#331638] bg-[#F3E8F6] px-3.5 py-1.5 rounded-full border border-[#DFC7E5]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#331638]" />
                  Verification Protocol
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-[#1B0B1E] mt-3">
                  Our 3-Stage Inspection Pipeline
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {resolvedStages.map((stg: any, sIdx: number) => (
                  <div
                    key={sIdx}
                    className="p-6 rounded-3xl bg-white border border-[#E5DCE8] shadow-xs hover:shadow-[0_18px_40px_-12px_rgba(51,22,56,0.16)] hover:border-[#331638]/40 transition-all hover:-translate-y-1"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span
                        className={`text-xs font-black uppercase tracking-wider px-3 py-1 rounded-lg ${
                          sIdx === 0
                            ? "bg-[#331638] text-white"
                            : sIdx === 1
                            ? "bg-[#4A2052] text-white"
                            : "bg-[#6B3278] text-white"
                        }`}
                      >
                        {stg.stage || `Stage 0${sIdx + 1}`}
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-[#F7F1F8] border border-[#E5D4E8] text-[#331638] flex items-center justify-center text-base">
                        <i
                          className={
                            stg.icon ||
                            (sIdx === 0
                              ? "fa-solid fa-wand-magic-sparkles"
                              : sIdx === 1
                              ? "fa-solid fa-magnifying-glass-chart"
                              : "fa-solid fa-certificate")
                          }
                        ></i>
                      </div>
                    </div>
                    <h3 className="text-base font-black text-[#1B0B1E] mb-2">
                      {stg.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5C4D61] leading-relaxed !mb-0">
                      {stg.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. MAIN CONTENT BODY */}
      <section className="py-10 sm:py-16 bg-white border-b border-[#E5DCE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {pageType === "sitemap" ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Main Services */}
              <div className="bg-[#FAF8FB] p-6 rounded-2xl border border-[#E5DCE8]">
                <h3 className="text-lg font-bold text-[#1B0B1E] border-b border-[#E5DCE8] pb-3 mb-4">
                  Services
                </h3>
                <ul className="space-y-2 text-sm text-[#5C4D61]">
                  <li><Link href="/services" className="hover:text-[#331638] font-medium">All Services Hub</Link></li>
                  <li><Link href="/real-estate" className="hover:text-[#331638] font-medium">Real Estate Photo Editing</Link></li>
                  <li><Link href="/portrait" className="hover:text-[#331638] font-medium">Portrait & Beauty Retouching</Link></li>
                  <li><Link href="/image-clipping" className="hover:text-[#331638] font-medium">Image Clipping & Masking</Link></li>
                  <li><Link href="/fashion" className="hover:text-[#331638] font-medium">Fashion & Ghost Mannequin</Link></li>
                  <li><Link href="/jewelry" className="hover:text-[#331638] font-medium">Jewelry Photo Retouching</Link></li>
                  <li><Link href="/photoshop-services" className="hover:text-[#331638] font-medium">Photoshop Creative Services</Link></li>
                  <li><Link href="/lightroom-services" className="hover:text-[#331638] font-medium">Lightroom Batch Processing</Link></li>
                  <li><Link href="/photo-restoration" className="hover:text-[#331638] font-medium">Photo Restoration & Repair</Link></li>
                  <li><Link href="/image-manipulation/ecommerce-image-editing" className="hover:text-[#331638] font-medium">E-Commerce Image Editing</Link></li>
                </ul>
              </div>

              {/* Portfolio & Specialties */}
              <div className="bg-[#FAF8FB] p-6 rounded-2xl border border-[#E5DCE8]">
                <h3 className="text-lg font-bold text-[#1B0B1E] border-b border-[#E5DCE8] pb-3 mb-4">
                  Portfolio &amp; Specialties
                </h3>
                <ul className="space-y-2 text-sm text-[#5C4D61]">
                  <li><Link href="/sample-images" className="hover:text-[#331638] font-medium">Sample Images Gallery</Link></li>
                  <li><Link href="/real-estate/floor-plans" className="hover:text-[#331638] font-medium">2D &amp; 3D Floor Plans</Link></li>
                  <li><Link href="/real-estate/day-to-dusk-conversion" className="hover:text-[#331638] font-medium">Day to Dusk Virtual Twilight</Link></li>
                  <li><Link href="/image-clipping/background-removal-services" className="hover:text-[#331638] font-medium">Background Removal Services</Link></li>
                  <li><Link href="/wedding-photo-post-processing" className="hover:text-[#331638] font-medium">Wedding Photo Post Processing</Link></li>
                </ul>
              </div>

              {/* Company & Legal */}
              <div className="bg-[#FAF8FB] p-6 rounded-2xl border border-[#E5DCE8]">
                <h3 className="text-lg font-bold text-[#1B0B1E] border-b border-[#E5DCE8] pb-3 mb-4">
                  Company & Security
                </h3>
                <ul className="space-y-2 text-sm text-[#5C4D61]">
                  <li><Link href="/about-us" className="hover:text-[#331638] font-medium">About One Nine</Link></li>
                  <li><Link href="/contact-us" className="hover:text-[#331638] font-medium">Contact Us</Link></li>
                  <li><Link href="/security" className="hover:text-[#331638] font-medium">Security & NDA Policy</Link></li>
                  <li><Link href="/quality" className="hover:text-[#331638] font-medium">Quality Assurance</Link></li>
                  {showPricing && (
                    <li><Link href="/pricing" className="hover:text-[#331638] font-medium">Pricing Overview</Link></li>
                  )}
                  <li><Link href="/benefits" className="hover:text-[#331638] font-medium">Outsourcing Benefits</Link></li>
                  <li><Link href="/privacy-policy" className="hover:text-[#331638] font-medium">Privacy Policy</Link></li>
                  <li><Link href="/glossary" className="hover:text-[#331638] font-medium">Editing Glossary</Link></li>
                </ul>
              </div>
            </div>
          ) : pageType === "pricing" ? (
            <div className="space-y-12">
              <PricingShowcase
                tiers={resolvedPricingTiers}
                matrixConfig={pricingTiersObj?.matrixConfig}
                calculatorSettings={pricingTiersObj?.calculatorSettings}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {current.sections.map((sec: any, idx: number) => (
                  <div
                    key={idx}
                    className="group industrial-card bg-[#FAF8FB] hover:bg-white p-5 sm:p-7 rounded-2xl border border-[#E2DAE6] shadow-sm hover:border-[#331638]/45 hover:shadow-[0_16px_38px_-14px_rgba(51,22,56,0.16)] transition-all"
                  >
                    <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
                      <div className="industrial-icon-socket w-11 h-11 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white flex items-center justify-center text-lg shrink-0 mt-0.5 transition-all duration-200 shadow-sm">
                        <i className={`${normalizeFaIcon(sec.icon || current.icon)} text-[#331638] group-hover:text-white transition-colors`}></i>
                      </div>
                      <div className="flex-1">
                        <h3 className="font-display text-lg sm:text-xl font-bold text-[#1B0B1E] mb-2">
                          {sec.title}
                        </h3>
                        <p className="text-[#5C4D61] text-sm sm:text-base leading-relaxed mb-0">
                          {sec.content}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-10">
              {showPricing && resolvedPricingTiers && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {resolvedPricingTiers.map((tier: any, tIdx: number) => (
                    <div
                      key={tIdx}
                      className="group industrial-card bg-[#FAF8FB] hover:bg-white p-6 rounded-2xl border border-[#E2DAE6] shadow-sm hover:border-[#331638]/55 hover:shadow-[0_18px_40px_-12px_rgba(51,22,56,0.18)] transition-all hover:-translate-y-1 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className="industrial-icon-socket w-11 h-11 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white flex items-center justify-center text-lg transition-all duration-200 shadow-sm shrink-0">
                            <i className={`${normalizeFaIcon(tier.icon, "fa-solid fa-tag")} text-[#331638] group-hover:text-white transition-colors`}></i>
                          </div>
                        </div>
                        <h3 className="text-lg font-bold text-[#1B0B1E] mb-2">
                          {tier.name}
                        </h3>
                        <div className="text-xl font-black text-[#331638] mb-2">
                          {tier.price}
                        </div>
                        {tier.description && (
                          <p className="text-xs text-[#5C4D61] leading-relaxed mb-3">
                            {tier.description}
                          </p>
                        )}
                      </div>
                      <div className="pt-3 border-t border-[#E5DCE8] flex items-center justify-between text-xs font-semibold text-[#5C4D61]">
                        <span className="inline-flex items-center gap-1.5">
                          <i className="fa-regular fa-clock text-[#331638]"></i>
                          <span>{tier.turnaround || "12-24 Hours"}</span>
                        </span>
                        <Link href="/contact-us" className="text-[#331638] hover:underline font-bold">
                          Quote &rarr;
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {resolvedSlaTiers && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {resolvedSlaTiers.map((sla: any, sIdx: number) => (
                    <div
                      key={sIdx}
                      className="group industrial-card bg-[#FAF8FB] hover:bg-white p-6 rounded-2xl border border-[#E2DAE6] shadow-sm hover:border-[#331638]/55 hover:shadow-[0_18px_40px_-12px_rgba(51,22,56,0.18)] transition-all hover:-translate-y-1"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-mono text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-lg bg-[#F4EFF6] text-[#331638] border border-[#DFC7E5]">
                          {sla.badge || "SLA Tier"}
                        </span>
                        <span className="industrial-icon-socket w-9 h-9 rounded-xl bg-white border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white flex items-center justify-center text-sm transition-all duration-200 shadow-sm shrink-0">
                          <i className={`${normalizeFaIcon(sla.icon, "fa-solid fa-clock")} text-[#331638] group-hover:text-white transition-colors`}></i>
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#1B0B1E] mb-2">
                        {sla.title}
                      </h3>
                      <p className="text-sm text-[#5C4D61] leading-relaxed mb-0">
                        {sla.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:gap-5">
                {current.sections.map((sec: any, idx: number) => (
                  <div
                    key={idx}
                    className="group industrial-card bg-[#FAF8FB] hover:bg-white p-5 sm:p-8 rounded-2xl border border-[#E2DAE6] shadow-sm hover:border-[#331638]/45 hover:shadow-[0_16px_38px_-14px_rgba(51,22,56,0.16)] transition-all"
                  >
                    <div className="flex flex-col sm:flex-row items-start gap-3.5 sm:gap-4">
                      <div className="industrial-icon-socket w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white flex items-center justify-center text-base sm:text-lg shrink-0 mt-0.5 transition-all duration-200 shadow-sm">
                        <i className={`${normalizeFaIcon(sec.icon || current.icon)} text-[#331638] group-hover:text-white transition-colors`}></i>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-[#1B0B1E] mb-2">
                          {sec.title}
                        </h3>
                        <p className="text-[#5C4D61] text-sm sm:text-base leading-relaxed mb-0">
                          {sec.content}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. UNIFIED PROFESSIONAL CTA */}
      <PageCTA
        badge={ctaObj?.badge || "Enterprise Standards"}
        badgeIcon={normalizeFaIcon(ctaObj?.badgeIcon, "fa-solid fa-wand-magic-sparkles")}
        title={ctaObj?.title || "Experience the One Nine Standard of Excellence"}
        description={ctaObj?.description || "Send us your trial test images today for an obligation-free pilot and custom quote."}
        buttonText={ctaObj?.buttonText || "Get Started with Free Sample"}
        buttonLink={ctaObj?.buttonLink || "/contact-us"}
        secondaryButtonText={ctaObj?.secondaryButtonText || "View Sample Gallery"}
        secondaryButtonLink={ctaObj?.secondaryButtonLink || "/sample-images"}
      />
    </div>
    </StrictPageGuard>
  );
};
