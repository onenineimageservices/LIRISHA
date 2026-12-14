"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { getPageContent } from "@/lib/api/content";
import { PageContent } from "@/types/content";
import { PageCTA } from "./PageCTA";
import { InnerPageHero } from "./InnerPageHero";
import { normalizeFaIcon } from "@/lib/icons";
import { COMPANY_FACTS } from "@/constants/companyFacts";

interface AboutUsContentProps {
  initialPage?: PageContent | null;
}

export const AboutUsContent: React.FC<AboutUsContentProps> = ({ initialPage = null }) => {
  const [pageData, setPageData] = useState<PageContent | null>(initialPage);

  useEffect(() => {
    let isMounted = true;
    const fetchAbout = () => {
      getPageContent("about-us")
        .then((data) => {
          if (isMounted && data) {
            setPageData(data);
          }
        })
        .catch((err) => {
          console.warn("Could not fetch about-us dynamic page:", err);
        });
    };

    fetchAbout();

    const handleCmsUpdate = (e: any) => {
      if (!e.detail || e.detail.type === "pages" || e.detail.scope === "pages") {
        fetchAbout();
      }
    };
    window.addEventListener("lirisha_cms_update", handleCmsUpdate);

    return () => {
      isMounted = false;
      window.removeEventListener("lirisha_cms_update", handleCmsUpdate);
    };
  }, []);

  // 1. Hero Banner Content
  const heroBadge = pageData?.hero?.badge || "ONE NINE IMAGE EDITING SERVICES";
  const heroBadgeIcon = normalizeFaIcon(pageData?.hero?.badgeIcon, "fa-solid fa-layer-group");
  const heroTitle = pageData?.hero?.title || "Built for Visual Teams That Never Miss a Launch";
  const heroTaglineRaw =
    pageData?.hero?.tagline ||
    "One Nine Image Editing Services is your dedicated off-site post-production partner—combining specialist retouchers, color scientists, and structured studio pipelines.\n\nFrom daily real estate HDR batches and pixel-accurate e-commerce cutouts to high-volume agency campaigns, we turn raw captures into publication-ready imagery in 12 to 24 hours.";
  const heroParagraphs = heroTaglineRaw
    .split(/\n\s*\n|\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  const ctaText = pageData?.hero?.ctaText || "Start 5 Free Trial Edits";
  const ctaLink = pageData?.hero?.ctaLink || "/contact-us";
  const heroImage = pageData?.hero?.image || "";

  // 2. Statistics Section Content
  const defaultStatIcons = [
    "fa-solid fa-award",
    "fa-solid fa-users",
    "fa-solid fa-images",
    "fa-solid fa-circle-check",
  ];
  const defaultStats = [
    { value: COMPANY_FACTS.metrics.experienceYears, label: "Years of Studio Craft", icon: defaultStatIcons[0] },
    { value: COMPANY_FACTS.metrics.teamSize, label: COMPANY_FACTS.metrics.retouchersLabel, icon: defaultStatIcons[1] },
    { value: COMPANY_FACTS.metrics.imageVolume, label: COMPANY_FACTS.metrics.imageVolumeLabel, icon: defaultStatIcons[2] },
    { value: COMPANY_FACTS.metrics.qaAccuracy, label: "First-Pass QC Accuracy", icon: defaultStatIcons[3] },
  ];
  const statsSection = pageData?.sections?.find(
    (s: any) => s.type === "statistics"
  );
  const statsItems =
    statsSection?.items && statsSection.items.length > 0
      ? statsSection.items
      : defaultStats;

  // 3. Automation Section Content
  const automationSection = pageData?.sections?.find(
    (s: any) => s.type === "automation"
  );
  const automationTitle =
    automationSection?.title ||
    "Smart Pre-Processing Accelerates Delivery. Master Retouchers Define the Final Frame.";
  const automationImage =
    automationSection?.image || "/images/about/country-info-1000x250.webp";
  const defaultAutomationParagraphs = [
    "At One Nine Image Editing Services, every file enters a structured studio pipeline designed around visual accuracy—never blind one-click presets.",
    "Our production engineers leverage intelligent triage for lens corrections, white-balance normalization, and RAW ingestion while senior Adobe-certified specialists execute hand-drawn clipping paths, natural window pulls, skin texture preservation, and multi-exposure blending.",
    "Before any folder returns to your desk, dedicated Quality Control leads audit lighting continuity, crop margins, color profiles, and naming rules against your style guide—delivering speed you can scale without sacrificing studio polish.",
  ];
  const automationParagraphs =
    automationSection?.paragraphs && automationSection.paragraphs.length > 0
      ? automationSection.paragraphs
      : defaultAutomationParagraphs;

  // 4. Scale Section Content
  const scaleSection = pageData?.sections?.find((s: any) => s.type === "scale");
  const scaleTitle =
    scaleSection?.title ||
    "From Boutiques to Enterprise Catalogs, Built Around Your Deadlines";
  const scaleDescription =
    scaleSection?.description ||
    "Whether you shoot twenty properties a month or upload tens of thousands of seasonal SKUs, One Nine Image Editing Services assigns a calibrated pod to learn your lookbook, lighting preferences, and export specs. Operating across continuous global shifts from our Bangalore studio headquarters, we absorb seasonal spikes effortlessly with guaranteed 12–24 hour delivery and dedicated account coordinators.";
  const scaleImage =
    scaleSection?.image || "/images/about/professionals-1.webp";

  // 5. Why Businesses Choose One Nine Content
  const defaultWhyChooseIcons = [
    "fa-solid fa-bolt",
    "fa-solid fa-award",
    "fa-solid fa-palette",
    "fa-solid fa-users",
    "fa-solid fa-wand-magic-sparkles",
    "fa-solid fa-shield-halved",
  ];
  const defaultWhyChooseItems = [
    {
      title: "12–24 Hour Turnaround SLA",
      description:
        "Continuous production shifts ensure tonight's RAW shoots arrive fully retouched, color-matched, and ready to publish by morning.",
      icon: defaultWhyChooseIcons[0],
    },
    {
      title: "Three-Stage Quality Audit",
      description:
        "Every batch passes through artist self-check, senior lead inspection, and specification verification to maintain 99.6% first-pass approval.",
      icon: defaultWhyChooseIcons[1],
    },
    {
      title: "Custom Style-Guide Alignment",
      description:
        "We lock in your exact tonal curves, shadow softness, sky presets, and margin templates so your catalog stays 100% cohesive.",
      icon: defaultWhyChooseIcons[2],
    },
    {
      title: "Zero Hiring Overhead",
      description:
        "Expand capacity from 50 images a week to 5,000 images a day without recruiting, training, or managing additional in-house seats.",
      icon: defaultWhyChooseIcons[3],
    },
    {
      title: "100% Handcrafted Precision",
      description:
        "Pen-tool vector paths, delicate hair masking, and architectural vertical alignment handled cleanly by experienced Photoshop specialists.",
      icon: defaultWhyChooseIcons[4],
    },
    {
      title: "Strict NDA & Encrypted Transfers",
      description:
        "Unpublished prototypes, luxury listings, and private client galleries remain protected inside role-restricted, SSL/SFTP studio environments.",
      icon: defaultWhyChooseIcons[5],
    },
  ];
  const whyChooseSection = pageData?.sections?.find(
    (s: any) => s.type === "why_choose"
  );
  const whyChooseTitle =
    whyChooseSection?.title || "Why Leading Visual Brands Partner With One Nine";
  const whyChooseDescription =
    whyChooseSection?.description ||
    "We replace unpredictable freelance turnaround with an audited studio operation—combining dedicated creative pods, enterprise security, and predictable per-image economics.";
  const whyChooseItems =
    whyChooseSection?.items && whyChooseSection.items.length > 0
      ? whyChooseSection.items
      : defaultWhyChooseItems;

  // 6. Process Cards Section
  const defaultProcessCards = [
    { number: "01", title: "Security", link: "/security", icon: "fa-solid fa-shield-halved" },
    { number: "02", title: "Quality", link: "/quality", icon: "fa-solid fa-certificate" },
    { number: "03", title: "Pricing", link: "/pricing", icon: "fa-solid fa-tags" },
    { number: "04", title: "24/7 Coverage", link: "/247-coverage", icon: "fa-solid fa-clock" },
  ];
  const processSection = pageData?.sections?.find(
    (s: any) => s.type === "process_cards"
  );
  const processCards =
    processSection?.items && processSection.items.length > 0
      ? processSection.items
      : defaultProcessCards;

  // 7. Testimonials Section
  const defaultTestimonials = [
    {
      quote:
        "Switching our post-production pipeline to One Nine Image Editing Services cut our listing delivery window in half. Every HDR interior and twilight composite comes back crisp, natural, and true to our brand.",
      author: "Daniel Cooper, Managing Director",
      location: "London, United Kingdom",
      avatar: "/images/about/test2.webp",
      icon: "fa-solid fa-quote-left",
    },
    {
      quote:
        "During peak catalog drops we send over 2,000 apparel frames a week. One Nine handles every clipping path, ghost mannequin join, and color match without a single missed deadline.",
      author: "Hannah Weber, Creative Producer",
      location: "Munich, Germany",
      avatar: "/images/about/test4.webp",
      icon: "fa-solid fa-quote-left",
    },
    {
      quote:
        "Their dedicated production desk feels like an extension of our own studio. Revisions are rare, communication is immediate, and file naming follows our DAM schema to the letter.",
      author: "Rachel Bennett, Head of Photography",
      location: "Austin, United States",
      avatar: "/images/about/test3.webp",
      icon: "fa-solid fa-quote-left",
    },
  ];
  const testimonialsSection = pageData?.sections?.find(
    (s: any) => s.type === "testimonials"
  );
  const testimonialsHeading =
    testimonialsSection?.heading || "Trusted by Studios &";
  const testimonialsHighlight =
    testimonialsSection?.highlightWord || "High-Volume Visual Teams";
  const testimonialsCtaText =
    testimonialsSection?.ctaText || "Start 5 Free Trial Edits";
  const testimonialsCtaLink =
    testimonialsSection?.ctaLink || "/contact-us";
  const testimonialsStarIcon =
    testimonialsSection?.starIcon || "fa-solid fa-star";
  const testimonialItems =
    testimonialsSection?.items && testimonialsSection.items.length > 0
      ? testimonialsSection.items
      : defaultTestimonials;

  // 8. Outsource CTA Content
  const ctaSection = pageData?.sections?.find((s: any) => s.type === "cta");
  const ctaBadge = ctaSection?.badge || "One Nine Image Editing Services";
  const ctaBadgeIcon = ctaSection?.badgeIcon || "fa-solid fa-earth-americas";
  const ctaTitle =
    ctaSection?.title || "Ready to Streamline Your Entire Post-Production Workflow?";
  const ctaDescription =
    ctaSection?.description ||
    "Send up to 5 sample RAW or JPEG files to One Nine Image Editing Services and benchmark our color accuracy, masking detail, and 12–24 hour delivery with zero commitment.";
  const ctaBtnText =
    ctaSection?.buttonText || "Start Free Trial";
  const ctaBtnLink = ctaSection?.buttonLink || "/contact-us";
  const ctaSecondaryText =
    ctaSection?.secondaryButtonText || "View Sample Gallery";
  const ctaSecondaryLink =
    ctaSection?.secondaryButtonLink || "/sample-images";

  return (
    <div className="bg-white">
      {/* 1. COMPACT INDUSTRIAL HERO BANNER */}
      <InnerPageHero
        breadcrumbCurrent="About Us"
        badge={heroBadge}
        badgeIcon={heroBadgeIcon}
        title={heroTitle}
        description={heroParagraphs}
        sideImage={heroImage || undefined}
        sideImageAlt={heroTitle}
        actions={
          <>
            <Link
              href={ctaLink}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-white hover:bg-[#FAF5FB] text-[#331638] text-xs sm:text-sm font-bold uppercase tracking-wider shadow-xl shadow-black/25 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
            >
              <span>{ctaText}</span>
              <i className="fa-solid fa-arrow-right text-[11px]" />
            </Link>
            <Link
              href="/services"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 text-xs sm:text-sm font-bold uppercase tracking-wider backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
            >
              <span>Explore Services</span>
            </Link>
          </>
        }
      />

      {/* 2. MILESTONE STATISTICS GRID */}
      <section className="py-10 sm:py-12 lg:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {statsItems.map((stat: any, idx: number) => {
              const statIcon =
                stat.icon || defaultStatIcons[idx % defaultStatIcons.length];
              return (
                <div
                  key={idx}
                  className="group industrial-card relative overflow-hidden bg-white border border-[#E2DAE6] rounded-2xl p-3.5 sm:p-6 shadow-[0_10px_30px_-10px_rgba(27,11,30,0.1)] hover:shadow-[0_20px_44px_-12px_rgba(51,22,56,0.2)] hover:border-[#331638]/55 transition-all duration-200 hover:-translate-y-1"
                >
                  <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#331638] via-[#5B2866] to-[#9333EA] opacity-85 group-hover:opacity-100 transition-opacity" />
                  <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
                    <span className="font-display text-xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight tabular-nums text-[#1B0B1E] group-hover:text-[#331638] transition-colors">
                      {stat.value}
                    </span>
                    <div className="industrial-icon-socket w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white flex items-center justify-center text-sm sm:text-base transition-all duration-200 shadow-sm shrink-0">
                      <i className={`${normalizeFaIcon(statIcon)} text-[#331638] group-hover:text-white transition-colors`} />
                    </div>
                  </div>
                  <p className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#5C4D61] !mb-0 leading-snug">
                    {stat.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. HUMAN-IN-THE-LOOP & AUTOMATION SECTION */}
      <section className="py-12 sm:py-16 lg:py-24 bg-[#FAF8FB] border-y border-[#E5DCE8]/80 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-[#331638] bg-[#F3E8F6] border border-[#DFC7E5] mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-[#331638]" />
              <span>Craft Meets Precision Pipeline</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1B0B1E] tracking-tight leading-[1.18]">
              {automationTitle}
            </h2>
          </div>

          <div className="mb-10">
            <img
              key={automationImage}
              alt="One Nine Image Editing Services Studio Workflow"
              src={automationImage}
              className="w-full h-auto max-h-[540px] object-contain mx-auto block mix-blend-multiply"
              onError={(e) => {
                const target = e.currentTarget;
                target.src = "/images/about/country-info-1000x250.webp";
              }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {automationParagraphs.map((para: string, i: number) => (
              <div
                key={i}
                className="bg-white rounded-2xl p-6 border border-[#E5DCE8] shadow-xs flex flex-col justify-start"
              >
                <div className="flex items-center gap-2.5 mb-3.5 pb-3 border-b border-[#EFE9F2]">
                  <span className="w-7 h-7 rounded-lg bg-[#331638] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    0{i + 1}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#331638]">
                    {i === 0 ? "Precision" : i === 1 ? "Craftsmanship" : "Verification"}
                  </span>
                </div>
                <p className="text-sm text-[#5C4D61] leading-relaxed !mb-0">{para}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. SCALE WITH YOU SECTION */}
      <section className="py-12 sm:py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-[#331638] bg-[#F7F1F8] border border-[#E5D4E8]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#331638]" />
                <span>Round-the-Clock Production</span>
              </div>

              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1B0B1E] tracking-tight leading-[1.18]">
                {scaleTitle}
              </h2>

              <p className="text-sm sm:text-base text-[#5C4D61] leading-relaxed">
                {scaleDescription}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {[
                  { icon: "fa-solid fa-bolt", label: "12–24h SLA" },
                  { icon: "fa-solid fa-layer-group", label: "Dedicated Pods" },
                  { icon: "fa-solid fa-shield-halved", label: "NDA & SFTP" },
                ].map((badgeItem, bIdx) => (
                  <div
                    key={bIdx}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FAF8FB] border border-[#E5DCE8] text-xs font-bold text-[#1B0B1E]"
                  >
                    <i className={`${badgeItem.icon} text-[#331638]`} />
                    <span>{badgeItem.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <img
                key={scaleImage}
                alt="One Nine Image Editing Services Retouching Team"
                src={scaleImage}
                className="w-full h-auto max-h-[520px] object-contain mx-auto block mix-blend-multiply"
                onError={(e) => {
                  const target = e.currentTarget;
                  target.src = "/images/about/professionals-1.webp";
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5. WHY BUSINESSES CHOOSE ONE NINE */}
      <section className="py-12 sm:py-16 lg:py-24 bg-[#FAF8FB] border-y border-[#E5DCE8]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-[#331638] bg-[#F3E8F6] border border-[#DFC7E5] mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-[#331638]" />
              <span>Our Core Differentiators</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1B0B1E] tracking-tight mb-3">
              {whyChooseTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#5C4D61] leading-relaxed">
              {whyChooseDescription}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {whyChooseItems.map((item: any, idx: number) => {
              const itemIcon =
                item.icon ||
                defaultWhyChooseIcons[idx % defaultWhyChooseIcons.length];
              return (
                <div
                  key={idx}
                  className="group industrial-card p-6 rounded-2xl bg-white border border-[#E2DAE6] shadow-sm hover:shadow-[0_18px_40px_-12px_rgba(51,22,56,0.18)] hover:border-[#331638]/55 transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="industrial-icon-socket w-12 h-12 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white flex items-center justify-center text-lg transition-all duration-200 shadow-sm shrink-0">
                        <i className={`${normalizeFaIcon(itemIcon)} text-[#331638] group-hover:text-white transition-colors`} />
                      </div>
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#FAF8FB] border border-[#E2DAE6] text-[#7E6E85] group-hover:text-[#331638] transition-colors">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#1B0B1E] group-hover:text-[#331638] transition-colors mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#5C4D61] leading-relaxed !mb-0">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. STUDIO PILLARS (SECURITY, QUALITY, PRICING, BENEFITS) */}
      <section className="py-12 sm:py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1B0B1E] tracking-tight mb-2">
              Explore Our Studio Standards
            </h2>
            <p className="text-sm text-[#5C4D61]">
              Every engagement is backed by enterprise data security, calibrated QA, and transparent rates.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {processCards.map((card: any, idx: number) => (
              <Link
                key={idx}
                href={card.link || "/services"}
                className="group industrial-card relative bg-[#FAF8FB] hover:bg-white rounded-2xl p-6 border border-[#E2DAE6] hover:border-[#331638]/55 shadow-sm hover:shadow-[0_18px_40px_-12px_rgba(51,22,56,0.18)] transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="industrial-icon-socket w-12 h-12 rounded-xl bg-white border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white flex items-center justify-center text-xl shadow-sm transition-all duration-200 shrink-0">
                    <i className={`${normalizeFaIcon(card.icon, "fa-solid fa-shield-halved")} text-[#331638] group-hover:text-white transition-colors`} />
                  </div>
                  <span className="text-xs font-extrabold font-mono text-[#331638] bg-[#F4EFF6] border border-[#DFC7E5] px-2.5 py-1 rounded-lg">
                    {card.number || String(idx + 1).padStart(2, "0")}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-[#1B0B1E] group-hover:text-[#331638] transition-colors mb-2">
                    {card.title}
                  </h3>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#331638]">
                    <span>View Details</span>
                    <i className="fa-solid fa-arrow-right text-[10px] transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CLIENT TESTIMONIALS SECTION */}
      <section className="py-12 sm:py-16 lg:py-24 bg-[#F7F1F8] text-[#1B0B1E] relative overflow-hidden border-y border-[#E5DCE8]">
        <div className="absolute top-0 right-1/4 w-[420px] h-[420px] bg-[#331638]/[0.05] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-[360px] h-[360px] bg-[#6B3278]/[0.05] rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 sm:gap-6 mb-8 sm:mb-12">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-[#331638] bg-white border border-[#DFC7E5] shadow-2xs mb-4">
                <span className="w-1.5 h-1.5 rounded-full bg-[#331638] animate-pulse" />
                <span>Client Testimonials</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#1B0B1E] tracking-tight leading-[1.15]">
                {testimonialsHeading}{" "}
                <span className="bg-gradient-to-r from-[#331638] via-[#6B3278] to-[#9333EA] bg-clip-text text-transparent">
                  {testimonialsHighlight}
                </span>
              </h2>
            </div>

            <Link
              href={testimonialsCtaLink}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider text-white bg-[#331638] hover:bg-[#4A2052] shadow-md shadow-[#331638]/20 transition-all shrink-0"
            >
              <span>{testimonialsCtaText}</span>
              <i className="fa-solid fa-arrow-right text-[10px]" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
            {testimonialItems.map((item: any, idx: number) => (
              <div
                key={idx}
                className="group bg-white border border-[#E5DCE8] rounded-2xl sm:rounded-3xl p-5 sm:p-7 flex flex-col justify-between shadow-[0_12px_36px_-14px_rgba(51,22,56,0.12)] hover:shadow-[0_24px_50px_-14px_rgba(51,22,56,0.2)] hover:border-[#331638]/40 transition-all duration-300 hover:-translate-y-1"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="w-9 h-9 rounded-xl bg-[#F3E8F6] border border-[#DFC7E5] text-[#331638] flex items-center justify-center text-sm">
                      <i className={item.icon || "fa-solid fa-quote-left"} />
                    </span>
                    <div className="flex items-center gap-0.5 text-amber-400 text-xs">
                      {[...Array(5)].map((_, sIdx) => (
                        <i key={sIdx} className={testimonialsStarIcon} />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm sm:text-[15px] text-[#3A2B3F] leading-relaxed mb-6">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>

                <div className="flex items-center gap-3.5 pt-5 border-t border-[#E5DCE8]">
                  <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#E5D4E8] shrink-0 bg-[#FAF5FB]">
                    <img
                      alt={item.author || "Client Testimonial"}
                      src={item.avatar || "/images/about/test2.webp"}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.currentTarget;
                        target.src = "/images/about/test2.webp";
                      }}
                    />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#1B0B1E] !mb-0">{item.author}</p>
                    <p className="text-xs text-[#5C4D61] !mb-0">{item.location}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. UNIFIED PROFESSIONAL CTA SECTION */}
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
    </div>
  );
};
