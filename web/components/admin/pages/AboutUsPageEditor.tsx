"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { PageContent } from "@/types/content";
import { ImageUploadButton } from "@/components/admin/ImageUploadButton";
import { IconPicker } from "@/components/admin/IconPicker";
import { COMPANY_FACTS } from "@/constants/companyFacts";

interface AboutUsPageEditorProps {
  page?: PageContent;
  onSave: (updatedPage: PageContent) => Promise<void>;
  showToast: (message: string, type?: "success" | "error") => void;
}

const DEFAULT_STAT_ICONS = [
  "fa-solid fa-award",
  "fa-solid fa-users",
  "fa-solid fa-images",
  "fa-solid fa-circle-check",
];

const DEFAULT_WHY_ICONS = [
  "fa-solid fa-bolt",
  "fa-solid fa-award",
  "fa-solid fa-palette",
  "fa-solid fa-users",
  "fa-solid fa-wand-magic-sparkles",
  "fa-solid fa-shield-halved",
];

export const AboutUsPageEditor: React.FC<AboutUsPageEditorProps> = ({
  page,
  onSave,
  showToast,
}) => {
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<
    | "banner"
    | "stats"
    | "automation"
    | "scale"
    | "why_choose"
    | "process_cards"
    | "testimonials"
    | "cta"
  >("banner");

  const [pageTitle, setPageTitle] = useState(
    page?.title || "About One Nine Image Editing Services | Dedicated Post-Production Studio"
  );
  const [metaDescription, setMetaDescription] = useState(
    page?.metaDescription ||
      "Discover how One Nine Image Editing Services combines senior retouching artists, calibrated color workflows, and 12-24 hour global turnaround to power real estate, e-commerce, and commercial photography brands."
  );

  // 1. Hero Banner
  const [heroBadge, setHeroBadge] = useState(
    page?.hero?.badge || "ONE NINE IMAGE EDITING SERVICES"
  );
  const [heroBadgeIcon, setHeroBadgeIcon] = useState(
    page?.hero?.badgeIcon || "fa-solid fa-layer-group"
  );
  const [heroTitle, setHeroTitle] = useState(
    page?.hero?.title || "Built for Visual Teams That Never Miss a Launch"
  );
  const [heroTagline, setHeroTagline] = useState(
    page?.hero?.tagline ||
      "One Nine Image Editing Services is your dedicated off-site post-production partnerâ€”combining specialist retouchers, color scientists, and structured studio pipelines.\n\nFrom daily real estate HDR batches and pixel-accurate e-commerce cutouts to high-volume agency campaigns, we turn raw captures into publication-ready imagery in 12 to 24 hours."
  );
  const [heroImage, setHeroImage] = useState(
    page?.hero?.image || "/images/about/about-banner-540x671.webp"
  );
  const [ctaText, setCtaText] = useState(
    page?.hero?.ctaText || "Start 5 Free Trial Edits"
  );
  const [ctaLink, setCtaLink] = useState(
    page?.hero?.ctaLink || "/contact-us"
  );

  // 2. Statistics Section
  const defaultStats = [
    { value: COMPANY_FACTS.metrics.experienceYears, label: "Years of Studio Craft", icon: DEFAULT_STAT_ICONS[0] },
    { value: COMPANY_FACTS.metrics.teamSize, label: COMPANY_FACTS.metrics.retouchersLabel, icon: DEFAULT_STAT_ICONS[1] },
    { value: COMPANY_FACTS.metrics.imageVolume, label: COMPANY_FACTS.metrics.imageVolumeLabel, icon: DEFAULT_STAT_ICONS[2] },
    { value: COMPANY_FACTS.metrics.qaAccuracy, label: "First-Pass QC Accuracy", icon: DEFAULT_STAT_ICONS[3] },
  ];
  const statsSection = page?.sections?.find((s: any) => s.type === "statistics");
  const [statsItems, setStatsItems] = useState<any[]>(
    statsSection?.items && statsSection.items.length > 0
      ? statsSection.items.map((it: any, idx: number) => ({
          ...it,
          icon: it.icon || DEFAULT_STAT_ICONS[idx % DEFAULT_STAT_ICONS.length],
        }))
      : defaultStats
  );
  const [dividerIcon1, setDividerIcon1] = useState(
    statsSection?.dividerIcon1 || "/images/about/camera-stand-icon.webp"
  );
  const [dividerIcon2, setDividerIcon2] = useState(
    statsSection?.dividerIcon2 || "/images/about/flash-icon-76x106.webp"
  );

  // 3. Automation / Human-in-the-Loop Section
  const automationSection = page?.sections?.find((s: any) => s.type === "automation");
  const [automationBadge, setAutomationBadge] = useState(
    automationSection?.badge || "Craft Meets Precision Pipeline"
  );
  const [automationTitle, setAutomationTitle] = useState(
    automationSection?.title ||
      "Smart Pre-Processing Accelerates Delivery. Master Retouchers Define the Final Frame."
  );
  const [automationImage, setAutomationImage] = useState(
    automationSection?.image || "/images/about/country-info-1000x250.webp"
  );
  const defaultAutomationParagraphs = [
    "At One Nine Image Editing Services, every file enters a structured studio pipeline designed around visual accuracyâ€”never blind one-click presets.",
    "Our production engineers leverage intelligent triage for lens corrections, white-balance normalization, and RAW ingestion while senior Adobe-certified specialists execute hand-drawn clipping paths, natural window pulls, skin texture preservation, and multi-exposure blending.",
    "Before any folder returns to your desk, dedicated Quality Control leads audit lighting continuity, crop margins, color profiles, and naming rules against your style guideâ€”delivering speed you can scale without sacrificing studio polish.",
  ];
  const [automationParagraphs, setAutomationParagraphs] = useState<string[]>(
    automationSection?.paragraphs && automationSection.paragraphs.length > 0
      ? automationSection.paragraphs
      : defaultAutomationParagraphs
  );

  // 4. Scale With You Section
  const scaleSection = page?.sections?.find((s: any) => s.type === "scale");
  const [scaleBadge, setScaleBadge] = useState(
    scaleSection?.badge || "Round-the-Clock Production"
  );
  const [scaleTitle, setScaleTitle] = useState(
    scaleSection?.title ||
      "From Boutiques to Enterprise Catalogs, Built Around Your Deadlines"
  );
  const [scaleDescription, setScaleDescription] = useState(
    scaleSection?.description ||
      "Whether you shoot twenty properties a month or upload tens of thousands of seasonal SKUs, One Nine Image Editing Services assigns a calibrated pod to learn your lookbook, lighting preferences, and export specs. Operating across continuous global shifts from our Bangalore studio headquarters, we absorb seasonal spikes effortlessly with guaranteed 12â€“24 hour delivery and dedicated account coordinators."
  );
  const [scaleImage, setScaleImage] = useState(
    scaleSection?.image || "/images/about/professionals-1.webp"
  );

  // 5. Why Businesses Choose One Nine
  const defaultWhyChooseItems = [
    {
      title: "12â€“24 Hour Turnaround SLA",
      description:
        "Continuous production shifts ensure tonight's RAW shoots arrive fully retouched, color-matched, and ready to publish by morning.",
      icon: DEFAULT_WHY_ICONS[0],
    },
    {
      title: "Three-Stage Quality Audit",
      description:
        "Every batch passes through artist self-check, senior lead inspection, and specification verification to maintain 99.6% first-pass approval.",
      icon: DEFAULT_WHY_ICONS[1],
    },
    {
      title: "Custom Style-Guide Alignment",
      description:
        "We lock in your exact tonal curves, shadow softness, sky presets, and margin templates so your catalog stays 100% cohesive.",
      icon: DEFAULT_WHY_ICONS[2],
    },
    {
      title: "Zero Hiring Overhead",
      description:
        "Expand capacity from 50 images a week to 5,000 images a day without recruiting, training, or managing additional in-house seats.",
      icon: DEFAULT_WHY_ICONS[3],
    },
    {
      title: "100% Handcrafted Precision",
      description:
        "Pen-tool vector paths, delicate hair masking, and architectural vertical alignment handled cleanly by experienced Photoshop specialists.",
      icon: DEFAULT_WHY_ICONS[4],
    },
    {
      title: "Strict NDA & Encrypted Transfers",
      description:
        "Unpublished prototypes, luxury listings, and private client galleries remain protected inside role-restricted, SSL/SFTP studio environments.",
      icon: DEFAULT_WHY_ICONS[5],
    },
  ];
  const whyChooseSection = page?.sections?.find((s: any) => s.type === "why_choose");
  const [whyChooseBadge, setWhyChooseBadge] = useState(
    whyChooseSection?.badge || "Our Core Differentiators"
  );
  const [whyChooseTitle, setWhyChooseTitle] = useState(
    whyChooseSection?.title || "Why Leading Visual Brands Partner With One Nine"
  );
  const [whyChooseDescription, setWhyChooseDescription] = useState(
    whyChooseSection?.description ||
      "We replace unpredictable freelance turnaround with an audited studio operationâ€”combining dedicated creative pods, enterprise security, and predictable per-image economics."
  );
  const [whyChooseItems, setWhyChooseItems] = useState<any[]>(
    whyChooseSection?.items && whyChooseSection.items.length > 0
      ? whyChooseSection.items.map((it: any, idx: number) => ({
          ...it,
          icon: it.icon || DEFAULT_WHY_ICONS[idx % DEFAULT_WHY_ICONS.length],
        }))
      : defaultWhyChooseItems
  );

  const [processHeading, setProcessHeading] = useState(
    "Explore Our Studio Standards"
  );
  const [processSubtitle, setProcessSubtitle] = useState(
    "Every engagement is backed by enterprise data security, calibrated QA, and transparent rates."
  );
  // 6. Process Cards (4 pillars: Security, Quality, Pricing, 24/7 Coverage)
  const defaultProcessCards = [
    { number: "01", title: "Security", link: "/security", icon: "fa-solid fa-shield-halved" },
    { number: "02", title: "Quality", link: "/quality", icon: "fa-solid fa-certificate" },
    { number: "03", title: "Pricing", link: "/pricing", icon: "fa-solid fa-tags" },
    { number: "04", title: "24/7 Coverage", link: "/247-coverage", icon: "fa-solid fa-clock" },
  ];
  const processSection = page?.sections?.find((s: any) => s.type === "process_cards");
  const [processCards, setProcessCards] = useState<any[]>(
    processSection?.items && processSection.items.length > 0
      ? processSection.items
      : defaultProcessCards
  );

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
  const testimonialsSection = page?.sections?.find((s: any) => s.type === "testimonials");
  const [testimonialsHeading, setTestimonialsHeading] = useState(
    testimonialsSection?.heading || "Trusted by Studios &"
  );
  const [testimonialsHighlight, setTestimonialsHighlight] = useState(
    testimonialsSection?.highlightWord || "High-Volume Visual Teams"
  );
  const [testimonialsCtaText, setTestimonialsCtaText] = useState(
    testimonialsSection?.ctaText || "Start 5 Free Trial Edits"
  );
  const [testimonialsCtaLink, setTestimonialsCtaLink] = useState(
    testimonialsSection?.ctaLink || "/contact-us"
  );
  const [testimonialsStarIcon, setTestimonialsStarIcon] = useState(
    testimonialsSection?.starIcon || "fa-solid fa-star"
  );
  const [testimonialItems, setTestimonialItems] = useState<any[]>(
    testimonialsSection?.items && testimonialsSection.items.length > 0
      ? testimonialsSection.items
      : defaultTestimonials
  );

  // 8. Outsource CTA
  const ctaSection = page?.sections?.find((s: any) => s.type === "cta");
  const [ctaBadge, setCtaBadge] = useState(
    ctaSection?.badge || "One Nine Image Editing Services"
  );
  const [ctaBadgeIcon, setCtaBadgeIcon] = useState(
    ctaSection?.badgeIcon || "fa-solid fa-earth-americas"
  );
  const [ctaTitle, setCtaTitle] = useState(
    ctaSection?.title || "Ready to Streamline Your Entire Post-Production Workflow?"
  );
  const [ctaDescription, setCtaDescription] = useState(
    ctaSection?.description ||
      "Send up to 5 sample RAW or JPEG files to One Nine Image Editing Services and benchmark our color accuracy, masking detail, and 12â€“24 hour delivery with zero commitment."
  );
  const [ctaBtnText, setCtaBtnText] = useState(
    ctaSection?.buttonText || "Start Free Trial"
  );
  const [ctaBtnLink, setCtaBtnLink] = useState(
    ctaSection?.buttonLink || "/contact-us"
  );
  const [ctaSecondaryText, setCtaSecondaryText] = useState(
    ctaSection?.secondaryButtonText || "View Sample Gallery"
  );
  const [ctaSecondaryLink, setCtaSecondaryLink] = useState(
    ctaSection?.secondaryButtonLink || "/sample-images"
  );

  // Populate from prop whenever it arrives
  useEffect(() => {
    if (page) {
      if (page.title) setPageTitle(page.title);
      if (page.metaDescription) setMetaDescription(page.metaDescription);
      if (page.hero?.badge) setHeroBadge(page.hero.badge);
      if (page.hero?.badgeIcon) setHeroBadgeIcon(page.hero.badgeIcon);
      if (page.hero?.title) setHeroTitle(page.hero.title);
      if (page.hero?.tagline) setHeroTagline(page.hero.tagline);
      if (page.hero?.image) setHeroImage(page.hero.image);
      if (page.hero?.ctaText) setCtaText(page.hero.ctaText);
      if (page.hero?.ctaLink) setCtaLink(page.hero.ctaLink);

      const s = page.sections?.find((sec: any) => sec.type === "statistics");
      if (s) {
        if (s.items && s.items.length > 0) {
          setStatsItems(
            s.items.map((it: any, idx: number) => ({
              ...it,
              icon: it.icon || DEFAULT_STAT_ICONS[idx % DEFAULT_STAT_ICONS.length],
            }))
          );
        }
        if (s.dividerIcon1) setDividerIcon1(s.dividerIcon1);
        if (s.dividerIcon2) setDividerIcon2(s.dividerIcon2);
      }

      const auto = page.sections?.find((sec: any) => sec.type === "automation");
      if (auto) {
        if (auto.badge) setAutomationBadge(auto.badge);
        if (auto.title) setAutomationTitle(auto.title);
        if (auto.image) setAutomationImage(auto.image);
        if (auto.paragraphs && auto.paragraphs.length > 0)
          setAutomationParagraphs(auto.paragraphs);
      }

      const sc = page.sections?.find((sec: any) => sec.type === "scale");
      if (sc) {
        if (sc.badge) setScaleBadge(sc.badge);
        if (sc.title) setScaleTitle(sc.title);
        if (sc.description) setScaleDescription(sc.description);
        if (sc.image) setScaleImage(sc.image);
      }

      const wc = page.sections?.find((sec: any) => sec.type === "why_choose");
      if (wc) {
        if (wc.badge) setWhyChooseBadge(wc.badge);
        if (wc.title) setWhyChooseTitle(wc.title);
        if (wc.description) setWhyChooseDescription(wc.description);
        if (wc.items && wc.items.length > 0) {
          setWhyChooseItems(
            wc.items.map((it: any, idx: number) => ({
              ...it,
              icon: it.icon || DEFAULT_WHY_ICONS[idx % DEFAULT_WHY_ICONS.length],
            }))
          );
        }
      }

      const pc = page.sections?.find((sec: any) => sec.type === "process_cards");
      if (pc?.heading) setProcessHeading(pc.heading);
      if (pc?.subtitle) setProcessSubtitle(pc.subtitle);
      if (pc?.items && pc.items.length > 0) setProcessCards(pc.items);

      const tst = page.sections?.find((sec: any) => sec.type === "testimonials");
      if (tst) {
        if (tst.heading) setTestimonialsHeading(tst.heading);
        if (tst.highlightWord) setTestimonialsHighlight(tst.highlightWord);
        if (tst.ctaText) setTestimonialsCtaText(tst.ctaText);
        if (tst.ctaLink) setTestimonialsCtaLink(tst.ctaLink);
        if (tst.starIcon) setTestimonialsStarIcon(tst.starIcon);
        if (tst.items && tst.items.length > 0) setTestimonialItems(tst.items);
      }

      const ct = page.sections?.find((sec: any) => sec.type === "cta");
      if (ct) {
        if (ct.badge) setCtaBadge(ct.badge);
        if (ct.badgeIcon) setCtaBadgeIcon(ct.badgeIcon);
        if (ct.title) setCtaTitle(ct.title);
        if (ct.description) setCtaDescription(ct.description);
        if (ct.buttonText) setCtaBtnText(ct.buttonText);
        if (ct.buttonLink) setCtaBtnLink(ct.buttonLink);
        if (ct.secondaryButtonText) setCtaSecondaryText(ct.secondaryButtonText);
        if (ct.secondaryButtonLink) setCtaSecondaryLink(ct.secondaryButtonLink);
      }
    }
  }, [page]);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const payload: PageContent = {
        slug: "about-us",
        title: pageTitle,
        metaDescription: metaDescription,
        hero: {
          badge: heroBadge,
          badgeIcon: heroBadgeIcon,
          title: heroTitle,
          tagline: heroTagline,
          image: heroImage,
          ctaText: ctaText,
          ctaLink: ctaLink,
        },
        sections: [
          {
            type: "statistics",
            title: "Key Statistics",
            dividerIcon1,
            dividerIcon2,
            items: statsItems,
          },
          {
            type: "automation",
            badge: automationBadge,
            title: automationTitle,
            image: automationImage,
            paragraphs: automationParagraphs,
          },
          {
            type: "scale",
            badge: scaleBadge,
            title: scaleTitle,
            description: scaleDescription,
            image: scaleImage,
          },
          {
            type: "why_choose",
            badge: whyChooseBadge,
            title: whyChooseTitle,
            description: whyChooseDescription,
            items: whyChooseItems,
          },
          {
            type: "process_cards",
            title: "Quality Process Pillars",
            heading: processHeading,
            subtitle: processSubtitle,
            items: processCards,
          },
          {
            type: "testimonials",
            heading: testimonialsHeading,
            highlightWord: testimonialsHighlight,
            ctaText: testimonialsCtaText,
            ctaLink: testimonialsCtaLink,
            starIcon: testimonialsStarIcon,
            items: testimonialItems,
          },
          {
            type: "cta",
            badge: ctaBadge,
            badgeIcon: ctaBadgeIcon,
            title: ctaTitle,
            description: ctaDescription,
            buttonText: ctaBtnText,
            buttonLink: ctaBtnLink,
            secondaryButtonText: ctaSecondaryText,
            secondaryButtonLink: ctaSecondaryLink,
          },
        ],
      };

      await onSave(payload);
      showToast("About Us Page & all icons saved to PostgreSQL successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to save About Us page", "error");
    } finally {
      setSaving(false);
    }
  };

  // Helper functions
  const updateStatItem = (index: number, field: "value" | "label" | "icon", val: string) => {
    const next = [...statsItems];
    next[index] = { ...next[index], [field]: val };
    setStatsItems(next);
  };

  const updateParagraph = (index: number, val: string) => {
    const next = [...automationParagraphs];
    next[index] = val;
    setAutomationParagraphs(next);
  };

  const addParagraph = () => {
    setAutomationParagraphs([...automationParagraphs, ""]);
  };

  const removeParagraph = (index: number) => {
    setAutomationParagraphs(automationParagraphs.filter((_, i) => i !== index));
  };

  const updateWhyChooseItem = (
    index: number,
    field: "title" | "description" | "icon",
    val: string
  ) => {
    const next = [...whyChooseItems];
    next[index] = { ...next[index], [field]: val };
    setWhyChooseItems(next);
  };

  const addWhyChooseItem = () => {
    setWhyChooseItems([
      ...whyChooseItems,
      {
        title: "New Feature Benefit",
        description: "Describe this benefit...",
        icon: "fa-solid fa-star",
      },
    ]);
  };

  const removeWhyChooseItem = (index: number) => {
    setWhyChooseItems(whyChooseItems.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#331638] to-[#6B3278] text-white flex items-center justify-center text-xl shadow-md shrink-0 aspect-square">
            <i className="fa-solid fa-circle-info"></i>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-gray-900 sm:whitespace-nowrap">
                About Us Page Studio
              </h2>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-[#F3E8F6] text-[#331638] font-bold whitespace-nowrap shrink-0">
                Route: /about-us
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5 truncate sm:whitespace-normal">
              Edit all 8 sections &amp; every icon on /about-us: Hero, Statistics, Automation, Scale, Why Choose, Process Cards, Testimonials &amp; Outsource CTA.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          <Link
            href="/about-us"
            target="_blank"
            className="px-4 py-2.5 rounded-xl border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center gap-2 transition-all shadow-sm whitespace-nowrap shrink-0"
          >
            <i className="fa-solid fa-arrow-up-right-from-square text-[#331638]"></i>
            <span>View Live Page</span>
          </Link>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
            <span>{saving ? "Saving..." : "Save About Us Page"}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-gray-200 scrollbar-none text-xs font-bold">
        {[
          { id: "banner", label: "1. Hero Banner", icon: "fa-image" },
          { id: "stats", label: "2. Stats & Icons (4)", icon: "fa-chart-simple" },
          { id: "automation", label: "3. AI & Human Touch", icon: "fa-microchip" },
          { id: "scale", label: "4. Scale With You", icon: "fa-arrow-up-right-dots" },
          { id: "why_choose", label: "5. Why Choose & Icons", icon: "fa-star" },
          { id: "process_cards", label: "6. Process Cards & Icons", icon: "fa-shield-halved" },
          { id: "testimonials", label: "7. Testimonials", icon: "fa-comments" },
          { id: "cta", label: "8. Outsource CTA", icon: "fa-bullhorn" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-3.5 py-2.5 rounded-xl whitespace-nowrap flex items-center gap-2 transition-all shrink-0 ${
              activeTab === tab.id
                ? "bg-[#331638] text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            <i className={`fa-solid ${tab.icon}`}></i>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: HERO BANNER */}
      {activeTab === "banner" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6 text-xs">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs">
                <i className="fa-solid fa-image"></i>
              </span>
              Hero Banner Section
            </h3>
            <p className="text-gray-500 mt-1">
              Top intro banner with badge, icon, headline, introductory paragraphs, banner graphic, and quote button.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-gray-800 mb-1.5">
                Hero Badge Label
              </label>
              <input
                type="text"
                value={heroBadge}
                onChange={(e) => setHeroBadge(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-semibold border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
              />
            </div>
            <IconPicker
              label="Hero Badge Icon"
              value={heroBadgeIcon}
              onChange={setHeroBadgeIcon}
              defaultIcon="fa-solid fa-wand-magic-sparkles"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-800 mb-1.5">
              Headline Title
            </label>
            <input
              type="text"
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-bold text-sm border border-gray-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 outline-none transition-all shadow-sm"
              placeholder="Built for Visual Teams That Never Miss a Launch"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-800 mb-1.5">
              Introductory Text / Story
            </label>
            <textarea
              rows={6}
              value={heroTagline}
              onChange={(e) => setHeroTagline(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-normal border border-gray-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 outline-none leading-relaxed transition-all shadow-sm"
              placeholder="Enter intro story. Separate paragraphs with double newlines."
            />
            <p className="text-[11px] text-gray-400 mt-1">
              Tip: Separate multiple paragraphs with empty lines. They will render as distinct styled paragraphs on the live page.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-gray-800 mb-1.5">
                CTA Button Text
              </label>
              <input
                type="text"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-semibold border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
                placeholder="Get a free Quote Note"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-800 mb-1.5">
                CTA Button Link
              </label>
              <input
                type="text"
                value={ctaLink}
                onChange={(e) => setCtaLink(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-semibold border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
                placeholder="/contact-us"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100">
            <label className="block font-bold text-gray-800 mb-2">
              Banner Illustration / Graphic (540x671)
            </label>
            <div className="flex flex-col sm:flex-row items-center gap-6 p-4 bg-gray-50 rounded-2xl border border-gray-200">
              <div className="w-32 h-40 bg-white border border-gray-300 rounded-xl overflow-hidden flex items-center justify-center shadow-inner shrink-0">
                {heroImage ? (
                  <img
                    src={heroImage}
                    alt="Banner preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <i className="fa-solid fa-image text-gray-300 text-3xl"></i>
                )}
              </div>
              <div className="flex-1 space-y-3 w-full">
                <input
                  type="text"
                  value={heroImage}
                  onChange={(e) => setHeroImage(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white text-gray-900 font-mono text-xs border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
                  placeholder="/images/about/about-banner-540x671.webp"
                />
                <div className="flex items-center gap-3">
                  <ImageUploadButton
                    folder="about"
                    onUploadSuccess={(url) => {
                      setHeroImage(url);
                      showToast("Banner image uploaded successfully!");
                    }}
                    buttonText="Upload New Banner Image"
                  />
                  {heroImage !== "/images/about/about-banner-540x671.webp" && (
                    <button
                      type="button"
                      onClick={() =>
                        setHeroImage("/images/about/about-banner-540x671.webp")
                      }
                      className="text-xs text-gray-500 hover:text-red-500 underline"
                    >
                      Reset to Default
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STATISTICS */}
      {activeTab === "stats" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6 text-xs">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs">
                <i className="fa-solid fa-chart-simple"></i>
              </span>
              Key Statistics Counters &amp; Divider Icons
            </h3>
            <p className="text-gray-500 mt-1">
              Edit the 4 milestone counters, their FontAwesome icons, and the divider icons between them.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {statsItems.map((item, idx) => (
              <div
                key={idx}
                className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3 shadow-sm"
              >
                <div className="flex items-center justify-between text-gray-500 font-bold text-[11px]">
                  <span>Metric #{idx + 1}</span>
                  <i className={`${item.icon || DEFAULT_STAT_ICONS[idx % 4]} text-[#331638]`}></i>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-700 font-bold mb-1">
                      Value / Number
                    </label>
                    <input
                      type="text"
                      value={item.value}
                      onChange={(e) => updateStatItem(idx, "value", e.target.value)}
                      className="w-full px-3 py-2 bg-white text-gray-900 font-extrabold text-base border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
                      placeholder="15+"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-bold mb-1">
                      Label Description
                    </label>
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => updateStatItem(idx, "label", e.target.value)}
                      className="w-full px-3 py-2 bg-white text-gray-900 font-semibold text-xs border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
                      placeholder="AWARDS REWARDED"
                    />
                  </div>
                </div>
                <IconPicker
                  label="Stat Icon"
                  value={item.icon || DEFAULT_STAT_ICONS[idx % 4]}
                  onChange={(val) => updateStatItem(idx, "icon", val)}
                />
              </div>
            ))}
          </div>

          {/* Divider Icons between stats */}
          <div className="pt-4 border-t border-gray-100 space-y-3">
            <h4 className="font-extrabold text-gray-900 text-sm">
              Divider Icons Between Stats (Image URL or FontAwesome Class)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-gray-800">Divider Icon #1 (Stand / Odd)</label>
                  <ImageUploadButton
                    folder="about"
                    label="Upload Icon"
                    currentValue={dividerIcon1}
                    onUploadSuccess={setDividerIcon1}
                  />
                </div>
                <IconPicker
                  value={dividerIcon1}
                  onChange={setDividerIcon1}
                  placeholder="/images/about/camera-stand-icon.webp or fa-solid fa-camera"
                />
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-gray-800">Divider Icon #2 (Flash / Even)</label>
                  <ImageUploadButton
                    folder="about"
                    label="Upload Icon"
                    currentValue={dividerIcon2}
                    onUploadSuccess={setDividerIcon2}
                  />
                </div>
                <IconPicker
                  value={dividerIcon2}
                  onChange={setDividerIcon2}
                  placeholder="/images/about/flash-icon-76x106.webp or fa-solid fa-bolt"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: AUTOMATION & HUMAN-IN-THE-LOOP */}
      {activeTab === "automation" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6 text-xs">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs">
                <i className="fa-solid fa-microchip"></i>
              </span>
              AI Automation &amp; Human Expertise Section
            </h3>
            <p className="text-gray-500 mt-1">
              Soft-blue background section showcasing technology combined with skilled craftsmanship.
            </p>
          </div>

          <div>
            <label className="block font-bold text-gray-800 mb-1.5">
              Section Eyebrow Badge
            </label>
            <input
              type="text"
              value={automationBadge}
              onChange={(e) => setAutomationBadge(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-semibold text-xs border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm mb-3"
              placeholder="Craft Meets Precision Pipeline"
            />
            <label className="block font-bold text-gray-800 mb-1.5">
              Section Heading Title
            </label>
            <input
              type="text"
              value={automationTitle}
              onChange={(e) => setAutomationTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-bold text-sm border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
              placeholder="Automation Helps Us Move Faster. Human Expertise Keeps Quality in Focus."
            />
          </div>

          <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
            <label className="block font-bold text-gray-800">
              Country Infographic Graphic (1000x250)
            </label>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="w-48 h-20 bg-white border border-gray-300 rounded-xl overflow-hidden flex items-center justify-center shadow-inner shrink-0 p-1">
                {automationImage ? (
                  <img
                    src={automationImage}
                    alt="Country info preview"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <i className="fa-solid fa-image text-gray-300"></i>
                )}
              </div>
              <div className="flex-1 space-y-2 w-full">
                <input
                  type="text"
                  value={automationImage}
                  onChange={(e) => setAutomationImage(e.target.value)}
                  className="w-full px-3 py-2 bg-white text-gray-900 font-mono text-xs border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
                  placeholder="/images/about/country-info-1000x250.webp"
                />
                <div className="flex items-center gap-3">
                  <ImageUploadButton
                    folder="about"
                    onUploadSuccess={(url) => {
                      setAutomationImage(url);
                      showToast("Country info image uploaded!");
                    }}
                    buttonText="Upload New Country Info Graphic"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="font-bold text-gray-800">
                Editorial Paragraphs ({automationParagraphs.length})
              </label>
              <button
                type="button"
                onClick={addParagraph}
                className="px-3 py-1.5 bg-[#FAF5FB] text-[#331638] hover:bg-[#EBD8F0] font-bold rounded-lg transition-all flex items-center gap-1.5"
              >
                <i className="fa-solid fa-plus"></i>
                <span>Add Paragraph</span>
              </button>
            </div>

            {automationParagraphs.map((para, idx) => (
              <div key={idx} className="relative flex items-start gap-2">
                <span className="w-6 h-6 rounded-full bg-[#F3E8F6] text-[#331638] flex items-center justify-center font-bold text-xs shrink-0 mt-2">
                  {idx + 1}
                </span>
                <textarea
                  rows={3}
                  value={para}
                  onChange={(e) => updateParagraph(idx, e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-gray-900 border border-gray-300 rounded-xl focus:border-[#331638] outline-none leading-relaxed transition-all shadow-sm"
                  placeholder={`Paragraph ${idx + 1}...`}
                />
                {automationParagraphs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeParagraph(idx)}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors mt-2"
                    title="Remove paragraph"
                  >
                    <i className="fa-solid fa-trash-can"></i>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SCALE WITH YOU */}
      {activeTab === "scale" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6 text-xs">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs">
                <i className="fa-solid fa-arrow-up-right-dots"></i>
              </span>
              Scale With You Section
            </h3>
            <p className="text-gray-500 mt-1">
              Highlights capacity to support one-off tasks up to massive enterprise volumes.
            </p>
          </div>

          <div>
            <label className="block font-bold text-gray-800 mb-1.5">
              Section Eyebrow Badge
            </label>
            <input
              type="text"
              value={scaleBadge}
              onChange={(e) => setScaleBadge(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-semibold text-xs border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm mb-3"
              placeholder="Round-the-Clock Production"
            />
            <label className="block font-bold text-gray-800 mb-1.5">
              Section Title
            </label>
            <input
              type="text"
              value={scaleTitle}
              onChange={(e) => setScaleTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-bold text-sm border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
              placeholder="From One-Off Projects to High Volumes. We Scale with You"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-800 mb-1.5">
              Detailed Description
            </label>
            <textarea
              rows={5}
              value={scaleDescription}
              onChange={(e) => setScaleDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-normal border border-gray-300 rounded-xl focus:border-[#331638] outline-none leading-relaxed shadow-sm"
              placeholder="Describe how your studio scales with client demand..."
            />
          </div>

          <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
            <label className="block font-bold text-gray-800">
              Professionals Team Graphic (500x350)
            </label>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="w-40 h-28 bg-white border border-gray-300 rounded-xl overflow-hidden flex items-center justify-center shadow-inner shrink-0 p-1">
                {scaleImage ? (
                  <img
                    src={scaleImage}
                    alt="Professionals preview"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <i className="fa-solid fa-image text-gray-300"></i>
                )}
              </div>
              <div className="flex-1 space-y-2 w-full">
                <input
                  type="text"
                  value={scaleImage}
                  onChange={(e) => setScaleImage(e.target.value)}
                  className="w-full px-3 py-2 bg-white text-gray-900 font-mono text-xs border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
                  placeholder="/images/about/professionals-1.webp"
                />
                <ImageUploadButton
                  folder="about"
                  onUploadSuccess={(url) => {
                    setScaleImage(url);
                    showToast("Professionals graphic uploaded!");
                  }}
                  buttonText="Upload New Professionals Graphic"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: WHY CHOOSE ONE NINE (6 CARDS + ICONS) */}
      {activeTab === "why_choose" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6 text-xs">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs">
                <i className="fa-solid fa-star"></i>
              </span>
              Why Businesses Choose Us (Feature Benefits &amp; Icons)
            </h3>
            <p className="text-gray-500 mt-1">
              Customize every benefit card and its icon displayed in 2 columns.
            </p>
          </div>

          <div>
            <label className="block font-bold text-gray-800 mb-1.5">
              Section Heading
            </label>
            <input
              type="text"
              value={whyChooseTitle}
              onChange={(e) => setWhyChooseTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-bold text-sm border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-800 mb-1.5">
              Section Subtitle / Narrative
            </label>
            <textarea
              rows={3}
              value={whyChooseDescription}
              onChange={(e) => setWhyChooseDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-normal border border-gray-300 rounded-xl focus:border-[#331638] outline-none leading-relaxed shadow-sm"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="font-bold text-gray-800">
                Feature Benefit Cards ({whyChooseItems.length})
              </label>
              <button
                type="button"
                onClick={addWhyChooseItem}
                className="px-3 py-1.5 bg-[#FAF5FB] text-[#331638] hover:bg-[#EBD8F0] font-bold rounded-lg transition-all flex items-center gap-1.5"
              >
                <i className="fa-solid fa-plus"></i>
                <span>Add Card</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {whyChooseItems.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3 relative shadow-sm"
                >
                  <div className="flex items-center justify-between text-gray-400 font-bold text-[11px]">
                    <span className="text-[#331638] font-bold">
                      Feature #{idx + 1}
                    </span>
                    {whyChooseItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeWhyChooseItem(idx)}
                        className="text-gray-400 hover:text-red-500"
                        title="Remove feature"
                      >
                        <i className="fa-solid fa-trash-can"></i>
                      </button>
                    )}
                  </div>
                  <IconPicker
                    label="Card Icon"
                    value={item.icon || DEFAULT_WHY_ICONS[idx % 6]}
                    onChange={(val) => updateWhyChooseItem(idx, "icon", val)}
                  />
                  <div>
                    <label className="block text-gray-700 font-bold mb-1">
                      Feature Title
                    </label>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        updateWhyChooseItem(idx, "title", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-white text-gray-900 font-bold text-xs border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-bold mb-1">
                      Feature Explanation
                    </label>
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(e) =>
                        updateWhyChooseItem(idx, "description", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-white text-gray-900 text-xs border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: QUALITY PROCESS CARDS (4 CARDS + ICONS) */}
      {activeTab === "process_cards" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6 text-xs">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs">
                  <i className="fa-solid fa-shield-halved"></i>
                </span>
                Quality Process Pillar Cards (01 Security, 02 Quality, 03 Pricing, 04 Benefits)
              </h3>
              <p className="text-gray-500 mt-1">
                Customize the 4 rounded process cards, their numbers, links, and icons.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setProcessCards([
                  ...processCards,
                  {
                    number: String(processCards.length + 1).padStart(2, "0"),
                    title: "New Pillar",
                    link: "/services",
                    icon: "fa-solid fa-star",
                  },
                ])
              }
              className="px-3 py-1.5 bg-[#FAF5FB] text-[#331638] hover:bg-[#EBD8F0] font-bold rounded-lg flex items-center gap-1.5"
            >
              <i className="fa-solid fa-plus"></i> Add Card
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Section Heading</label>
              <input
                type="text"
                value={processHeading}
                onChange={(e) => setProcessHeading(e.target.value)}
                className="w-full px-3 py-2 bg-white text-gray-900 font-bold border border-gray-300 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Section Subtitle</label>
              <input
                type="text"
                value={processSubtitle}
                onChange={(e) => setProcessSubtitle(e.target.value)}
                className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-xl outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {processCards.map((card, idx) => (
              <div key={idx} className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#331638]">Process Card #{idx + 1}</span>
                  {processCards.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setProcessCards(processCards.filter((_, i) => i !== idx))}
                      className="text-gray-400 hover:text-red-500"
                    >
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Number Badge</label>
                    <input
                      type="text"
                      value={card.number}
                      onChange={(e) => {
                        const next = [...processCards];
                        next[idx] = { ...next[idx], number: e.target.value };
                        setProcessCards(next);
                      }}
                      className="w-full px-3 py-2 bg-white text-gray-900 font-bold border border-gray-300 rounded-xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Title</label>
                    <input
                      type="text"
                      value={card.title}
                      onChange={(e) => {
                        const next = [...processCards];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setProcessCards(next);
                      }}
                      className="w-full px-3 py-2 bg-white text-gray-900 font-bold border border-gray-300 rounded-xl outline-none"
                    />
                  </div>
                </div>
                <IconPicker
                  label="Pillar Icon"
                  value={card.icon || "fa-solid fa-shield-halved"}
                  onChange={(val) => {
                    const next = [...processCards];
                    next[idx] = { ...next[idx], icon: val };
                    setProcessCards(next);
                  }}
                />
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Target Link</label>
                  <input
                    type="text"
                    value={card.link}
                    onChange={(e) => {
                      const next = [...processCards];
                      next[idx] = { ...next[idx], link: e.target.value };
                      setProcessCards(next);
                    }}
                    className="w-full px-3 py-2 bg-white text-gray-900 font-mono border border-gray-300 rounded-xl outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: TESTIMONIALS */}
      {activeTab === "testimonials" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6 text-xs">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs">
                  <i className="fa-solid fa-comments"></i>
                </span>
                About Us Testimonials Section
              </h3>
              <p className="text-gray-500 mt-1">
                Manage client review cards, avatars, star icons, and quote icons displayed on /about-us.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setTestimonialItems([
                  ...testimonialItems,
                  {
                    quote: "Outstanding quality and reliable overnight turnaround.",
                    author: "Creative Director",
                    location: "United States",
                    avatar: "/images/about/test2.webp",
                    icon: "fa-solid fa-quote-left",
                  },
                ])
              }
              className="px-3 py-1.5 bg-[#FAF5FB] text-[#331638] hover:bg-[#EBD8F0] font-bold rounded-lg flex items-center gap-1.5"
            >
              <i className="fa-solid fa-plus"></i> Add Testimonial
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-gray-800 mb-1">Heading Prefix</label>
              <input
                type="text"
                value={testimonialsHeading}
                onChange={(e) => setTestimonialsHeading(e.target.value)}
                className="w-full px-3 py-2 bg-white text-gray-900 font-bold border border-gray-300 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-800 mb-1">Highlighted Heading Text</label>
              <input
                type="text"
                value={testimonialsHighlight}
                onChange={(e) => setTestimonialsHighlight(e.target.value)}
                className="w-full px-3 py-2 bg-white text-gray-900 font-bold border border-gray-300 rounded-xl outline-none"
              />
            </div>
            <IconPicker
              label="Star Rating Icon"
              value={testimonialsStarIcon}
              onChange={setTestimonialsStarIcon}
              defaultIcon="fa-solid fa-star"
            />
            <div>
              <label className="block font-bold text-gray-800 mb-1">Button Text</label>
              <input
                type="text"
                value={testimonialsCtaText}
                onChange={(e) => setTestimonialsCtaText(e.target.value)}
                className="w-full px-3 py-2 bg-white text-gray-900 font-semibold border border-gray-300 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-800 mb-1">Button Link</label>
              <input
                type="text"
                value={testimonialsCtaLink}
                onChange={(e) => setTestimonialsCtaLink(e.target.value)}
                className="w-full px-3 py-2 bg-white text-gray-900 font-mono border border-gray-300 rounded-xl outline-none"
              />
            </div>
          </div>

          <div className="space-y-4">
            {testimonialItems.map((item, idx) => (
              <div key={idx} className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#331638]">Testimonial #{idx + 1}</span>
                  {testimonialItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setTestimonialItems(testimonialItems.filter((_, i) => i !== idx))}
                      className="text-gray-400 hover:text-red-500"
                    >
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={item.quote}
                  onChange={(e) => {
                    const next = [...testimonialItems];
                    next[idx] = { ...next[idx], quote: e.target.value };
                    setTestimonialItems(next);
                  }}
                  className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-xl outline-none"
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Author / Role</label>
                    <input
                      type="text"
                      value={item.author}
                      onChange={(e) => {
                        const next = [...testimonialItems];
                        next[idx] = { ...next[idx], author: e.target.value };
                        setTestimonialItems(next);
                      }}
                      className="w-full px-3 py-2 bg-white text-gray-900 font-bold border border-gray-300 rounded-xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Location</label>
                    <input
                      type="text"
                      value={item.location}
                      onChange={(e) => {
                        const next = [...testimonialItems];
                        next[idx] = { ...next[idx], location: e.target.value };
                        setTestimonialItems(next);
                      }}
                      className="w-full px-3 py-2 bg-white text-gray-900 font-semibold border border-gray-300 rounded-xl outline-none"
                    />
                  </div>
                  <IconPicker
                    label="Quote Icon"
                    value={item.icon || "fa-solid fa-quote-left"}
                    onChange={(val) => {
                      const next = [...testimonialItems];
                      next[idx] = { ...next[idx], icon: val };
                      setTestimonialItems(next);
                    }}
                  />
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={item.avatar}
                    onChange={(e) => {
                      const next = [...testimonialItems];
                      next[idx] = { ...next[idx], avatar: e.target.value };
                      setTestimonialItems(next);
                    }}
                    className="flex-1 px-3 py-2 bg-white text-gray-900 font-mono border border-gray-300 rounded-xl outline-none"
                    placeholder="/images/about/test2.webp"
                  />
                  <ImageUploadButton
                    folder="about"
                    label="Upload Avatar"
                    currentValue={item.avatar}
                    onUploadSuccess={(url) => {
                      const next = [...testimonialItems];
                      next[idx] = { ...next[idx], avatar: url };
                      setTestimonialItems(next);
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 8: OUTSOURCE CTA */}
      {activeTab === "cta" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6 text-xs">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs">
                <i className="fa-solid fa-bullhorn"></i>
              </span>
              Outsource CTA Banner
            </h3>
            <p className="text-gray-500 mt-1">
              Call-to-action banner displayed near the bottom encouraging visitors to partner with you.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-gray-800 mb-1.5">CTA Badge Text</label>
              <input
                type="text"
                value={ctaBadge}
                onChange={(e) => setCtaBadge(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-semibold border border-gray-300 rounded-xl outline-none"
              />
            </div>
            <IconPicker
              label="CTA Badge Icon"
              value={ctaBadgeIcon}
              onChange={setCtaBadgeIcon}
              defaultIcon="fa-solid fa-earth-americas"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-800 mb-1.5">
              Call to Action Heading
            </label>
            <input
              type="text"
              value={ctaTitle}
              onChange={(e) => setCtaTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-bold text-sm border border-gray-300 rounded-xl focus:border-[#331638] outline-none shadow-sm"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-800 mb-1.5">
              Description Message
            </label>
            <textarea
              rows={3}
              value={ctaDescription}
              onChange={(e) => setCtaDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-gray-900 font-normal border border-gray-300 rounded-xl focus:border-[#331638] outline-none leading-relaxed shadow-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block font-bold text-gray-800 mb-1.5">Primary Button</label>
              <input
                type="text"
                value={ctaBtnText}
                onChange={(e) => setCtaBtnText(e.target.value)}
                className="w-full px-3 py-2 bg-white text-gray-900 font-semibold border border-gray-300 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-800 mb-1.5">Primary Link</label>
              <input
                type="text"
                value={ctaBtnLink}
                onChange={(e) => setCtaBtnLink(e.target.value)}
                className="w-full px-3 py-2 bg-white text-gray-900 font-mono border border-gray-300 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-800 mb-1.5">Secondary Button</label>
              <input
                type="text"
                value={ctaSecondaryText}
                onChange={(e) => setCtaSecondaryText(e.target.value)}
                className="w-full px-3 py-2 bg-white text-gray-900 font-semibold border border-gray-300 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-800 mb-1.5">Secondary Link</label>
              <input
                type="text"
                value={ctaSecondaryLink}
                onChange={(e) => setCtaSecondaryLink(e.target.value)}
                className="w-full px-3 py-2 bg-white text-gray-900 font-mono border border-gray-300 rounded-xl outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Bottom Save Bar */}
      <div className="p-4 sm:p-5 bg-white border border-gray-200 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-gray-600">
          <i className="fa-solid fa-circle-info text-[#331638]"></i>
          <span>
            Changes saved here update immediately on /about-us in PostgreSQL.
          </span>
        </div>
        <button
          type="button"
          onClick={() => handleSave()}
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#331638] to-[#6B3278] hover:from-[#331638] hover:to-[#6B3278] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
          <span>{saving ? "Saving Changes..." : "Save About Us Page"}</span>
        </button>
      </div>
    </div>
  );
};
