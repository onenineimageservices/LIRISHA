"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { getPageContentResult, getSettingsResult } from "@/lib/api/content";
import { PageContent } from "@/types/content";
import { PageCTA } from "./PageCTA";
import { InnerPageHero } from "./InnerPageHero";
import { PricingShowcase } from "./PricingShowcase";
import { normalizeFaIcon } from "@/lib/icons";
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

export const FeaturePageContent: React.FC<FeaturePageProps> = ({ pageType }) => {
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

  const contentConfig = {
    security: {
      badge: "Security & Data Protection",
      title: "Enterprise Data Security & Confidentiality",
      description:
        "At One Nine, we uphold strict information security management standards to safeguard our clients' intellectual property and digital visual assets.",
      icon: "fa-solid fa-shield-halved",
      sections: [
        {
          title: "Comprehensive Non-Disclosure Agreements (NDAs)",
          content:
            "Every engagement is backed by legally binding bilateral NDAs. All editing personnel undergo rigorous background checks and are bound by confidentiality obligations covering all client photographs, product blueprints, and unreleased assets.",
        },
        {
          title: "256-Bit SSL Encrypted File Transfers",
          content:
            "File transmissions are protected by enterprise-grade 256-bit SSL / TLS encryption across secure SFTP channels, private cloud containers, and dedicated client FTP endpoints.",
        },
        {
          title: "Restricted Access & Air-Gapped Workstations",
          content:
            "Our production facility operates with biometrically restricted access, disabled USB/removable storage on editor terminals, strict firewall rules, and zero unauthorized external data egress.",
        },
        {
          title: "Automated Data Archival & Purge Policies",
          content:
            "Completed project files are retained for 30 days for revision support, after which they are permanently and securely purged from our servers in compliance with GDPR and international data protection laws.",
        },
      ],
    },
    quality: {
      badge: "Quality Assurance",
      title: "Our Commitment to Flawless Quality & Precision",
      description:
        "Consistent, high-caliber image editing backed by senior Adobe-certified quality controllers and a structured two-tier review process.",
      icon: "fa-solid fa-circle-check",
      sections: [
        {
          title: "Multi-Tier QA Inspection Process",
          content:
            "Every single image undergoes a primary check by the senior retouching lead followed by an independent inspection by our dedicated Quality Assurance team before client dispatch.",
        },
        {
          title: "Calibrated IPS Color Management",
          content:
            "All editing suites are equipped with hardware-calibrated color-accurate IPS displays to ensure true-to-life Pantone and sRGB/AdobeRGB fidelity.",
        },
        {
          title: "Zero-Cost Rework Guarantee",
          content:
            "If any deliverable does not match your creative brief or technical guidelines, we provide unlimited prompt revisions with zero additional fees.",
        },
      ],
    },
    "247-coverage": {
      badge: "Global Operations",
      title: "24/7 Global Time-Zone Coverage",
      description:
        "Operating around the clock across North America, Europe, and Asia to deliver overnight turnarounds for busy photography studios.",
      icon: "fa-solid fa-clock",
      sections: [
        {
          title: "Follow-the-Sun Workflow",
          content:
            "Shoot today, upload in the evening, and receive your fully edited, polished gallery before your morning client meetings.",
        },
        {
          title: "Dedicated Account Managers",
          content:
            "Always have a direct point of contact for urgent requests, volume spikes, and customized production instructions.",
        },
      ],
    },
    pricing: {
      badge: "Transparent Rates",
      title: "Cost-Effective, Scalable Volume Pricing",
      description:
        "High-end editing without agency overhead. Save up to 50% compared to in-house editing costs with predictable per-image or dedicated editor models.",
      icon: "fa-solid fa-tags",
      sections: [
        {
          title: "Per-Image Tiered Volume Rates",
          content:
            "Pay only for what you edit. Real estate HDR from $0.80/image, handcrafted clipping paths from $0.45/image, portrait retouching from $1.50/image.",
        },
        {
          title: "Dedicated Full-Time Editor (FTE) Retainer",
          content:
            "Hire dedicated Adobe experts working exclusively for your studio on a monthly subscription with guaranteed output quotas.",
        },
      ],
    },
    benefits: {
      badge: "Partner Value",
      title: "Why Outsource Image Editing to One Nine",
      description:
        "Unlock agility, increase studio shooting capacity, and dramatically lower fixed operating costs.",
      icon: "fa-solid fa-gem",
      sections: [
        {
          title: "Focus on High-Value Client Shooting",
          content:
            "Photographers spend 60% of their time behind screens editing. Free up your schedule to shoot more weddings, homes, and campaigns.",
        },
        {
          title: "Scale Instantly During Peak Seasons",
          content:
            "Easily absorb seasonal volume spikes in spring real estate or fall wedding peaks without hiring permanent overhead staff.",
        },
      ],
    },
    "turnaround-time": {
      badge: "Speed & Reliability",
      title: "Rapid Delivery & Strict SLA Turnaround Times",
      description:
        "Standard 12 to 24-hour turnaround with express rush delivery available for urgent publishing deadlines.",
      icon: "fa-solid fa-bolt",
      sections: [
        {
          title: "Overnight Delivery Guarantee",
          content:
            "98.7% of all real estate and product clipping batches are delivered within 12 hours of raw file receipt.",
        },
        {
          title: "Express 6-Hour Rush Capability",
          content:
            "Urgent press releases or breaking MLS listings can be fast-tracked through our priority queue.",
        },
      ],
    },
    "compliant-software": {
      badge: "Software Integrity",
      title: "100% Genuine Licensed Adobe Software Compliance",
      description:
        "Operating exclusively with certified Adobe Creative Cloud enterprise licenses, guaranteeing software legality and state-of-the-art tooling.",
      icon: "fa-solid fa-certificate",
      sections: [
        {
          title: "Zero Piracy Guarantee",
          content:
            "We maintain strict enterprise software compliance, protecting your brand from third-party copyright and licensing liabilities.",
        },
        {
          title: "Latest Photoshop & Lightroom AI Features",
          content:
            "We harness the newest neural filters, generative fill expansions, and advanced camera RAW profiles.",
        },
      ],
    },
    "adobe-specialized-artists": {
      badge: "Expert Talent",
      title: "Certified Adobe Specialized Artists",
      description:
        "Our team consists of full-time retouching professionals with degrees in fine arts and extensive post-production training.",
      icon: "fa-solid fa-user-graduate",
      sections: [
        {
          title: "Continuous Professional Training",
          content:
            "All retouchers undergo continuous training in high-end frequency separation, composite lighting harmonization, and color theory.",
        },
        {
          title: "Domain-Specific Teams",
          content:
            "Specialized real estate editors focus strictly on architectural imaging, while portrait artists focus solely on skin and beauty aesthetics.",
        },
      ],
    },
    sitemap: {
      badge: "Navigation",
      title: "One Nine Sitemap",
      description: "Quick navigation index across all services, resources, and company pages.",
      icon: "fa-solid fa-sitemap",
      sections: [],
    },
    glossary: {
      badge: "Reference",
      title: "Photo Editing & Retouching Glossary",
      description:
        "Comprehensive definitions of industry terms including HDR, Frequency Separation, Clipping Path, Alpha Masking, and Focus Stacking.",
      icon: "fa-solid fa-book",
      sections: [
        {
          title: "Clipping Path",
          content:
            "A closed vector path created using Photoshop's Pen Tool to isolate a subject from its original background with sharp, clean edges.",
        },
        {
          title: "Frequency Separation",
          content:
            "A high-end retouching technique that separates high-frequency texture (pores, hairs) from low-frequency color and tone, allowing independent editing.",
        },
        {
          title: "HDR (High Dynamic Range) Blending",
          content:
            "The process of combining multiple bracketed exposures into a single image to capture the full spectrum of highlights and shadows in high-contrast scenes.",
        },
      ],
    },
    "privacy-policy": {
      badge: "Legal & Privacy",
      title: "Privacy & Data Protection Policy",
      description:
        "How One Nine collects, stores, and protects personal information and visual digital assets.",
      icon: "fa-solid fa-lock",
      sections: [
        {
          title: "Information We Collect",
          content:
            "We collect contact information (name, email, phone number) and visual assets solely for the purpose of fulfilling your image editing requests.",
        },
        {
          title: "No Third-Party Sharing",
          content:
            "We never sell, rent, or distribute your contact details or uploaded photographs to any third-party advertisers or external organizations.",
        },
      ],
    },
    accessories: {
      badge: "Equipment & Tips",
      title: "Recommended Photography Accessories & Studio Gear",
      description:
        "Curated recommendations on color calibration cards, lighting modifiers, tripod heads, and tethering cables to optimize shooting for post-production.",
      icon: "fa-solid fa-camera",
      sections: [
        {
          title: "Color Calibration Cards (X-Rite / Datacolor)",
          content:
            "Including a ColorChecker in your first shoot frame enables our Lightroom technicians to apply automated, mathematically precise white balance corrections.",
        },
        {
          title: "Polarizing Filters for Jewelry & Automotive",
          content:
            "Circular polarizers eliminate specular flare on car windshields and jewelry glass, preserving rich underlying textures.",
        },
      ],
    },
  };

  const baseConfig = contentConfig[pageType] || contentConfig.security;

  // Extract dynamic sections (supporting sections, qa_sections, policy_sections, protocols, pricing_tiers, sla_tiers)
  const dynamicSectionsObj = dynamicPage?.sections?.find(
    (s: any) =>
      s.type === "qa_sections" ||
      s.type === "policy_sections" ||
      s.type === "protocols" ||
      s.type === "sections"
  );
  const pricingTiersObj = dynamicPage?.sections?.find(
    (s: any) => s.type === "pricing_tiers"
  );
  const slaTiersObj = dynamicPage?.sections?.find(
    (s: any) => s.type === "sla_tiers"
  );
  const legacyPolicy = dynamicPage?.sections?.find(
    (s: any) => s.type === "policy_text"
  )?.content;

  const resolvedSections =
    dynamicSectionsObj?.items && dynamicSectionsObj.items.length > 0
      ? dynamicSectionsObj.items
      : legacyPolicy
      ? [{ title: "Privacy Statement", content: legacyPolicy, icon: "fa-solid fa-lock" }]
      : baseConfig.sections;

  const resolvedPricingTiers: any[] | null =
    pricingTiersObj?.tiers && Array.isArray(pricingTiersObj.tiers) && pricingTiersObj.tiers.length > 0
      ? pricingTiersObj.tiers
      : null;

  const resolvedSlaTiers: any[] | null =
    slaTiersObj?.items && Array.isArray(slaTiersObj.items) && slaTiersObj.items.length > 0
      ? slaTiersObj.items
      : null;

  const ctaObj = dynamicPage?.sections?.find((s: any) => s.type === "cta");

  // Stages for Quality page
  const stagesObj = dynamicPage?.sections?.find((s: any) => s.type === "stages");
  const defaultStages = [
    {
      stage: "Stage 1",
      title: "Precision Post-Production",
      desc: "Primary edit by specialized Adobe certified artists.",
      icon: "fa-solid fa-wand-magic-sparkles",
    },
    {
      stage: "Stage 2",
      title: "Peer Review Audit",
      desc: "Senior supervisor checks color calibration and edge masking.",
      icon: "fa-solid fa-magnifying-glass-chart",
    },
    {
      stage: "Stage 3",
      title: "Final QC Release",
      desc: "Format, metadata, and pixel resolution verified before delivery.",
      icon: "fa-solid fa-certificate",
    },
  ];
  const resolvedStages =
    stagesObj?.items && stagesObj.items.length > 0
      ? stagesObj.items
      : pageType === "quality"
      ? defaultStages
      : null;

  const resolvedHeroIcon =
    dynamicPage?.hero?.icon ||
    (dynamicPage?.hero?.image && dynamicPage.hero.image.includes("fa-")
      ? dynamicPage.hero.image
      : baseConfig.icon);

  const current = {
    ...baseConfig,
    title: dynamicPage?.hero?.title || dynamicPage?.title || baseConfig.title,
    description: dynamicPage?.hero?.tagline || dynamicPage?.hero?.subtitle || baseConfig.description,
    badge: dynamicPage?.hero?.badge || baseConfig.badge,
    icon: resolvedHeroIcon,
    sections: resolvedSections,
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
        title={`${current.title} Is Currently Under Work`}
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
                  <li><Link href="/pricing" className="hover:text-[#331638] font-medium">Pricing Overview</Link></li>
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
              {resolvedPricingTiers && (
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
