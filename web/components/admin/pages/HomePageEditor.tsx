"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { PageContent } from "@/types/content";
import { ImageUploadButton } from "@/components/admin/ImageUploadButton";
import { IconPicker } from "@/components/admin/IconPicker";
import { BrandLoader } from "@/components/ui/BrandLoader";
import { getGalleryTabs, getServices } from "@/lib/api/content";
import { COMPANY_FACTS } from "@/constants/companyFacts";
import type { Viewer360BlockConfig } from "@/components/smartphoto/Panorama360Section";
import { Panorama360Viewer } from "@/components/smartphoto/Panorama360Viewer";
import {
  buildItemsFromBackend,
  type FeaturedPortfolioItem,
} from "@/components/smartphoto/HomePortfolioShowcase";
import type { GalleryTab } from "@/types/content";
import {
  DEFAULT_HERO_MARQUEE_ITEMS,
  DEFAULT_HOME_SECTION_LAYOUT,
  normalizeHomeSectionLayout,
  type HeroMarqueeItem,
  type HomeSectionKey,
  type HomeSectionLayoutItem,
} from "@/lib/homeLayout";

function moveArrayItem<T>(items: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  const temp = next[index];
  next[index] = next[target];
  next[target] = temp;
  return next;
}

function removeArrayItem<T>(items: T[], index: number): T[] {
  return items.filter((_, i) => i !== index);
}

const SECTION_KEY_TO_TAB: Record<HomeSectionKey, string> = {
  hero: "hero",
  hero_blend: "layout",
  about_intro: "about",
  get_started_cta: "cta",
  services_showcase: "services_showcase",
  portfolio_showcase: "portfolio_showcase",
  home_testimonials: "home_testimonials",
  case_studies: "case_studies",
  faqs: "faqs",
  enquiry_form: "enquiry_form",
};

interface ArrayItemActionsProps {
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  removeTitle?: string;
}

const ArrayItemActions: React.FC<ArrayItemActionsProps> = ({
  index,
  total,
  onMoveUp,
  onMoveDown,
  onRemove,
  removeTitle = "Remove item",
}) => (
  <div className="flex items-center gap-1.5 shrink-0">
    {index > 0 && (
      <button
        type="button"
        onClick={onMoveUp}
        className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all"
        title="Move Up"
      >
        <i className="fa-solid fa-arrow-up"></i>
      </button>
    )}
    {index < total - 1 && (
      <button
        type="button"
        onClick={onMoveDown}
        className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all"
        title="Move Down"
      >
        <i className="fa-solid fa-arrow-down"></i>
      </button>
    )}
    <button
      type="button"
      onClick={onRemove}
      className="w-7 h-7 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 flex items-center justify-center text-xs shadow-xs transition-all"
      title={removeTitle}
    >
      <i className="fa-solid fa-trash-can"></i>
    </button>
  </div>
);

interface HeroTextLineEditorProps {
  label: string;
  iconClass: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder: string;
  rows?: number;
  boldText?: boolean;
  allowSentenceBreak?: boolean;
}

/**
 * Interactive line-break editor exclusively for Home Page Hero slide titles and descriptions.
 * Allows pressing Enter directly or clicking between any two words to move text onto a new line.
 */
const HeroTextLineEditor: React.FC<HeroTextLineEditorProps> = ({
  label,
  iconClass,
  value,
  onChange,
  placeholder,
  rows = 2,
  boldText = false,
  allowSentenceBreak = false,
}) => {
  const [showWordBreaks, setShowWordBreaks] = useState(() => (value || "").includes("\n"));
  const lines = (value || "").split(/\r?\n/);

  const splitLineAfterWord = (lineIdx: number, wordIdx: number) => {
    const words = (lines[lineIdx] || "").trim().split(/\s+/).filter(Boolean);
    if (wordIdx >= words.length - 1) return;
    const firstPart = words.slice(0, wordIdx + 1).join(" ");
    const secondPart = words.slice(wordIdx + 1).join(" ");
    const nextLines = [
      ...lines.slice(0, lineIdx),
      firstPart,
      secondPart,
      ...lines.slice(lineIdx + 1),
    ];
    onChange(nextLines.join("\n"));
  };

  const mergeWithPreviousLine = (lineIdx: number) => {
    if (lineIdx <= 0) return;
    const merged = [lines[lineIdx - 1].trim(), lines[lineIdx].trim()].filter(Boolean).join(" ");
    const nextLines = [
      ...lines.slice(0, lineIdx - 1),
      merged,
      ...lines.slice(lineIdx + 1),
    ];
    onChange(nextLines.join("\n"));
  };

  const lineCount = lines.filter((l) => l.trim().length > 0).length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="font-bold text-slate-800 flex items-center gap-1.5">
          <i className={`${iconClass} text-[#331638]`}></i>
          <span>{label}</span>
          {lineCount > 1 && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F3E8F6] text-[#331638]">
              {lineCount} lines locked
            </span>
          )}
        </label>
        <div className="flex items-center gap-1.5 flex-wrap">
          {allowSentenceBreak && (
            <button
              type="button"
              onClick={() => {
                const flattened = (value || "").replace(/\s*\r?\n\s*/g, " ").trim();
                const splitSentences = flattened.replace(/([.!?])\s+(?=[A-Z0-9])/g, "$1\n");
                onChange(splitSentences);
                setShowWordBreaks(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#331638] text-[11px] font-bold text-slate-700 hover:text-[#331638] transition-all"
              title="Break automatically onto a new line after each sentence"
            >
              Auto Break Sentences
            </button>
          )}
          {lineCount > 1 && (
            <button
              type="button"
              onClick={() => {
                onChange((value || "").replace(/\s*\r?\n\s*/g, " ").trim());
              }}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-[11px] font-bold text-slate-600 hover:text-amber-700 transition-all"
              title="Remove manual line breaks"
            >
              Single Line
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowWordBreaks((prev) => !prev)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-all ${
              showWordBreaks
                ? "bg-[#331638] text-white border-[#331638]"
                : "bg-[#FAF5FB] text-[#331638] border-[#E2D6E7] hover:bg-[#EBD8F0]"
            }`}
          >
            <i className="fa-solid fa-bars-staggered text-[10px]"></i>
            <span>{showWordBreaks ? "Hide Line Splitter" : "Choose Line Break Words"}</span>
          </button>
        </div>
      </div>

      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none leading-relaxed transition-all ${
          boldText ? "font-bold text-sm" : "font-medium"
        }`}
        placeholder={placeholder}
      />

      {showWordBreaks && (value || "").trim().length > 0 && (
        <div className="p-3 rounded-xl bg-white border border-[#E2D6E7] space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              Click <strong className="text-[#331638]">↵</strong> right after any word to start a new line there (or press <kbd className="px-1.5 py-0.5 bg-slate-100 rounded border border-slate-200 font-mono text-[10px]">Enter</kbd> in the box above).
            </span>
          </div>
          <div className="space-y-2">
            {lines.map((lineText, lIdx) => {
              const words = lineText.trim().split(/\s+/).filter(Boolean);
              if (words.length === 0) return null;
              return (
                <div
                  key={lIdx}
                  className="p-2 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#331638]">
                      Line {lIdx + 1}
                    </span>
                    {lIdx > 0 && (
                      <button
                        type="button"
                        onClick={() => mergeWithPreviousLine(lIdx)}
                        className="text-[10px] font-bold text-slate-600 hover:text-[#331638] px-2 py-0.5 rounded bg-white border border-slate-200"
                      >
                        ↑ Merge with Line {lIdx}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-y-1.5 gap-x-1">
                    {words.map((word, wIdx) => (
                      <React.Fragment key={`${lIdx}-${wIdx}`}>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-800">
                          {word}
                        </span>
                        {wIdx < words.length - 1 && (
                          <button
                            type="button"
                            onClick={() => splitLineAfterWord(lIdx, wIdx)}
                            title={`Break to next line after "${word}"`}
                            className="px-1.5 py-0.5 rounded bg-[#F3E8F6]/70 hover:bg-[#331638] text-[#331638] hover:text-white text-[10px] font-black transition-colors"
                          >
                            ↵
                          </button>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

interface HomePageEditorProps {
  page?: PageContent;
  onSave: (updatedPage: PageContent) => Promise<void>;
  showToast: (message: string, type?: "success" | "error") => void;
}

export const HomePageEditor: React.FC<HomePageEditorProps> = ({
  page,
  onSave,
  showToast,
}) => {
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState<
    "layout" | "hero" | "counters" | "about" | "cta" | "services_showcase" | "portfolio_showcase" | "home_testimonials" | "case_studies" | "faqs" | "enquiry_form" | "viewer_360"
  >("hero");

  // Local state initialized with fallback defaults matching the live site
  const [pageTitle, setPageTitle] = useState(
    page?.title || "Outsource Photo Editing Services Company | One Nine"
  );
  const [metaDescription, setMetaDescription] = useState(
    page?.metaDescription ||
      "One Nine is a premier photo editing outsourcing company providing clipping path, portrait retouching, real estate photo editing, and 360 panorama services with 12-24 hr turnaround."
  );

  // Hero Slides
  const defaultSlides = [
    {
      id: 1,
      image: "/images/homepage/banner-1.webp",
      category: "Image Editing",
      title: "Professional Image Editing Services",
      description:
        "One Nine is a trusted outsource image editing service with 50+ dedicated Adobe-certified artists, serving clients globally. Fast 12–24 hour delivery and 99.5% first-pass QA accuracy make it a top choice for professional photographers.",
      link: "/photoshop-services/",
      alt: "Image Editing",
    },
    {
      id: 2,
      image: "/images/homepage/banner-2.webp",
      category: "Photo Editing",
      title: "Portrait Photo Editing Services",
      description:
        "Scalable and professional portrait photo editing services that ensure brand consistency across executive and employee profiles.",
      link: "/portrait/",
      alt: "Photo Editing",
    },
    {
      id: 3,
      image: "/images/homepage/banner-3.webp",
      category: "Ecommerce Photo Editing",
      title: "Ecommerce Photo Editing Services",
      description:
        "One Nine provides fast, cost-effective E-Commerce Photo Editing Services, specializing in product photo retouching for key markets including the UK, US, and Australia.",
      link: "/image-manipulation/ecommerce-image-editing",
      alt: "Ecommerce Photo Editing",
    },
    {
      id: 4,
      image: "/images/homepage/banner-4.webp",
      category: "Real Estate",
      title: "Sky Replacement Editing Services",
      description:
        "Elevate your visual storytelling by transforming your images into captivating masterpieces.",
      link: "/real-estate/sky-replacement",
      alt: "Real Estate",
    },
    {
      id: 5,
      image: "/images/homepage/banner-5.webp",
      category: "Wedding Editing",
      title: "Wedding Photo Editing Services",
      description: "Impress your clients by quick turnaround time and creativity.",
      link: "/portrait/wedding-photo-editing",
      alt: "Wedding Editing",
    },
  ];

  const [slides, setSlides] = useState<any[]>(
    (page?.hero as any)?.slides || defaultSlides
  );
  const [heroPrimaryCtaText, setHeroPrimaryCtaText] = useState(
    (page?.hero as any)?.primaryCtaText || COMPANY_FACTS.samplePolicy.ctaLabel
  );
  const [heroPrimaryCtaLink, setHeroPrimaryCtaLink] = useState(
    (page?.hero as any)?.primaryCtaLink || "/contact-us"
  );
  const [heroPrimaryCtaIcon, setHeroPrimaryCtaIcon] = useState(
    (page?.hero as any)?.primaryCtaIcon || "fa-solid fa-arrow-right"
  );
  const [heroSecondaryCtaText, setHeroSecondaryCtaText] = useState(
    (page?.hero as any)?.secondaryCtaText || "Explore Services"
  );
  const [heroTransitionEffect, setHeroTransitionEffect] = useState<string>(
    (page?.hero as any)?.transitionEffect || "creative"
  );
  const [heroTrustBadges, setHeroTrustBadges] = useState<any[]>(
    (page?.hero as any)?.trustBadges || [
      { icon: "fa-solid fa-bolt", text: COMPANY_FACTS.turnaround.rushBadge },
      { icon: "fa-solid fa-shield-halved", text: "Bilateral NDA" },
      { icon: "fa-solid fa-users", text: COMPANY_FACTS.metrics.teamLabel },
    ]
  );

  // Counters
  const defaultCounters = [
    {
      count: COMPANY_FACTS.metrics.experienceYears,
      label: "Years of Studio Craft",
      icon: "/images/homepage/icon-experience.webp",
      alt: "Years of Studio Craft",
      iconClass: "",
    },
    {
      count: COMPANY_FACTS.metrics.teamSize,
      label: "Adobe Certified Artists",
      icon: "/images/homepage/icon-award.webp",
      alt: "Adobe Certified Artists",
      iconClass: "award1",
    },
    {
      count: COMPANY_FACTS.metrics.imageVolume,
      label: COMPANY_FACTS.metrics.imageVolumeLabel,
      icon: "/images/homepage/icon-projects.webp",
      alt: "Frames Delivered",
      iconClass: "",
    },
    {
      count: COMPANY_FACTS.metrics.qaAccuracy,
      label: "First-Pass QA Accuracy",
      icon: "/images/homepage/icon-clients.webp",
      alt: "First-Pass QA Accuracy",
      iconClass: "",
    },
  ];

  const countersSection = page?.sections?.find((s: any) => s.type === "counters");
  const [counters, setCounters] = useState<any[]>(
    countersSection?.items || defaultCounters
  );

  // About Section
  const aboutSection = page?.sections?.find((s: any) => s.type === "about_intro");
  const [aboutBadge, setAboutBadge] = useState(aboutSection?.badge || "Who We Are");
  const [aboutBadgeIcon, setAboutBadgeIcon] = useState(aboutSection?.badgeIcon || "");
  const [aboutHeading, setAboutHeading] = useState(
    aboutSection?.heading || "About One Nine Image Editing Specialists"
  );
  const [aboutPara1, setAboutPara1] = useState(
    aboutSection?.para1 ||
      "One Nine is a global team of skilled photo editing specialists with a commitment to providing quality, excellence, and satisfaction. Comprised of experienced artists, One Nine dedicates collective knowledge and capabilities towards transforming photos and images while exceeding client expectations."
  );
  const [aboutPara2, setAboutPara2] = useState(
    aboutSection?.para2 ||
      "We observed busy professional photographers and creative studios juggling between projects, and we started offering a dedicated hand to take care of their image post-processing activities."
  );
  const [aboutPillars, setAboutPillars] = useState<any[]>(
    aboutSection?.pillars || [
      { icon: "fa-solid fa-bolt", title: "12â€“24h Overnight Delivery", desc: "Shoot by day, have high-resolution retouched files ready on your desk the next morning." },
      { icon: "fa-solid fa-award", title: COMPANY_FACTS.metrics.certifiedArtistsTitle, desc: "Specialized teams for clipping, high-end skin retouching, jewelry, and architecture." },
      { icon: "fa-solid fa-shield-halved", title: "Bilateral NDA & SFTP", desc: "Bank-grade data security with biometrically restricted terminals and zero data leakage." },
      { icon: "fa-solid fa-sliders", title: "Custom Style Calibration", desc: "We adapt directly to your presets, color profiles, layer conventions, and delivery formats." },
    ]
  );
  const [aboutAssuranceStats, setAboutAssuranceStats] = useState<any[]>(
    aboutSection?.assuranceStats || [
      { value: COMPANY_FACTS.metrics.qaAccuracy, label: COMPANY_FACTS.metrics.qaLabel },
      { value: "24/7", label: "Global Shifts" },
      { value: COMPANY_FACTS.samplePolicy.badgeValue, label: COMPANY_FACTS.samplePolicy.badgeLabel },
    ]
  );
  const [aboutPrimaryCtaText, setAboutPrimaryCtaText] = useState(aboutSection?.primaryCtaText || "Learn More About Us");
  const [aboutPrimaryCtaLink, setAboutPrimaryCtaLink] = useState(aboutSection?.primaryCtaLink || "/about-us");
  const [aboutSecondaryCtaText, setAboutSecondaryCtaText] = useState(aboutSection?.secondaryCtaText || "Request Sample Batch");
  const [aboutSecondaryCtaLink, setAboutSecondaryCtaLink] = useState(aboutSection?.secondaryCtaLink || "/contact-us");

  // CTA Section
  const ctaSection = page?.sections?.find((s: any) => s.type === "get_started_cta");
  const [ctaBadge, setCtaBadge] = useState(ctaSection?.badge || "Zero Risk Free Trial");
  const [ctaTitle, setCtaTitle] = useState(ctaSection?.title || "Get Start Now!");
  const [ctaSubtitle, setCtaSubtitle] = useState(
    ctaSection?.subtitle ||
      "Send us 5 sample images to calibrate styles and test our turnaround without any upfront commitment."
  );
  const [ctaEmail, setCtaEmail] = useState(
    ctaSection?.email || COMPANY_FACTS.contact.email
  );
  const [ctaPhone, setCtaPhone] = useState(ctaSection?.phone || COMPANY_FACTS.contact.phone);
  const [ctaLink, setCtaLink] = useState(
    ctaSection?.contactLink || "/contact-us"
  );
  const [ctaButtonText, setCtaButtonText] = useState(ctaSection?.buttonText || "Get Started");
  const [ctaButtonIcon, setCtaButtonIcon] = useState(ctaSection?.buttonIcon || "fa-solid fa-arrow-right");
  const [ctaEmailIcon, setCtaEmailIcon] = useState(ctaSection?.emailIcon || "fa-regular fa-copy");
  const [ctaPhoneIcon, setCtaPhoneIcon] = useState(ctaSection?.phoneIcon || "fa-solid fa-phone");
  const [ctaChatIcon, setCtaChatIcon] = useState(ctaSection?.chatIcon || "fa-regular fa-comment-dots");

  // FAQ Section
  const faqSection = page?.sections?.find((s: any) => s.type === "faqs");
  const defaultFaqs = [
    {
      question: "Which image editing providers offer free trials or sample edits?",
      answer:
        "Reputable providers offer free sample edits to demonstrate quality, consistency, and turnaround before onboarding high-volume or long-term image editing projects.",
    },
    {
      question: "Do you offer bulk photo editing discounts for high-volume orders?",
      answer:
        "Yes. Bulk pricing is available based on volume, complexity, and turnaround, helping ecommerce teams reduce per-image costs at scale.",
    },
    {
      question:
        "Can you edit product photos to meet Amazon, Shopify, eBay, Etsy, Walmart & Marketplace requirements for sellers?",
      answer:
        "Yes. We align images with platform guidelines, including background, size, resolution, and formatting, to ensure compliance across major ecommerce marketplaces.",
    },
    {
      question:
        "Can your image editing service handle 500+ product photos per week for a U.S.-based ecommerce store?",
      answer:
        "Yes. Our teams handle high-volume workflows with consistent quality, meeting weekly delivery targets through scalable production and dedicated resource allocation.",
    },
    {
      question:
        "What file formats do you accept and return â€” can you work with RAW, TIFF, PSD, and JPEG files?",
      answer:
        "We accept RAW, TIFF, PSD, and JPEG formats and deliver outputs in required formats, optimized for web, print, or marketplace-specific needs.",
    },
  ];

  const [faqBadge, setFaqBadge] = useState(faqSection?.badge || "Got Questions?");
  const [faqHeading, setFaqHeading] = useState(
    faqSection?.heading || "Frequently Asked Questions"
  );
  const [faqSubtitle, setFaqSubtitle] = useState(
    faqSection?.subtitle ||
      "Everything you need to know about our outsourcing turnaround, quality guarantees, and sample workflows."
  );
  const [faqs, setFaqs] = useState<any[]>(faqSection?.items || defaultFaqs);

  // Services Showcase Cards
  const defaultServicesCards = [
    {
      id: "real-estate",
      title: "Real Estate Image Editing",
      link: "/real-estate",
      image: "/Portfolio/Real Estate/HDR Blending/07-Front Facade_1.jpg",
      alt: "Real Estate Image Editing Services",
      tagline: "High-impact MLS HDR bracket blending, twilight & virtual staging",
      iconClass: "fa-solid fa-house-chimney",
      subServices: [
        "Image Enhancement",
        "HDR Blending",
        "Aerial Editing",
        "360 Panorama & Tours",
        "Day to Dusk Conversion",
        "Floor Plans (2D, 3D, Site Plan)",
      ],
    },
    {
      id: "image-clipping",
      title: "Image Clipping Services",
      link: "/image-clipping",
      image: "/Portfolio/CLipping/1_2.jpg",
      alt: "Image Clipping Services",
      tagline: "Handcrafted Photoshop pen tool clipping paths & background removal",
      iconClass: "fa-solid fa-scissors",
      subServices: [
        "Background Removal Services",
        "Handcrafted Vector Paths",
        "Hair Masking & Alpha Channel",
        "Pure White #FFFFFF Amazon Backgrounds",
      ],
    },
    {
      id: "portrait",
      title: "Portrait Editing Services",
      link: "/portrait",
      image: "/Portfolio/Portrait Editing/1a.jpg",
      alt: "Portrait Editing Services",
      tagline: "Magazine-grade skin retouching that preserves authentic pore texture",
      iconClass: "fa-solid fa-user-check",
      subServices: [
        "Skin Retouching & Frequency Separation",
        "High-End Beauty Retouching",
        "Corporate Headshot Grooming",
        "Blemish, Teeth & Eye Sparkle",
      ],
    },
    {
      id: "wedding",
      title: "Wedding Photo Post Processing",
      link: "/wedding-photo-post-processing",
      image: "/Portfolio/Portrait Editing/DSC_5619_1.jpg",
      alt: "Wedding Photo Post Processing",
      tagline: "High-volume RAW culling, custom Lightroom presets & hero retouching",
      iconClass: "fa-solid fa-camera-retro",
      subServices: [
        "High-Volume RAW Culling",
        "Custom Lightroom Preset Calibration",
        "Ceremony & Reception Tone Balance",
        "Hero Bride & Groom Retouching",
      ],
    },
  ];

  const servicesSection = page?.sections?.find((s: any) => s.type === "services_showcase");
  const [servicesHeadingLine1, setServicesHeadingLine1] = useState(
    servicesSection?.headingLine1 || "Our Professional"
  );
  const [servicesHeadingLine2, setServicesHeadingLine2] = useState(
    servicesSection?.headingLine2 || "Image Editing Services"
  );
  const [servicesCards, setServicesCards] = useState<any[]>(
    servicesSection?.items || defaultServicesCards
  );
  const [syncingServices, setSyncingServices] = useState(false);

  const handleSyncFromServices = async () => {
    setSyncingServices(true);
    try {
      const liveServices = (await getServices()).filter((s) => s.isActive !== false);
      if (!liveServices || liveServices.length === 0) {
        showToast("No services found in Services Pages to sync.", "error");
        return;
      }

      const defaultImgs = [
        "/Portfolio/Real Estate/HDR Blending/07-Front Facade_1.jpg",
        "/Portfolio/CLipping/1_2.jpg",
        "/Portfolio/Portrait Editing/1a.jpg",
        "/Portfolio/Portrait Editing/DSC_5619_1.jpg",
        "/images/homepage/ecommerce-image-editing.webp",
        "/images/sample-images/Jewelery/001-after.webp",
      ];

      const mappedCards = liveServices.map((s, idx) => {
        let img = s.heroImage || s.afterSrc || s.beforeSrc;
        if (!img || img.includes("placeholder") || img.includes("banner-bg")) {
          img = defaultImgs[idx % defaultImgs.length];
        }

        const targetLink =
          s.id === "wedding" || s.slug === "wedding-photo-post-processing"
            ? "/wedding-photo-post-processing"
            : s.slug?.startsWith("/")
            ? s.slug
            : `/${s.slug || s.id}`;

        const subs = Array.isArray(s.subServices)
          ? s.subServices
              .map((sub: any) => (typeof sub === "string" ? sub : sub.name || sub.title))
              .filter(Boolean)
          : [];

        return {
          id: s.id || `service-${idx}`,
          title: s.name,
          link: targetLink,
          image: img,
          alt: s.name,
          tagline: s.tagline || s.shortDesc || "",
          iconClass: s.iconClass || "fa-solid fa-wand-magic-sparkles",
          subServices:
            subs.length > 0
              ? subs
              : ["Professional Photo Editing", "12-24h Delivery", "Dedicated Artists"],
        };
      });

      setServicesCards(mappedCards);
      showToast(`Successfully synced ${mappedCards.length} services from Services Pages!`, "success");
    } catch {
      showToast("Failed to fetch services for sync.", "error");
    } finally {
      setSyncingServices(false);
    }
  };

  // Home Testimonials
  const defaultHomeReviews = [
    {
      id: 1,
      quote:
        "Sending 400+ bracketed property shoots a night used to bottleneck our entire MLS calendar. One Nine blends clean window pulls, natural skies, and true-to-life interiors before our agents wake up.",
      authorRole: "Director of Property Media",
      authorCompany: "Harborline Architectural Visuals, USA",
      avatar: "/images/homepage/client-avatar-1.jpg",
      boxStyle: "dark",
    },
    {
      id: 2,
      quote:
        "Every ghost mannequin curve, jewelry highlight, and color match arrives catalog-ready. Across 8,000 seasonal SKUs, our internal QA team barely had to flag a single revision.",
      authorRole: "Head of Studio Production",
      authorCompany: "Kensington Apparel Group, UK",
      avatar: "/images/homepage/client-avatar-2.jpg",
      boxStyle: "white",
    },
    {
      id: 3,
      quote:
        "Their colorists matched our custom Lightroom profiles down to skin-tone warmth and shadow roll-off. Getting 1,500 culled and graded wedding frames back in 24 hours gave us our weekends back.",
      authorRole: "Principal Photographer",
      authorCompany: "Lumina Event Collective, Canada",
      avatar: "/images/homepage/client-avatar-3.jpg",
      boxStyle: "dark",
    },
  ];

  const testimonialsSection = page?.sections?.find((s: any) => s.type === "home_testimonials");
  const [testimonialsBadge, setTestimonialsBadge] = useState(
    testimonialsSection?.badge || "Client Endorsements"
  );
  const [testimonialsHeadingLine1, setTestimonialsHeadingLine1] = useState(
    testimonialsSection?.headingLine1 || "Listen to What Our"
  );
  const [testimonialsHeadingLine2, setTestimonialsHeadingLine2] = useState(
    testimonialsSection?.headingLine2 || "Clients Have to Say About Us"
  );
  const [testimonialsCtaText, setTestimonialsCtaText] = useState(
    testimonialsSection?.ctaText || "Start 5 Free Edits"
  );
  const [testimonialsCtaLink, setTestimonialsCtaLink] = useState(
    testimonialsSection?.ctaLink || "/contact-us"
  );
  const [testimonialsCtaIcon, setTestimonialsCtaIcon] = useState(
    testimonialsSection?.ctaIcon || "fa-solid fa-arrow-right"
  );
  const [testimonialsVerifiedLabel, setTestimonialsVerifiedLabel] = useState(
    testimonialsSection?.verifiedLabel || "Verified Studio"
  );
  const [testimonialsVerifiedIcon, setTestimonialsVerifiedIcon] = useState(
    testimonialsSection?.verifiedIcon || "fa-solid fa-circle-check"
  );
  const [testimonialsStarIcon, setTestimonialsStarIcon] = useState(
    testimonialsSection?.starIcon || "fa-solid fa-star"
  );
  const [homeReviews, setHomeReviews] = useState<any[]>(
    testimonialsSection?.items || defaultHomeReviews
  );

  // Success Stories / Case Studies
  const defaultCaseStudies = [
    {
      id: 1,
      img: "/images/homepage/case-study-1.webp",
      alt: "15K Edited Images Delivered to French Studio as Part of Continuous Engagement Project",
      title:
        "15K Edited Images Delivered to French Studio as Part of Continuous Engagement Project",
      desc: "Established in 2016 and based in Paris, France, the client is a visual content provider for over 500 different brands and businesses boasting more than 500,000 completed photoshoots.",
      link: "/case-study-image-enhancement",
    },
    {
      id: 2,
      img: "/images/homepage/case-study-2.webp",
      alt: "Aerial Videography Company in the UK Outsources Drone Imaging Stitching to One Nine",
      title:
        "Aerial Videography Company in the UK Outsources Drone Imaging Stitching to One Nine",
      desc: "The client is a London, UK based specialist in aerial and ground filming and photography. The company has been in the business for over two decades and",
      link: "/panorama360/drone-image",
    },
    {
      id: 3,
      img: "/images/homepage/case-study-3.webp",
      alt: "Image Clipping for a Leading US-Based Tech Firm To Enhance Their Product Catalog",
      title:
        "Image Clipping for a Leading US-Based Tech Firm To Enhance Their Product Catalog",
      desc: "The client is a US-based ITAR-registered technology company that is focused on developing high-performance components used in both commercial and military-grade systems.",
      link: "/image-clipping/case-study-image-clipping-tech-firm",
    },
  ];

  const caseStudiesSection = page?.sections?.find((s: any) => s.type === "case_studies" || s.type === "success_stories");
  const [caseStudiesBadge, setCaseStudiesBadge] = useState(
    caseStudiesSection?.badge || "Proven Client Outcomes"
  );
  const [caseStudiesHeading, setCaseStudiesHeading] = useState(
    caseStudiesSection?.heading || "Photo Editing Success Story"
  );
  const [caseStudiesCtaText, setCaseStudiesCtaText] = useState(
    caseStudiesSection?.ctaText || "Explore Sample Gallery"
  );
  const [caseStudiesCtaLink, setCaseStudiesCtaLink] = useState(
    caseStudiesSection?.ctaLink || "/sample-images"
  );
  const [caseStudiesCtaIcon, setCaseStudiesCtaIcon] = useState(
    caseStudiesSection?.ctaIcon || "fa-solid fa-arrow-right"
  );
  const [caseStudies, setCaseStudies] = useState<any[]>(
    caseStudiesSection?.items || defaultCaseStudies
  );

  // Enquiry Form Section
  const enquirySection = page?.sections?.find((s: any) => s.type === "enquiry_form");
  const [enquiryBadge, setEnquiryBadge] = useState(enquirySection?.badge || "Fast Turnaround Guarantee");
  const [enquiryHeading, setEnquiryHeading] = useState(enquirySection?.heading || "Enquiry Now");
  const [enquirySubtitle, setEnquirySubtitle] = useState(
    enquirySection?.subtitle || "Tell us about your image editing requirements."
  );
  const [enquiryButtonText, setEnquiryButtonText] = useState(enquirySection?.buttonText || "Submit Free Trial Request");
  const [enquiryButtonIcon, setEnquiryButtonIcon] = useState(enquirySection?.buttonIcon || "fa-solid fa-arrow-right");
  const [enquiryUploadIcon, setEnquiryUploadIcon] = useState(enquirySection?.uploadIcon || "fa-solid fa-cloud-arrow-up");
  const [enquirySuccessIcon, setEnquirySuccessIcon] = useState(enquirySection?.successIcon || "fa-solid fa-check");
  const [enquirySuccessHeading, setEnquirySuccessHeading] = useState(
    enquirySection?.successHeading || "Thank You!"
  );
  const [enquirySuccessMessage, setEnquirySuccessMessage] = useState(
    enquirySection?.successMessage ||
      "Your enquiry has been received. Our photo editing specialists will get back to you within 12 hours."
  );
  const [enquirySecurityNote, setEnquirySecurityNote] = useState(
    enquirySection?.securityNote ||
      "Under strict bilateral NDA. We never share or publish your images."
  );
  const [enquiryScopeTags, setEnquiryScopeTags] = useState<string[]>(
    enquirySection?.scopeTags || [
      "Real Estate HDR",
      "Clipping Path",
      "Portrait Retouching",
      "Wedding Post-Processing",
      "E-Commerce Catalog",
    ]
  );

  // 360° Viewer Blocks (configurable per section)
  const viewer360Section = page?.sections?.find((s: any) => s.type === "viewer_360");
  const [viewer360Blocks, setViewer360Blocks] = useState<Viewer360BlockConfig[]>(
    Array.isArray(viewer360Section?.items) ? viewer360Section.items : []
  );

  // Portfolio Before & After Showcase ("Inspect Real Before & After Precision")
  const portfolioSection = page?.sections?.find(
    (s: any) => s.type === "portfolio_showcase"
  );
  const [portfolioBadge, setPortfolioBadge] = useState<string>(
    portfolioSection?.badge || "Interactive Before & After Portfolio"
  );
  const [portfolioHeadingLine1, setPortfolioHeadingLine1] = useState<string>(
    portfolioSection?.headingLine1 || "Inspect Real"
  );
  const [portfolioHeadingLine2, setPortfolioHeadingLine2] = useState<string>(
    portfolioSection?.headingLine2 || "Before & After Precision"
  );
  const [portfolioSubtitle, setPortfolioSubtitle] = useState<string>(
    portfolioSection?.subtitle ||
      "Drag any slider across our core post-production specialties—from HDR blending and virtual staging to window masking, perspective correction, and 360° Before & After panoramas."
  );
  const [portfolioItems, setPortfolioItems] = useState<FeaturedPortfolioItem[]>(
    Array.isArray(portfolioSection?.items) ? portfolioSection.items : []
  );
  const [availableGalleryTabs, setAvailableGalleryTabs] = useState<GalleryTab[]>([]);
  const [syncingPortfolio, setSyncingPortfolio] = useState(false);

  // Section Visibility & Ordering Layout + Hero Blend Marquee Ribbon
  const layoutSection = page?.sections?.find((s: any) => s.type === "section_layout");
  const [sectionLayout, setSectionLayout] = useState<HomeSectionLayoutItem[]>(() =>
    normalizeHomeSectionLayout(layoutSection?.items)
  );
  const heroMarqueeSection = page?.sections?.find((s: any) => s.type === "hero_marquee");
  const [marqueeItems, setMarqueeItems] = useState<HeroMarqueeItem[]>(() =>
    Array.isArray(heroMarqueeSection?.items) && heroMarqueeSection.items.length > 0
      ? heroMarqueeSection.items
      : DEFAULT_HERO_MARQUEE_ITEMS
  );
  const [newScopeTag, setNewScopeTag] = useState("");

  const loadPortfolioGalleryOptions = async (replaceItems: boolean) => {
    setSyncingPortfolio(true);
    try {
      const [tabs, svcs] = await Promise.all([getGalleryTabs(), getServices()]);
      setAvailableGalleryTabs(tabs || []);
      if (replaceItems) {
        const built = buildItemsFromBackend(tabs || [], svcs || []);
        if (built.length > 0) {
          setPortfolioItems(built);
          showToast(
            `Loaded ${built.length} items from Portfolio Gallery & Services! Click "Save Home Page" to lock this order.`,
            "success"
          );
        } else {
          showToast("No Portfolio Gallery items found to pull.", "error");
        }
      }
    } catch {
      if (replaceItems) {
        showToast("Failed to load Portfolio Gallery items.", "error");
      }
    } finally {
      setSyncingPortfolio(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    Promise.all([getGalleryTabs(), getServices()])
      .then(([tabs, svcs]) => {
        if (!mounted) return;
        setAvailableGalleryTabs(tabs || []);
        setPortfolioItems((prev) => {
          if (prev.length > 0) return prev;
          return buildItemsFromBackend(tabs || [], svcs || []);
        });
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Sync state when page prop changes
  useEffect(() => {
    if (page) {
      if (page.title) setPageTitle(page.title);
      if (page.metaDescription) setMetaDescription(page.metaDescription);
      if ((page.hero as any)?.slides) setSlides((page.hero as any).slides);
      if ((page.hero as any)?.primaryCtaText) setHeroPrimaryCtaText((page.hero as any).primaryCtaText);
      if ((page.hero as any)?.primaryCtaLink) setHeroPrimaryCtaLink((page.hero as any).primaryCtaLink);
      if ((page.hero as any)?.primaryCtaIcon) setHeroPrimaryCtaIcon((page.hero as any).primaryCtaIcon);
      if ((page.hero as any)?.secondaryCtaText) setHeroSecondaryCtaText((page.hero as any).secondaryCtaText);
      if ((page.hero as any)?.transitionEffect) setHeroTransitionEffect((page.hero as any).transitionEffect);
      if ((page.hero as any)?.trustBadges) setHeroTrustBadges((page.hero as any).trustBadges);
      const cnt = page.sections?.find((s: any) => s.type === "counters");
      if (cnt?.items) setCounters(cnt.items);
      const abt = page.sections?.find((s: any) => s.type === "about_intro");
      if (abt) {
        if (abt.badge) setAboutBadge(abt.badge);
        if (abt.badgeIcon !== undefined) setAboutBadgeIcon(abt.badgeIcon);
        if (abt.heading) setAboutHeading(abt.heading);
        if (abt.para1) setAboutPara1(abt.para1);
        if (abt.para2) setAboutPara2(abt.para2);
        if (abt.pillars) setAboutPillars(abt.pillars);
        if (abt.assuranceStats) setAboutAssuranceStats(abt.assuranceStats);
        if (abt.primaryCtaText) setAboutPrimaryCtaText(abt.primaryCtaText);
        if (abt.primaryCtaLink) setAboutPrimaryCtaLink(abt.primaryCtaLink);
        if (abt.secondaryCtaText) setAboutSecondaryCtaText(abt.secondaryCtaText);
        if (abt.secondaryCtaLink) setAboutSecondaryCtaLink(abt.secondaryCtaLink);
      }
      const cta = page.sections?.find((s: any) => s.type === "get_started_cta");
      if (cta) {
        if (cta.badge) setCtaBadge(cta.badge);
        if (cta.title) setCtaTitle(cta.title);
        if (cta.subtitle) setCtaSubtitle(cta.subtitle);
        if (cta.email) setCtaEmail(cta.email);
        if (cta.phone) setCtaPhone(cta.phone);
        if (cta.contactLink) setCtaLink(cta.contactLink);
        if (cta.buttonText) setCtaButtonText(cta.buttonText);
        if (cta.buttonIcon) setCtaButtonIcon(cta.buttonIcon);
        if (cta.emailIcon) setCtaEmailIcon(cta.emailIcon);
        if (cta.phoneIcon) setCtaPhoneIcon(cta.phoneIcon);
        if (cta.chatIcon) setCtaChatIcon(cta.chatIcon);
      }
      const f = page.sections?.find((s: any) => s.type === "faqs");
      if (f) {
        if (f.badge) setFaqBadge(f.badge);
        if (f.heading) setFaqHeading(f.heading);
        if (f.subtitle) setFaqSubtitle(f.subtitle);
        if (f.items) setFaqs(f.items);
      }
      const srv = page.sections?.find((s: any) => s.type === "services_showcase");
      if (srv) {
        if (srv.headingLine1) setServicesHeadingLine1(srv.headingLine1);
        if (srv.headingLine2) setServicesHeadingLine2(srv.headingLine2);
        if (srv.items) setServicesCards(srv.items);
      }
      const tst = page.sections?.find((s: any) => s.type === "home_testimonials");
      if (tst) {
        if (tst.badge) setTestimonialsBadge(tst.badge);
        if (tst.headingLine1) setTestimonialsHeadingLine1(tst.headingLine1);
        if (tst.headingLine2) setTestimonialsHeadingLine2(tst.headingLine2);
        if (tst.ctaText) setTestimonialsCtaText(tst.ctaText);
        if (tst.ctaLink) setTestimonialsCtaLink(tst.ctaLink);
        if (tst.ctaIcon) setTestimonialsCtaIcon(tst.ctaIcon);
        if (tst.verifiedLabel) setTestimonialsVerifiedLabel(tst.verifiedLabel);
        if (tst.verifiedIcon) setTestimonialsVerifiedIcon(tst.verifiedIcon);
        if (tst.starIcon) setTestimonialsStarIcon(tst.starIcon);
        if (tst.items) setHomeReviews(tst.items);
      }
      const cs = page.sections?.find((s: any) => s.type === "case_studies" || s.type === "success_stories");
      if (cs) {
        if (cs.badge) setCaseStudiesBadge(cs.badge);
        if (cs.heading) setCaseStudiesHeading(cs.heading);
        if (cs.ctaText) setCaseStudiesCtaText(cs.ctaText);
        if (cs.ctaLink) setCaseStudiesCtaLink(cs.ctaLink);
        if (cs.ctaIcon) setCaseStudiesCtaIcon(cs.ctaIcon);
        if (cs.items) setCaseStudies(cs.items);
      }

      const enq = page.sections?.find((s: any) => s.type === "enquiry_form");
      if (enq) {
        if (enq.badge) setEnquiryBadge(enq.badge);
        if (enq.heading) setEnquiryHeading(enq.heading);
        if (enq.subtitle) setEnquirySubtitle(enq.subtitle);
        if (enq.buttonText) setEnquiryButtonText(enq.buttonText);
        if (enq.buttonIcon) setEnquiryButtonIcon(enq.buttonIcon);
        if (enq.uploadIcon) setEnquiryUploadIcon(enq.uploadIcon);
        if (enq.successIcon) setEnquirySuccessIcon(enq.successIcon);
        if (enq.successHeading) setEnquirySuccessHeading(enq.successHeading);
        if (enq.successMessage) setEnquirySuccessMessage(enq.successMessage);
        if (enq.securityNote) setEnquirySecurityNote(enq.securityNote);
        if (enq.scopeTags) setEnquiryScopeTags(enq.scopeTags);
      }

      const v360 = page.sections?.find((s: any) => s.type === "viewer_360");
      if (v360 && Array.isArray(v360.items)) {
        setViewer360Blocks(v360.items);
      }
      const pfs = page.sections?.find((s: any) => s.type === "portfolio_showcase");
      if (pfs) {
        if (pfs.badge) setPortfolioBadge(pfs.badge);
        if (pfs.headingLine1) setPortfolioHeadingLine1(pfs.headingLine1);
        if (pfs.headingLine2) setPortfolioHeadingLine2(pfs.headingLine2);
        if (pfs.subtitle) setPortfolioSubtitle(pfs.subtitle);
        if (Array.isArray(pfs.items) && pfs.items.length > 0) {
          setPortfolioItems(pfs.items);
        }
      }

      const lay = page.sections?.find((s: any) => s.type === "section_layout");
      if (lay?.items) {
        setSectionLayout(normalizeHomeSectionLayout(lay.items));
      }

      const mq = page.sections?.find((s: any) => s.type === "hero_marquee");
      if (Array.isArray(mq?.items) && mq.items.length > 0) {
        setMarqueeItems(mq.items);
      }
    }
  }, [page]);

  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    // Prevent saving non-cloud local paths or blank required images that trigger Strict Cloud Guard
    const isLocalPath = (url?: string) => Boolean(url && url.trim().startsWith("/"));
    const enabledKeys = new Set(sectionLayout.filter((s) => s.enabled).map((s) => s.key));

    if (enabledKeys.has("hero")) {
      const badSlide = slides.find((s) => !s.image?.trim() || isLocalPath(s.image));
      if (badSlide) {
        showToast(
          `Hero slide "${badSlide.title || "Untitled"}" must use a cloud HTTPS image. Upload an image before saving.`,
          "error"
        );
        return;
      }
    }
    if (enabledKeys.has("services_showcase")) {
      const badCard = servicesCards.find((c) => !c.image?.trim() || isLocalPath(c.image));
      if (badCard) {
        showToast(
          `Service card "${badCard.title || "Untitled"}" needs a cloud HTTPS image before saving.`,
          "error"
        );
        return;
      }
    }
    if (enabledKeys.has("portfolio_showcase")) {
      const badPortfolio = portfolioItems.find(
        (p) =>
          !p.beforeSrc?.trim() ||
          !p.afterSrc?.trim() ||
          isLocalPath(p.beforeSrc) ||
          isLocalPath(p.afterSrc)
      );
      if (badPortfolio) {
        showToast(
          `Portfolio item "${badPortfolio.title || "Untitled"}" needs cloud HTTPS Before & After images.`,
          "error"
        );
        return;
      }
    }
    const localMediaRefs = [
      ...counters.map((c) => ({ label: `Counter "${c.label}"`, url: c.icon })),
      ...homeReviews.map((r) => ({ label: `Review "${r.authorRole}"`, url: r.avatar })),
      ...caseStudies.map((cs) => ({ label: `Case study "${cs.title}"`, url: cs.img })),
      ...viewer360Blocks
        .filter((b) => b.enabled !== false)
        .flatMap((b) => [
          { label: `360° Viewer "${b.title}"`, url: b.imageSrc },
          { label: `360° Viewer "${b.title}" before image`, url: b.beforeImageSrc },
        ]),
    ].find((entry) => isLocalPath(entry.url));

    if (localMediaRefs) {
      showToast(
        `${localMediaRefs.label} uses local path "${localMediaRefs.url}". Upload a cloud HTTPS image first.`,
        "error"
      );
      return;
    }

    setSaving(true);
    try {
      const payload: PageContent = {
        slug: "home",
        title: pageTitle,
        metaDescription: metaDescription,
        hero: {
          title: pageTitle,
          slides: slides,
          primaryCtaText: heroPrimaryCtaText,
          primaryCtaLink: heroPrimaryCtaLink,
          primaryCtaIcon: heroPrimaryCtaIcon,
          secondaryCtaText: heroSecondaryCtaText,
          transitionEffect: heroTransitionEffect,
          trustBadges: heroTrustBadges,
        } as any,
        sections: [
          {
            type: "counters",
            title: "Counters & Stats",
            items: counters,
          },
          {
            type: "about_intro",
            badge: aboutBadge,
            badgeIcon: aboutBadgeIcon,
            heading: aboutHeading,
            para1: aboutPara1,
            para2: aboutPara2,
            pillars: aboutPillars,
            assuranceStats: aboutAssuranceStats,
            primaryCtaText: aboutPrimaryCtaText,
            primaryCtaLink: aboutPrimaryCtaLink,
            secondaryCtaText: aboutSecondaryCtaText,
            secondaryCtaLink: aboutSecondaryCtaLink,
          },
          {
            type: "get_started_cta",
            badge: ctaBadge,
            title: ctaTitle,
            subtitle: ctaSubtitle,
            contactLink: ctaLink,
            email: ctaEmail,
            phone: ctaPhone,
            buttonText: ctaButtonText,
            buttonIcon: ctaButtonIcon,
            emailIcon: ctaEmailIcon,
            phoneIcon: ctaPhoneIcon,
            chatIcon: ctaChatIcon,
          },
          {
            type: "services_showcase",
            headingLine1: servicesHeadingLine1,
            headingLine2: servicesHeadingLine2,
            items: servicesCards,
          },
          {
            type: "portfolio_showcase",
            badge: portfolioBadge,
            headingLine1: portfolioHeadingLine1,
            headingLine2: portfolioHeadingLine2,
            subtitle: portfolioSubtitle,
            items: portfolioItems,
          },
          {
            type: "home_testimonials",
            badge: testimonialsBadge,
            headingLine1: testimonialsHeadingLine1,
            headingLine2: testimonialsHeadingLine2,
            ctaText: testimonialsCtaText,
            ctaLink: testimonialsCtaLink,
            ctaIcon: testimonialsCtaIcon,
            verifiedLabel: testimonialsVerifiedLabel,
            verifiedIcon: testimonialsVerifiedIcon,
            starIcon: testimonialsStarIcon,
            items: homeReviews,
          },
          {
            type: "case_studies",
            badge: caseStudiesBadge,
            heading: caseStudiesHeading,
            ctaText: caseStudiesCtaText,
            ctaLink: caseStudiesCtaLink,
            ctaIcon: caseStudiesCtaIcon,
            items: caseStudies,
          },
          {
            type: "faqs",
            badge: faqBadge,
            heading: faqHeading,
            subtitle: faqSubtitle,
            items: faqs,
          },
          {
            type: "enquiry_form",
            badge: enquiryBadge,
            heading: enquiryHeading,
            subtitle: enquirySubtitle,
            buttonText: enquiryButtonText,
            buttonIcon: enquiryButtonIcon,
            uploadIcon: enquiryUploadIcon,
            successIcon: enquirySuccessIcon,
            successHeading: enquirySuccessHeading,
            successMessage: enquirySuccessMessage,
            securityNote: enquirySecurityNote,
            scopeTags: enquiryScopeTags,
          },
          {
            type: "section_layout",
            items: sectionLayout,
          },
          {
            type: "hero_marquee",
            items: marqueeItems.filter((m) => m.label.trim()),
          },
          {
            type: "viewer_360",
            items: viewer360Blocks,
          },
        ],
      };

      await onSave(payload);
      showToast("Home Page published & saved to PostgreSQL successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to save Home Page", "error");
    } finally {
      setSaving(false);
    }
  };

  if (!page) {
    return (
      <div className="py-24 flex items-center justify-center">
        <BrandLoader
          size="lg"
          message="Loading Home Page Configuration..."
          subMessage="Fetching dynamic sections from database"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Page Header & Action Controls */}
      <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#331638] to-[#5B2866] text-white flex items-center justify-center text-xl shadow-md shrink-0 aspect-square">
            <i className="fa-solid fa-house"></i>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-gray-900 sm:whitespace-nowrap">Home Page Studio</h2>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-[#F3E8F6] text-[#331638] font-bold whitespace-nowrap shrink-0">
                Route: /
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5 truncate sm:whitespace-normal">
              Manage Hero slides, statistics counters, One Nine intro story, CTA bar, services cards, reviews, FAQs, and enquiry form.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          <Link
            href="/"
            target="_blank"
            className="px-4 py-2.5 rounded-xl border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center gap-2 transition-all shadow-sm whitespace-nowrap shrink-0"
          >
            <i className="fa-solid fa-arrow-up-right-from-square text-[#331638]"></i>
            <span>View Live Home Page</span>
          </Link>
          <button
            type="button"
            onClick={() => handleSaveAll()}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
            <span>{saving ? "Saving Changes..." : "Save Home Page"}</span>
          </button>
        </div>
      </div>

      {/* Section Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none border-b border-slate-200">
        {[
          {
            id: "layout",
            label: `Sections & Ribbon (${sectionLayout.filter((s) => s.enabled).length}/${sectionLayout.length})`,
            icon: "fa-layer-group",
          },
          { id: "hero", label: `Hero Slider (${slides.length})`, icon: "fa-images" },
          { id: "counters", label: `Stats Counters (${counters.length})`, icon: "fa-calculator" },
          { id: "about", label: "About One Nine Intro", icon: "fa-book-open" },
          { id: "cta", label: "Get Started Bar", icon: "fa-bolt" },
          { id: "services_showcase", label: `Services Cards (${servicesCards.length})`, icon: "fa-wand-magic-sparkles" },
          { id: "portfolio_showcase", label: `Before & After (${portfolioItems.length})`, icon: "fa-sliders" },
          { id: "home_testimonials", label: `Reviews (${homeReviews.length})`, icon: "fa-comments" },
          { id: "case_studies", label: `Success Stories (${caseStudies.length})`, icon: "fa-trophy" },
          { id: "faqs", label: `FAQs (${faqs.length})`, icon: "fa-circle-question" },
          { id: "enquiry_form", label: "Enquiry Form", icon: "fa-envelope-open-text" },
          { id: "viewer_360", label: `360° Viewer (${viewer360Blocks.length})`, icon: "fa-street-view" },
        ].map((tab) => {
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                isActive
                  ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
                  : "bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-200 shadow-sm"
              }`}
            >
              <i className={`fa-solid ${tab.icon} ${isActive ? "text-[#E9D5FF]" : "text-slate-400"}`}></i>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 0. HOME SECTIONS LAYOUT & CRAFT RIBBON TAB */}
      {activeSection === "layout" && (
        <div className="space-y-6 text-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                    <i className="fa-solid fa-layer-group"></i>
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Home Screen Section Visibility &amp; Order
                  </h3>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {sectionLayout.filter((s) => s.enabled).length} of {sectionLayout.length} visible
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Show, hide (remove from home screen), or reorder every section on the live Home Page. Click &ldquo;Save Home Page&rdquo; to publish.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    setSectionLayout(sectionLayout.map((s) => ({ ...s, enabled: true })));
                    showToast("All Home Page sections enabled!");
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-[#FAF5FB] hover:bg-[#EBD8F0] text-[#331638] border border-[#E5D4E8] text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <i className="fa-solid fa-eye"></i>
                  <span>Show All</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSectionLayout(DEFAULT_HOME_SECTION_LAYOUT.map((s) => ({ ...s })));
                    showToast("Reset section order to studio default.");
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <i className="fa-solid fa-rotate-left"></i>
                  <span>Reset Default Order</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {sectionLayout.map((item, idx) => (
                <div
                  key={item.key}
                  className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    item.enabled
                      ? "bg-slate-50/80 border-slate-200 hover:border-[#331638]/40"
                      : "bg-slate-100/70 border-dashed border-slate-300 opacity-75"
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                        item.enabled
                          ? "bg-[#331638] text-white"
                          : "bg-slate-300 text-slate-700"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-sm text-slate-900">
                          {item.label}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            item.enabled
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {item.enabled ? "Visible" : "Hidden"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...sectionLayout];
                        next[idx] = { ...next[idx], enabled: !next[idx].enabled };
                        setSectionLayout(next);
                      }}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 border transition-all ${
                        item.enabled
                          ? "bg-white border-amber-200 text-amber-700 hover:bg-amber-50"
                          : "bg-[#331638] border-[#331638] text-white hover:bg-[#4A2052]"
                      }`}
                    >
                      <i className={`fa-solid ${item.enabled ? "fa-eye-slash" : "fa-eye"}`}></i>
                      <span>{item.enabled ? "Hide Section" : "Show Section"}</span>
                    </button>

                    {SECTION_KEY_TO_TAB[item.key] !== "layout" && (
                      <button
                        type="button"
                        onClick={() => setActiveSection(SECTION_KEY_TO_TAB[item.key] as any)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#331638] text-slate-700 hover:text-[#331638] font-bold text-xs flex items-center gap-1.5 transition-all"
                      >
                        <i className="fa-solid fa-pen"></i>
                        <span>Edit</span>
                      </button>
                    )}

                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => setSectionLayout(moveArrayItem(sectionLayout, idx, -1))}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all"
                        title="Move Section Up"
                      >
                        <i className="fa-solid fa-arrow-up"></i>
                      </button>
                    )}
                    {idx < sectionLayout.length - 1 && (
                      <button
                        type="button"
                        onClick={() => setSectionLayout(moveArrayItem(sectionLayout, idx, 1))}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all"
                        title="Move Section Down"
                      >
                        <i className="fa-solid fa-arrow-down"></i>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Studio Craft Marquee Ribbon Items */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                    <i className="fa-solid fa-tags"></i>
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Studio Craft Ribbon Marquee Links
                  </h3>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {marqueeItems.length} items
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Customize the scrolling specialty links displayed inside the dark-to-light horizon right beneath the hero slider.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    setMarqueeItems(DEFAULT_HERO_MARQUEE_ITEMS.map((m) => ({ ...m })));
                    showToast("Reset ribbon links to defaults.");
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5"
                >
                  <i className="fa-solid fa-rotate-left"></i>
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMarqueeItems([
                      ...marqueeItems,
                      { label: "New Specialty", href: "#before-after-portfolio" },
                    ]);
                    showToast("Ribbon link added!");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-sm"
                >
                  <i className="fa-solid fa-plus"></i>
                  <span>Add Ribbon Link</span>
                </button>
              </div>
            </div>

            {marqueeItems.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center text-slate-500">
                No ribbon links configured. Add one above or click Reset.
              </div>
            ) : (
              <div className="space-y-3">
                {marqueeItems.map((mItem, mIdx) => (
                  <div
                    key={mIdx}
                    className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-3"
                  >
                    <span className="w-6 h-6 rounded-md bg-[#331638] text-white flex items-center justify-center text-[11px] font-black shrink-0">
                      {mIdx + 1}
                    </span>
                    <input
                      type="text"
                      value={mItem.label}
                      onChange={(e) => {
                        const next = [...marqueeItems];
                        next[mIdx] = { ...next[mIdx], label: e.target.value };
                        setMarqueeItems(next);
                      }}
                      placeholder="Specialty Label (e.g. HDR Exposure Blending)"
                      className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                    />
                    <input
                      type="text"
                      value={mItem.href}
                      onChange={(e) => {
                        const next = [...marqueeItems];
                        next[mIdx] = { ...next[mIdx], href: e.target.value };
                        setMarqueeItems(next);
                      }}
                      placeholder="Target link (e.g. /portrait or #before-after-portfolio)"
                      className="sm:w-64 px-3 py-2 bg-white border border-slate-300 rounded-xl font-medium text-slate-700 outline-none"
                    />
                    <ArrayItemActions
                      index={mIdx}
                      total={marqueeItems.length}
                      onMoveUp={() => setMarqueeItems(moveArrayItem(marqueeItems, mIdx, -1))}
                      onMoveDown={() => setMarqueeItems(moveArrayItem(marqueeItems, mIdx, 1))}
                      onRemove={() => setMarqueeItems(removeArrayItem(marqueeItems, mIdx))}
                      removeTitle="Remove Ribbon Link"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 1. HERO SLIDER TAB */}
      {activeSection === "hero" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                  <i className="fa-solid fa-images"></i>
                </span>
                <h3 className="text-base font-extrabold text-slate-900">
                  Hero Carousel Slides
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {slides.length} slides active
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Manage all slides featured on the primary Home Page slider with high-res images, headlines, and call-to-actions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const cloudFallback =
                  slides.find((s) => s.image?.startsWith("https://"))?.image || "";
                const newSlide = {
                  id: Date.now(),
                  image: cloudFallback,
                  category: "New Service",
                  title: "New Headline Title",
                  description: "Describe the benefits and turnaround times of this service.",
                  link: "/services",
                  alt: "Image Editing",
                };
                setSlides([...slides, newSlide]);
                showToast(
                  cloudFallback
                    ? "New slide added! Upload a unique image or edit copy before saving."
                    : "New slide added! Remember to upload a cloud HTTPS image before saving."
                );
              }}
              className="px-4 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <i className="fa-solid fa-plus"></i>
              <span>Add New Slide</span>
            </button>
          </div>

          <div className="space-y-6">
            {slides.map((slide, idx) => (
              <div
                key={slide.id || idx}
                className="p-5 sm:p-6 border border-slate-200 rounded-2xl bg-slate-50/70 hover:border-[#331638]/40 hover:bg-slate-50 transition-all space-y-5 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[#331638] text-white flex items-center justify-center text-xs font-black shadow-sm shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-extrabold text-sm text-slate-900 truncate">
                      {slide.title || `Slide #${idx + 1}`}
                    </span>
                    <span className="text-[11px] bg-white border border-slate-200 px-2.5 py-0.5 rounded-full text-slate-700 font-bold shadow-xs whitespace-nowrap shrink-0">
                      {slide.category || "Uncategorized"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...slides];
                          const temp = updated[idx];
                          updated[idx] = updated[idx - 1];
                          updated[idx - 1] = temp;
                          setSlides(updated);
                        }}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all shrink-0"
                        title="Move Up"
                      >
                        <i className="fa-solid fa-arrow-up"></i>
                      </button>
                    )}
                    {idx < slides.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...slides];
                          const temp = updated[idx];
                          updated[idx] = updated[idx + 1];
                          updated[idx + 1] = temp;
                          setSlides(updated);
                        }}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all shrink-0"
                        title="Move Down"
                      >
                        <i className="fa-solid fa-arrow-down"></i>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (slides.length <= 1) {
                          showToast("At least one slide is required", "error");
                          return;
                        }
                        setSlides(slides.filter((_, i) => i !== idx));
                      }}
                      className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 flex items-center justify-center text-xs ml-1 shadow-xs transition-all shrink-0"
                      title="Remove Slide"
                    >
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  {/* Left Column: Image Preview & Upload */}
                  <div className="md:col-span-5 xl:col-span-4 space-y-3.5">
                    <div className="w-full aspect-video min-h-[140px] max-h-56 rounded-2xl bg-slate-900 border border-slate-300 overflow-hidden relative group flex items-center justify-center shadow-inner">
                      {slide.image ? (
                        <img
                          src={slide.image}
                          alt={slide.alt || "Hero slide"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">No Image Set</span>
                      )}
                      <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm text-[10px] text-white font-mono">
                        Slide Graphic
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <i className="fa-regular fa-image text-[#331638]"></i>
                          Slide Image URL
                        </label>
                        <ImageUploadButton
                          folder="homepage"
                          label="Upload Image"
                          currentValue={slide.image}
                          onUploadSuccess={(url) => {
                            const updated = [...slides];
                            updated[idx].image = url;
                            setSlides(updated);
                            showToast("Slide image uploaded!");
                          }}
                        />
                      </div>
                      <input
                        type="text"
                        value={slide.image}
                        onChange={(e) => {
                          const updated = [...slides];
                          updated[idx].image = e.target.value;
                          setSlides(updated);
                        }}
                        className="w-full px-3.5 py-2.5 text-xs bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                        placeholder="/images/homepage/banner-1.webp"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mb-1.5">
                        <i className="fa-solid fa-font text-[#4A2052]"></i>
                        Alt Text
                      </label>
                      <input
                        type="text"
                        value={slide.alt || ""}
                        onChange={(e) => {
                          const updated = [...slides];
                          updated[idx].alt = e.target.value;
                          setSlides(updated);
                        }}
                        className="w-full px-3.5 py-2 text-xs bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                        placeholder="Image description"
                      />
                    </div>
                  </div>

                  {/* Right Column: Slide Text Details */}
                  <div className="md:col-span-7 xl:col-span-8 space-y-3.5 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-bold text-slate-800 mb-1.5">
                          <i className="fa-solid fa-tag text-[#331638] mr-1.5"></i>
                          Category Badge / Subtitle
                        </label>
                        <input
                          type="text"
                          value={slide.category}
                          onChange={(e) => {
                            const updated = [...slides];
                            updated[idx].category = e.target.value;
                            setSlides(updated);
                          }}
                          className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                          placeholder="e.g. Portrait Photo Editing"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-800 mb-1.5">
                          <i className="fa-solid fa-link text-emerald-500 mr-1.5"></i>
                          CTA Button Target Link
                        </label>
                        <input
                          type="text"
                          value={slide.link}
                          onChange={(e) => {
                            const updated = [...slides];
                            updated[idx].link = e.target.value;
                            setSlides(updated);
                          }}
                          className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                          placeholder="e.g. /portrait/"
                        />
                      </div>
                    </div>

                    <HeroTextLineEditor
                      label="Main Headline / Title (Supports Custom Line Breaks)"
                      iconClass="fa-solid fa-heading"
                      value={slide.title}
                      rows={2}
                      boldText
                      placeholder="e.g. Real Estate Photo Editing&#10;Services"
                      onChange={(nextTitle) => {
                        const updated = [...slides];
                        updated[idx] = { ...updated[idx], title: nextTitle };
                        setSlides(updated);
                      }}
                    />

                    <HeroTextLineEditor
                      label="Slide Description / Marketing Copy (Supports Custom Line Breaks)"
                      iconClass="fa-regular fa-comment-dots"
                      value={slide.description}
                      rows={3}
                      allowSentenceBreak
                      placeholder="Line 1 text...&#10;Line 2 text..."
                      onChange={(nextDesc) => {
                        const updated = [...slides];
                        updated[idx] = { ...updated[idx], description: nextDesc };
                        setSlides(updated);
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Hero Global CTA & Trust Badges */}
          <div className="border-t border-slate-100 pt-6 space-y-5 text-xs">
            <div>
              <h4 className="text-sm font-black text-slate-900">Hero CTA Buttons &amp; Trust Badges</h4>
              <p className="text-[11px] text-slate-500">Shared across all hero slides on the homepage.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Slide Transition Style</label>
                <select
                  value={heroTransitionEffect}
                  onChange={(e) => setHeroTransitionEffect(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none cursor-pointer"
                >
                  <option value="creative">Parallax Wipe / Swipe</option>
                  <option value="slide">Smooth Horizontal Swipe</option>
                  <option value="coverflow">3D Coverflow Swipe</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1">Primary CTA Text</label>
                <input
                  type="text"
                  value={heroPrimaryCtaText}
                  onChange={(e) => setHeroPrimaryCtaText(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1">Primary CTA Link</label>
                <input
                  type="text"
                  value={heroPrimaryCtaLink}
                  onChange={(e) => setHeroPrimaryCtaLink(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                />
              </div>
              <IconPicker
                label="Primary CTA Icon"
                value={heroPrimaryCtaIcon}
                onChange={setHeroPrimaryCtaIcon}
                defaultIcon="fa-solid fa-arrow-right"
              />
              <div>
                <label className="block font-bold text-slate-800 mb-1">Secondary CTA Text</label>
                <input
                  type="text"
                  value={heroSecondaryCtaText}
                  onChange={(e) => setHeroSecondaryCtaText(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-extrabold text-slate-900 block">Trust Badges Bar</span>
              <button
                type="button"
                onClick={() => {
                  setHeroTrustBadges([
                    ...heroTrustBadges,
                    { icon: "fa-solid fa-star", text: "New Trust Highlight" },
                  ]);
                  showToast("Trust badge added!");
                }}
                className="px-3 py-1.5 rounded-lg bg-[#331638] hover:bg-[#4A2052] text-white text-[11px] font-bold flex items-center gap-1.5 shadow-xs"
              >
                <i className="fa-solid fa-plus"></i>
                <span>Add Badge</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {heroTrustBadges.map((tb, tbIdx) => (
                <div key={tbIdx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">Trust Badge #{tbIdx + 1}</span>
                    <ArrayItemActions
                      index={tbIdx}
                      total={heroTrustBadges.length}
                      onMoveUp={() => setHeroTrustBadges(moveArrayItem(heroTrustBadges, tbIdx, -1))}
                      onMoveDown={() => setHeroTrustBadges(moveArrayItem(heroTrustBadges, tbIdx, 1))}
                      onRemove={() => setHeroTrustBadges(removeArrayItem(heroTrustBadges, tbIdx))}
                      removeTitle="Remove Badge"
                    />
                  </div>
                  <IconPicker
                    label="Badge Icon"
                    value={tb.icon || "fa-solid fa-bolt"}
                    onChange={(val) => {
                      const next = [...heroTrustBadges];
                      next[tbIdx] = { ...next[tbIdx], icon: val };
                      setHeroTrustBadges(next);
                    }}
                    defaultIcon="fa-solid fa-bolt"
                  />
                  <input
                    type="text"
                    value={tb.text || ""}
                    onChange={(e) => {
                      const next = [...heroTrustBadges];
                      next[tbIdx] = { ...next[tbIdx], text: e.target.value };
                      setHeroTrustBadges(next);
                    }}
                    placeholder="Badge label..."
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. STATS & COUNTERS TAB */}
      {activeSection === "counters" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                  <i className="fa-solid fa-calculator"></i>
                </span>
                <h3 className="text-base font-extrabold text-slate-900">
                  Homepage Statistics Counter Bar
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {counters.length} counters
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Add, remove, reorder, or customize milestone counters on the Home Page.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCounters([
                  ...counters,
                  {
                    count: "100%",
                    label: "New Metric",
                    icon: "",
                    iconClass: "fa-solid fa-award",
                    alt: "Metric icon",
                  },
                ]);
                showToast("Counter added!");
              }}
              className="px-4 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all self-start sm:self-auto"
            >
              <i className="fa-solid fa-plus"></i>
              <span>Add Counter</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {counters.map((c, idx) => (
              <div
                key={idx}
                className="p-5 border border-slate-200 rounded-2xl bg-slate-50/70 hover:border-[#331638]/40 hover:bg-slate-50 transition-all space-y-3.5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-xs text-slate-700 uppercase tracking-wide">
                    Counter #{idx + 1}
                  </span>
                  <ArrayItemActions
                    index={idx}
                    total={counters.length}
                    onMoveUp={() => setCounters(moveArrayItem(counters, idx, -1))}
                    onMoveDown={() => setCounters(moveArrayItem(counters, idx, 1))}
                    onRemove={() => setCounters(removeArrayItem(counters, idx))}
                    removeTitle="Remove Counter"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-[#F3E8F6]/80 border border-[#E5D4E8] flex items-center justify-center p-2 overflow-hidden shadow-xs shrink-0">
                    {c.icon ? (
                      <img src={c.icon} alt={c.alt || "icon"} className="max-h-full max-w-full object-contain" />
                    ) : (
                      <i className={c.iconClass || "fa-solid fa-star text-[#331638]"}></i>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 truncate">
                    {c.label || "Untitled"}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">Metric Number</label>
                  <input
                    type="text"
                    value={c.count}
                    onChange={(e) => {
                      const updated = [...counters];
                      updated[idx].count = e.target.value;
                      setCounters(updated);
                    }}
                    className="w-full px-3 py-2 text-base font-black bg-white text-slate-900 border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                    placeholder="e.g. 15+"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">Label / Title</label>
                  <input
                    type="text"
                    value={c.label}
                    onChange={(e) => {
                      const updated = [...counters];
                      updated[idx].label = e.target.value;
                      setCounters(updated);
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold bg-white text-slate-900 border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                    placeholder="e.g. Years of Experience"
                  />
                </div>

                <div>
                  <IconPicker
                    label="FontAwesome Icon (Optional - overrides URL)"
                    value={c.iconClass && c.iconClass.includes("fa-") ? c.iconClass : ""}
                    onChange={(val) => {
                      const updated = [...counters];
                      updated[idx] = { ...updated[idx], iconClass: val };
                      setCounters(updated);
                    }}
                    placeholder="Optional e.g. fa-solid fa-award"
                    defaultIcon=""
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold text-slate-800">Or Graphic Icon URL</label>
                    <ImageUploadButton
                      folder="homepage"
                      label="Upload"
                      currentValue={c.icon}
                      onUploadSuccess={(url) => {
                        const updated = [...counters];
                        updated[idx].icon = url;
                        setCounters(updated);
                      }}
                    />
                  </div>
                  <input
                    type="text"
                    value={c.icon}
                    onChange={(e) => {
                      const updated = [...counters];
                      updated[idx].icon = e.target.value;
                      setCounters(updated);
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold bg-white text-slate-900 border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                    placeholder="https://res.cloudinary.com/..."
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. ABOUT ONE NINE INTRO TAB */}
      {activeSection === "about" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-5">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                <i className="fa-solid fa-book-open"></i>
              </span>
              <h3 className="text-base font-extrabold text-slate-900">
                About One Nine Intro Section
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Edit the introduction section with 2-column company narrative on the Home Page.
            </p>
          </div>

          <div className="space-y-6 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Eyebrow Badge Text</label>
                <input
                  type="text"
                  value={aboutBadge}
                  onChange={(e) => setAboutBadge(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <IconPicker
                label="Eyebrow Badge Icon (Optional)"
                value={aboutBadgeIcon}
                onChange={setAboutBadgeIcon}
                placeholder="Optional e.g. fa-solid fa-wand-magic-sparkles"
                defaultIcon=""
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Section Main Heading (H1)</label>
              <input
                type="text"
                value={aboutHeading}
                onChange={(e) => setAboutHeading(e.target.value)}
                className="w-full px-3.5 py-3 bg-white text-slate-900 font-bold text-sm border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                placeholder="About One Nine Image Editing specialists"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Left Column Paragraph</label>
                <textarea
                  rows={5}
                  value={aboutPara1}
                  onChange={(e) => setAboutPara1(e.target.value)}
                  className="w-full px-3.5 py-3 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none leading-relaxed transition-all"
                  placeholder="First paragraph..."
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Right Column Paragraph</label>
                <textarea
                  rows={5}
                  value={aboutPara2}
                  onChange={(e) => setAboutPara2(e.target.value)}
                  className="w-full px-3.5 py-3 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none leading-relaxed transition-all"
                  placeholder="Second paragraph..."
                />
              </div>
            </div>

            {/* Assurance Mini Stats */}
            <div className="border-t border-slate-100 pt-5 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-extrabold text-slate-900 uppercase tracking-wider block">
                  Assurance Metrics Strip ({aboutAssuranceStats.length} Items)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAboutAssuranceStats([
                      ...aboutAssuranceStats,
                      { value: "100%", label: "New Metric" },
                    ]);
                    showToast("Assurance metric added!");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#331638] hover:bg-[#4A2052] text-white text-[11px] font-bold flex items-center gap-1.5 shadow-xs"
                >
                  <i className="fa-solid fa-plus"></i>
                  <span>Add Metric</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {aboutAssuranceStats.map((st, sIdx) => (
                  <div key={sIdx} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-700 text-[11px]">Stat #{sIdx + 1}</span>
                      <ArrayItemActions
                        index={sIdx}
                        total={aboutAssuranceStats.length}
                        onMoveUp={() =>
                          setAboutAssuranceStats(moveArrayItem(aboutAssuranceStats, sIdx, -1))
                        }
                        onMoveDown={() =>
                          setAboutAssuranceStats(moveArrayItem(aboutAssuranceStats, sIdx, 1))
                        }
                        onRemove={() =>
                          setAboutAssuranceStats(removeArrayItem(aboutAssuranceStats, sIdx))
                        }
                        removeTitle="Remove Stat"
                      />
                    </div>
                    <input
                      type="text"
                      value={st.value}
                      onChange={(e) => {
                        const next = [...aboutAssuranceStats];
                        next[sIdx] = { ...next[sIdx], value: e.target.value };
                        setAboutAssuranceStats(next);
                      }}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-black text-slate-900 outline-none"
                    />
                    <input
                      type="text"
                      value={st.label}
                      onChange={(e) => {
                        const next = [...aboutAssuranceStats];
                        next[sIdx] = { ...next[sIdx], label: e.target.value };
                        setAboutAssuranceStats(next);
                      }}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-700 outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Trust Pillars & Icons */}
            <div className="border-t border-slate-100 pt-5 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-extrabold text-slate-900 uppercase tracking-wider block">
                  Bento Trust Pillars &amp; Icons ({aboutPillars.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAboutPillars([
                      ...aboutPillars,
                      {
                        icon: "fa-solid fa-bolt",
                        title: "New Studio Pillar",
                        desc: "Highlight a core studio strength or operational guarantee.",
                      },
                    ]);
                    showToast("Trust pillar added!");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#331638] hover:bg-[#4A2052] text-white text-[11px] font-bold flex items-center gap-1.5 shadow-xs"
                >
                  <i className="fa-solid fa-plus"></i>
                  <span>Add Pillar</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aboutPillars.map((pil, pIdx) => (
                  <div key={pIdx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 block">Pillar #{pIdx + 1}</span>
                      <ArrayItemActions
                        index={pIdx}
                        total={aboutPillars.length}
                        onMoveUp={() => setAboutPillars(moveArrayItem(aboutPillars, pIdx, -1))}
                        onMoveDown={() => setAboutPillars(moveArrayItem(aboutPillars, pIdx, 1))}
                        onRemove={() => setAboutPillars(removeArrayItem(aboutPillars, pIdx))}
                        removeTitle="Remove Pillar"
                      />
                    </div>
                    <IconPicker
                      label="Pillar Card Icon"
                      value={pil.icon || "fa-solid fa-bolt"}
                      onChange={(val) => {
                        const next = [...aboutPillars];
                        next[pIdx] = { ...next[pIdx], icon: val };
                        setAboutPillars(next);
                      }}
                      defaultIcon="fa-solid fa-bolt"
                    />
                    <input
                      type="text"
                      value={pil.title || ""}
                      onChange={(e) => {
                        const next = [...aboutPillars];
                        next[pIdx] = { ...next[pIdx], title: e.target.value };
                        setAboutPillars(next);
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                    />
                    <textarea
                      rows={2}
                      value={pil.desc || ""}
                      onChange={(e) => {
                        const next = [...aboutPillars];
                        next[pIdx] = { ...next[pIdx], desc: e.target.value };
                        setAboutPillars(next);
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="border-t border-slate-100 pt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Primary CTA Text</label>
                <input
                  type="text"
                  value={aboutPrimaryCtaText}
                  onChange={(e) => setAboutPrimaryCtaText(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1">Primary CTA Link</label>
                <input
                  type="text"
                  value={aboutPrimaryCtaLink}
                  onChange={(e) => setAboutPrimaryCtaLink(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1">Secondary CTA Text</label>
                <input
                  type="text"
                  value={aboutSecondaryCtaText}
                  onChange={(e) => setAboutSecondaryCtaText(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1">Secondary CTA Link</label>
                <input
                  type="text"
                  value={aboutSecondaryCtaLink}
                  onChange={(e) => setAboutSecondaryCtaLink(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. GET STARTED BAR TAB */}
      {activeSection === "cta" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-5">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                <i className="fa-solid fa-bolt"></i>
              </span>
              <h3 className="text-base font-extrabold text-slate-900">
                Get Started Quick Action Bar
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Control the immediate action bar offering Chat, Email, and Call channels.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Eyebrow Badge</label>
              <input
                type="text"
                value={ctaBadge}
                onChange={(e) => setCtaBadge(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
                placeholder="Zero Risk Free Trial"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Bar Headline</label>
              <input
                type="text"
                value={ctaTitle}
                onChange={(e) => setCtaTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                placeholder="Get Start Now!"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-800 mb-1.5">Subtext Description</label>
              <textarea
                rows={2}
                value={ctaSubtitle}
                onChange={(e) => setCtaSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Primary Button Text</label>
              <input
                type="text"
                value={ctaButtonText}
                onChange={(e) => setCtaButtonText(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Contact Us Page Link</label>
              <input
                type="text"
                value={ctaLink}
                onChange={(e) => setCtaLink(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                placeholder="/contact-us"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Support / Inquiries Email</label>
              <input
                type="email"
                value={ctaEmail}
                onChange={(e) => setCtaEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                placeholder={COMPANY_FACTS.contact.email}
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Phone Number</label>
              <input
                type="text"
                value={ctaPhone}
                onChange={(e) => setCtaPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                placeholder={COMPANY_FACTS.contact.phone}
              />
            </div>

            <IconPicker label="Email Button Icon" value={ctaEmailIcon} onChange={setCtaEmailIcon} defaultIcon="fa-regular fa-copy" />
            <IconPicker label="Call Button Icon" value={ctaPhoneIcon} onChange={setCtaPhoneIcon} defaultIcon="fa-solid fa-phone" />
            <IconPicker label="Live Chat Icon" value={ctaChatIcon} onChange={setCtaChatIcon} defaultIcon="fa-regular fa-comment-dots" />
            <IconPicker label="Primary CTA Icon" value={ctaButtonIcon} onChange={setCtaButtonIcon} defaultIcon="fa-solid fa-arrow-right" />
          </div>
        </div>
      )}

      {/* 6. FAQS TAB */}
      {activeSection === "faqs" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                  <i className="fa-solid fa-circle-question"></i>
                </span>
                <h3 className="text-base font-extrabold text-slate-900">
                  Frequently Asked Questions (FAQ) Accordion
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Manage the FAQ list displayed near the bottom of the Home Page.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFaqs([
                  ...faqs,
                  {
                    question: "New Frequently Asked Question?",
                    answer: "Provide a comprehensive, reassuring answer here.",
                  },
                ]);
                showToast("New FAQ added!");
              }}
              className="px-4 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all self-start"
            >
              <i className="fa-solid fa-plus"></i>
              <span>Add FAQ Item</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">FAQ Eyebrow Badge</label>
              <input
                type="text"
                value={faqBadge}
                onChange={(e) => setFaqBadge(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
                placeholder="Got Questions?"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">FAQ Section Heading</label>
              <input
                type="text"
                value={faqHeading}
                onChange={(e) => setFaqHeading(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                placeholder="Frequently Asked Questions"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">FAQ Section Subtitle</label>
              <input
                type="text"
                value={faqSubtitle}
                onChange={(e) => setFaqSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none"
              />
            </div>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-5 border border-slate-200 rounded-2xl bg-slate-50/70 hover:border-[#331638]/40 hover:bg-slate-50 transition-all space-y-3.5 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5 gap-2">
                  <span className="font-extrabold text-xs text-slate-800">FAQ #{idx + 1}</span>
                  <ArrayItemActions
                    index={idx}
                    total={faqs.length}
                    onMoveUp={() => setFaqs(moveArrayItem(faqs, idx, -1))}
                    onMoveDown={() => setFaqs(moveArrayItem(faqs, idx, 1))}
                    onRemove={() => setFaqs(removeArrayItem(faqs, idx))}
                    removeTitle="Remove FAQ"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">Question</label>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => {
                      const updated = [...faqs];
                      updated[idx].question = e.target.value;
                      setFaqs(updated);
                    }}
                    className="w-full px-3.5 py-2.5 text-xs bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                    placeholder="Enter customer question"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">Answer</label>
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) => {
                      const updated = [...faqs];
                      updated[idx].answer = e.target.value;
                      setFaqs(updated);
                    }}
                    className="w-full px-3.5 py-2.5 text-xs bg-white text-slate-900 font-medium border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none leading-relaxed transition-all"
                    placeholder="Enter answer explanation"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SERVICES SHOWCASE TAB */}
      {activeSection === "services_showcase" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                  <i className="fa-solid fa-wand-magic-sparkles"></i>
                </span>
                <h3 className="text-base font-extrabold text-slate-900">
                  Services Showcase Cards
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {servicesCards.length} cards active
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Configure the interactive bento service showcase cards on the homepage under &quot;Our Professional Image Editing Services&quot;.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
              <button
                type="button"
                onClick={handleSyncFromServices}
                disabled={syncingServices}
                className="px-3.5 py-2.5 rounded-xl bg-[#FAF5FB] hover:bg-[#EBD8F0] text-[#331638] border border-[#E5D4E8] text-xs font-bold flex items-center gap-2 shadow-xs transition-all whitespace-nowrap shrink-0 disabled:opacity-50"
                title="Pull all services from Services Pages Studio into Home Page Showcase Cards"
              >
                <i className={`fa-solid ${syncingServices ? "fa-spinner fa-spin" : "fa-arrows-rotate"}`}></i>
                <span>{syncingServices ? "Syncing..." : "Sync from Services Pages"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const cloudFallback =
                    servicesCards.find((c) => c.image?.startsWith("https://"))?.image || "";
                  const newCard = {
                    id: Date.now(),
                    title: "New Editing Service",
                    link: "/services",
                    image: cloudFallback,
                    alt: "Editing Service",
                    tagline: "High-precision image post-production",
                    iconClass: "fa-solid fa-wand-magic-sparkles",
                    subServices: ["Quality Retouching", "12-24h Delivery"],
                  };
                  setServicesCards([...servicesCards, newCard]);
                  showToast("New service card added!");
                }}
                className="px-4 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all whitespace-nowrap shrink-0"
              >
                <i className="fa-solid fa-plus"></i>
                <span>Add Service Card</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Heading Line 1</label>
              <input
                type="text"
                value={servicesHeadingLine1}
                onChange={(e) => setServicesHeadingLine1(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                placeholder="Our Professional"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Heading Line 2</label>
              <input
                type="text"
                value={servicesHeadingLine2}
                onChange={(e) => setServicesHeadingLine2(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                placeholder="Image Editing Services"
              />
            </div>
          </div>

          <div className="space-y-6">
            {servicesCards.map((card, idx) => (
              <div
                key={card.id || idx}
                className="p-5 sm:p-6 border border-slate-200 rounded-2xl bg-slate-50/70 hover:border-[#331638]/40 hover:bg-slate-50 transition-all space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-[#331638] text-white flex items-center justify-center text-xs font-black shadow-sm shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-extrabold text-sm text-slate-900 truncate">
                      {card.title || `Card #${idx + 1}`}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...servicesCards];
                          const temp = updated[idx];
                          updated[idx] = updated[idx - 1];
                          updated[idx - 1] = temp;
                          setServicesCards(updated);
                        }}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all shrink-0"
                        title="Move Up"
                      >
                        <i className="fa-solid fa-arrow-up"></i>
                      </button>
                    )}
                    {idx < servicesCards.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...servicesCards];
                          const temp = updated[idx];
                          updated[idx] = updated[idx + 1];
                          updated[idx + 1] = temp;
                          setServicesCards(updated);
                        }}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all shrink-0"
                        title="Move Down"
                      >
                        <i className="fa-solid fa-arrow-down"></i>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (servicesCards.length <= 1) {
                          showToast("At least one card is required", "error");
                          return;
                        }
                        setServicesCards(servicesCards.filter((_, i) => i !== idx));
                      }}
                      className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 flex items-center justify-center text-xs ml-1 shadow-xs transition-all shrink-0"
                      title="Remove Card"
                    >
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  <div className="md:col-span-4 space-y-3">
                    <div className="w-full aspect-video rounded-xl bg-slate-900 border border-slate-300 overflow-hidden relative flex items-center justify-center shadow-inner">
                      {card.image ? (
                        <img src={card.image} alt={card.alt || card.title} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">No Image</span>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-800">Card Image URL</label>
                        <ImageUploadButton
                          folder="homepage"
                          label="Upload Image"
                          currentValue={card.image}
                          onUploadSuccess={(url: string) => {
                            const updated = [...servicesCards];
                            updated[idx].image = url;
                            setServicesCards(updated);
                            showToast("Service card image uploaded!");
                          }}
                        />
                      </div>
                      <input
                        type="text"
                        value={card.image}
                        onChange={(e) => {
                          const updated = [...servicesCards];
                          updated[idx].image = e.target.value;
                          setServicesCards(updated);
                        }}
                        className="w-full px-3 py-2 text-xs bg-white text-slate-800 font-mono border border-slate-300 rounded-xl outline-none"
                      />
                    </div>
                  </div>

                  <div className="md:col-span-8 space-y-3.5 text-xs">
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Service Card Title</label>
                      <input
                        type="text"
                        value={card.title}
                        onChange={(e) => {
                          const updated = [...servicesCards];
                          updated[idx].title = e.target.value;
                          setServicesCards(updated);
                        }}
                        className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
                        placeholder="e.g. Real Estate Image Editing"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-800 mb-1">Target Page Link</label>
                        <input
                          type="text"
                          value={card.link}
                          onChange={(e) => {
                            const updated = [...servicesCards];
                            updated[idx].link = e.target.value;
                            setServicesCards(updated);
                          }}
                          className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                          placeholder="e.g. /real-estate"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-800 mb-1">Image Alt Text</label>
                        <input
                          type="text"
                          value={card.alt || ""}
                          onChange={(e) => {
                            const updated = [...servicesCards];
                            updated[idx].alt = e.target.value;
                            setServicesCards(updated);
                          }}
                          className="w-full px-3.5 py-2.5 bg-white text-slate-800 font-medium border border-slate-300 rounded-xl outline-none"
                          placeholder="e.g. Real Estate Image Editing Services"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Card Tagline / Subtitle</label>
                      <input
                        type="text"
                        value={card.tagline || ""}
                        onChange={(e) => {
                          const updated = [...servicesCards];
                          updated[idx].tagline = e.target.value;
                          setServicesCards(updated);
                        }}
                        className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none"
                        placeholder="e.g. High-impact MLS HDR bracket blending, twilight & virtual staging"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                      <IconPicker
                        label="Service Card Icon"
                        value={card.iconClass || "fa-solid fa-wand-magic-sparkles"}
                        onChange={(val) => {
                          const updated = [...servicesCards];
                          updated[idx] = { ...updated[idx], iconClass: val };
                          setServicesCards(updated);
                        }}
                        defaultIcon="fa-solid fa-wand-magic-sparkles"
                      />
                      <div>
                        <label className="block font-bold text-slate-800 mb-1">Live Screen Preview</label>
                        <Link
                          href={card.link || "/services"}
                          target="_blank"
                          className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold text-[#331638] bg-[#FAF5FB] hover:bg-[#EBD8F0] rounded-xl border border-[#E5D4E8] transition-all w-full justify-center"
                        >
                          <i className="fa-solid fa-arrow-up-right-from-square"></i>
                          <span>Test Link: {card.link || "/services"}</span>
                        </Link>
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">
                        Sub-Services / &quot;What We Provide&quot; Tags (Comma-separated)
                      </label>
                      <input
                        type="text"
                        value={
                          Array.isArray(card.subServices)
                            ? card.subServices.join(", ")
                            : card.subServices || ""
                        }
                        onChange={(e) => {
                          const updated = [...servicesCards];
                          updated[idx].subServices = e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean);
                          setServicesCards(updated);
                        }}
                        className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none"
                        placeholder="e.g. Image Enhancement, HDR Blending, Aerial Editing, 360 Panorama"
                      />
                      {Array.isArray(card.subServices) && card.subServices.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {card.subServices.map((sub: string, sIdx: number) => (
                            <span
                              key={sIdx}
                              className="text-[11px] font-semibold bg-[#FAF5FB] text-[#331638] border border-[#E5D4E8] px-2.5 py-0.5 rounded-full"
                            >
                              â€¢ {sub}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* HOME TESTIMONIALS TAB */}
      {activeSection === "home_testimonials" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                  <i className="fa-solid fa-comments"></i>
                </span>
                <h3 className="text-base font-extrabold text-slate-900">
                  Client Testimonials (Homepage)
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {homeReviews.length} reviews active
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Configure the client review quotes in the &quot;Listen to What Our Clients Have to Say About Us&quot; section on the homepage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newRev = {
                  id: Date.now(),
                  quote: "Their team delivers high precision and unmatched consistency.",
                  authorRole: "Studio Producer",
                  authorCompany: "Creative Agency, USA",
                  avatar: "",
                  boxStyle: "dark",
                };
                setHomeReviews([...homeReviews, newRev]);
                showToast("New testimonial added!");
              }}
              className="px-4 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <i className="fa-solid fa-plus"></i>
              <span>Add Review</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Eyebrow Badge</label>
              <input
                type="text"
                value={testimonialsBadge}
                onChange={(e) => setTestimonialsBadge(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                placeholder="Client Endorsements"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Heading Line 1</label>
              <input
                type="text"
                value={testimonialsHeadingLine1}
                onChange={(e) => setTestimonialsHeadingLine1(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
                placeholder="Listen to What Our"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Heading Line 2</label>
              <input
                type="text"
                value={testimonialsHeadingLine2}
                onChange={(e) => setTestimonialsHeadingLine2(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
                placeholder="Clients Have to Say About Us"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">CTA Button Text</label>
              <input
                type="text"
                value={testimonialsCtaText}
                onChange={(e) => setTestimonialsCtaText(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
                placeholder="Start 5 Free Edits"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">CTA Button Link</label>
              <input
                type="text"
                value={testimonialsCtaLink}
                onChange={(e) => setTestimonialsCtaLink(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
                placeholder="/contact-us"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Verified Badge Text</label>
              <input
                type="text"
                value={testimonialsVerifiedLabel}
                onChange={(e) => setTestimonialsVerifiedLabel(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
              />
            </div>
            <IconPicker label="Rating Star Icon" value={testimonialsStarIcon} onChange={setTestimonialsStarIcon} defaultIcon="fa-solid fa-star" />
            <IconPicker label="Verified Badge Icon" value={testimonialsVerifiedIcon} onChange={setTestimonialsVerifiedIcon} defaultIcon="fa-solid fa-circle-check" />
            <IconPicker label="CTA Button Icon" value={testimonialsCtaIcon} onChange={setTestimonialsCtaIcon} defaultIcon="fa-solid fa-arrow-right" />
          </div>

          <div className="space-y-6">
            {homeReviews.map((rev, idx) => (
              <div
                key={rev.id || idx}
                className="p-5 sm:p-6 border border-slate-200 rounded-2xl bg-slate-50/70 hover:border-[#331638]/40 hover:bg-slate-50 transition-all space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-[#331638] text-white flex items-center justify-center text-xs font-black shadow-sm shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-extrabold text-sm text-slate-900 truncate">
                      {rev.authorRole} • {rev.authorCompany}
                    </span>
                  </div>

                  <ArrayItemActions
                    index={idx}
                    total={homeReviews.length}
                    onMoveUp={() => setHomeReviews(moveArrayItem(homeReviews, idx, -1))}
                    onMoveDown={() => setHomeReviews(moveArrayItem(homeReviews, idx, 1))}
                    onRemove={() => setHomeReviews(removeArrayItem(homeReviews, idx))}
                    removeTitle="Remove Review"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  <div className="md:col-span-3 space-y-3">
                    <div className="w-20 h-20 rounded-full overflow-hidden bg-slate-200 border border-slate-300 mx-auto flex items-center justify-center shadow-inner">
                      {rev.avatar ? (
                        <img src={rev.avatar} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <i className="fa-regular fa-user text-2xl text-slate-400"></i>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-800">Avatar Image</label>
                        <ImageUploadButton
                          folder="homepage"
                          label="Upload Avatar"
                          currentValue={rev.avatar}
                          onUploadSuccess={(url: string) => {
                            const updated = [...homeReviews];
                            updated[idx].avatar = url;
                            setHomeReviews(updated);
                            showToast("Avatar uploaded!");
                          }}
                        />
                      </div>
                      <input
                        type="text"
                        value={rev.avatar}
                        onChange={(e) => {
                          const updated = [...homeReviews];
                          updated[idx].avatar = e.target.value;
                          setHomeReviews(updated);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white text-slate-800 font-mono border border-slate-300 rounded-lg outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">Card Box Style</label>
                      <select
                        value={rev.boxStyle || "dark"}
                        onChange={(e) => {
                          const updated = [...homeReviews];
                          updated[idx].boxStyle = e.target.value;
                          setHomeReviews(updated);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white text-slate-900 font-semibold border border-slate-300 rounded-lg outline-none cursor-pointer"
                      >
                        <option value="dark">Dark Theme Box (Navy)</option>
                        <option value="white">White Theme Box</option>
                      </select>
                    </div>
                  </div>

                  <div className="md:col-span-9 space-y-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Client Quote</label>
                      <textarea
                        rows={3}
                        value={rev.quote}
                        onChange={(e) => {
                          const updated = [...homeReviews];
                          updated[idx].quote = e.target.value;
                          setHomeReviews(updated);
                        }}
                        className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none leading-relaxed"
                        placeholder="Client testimonial quote..."
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-800 mb-1">Author Role / Title</label>
                        <input
                          type="text"
                          value={rev.authorRole}
                          onChange={(e) => {
                            const updated = [...homeReviews];
                            updated[idx].authorRole = e.target.value;
                            setHomeReviews(updated);
                          }}
                          className="w-full px-3.5 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                          placeholder="e.g. Brand Manager"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-800 mb-1">Company & Location</label>
                        <input
                          type="text"
                          value={rev.authorCompany}
                          onChange={(e) => {
                            const updated = [...homeReviews];
                            updated[idx].authorCompany = e.target.value;
                            setHomeReviews(updated);
                          }}
                          className="w-full px-3.5 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                          placeholder="e.g. Jewelry Company, UK"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUCCESS STORIES TAB */}
      {activeSection === "case_studies" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                  <i className="fa-solid fa-trophy"></i>
                </span>
                <h3 className="text-base font-extrabold text-slate-900">
                  Photo Editing Success Stories
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {caseStudies.length} stories active
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Configure real-world customer case studies featured in the &quot;Photo Editing Success Story&quot; section on the homepage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const cloudFallback =
                  caseStudies.find((s) => s.img?.startsWith("https://"))?.img || "";
                const newStory = {
                  id: Date.now(),
                  img: cloudFallback,
                  alt: "Success Story",
                  title: "New Client Success Story Headline",
                  desc: "Describe the client, the post-production challenge, and the positive outcome.",
                  link: "/sample-images",
                };
                setCaseStudies([...caseStudies, newStory]);
                showToast("New success story added!");
              }}
              className="px-4 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <i className="fa-solid fa-plus"></i>
              <span>Add Success Story</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Eyebrow Badge</label>
              <input
                type="text"
                value={caseStudiesBadge}
                onChange={(e) => setCaseStudiesBadge(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Section Heading</label>
              <input
                type="text"
                value={caseStudiesHeading}
                onChange={(e) => setCaseStudiesHeading(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
                placeholder="Photo Editing Success Story"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Gallery CTA Button Text</label>
              <input
                type="text"
                value={caseStudiesCtaText}
                onChange={(e) => setCaseStudiesCtaText(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
              />
            </div>
            <IconPicker label="CTA Button Icon" value={caseStudiesCtaIcon} onChange={setCaseStudiesCtaIcon} defaultIcon="fa-solid fa-arrow-right" />
          </div>

          <div className="space-y-6">
            {caseStudies.map((study, idx) => (
              <div
                key={study.id || idx}
                className="p-5 sm:p-6 border border-slate-200 rounded-2xl bg-slate-50/70 hover:border-[#331638]/40 hover:bg-slate-50 transition-all space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-[#331638] text-white flex items-center justify-center text-xs font-black shadow-sm shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-extrabold text-sm text-slate-900 truncate">
                      {study.title || `Story #${idx + 1}`}
                    </span>
                  </div>

                  <ArrayItemActions
                    index={idx}
                    total={caseStudies.length}
                    onMoveUp={() => setCaseStudies(moveArrayItem(caseStudies, idx, -1))}
                    onMoveDown={() => setCaseStudies(moveArrayItem(caseStudies, idx, 1))}
                    onRemove={() => setCaseStudies(removeArrayItem(caseStudies, idx))}
                    removeTitle="Remove Story"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  <div className="md:col-span-4 space-y-3">
                    <div className="w-full aspect-video rounded-xl bg-slate-900 border border-slate-300 overflow-hidden relative flex items-center justify-center shadow-inner">
                      {study.img ? (
                        <img src={study.img} alt={study.alt || study.title} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">No Image</span>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-800">Thumbnail Image URL</label>
                        <ImageUploadButton
                          folder="homepage"
                          label="Upload Thumbnail"
                          currentValue={study.img}
                          onUploadSuccess={(url: string) => {
                            const updated = [...caseStudies];
                            updated[idx].img = url;
                            setCaseStudies(updated);
                            showToast("Success story image uploaded!");
                          }}
                        />
                      </div>
                      <input
                        type="text"
                        value={study.img}
                        onChange={(e) => {
                          const updated = [...caseStudies];
                          updated[idx].img = e.target.value;
                          setCaseStudies(updated);
                        }}
                        className="w-full px-3 py-2 text-xs bg-white text-slate-800 font-mono border border-slate-300 rounded-xl outline-none"
                      />
                    </div>
                  </div>

                  <div className="md:col-span-8 space-y-3.5 text-xs">
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Headline / Title</label>
                      <input
                        type="text"
                        value={study.title}
                        onChange={(e) => {
                          const updated = [...caseStudies];
                          updated[idx].title = e.target.value;
                          setCaseStudies(updated);
                        }}
                        className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
                        placeholder="Headline of the case study..."
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Story Summary / Excerpt</label>
                      <textarea
                        rows={3}
                        value={study.desc}
                        onChange={(e) => {
                          const updated = [...caseStudies];
                          updated[idx].desc = e.target.value;
                          setCaseStudies(updated);
                        }}
                        className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none leading-relaxed"
                        placeholder="Detailed background and results..."
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-slate-800 mb-1">Metric Badge Label</label>
                        <input
                          type="text"
                          value={study.metricBadge || ""}
                          onChange={(e) => {
                            const updated = [...caseStudies];
                            updated[idx] = { ...updated[idx], metricBadge: e.target.value };
                            setCaseStudies(updated);
                          }}
                          className="w-full px-3.5 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                          placeholder="e.g. 15,000+ Assets"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-800 mb-1">Target Page Link</label>
                        <input
                          type="text"
                          value={study.link}
                          onChange={(e) => {
                            const updated = [...caseStudies];
                            updated[idx].link = e.target.value;
                            setCaseStudies(updated);
                          }}
                          className="w-full px-3.5 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                          placeholder="/case-study-image-enhancement"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-800 mb-1">Image Alt Text</label>
                        <input
                          type="text"
                          value={study.alt || ""}
                          onChange={(e) => {
                            const updated = [...caseStudies];
                            updated[idx].alt = e.target.value;
                            setCaseStudies(updated);
                          }}
                          className="w-full px-3.5 py-2 bg-white text-slate-800 font-medium border border-slate-300 rounded-xl outline-none"
                          placeholder="Image descriptive alt text"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ENQUIRY FORM TAB */}
      {activeSection === "enquiry_form" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6 text-xs">
          <div className="border-b border-slate-100 pb-5">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                <i className="fa-solid fa-envelope-open-text"></i>
              </span>
              <h3 className="text-base font-extrabold text-slate-900">
                Homepage Enquiry &amp; Free Trial Form Section
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Configure headings, service scope pills, submit/upload/success icons, and confirmation copy.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Eyebrow Badge</label>
              <input
                type="text"
                value={enquiryBadge}
                onChange={(e) => setEnquiryBadge(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Main Heading</label>
              <input
                type="text"
                value={enquiryHeading}
                onChange={(e) => setEnquiryHeading(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1.5">Subtitle Description</label>
            <textarea
              rows={2}
              value={enquirySubtitle}
              onChange={(e) => setEnquirySubtitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-800 outline-none"
            />
          </div>

          <div className="space-y-3">
            <label className="block font-bold text-slate-800">
              Quick-Select Service Tags ({enquiryScopeTags.length})
            </label>
            <div className="flex flex-wrap gap-2">
              {enquiryScopeTags.map((tag, tIdx) => (
                <div
                  key={`${tag}-${tIdx}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF5FB] border border-[#E2D6E7] text-xs font-bold text-[#331638]"
                >
                  <span>{tag}</span>
                  {tIdx > 0 && (
                    <button
                      type="button"
                      onClick={() => setEnquiryScopeTags(moveArrayItem(enquiryScopeTags, tIdx, -1))}
                      className="text-slate-500 hover:text-[#331638]"
                      title="Move Left"
                    >
                      <i className="fa-solid fa-chevron-left text-[10px]"></i>
                    </button>
                  )}
                  {tIdx < enquiryScopeTags.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setEnquiryScopeTags(moveArrayItem(enquiryScopeTags, tIdx, 1))}
                      className="text-slate-500 hover:text-[#331638]"
                      title="Move Right"
                    >
                      <i className="fa-solid fa-chevron-right text-[10px]"></i>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEnquiryScopeTags(removeArrayItem(enquiryScopeTags, tIdx))}
                    className="text-red-500 hover:text-red-700 ml-0.5"
                    title={`Remove ${tag}`}
                  >
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newScopeTag}
                onChange={(e) => setNewScopeTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const trimmed = newScopeTag.trim();
                    if (trimmed && !enquiryScopeTags.includes(trimmed)) {
                      setEnquiryScopeTags([...enquiryScopeTags, trimmed]);
                      setNewScopeTag("");
                    }
                  }
                }}
                placeholder="Type a new scope tag and click Add..."
                className="flex-1 px-3.5 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = newScopeTag.trim();
                  if (!trimmed) return;
                  if (enquiryScopeTags.includes(trimmed)) {
                    showToast("Tag already exists.", "error");
                    return;
                  }
                  setEnquiryScopeTags([...enquiryScopeTags, trimmed]);
                  setNewScopeTag("");
                }}
                className="px-4 py-2 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <i className="fa-solid fa-plus"></i>
                <span>Add Tag</span>
              </button>
            </div>
            <input
              type="text"
              value={enquiryScopeTags.join(", ")}
              onChange={(e) =>
                setEnquiryScopeTags(
                  e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                )
              }
              placeholder="Or edit comma-separated list..."
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <IconPicker label="Sample Upload Icon" value={enquiryUploadIcon} onChange={setEnquiryUploadIcon} defaultIcon="fa-solid fa-cloud-arrow-up" />
            <IconPicker label="Submit Button Icon" value={enquiryButtonIcon} onChange={setEnquiryButtonIcon} defaultIcon="fa-solid fa-arrow-right" />
            <IconPicker label="Success Check Icon" value={enquirySuccessIcon} onChange={setEnquirySuccessIcon} defaultIcon="fa-solid fa-check" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Submit Button Label</label>
              <input
                type="text"
                value={enquiryButtonText}
                onChange={(e) => setEnquiryButtonText(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Success State Heading</label>
              <input
                type="text"
                value={enquirySuccessHeading}
                onChange={(e) => setEnquirySuccessHeading(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1.5">Success State Message</label>
            <textarea
              rows={2}
              value={enquirySuccessMessage}
              onChange={(e) => setEnquirySuccessMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-800 outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1.5">Privacy / NDA Footnote</label>
            <input
              type="text"
              value={enquirySecurityNote}
              onChange={(e) => setEnquirySecurityNote(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none"
            />
          </div>
        </div>
      )}

      {/* BEFORE & AFTER PORTFOLIO SHOWCASE TAB */}
      {activeSection === "portfolio_showcase" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                  <i className="fa-solid fa-sliders"></i>
                </span>
                <h3 className="text-base font-extrabold text-slate-900">
                  Inspect Real Before &amp; After Precision
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {portfolioItems.length} cards configured
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Edit, reorder, replace, or pick Before &amp; After and 360° showcase cards directly for the Home Page. Click &quot;Save Home Page&quot; to publish your custom order.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
              <button
                type="button"
                onClick={() => loadPortfolioGalleryOptions(true)}
                disabled={syncingPortfolio}
                className="px-3.5 py-2.5 rounded-xl bg-[#FAF5FB] hover:bg-[#EBD8F0] text-[#331638] border border-[#E5D4E8] text-xs font-bold flex items-center gap-2 shadow-xs transition-all whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <i className={`fa-solid ${syncingPortfolio ? "fa-spinner fa-spin" : "fa-arrows-rotate"}`}></i>
                <span>{syncingPortfolio ? "Syncing..." : "Pull from Portfolio Gallery"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const firstGalleryItem = availableGalleryTabs[0]?.items?.[0];
                  const newItem: FeaturedPortfolioItem = {
                    id: `portfolio-${Date.now()}`,
                    category: "HDR Blending",
                    title: "New Before & After Showcase",
                    summary: "Hand-blended post-production showcase item.",
                    beforeSrc: firstGalleryItem?.beforeSrc || "",
                    afterSrc: firstGalleryItem?.afterSrc || "",
                    beforeAlt: "Before editing",
                    afterAlt: "After editing",
                    serviceHref: "/sample-images",
                    iconClass: "fa-solid fa-sliders",
                    viewMode: "comparison",
                  };
                  setPortfolioItems([...portfolioItems, newItem]);
                  showToast("New showcase card added!");
                }}
                className="px-4 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all whitespace-nowrap shrink-0"
              >
                <i className="fa-solid fa-plus"></i>
                <span>Add Showcase Card</span>
              </button>
            </div>
          </div>

          {/* Section Header Copy */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Section Badge</label>
              <input
                type="text"
                value={portfolioBadge}
                onChange={(e) => setPortfolioBadge(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
                placeholder="Interactive Before & After Portfolio"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Heading Line 1</label>
              <input
                type="text"
                value={portfolioHeadingLine1}
                onChange={(e) => setPortfolioHeadingLine1(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
                placeholder="Inspect Real"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Heading Highlight</label>
              <input
                type="text"
                value={portfolioHeadingLine2}
                onChange={(e) => setPortfolioHeadingLine2(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
                placeholder="Before & After Precision"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1.5">Section Subtitle</label>
            <textarea
              rows={2}
              value={portfolioSubtitle}
              onChange={(e) => setPortfolioSubtitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-slate-800 border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
            />
          </div>

          {/* Quick Add from Existing Portfolio Gallery */}
          {availableGalleryTabs.length > 0 && (
            <div className="p-4 rounded-2xl bg-[#FAF5FB] border border-[#E5D4E8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-bold text-[#331638]">Quick-Add Existing Portfolio Item</div>
                <div className="text-[11px] text-slate-600">
                  Pick any image pair already saved in your Portfolio Gallery (including 360° scenes) to add to the Home Page.
                </div>
              </div>
              <select
                value=""
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) return;
                  const [tabId, itemId] = val.split("::");
                  const tab = availableGalleryTabs.find((t) => t.id === tabId);
                  const it = tab?.items?.find((x) => x.id === itemId);
                  if (!tab || !it) return;
                  const is360 =
                    it.viewMode === "360" || /360/i.test(it.title || "");
                  setPortfolioItems([
                    ...portfolioItems,
                    {
                      id: `${it.id || Date.now()}`,
                      category: is360 ? "360° Panorama" : tab.name,
                      title: it.title || tab.name,
                      summary: `Live before & after ${tab.name.toLowerCase()} transformation delivered with calibrated precision.`,
                      beforeSrc: it.panoramaBeforeSrc || it.beforeSrc || "",
                      afterSrc: it.panoramaSrc || it.afterSrc || "",
                      beforeAlt: it.beforeAlt || `${it.title} Before`,
                      afterAlt: it.afterAlt || `${it.title} After`,
                      serviceHref: it.ctaLink || (is360 ? "/real-estate/360-virtual-staging" : "/sample-images"),
                      iconClass: is360 ? "fa-solid fa-street-view" : "fa-solid fa-sliders",
                      viewMode: is360 ? "360" : "comparison",
                    },
                  ]);
                  showToast(`Added "${it.title}" from ${tab.name}!`);
                }}
                className="px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] outline-none sm:max-w-xs w-full"
              >
                <option value="">+ Pick from Portfolio Gallery...</option>
                {availableGalleryTabs.map((tab) => (
                  <optgroup key={tab.id} label={tab.name}>
                    {(tab.items || []).map((it) => (
                      <option key={`${tab.id}::${it.id}`} value={`${tab.id}::${it.id}`}>
                        {it.viewMode === "360" ? "[360°] " : ""}
                        {it.title || it.id}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          )}

          {/* Ordered Cards List */}
          <div className="space-y-5">
            {portfolioItems.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="p-5 sm:p-6 border border-slate-200 rounded-2xl bg-slate-50/70 hover:border-[#331638]/40 hover:bg-slate-50 transition-all space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[#331638] text-white flex items-center justify-center text-xs font-black shadow-sm shrink-0">
                      #{idx + 1}
                    </span>
                    <span className="font-extrabold text-sm text-slate-900 truncate">
                      {item.title || `Showcase Card #${idx + 1}`}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        item.viewMode === "360"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-purple-50 text-[#331638] border border-purple-200"
                      }`}
                    >
                      {item.viewMode === "360" ? "360° Panorama" : "Before / After Slider"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...portfolioItems];
                          [updated[idx - 1], updated[idx]] = [updated[idx], updated[idx - 1]];
                          setPortfolioItems(updated);
                        }}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all"
                        title="Move Up"
                      >
                        <i className="fa-solid fa-arrow-up"></i>
                      </button>
                    )}
                    {idx < portfolioItems.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...portfolioItems];
                          [updated[idx], updated[idx + 1]] = [updated[idx + 1], updated[idx]];
                          setPortfolioItems(updated);
                        }}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all"
                        title="Move Down"
                      >
                        <i className="fa-solid fa-arrow-down"></i>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (portfolioItems.length <= 1) {
                          showToast("At least one showcase item is required", "error");
                          return;
                        }
                        setPortfolioItems(portfolioItems.filter((_, i) => i !== idx));
                      }}
                      className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 flex items-center justify-center text-xs ml-1 shadow-xs transition-all"
                      title="Remove Item"
                    >
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Category Pill</label>
                    <input
                      type="text"
                      value={item.category}
                      onChange={(e) => {
                        const updated = [...portfolioItems];
                        updated[idx] = { ...item, category: e.target.value };
                        setPortfolioItems(updated);
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none focus:border-[#331638]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Card Title</label>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => {
                        const updated = [...portfolioItems];
                        updated[idx] = { ...item, title: e.target.value };
                        setPortfolioItems(updated);
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none focus:border-[#331638]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Display Mode</label>
                    <select
                      value={item.viewMode || "comparison"}
                      onChange={(e) => {
                        const updated = [...portfolioItems];
                        updated[idx] = {
                          ...item,
                          viewMode: e.target.value === "360" ? "360" : "comparison",
                        };
                        setPortfolioItems(updated);
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none focus:border-[#331638]"
                    >
                      <option value="comparison">Before &amp; After Slider</option>
                      <option value="360">360° Synced Panorama</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Summary Description</label>
                  <textarea
                    rows={2}
                    value={item.summary}
                    onChange={(e) => {
                      const updated = [...portfolioItems];
                      updated[idx] = { ...item, summary: e.target.value };
                      setPortfolioItems(updated);
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 outline-none focus:border-[#331638]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2 p-3.5 rounded-xl bg-white border border-slate-200">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800">Before Image (Cloud URL)</label>
                      <ImageUploadButton
                        folder="homepage"
                        currentValue={item.beforeSrc}
                        onUploadSuccess={(url) => {
                          const updated = [...portfolioItems];
                          updated[idx] = { ...item, beforeSrc: url };
                          setPortfolioItems(updated);
                          showToast("Before image uploaded to Cloudinary!");
                        }}
                      />
                    </div>
                    <input
                      type="text"
                      value={item.beforeSrc}
                      onChange={(e) => {
                        const updated = [...portfolioItems];
                        updated[idx] = { ...item, beforeSrc: e.target.value };
                        setPortfolioItems(updated);
                      }}
                      placeholder="https://res.cloudinary.com/..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono text-[11px] text-slate-800 outline-none focus:border-[#331638]"
                    />
                    {item.beforeSrc && (
                      <img
                        src={item.beforeSrc}
                        alt={item.beforeAlt || "Before preview"}
                        className="w-full h-28 object-cover rounded-lg border border-slate-200"
                      />
                    )}
                  </div>

                  <div className="space-y-2 p-3.5 rounded-xl bg-white border border-slate-200">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800">After Image (Cloud URL)</label>
                      <ImageUploadButton
                        folder="homepage"
                        currentValue={item.afterSrc}
                        onUploadSuccess={(url) => {
                          const updated = [...portfolioItems];
                          updated[idx] = { ...item, afterSrc: url };
                          setPortfolioItems(updated);
                          showToast("After image uploaded to Cloudinary!");
                        }}
                      />
                    </div>
                    <input
                      type="text"
                      value={item.afterSrc}
                      onChange={(e) => {
                        const updated = [...portfolioItems];
                        updated[idx] = { ...item, afterSrc: e.target.value };
                        setPortfolioItems(updated);
                      }}
                      placeholder="https://res.cloudinary.com/..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono text-[11px] text-slate-800 outline-none focus:border-[#331638]"
                    />
                    {item.afterSrc && (
                      <img
                        src={item.afterSrc}
                        alt={item.afterAlt || "After preview"}
                        className="w-full h-28 object-cover rounded-lg border border-slate-200"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Explore Service Link</label>
                    <input
                      type="text"
                      value={item.serviceHref}
                      onChange={(e) => {
                        const updated = [...portfolioItems];
                        updated[idx] = { ...item, serviceHref: e.target.value };
                        setPortfolioItems(updated);
                      }}
                      placeholder="/real-estate/hdr-blending"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-xs text-slate-800 outline-none focus:border-[#331638]"
                    />
                  </div>
                  <div>
                    <IconPicker
                      label="Category Badge Icon"
                      value={item.iconClass}
                      onChange={(val) => {
                        const updated = [...portfolioItems];
                        updated[idx] = { ...item, iconClass: val };
                        setPortfolioItems(updated);
                      }}
                      defaultIcon="fa-solid fa-sliders"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 360° VIEWER SECTION TAB */}
      {activeSection === "viewer_360" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                  <i className="fa-solid fa-street-view"></i>
                </span>
                <h3 className="text-base font-extrabold text-slate-900">
                  Interactive 360° Panorama Viewer Sections
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Add a 360° viewer to whichever Home Page section you select and upload your 360° panorama image.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const cloud360Tab = availableGalleryTabs.find(
                  (t) =>
                    (t.id === "360-virtual-staging" ||
                      t.id === "360-enhancement" ||
                      t.name?.toLowerCase().includes("360") ||
                      t.items?.some((item) => item.viewMode === "360" || item.panoramaSrc)) &&
                    Array.isArray(t.items) &&
                    t.items.length > 0
                );
                const first360Item =
                  cloud360Tab?.items?.find((item) => item.viewMode === "360" || item.panoramaSrc) ||
                  cloud360Tab?.items?.[0];
                const candidateAfter = first360Item?.panoramaSrc || first360Item?.afterSrc;
                const candidateBefore =
                  first360Item?.panoramaBeforeSrc || first360Item?.beforeSrc;
                const fallbackAfter =
                  viewer360Blocks.find((b) => b.imageSrc?.startsWith("https://"))?.imageSrc ||
                  (candidateAfter?.startsWith("https://") ? candidateAfter : "") ||
                  "";
                const fallbackBefore =
                  viewer360Blocks.find((b) => b.beforeImageSrc?.startsWith("https://"))
                    ?.beforeImageSrc ||
                  (candidateBefore?.startsWith("https://") ? candidateBefore : "") ||
                  "";
                const newBlock: Viewer360BlockConfig = {
                  id: `viewer360-${Date.now()}`,
                  enabled: true,
                  targetSection: "portfolio_showcase",
                  badge: "Interactive 360° Showcase",
                  title: "Explore Our 360° Virtual Staging & Panorama Editing",
                  description: "Drag or swipe around to inspect realistic 360° lighting, depth, and spatial detail.",
                  imageSrc: fallbackAfter,
                  beforeImageSrc: fallbackBefore,
                  autoRotate: true,
                  ctaText: "Order 360° Editing",
                  ctaLink: "/contact-us",
                };
                setViewer360Blocks([...viewer360Blocks, newBlock]);
                showToast("360° Viewer block added! Remember to click Save Home Page.");
              }}
              className="px-4 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <i className="fa-solid fa-plus"></i>
              <span>Add 360° Viewer Block</span>
            </button>
          </div>

          {viewer360Blocks.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
              <i className="fa-solid fa-street-view text-3xl text-[#331638]/40"></i>
              <p className="font-bold text-slate-700 text-sm">No 360° Viewer blocks configured on the Home Page yet.</p>
              <p className="text-slate-500">Click &ldquo;Add 360° Viewer Block&rdquo;, select which section you want it in, and upload your 360° image.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {viewer360Blocks.map((block, bIdx) => (
                <div
                  key={block.id || bIdx}
                  className="p-5 sm:p-6 border border-slate-200 rounded-2xl bg-slate-50/70 space-y-4 shadow-sm"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3 flex-wrap gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-[#331638] text-white flex items-center justify-center font-black">
                        {bIdx + 1}
                      </span>
                      <span className="font-extrabold text-sm text-slate-900">
                        {block.title || `360° Viewer #${bIdx + 1}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold text-slate-700">
                        <input
                          type="checkbox"
                          checked={block.enabled !== false}
                          onChange={(e) => {
                            const next = [...viewer360Blocks];
                            next[bIdx] = { ...next[bIdx], enabled: e.target.checked };
                            setViewer360Blocks(next);
                          }}
                          className="rounded border-slate-300 text-[#331638]"
                        />
                        <span>Enabled</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold text-slate-700">
                        <input
                          type="checkbox"
                          checked={block.autoRotate !== false}
                          onChange={(e) => {
                            const next = [...viewer360Blocks];
                            next[bIdx] = { ...next[bIdx], autoRotate: e.target.checked };
                            setViewer360Blocks(next);
                          }}
                          className="rounded border-slate-300 text-[#331638]"
                        />
                        <span>Auto-Rotate</span>
                      </label>
                      <ArrayItemActions
                        index={bIdx}
                        total={viewer360Blocks.length}
                        onMoveUp={() =>
                          setViewer360Blocks(moveArrayItem(viewer360Blocks, bIdx, -1))
                        }
                        onMoveDown={() =>
                          setViewer360Blocks(moveArrayItem(viewer360Blocks, bIdx, 1))
                        }
                        onRemove={() =>
                          setViewer360Blocks(removeArrayItem(viewer360Blocks, bIdx))
                        }
                        removeTitle="Remove 360° Block"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-bold text-slate-800 mb-1.5">
                        Target Home Page Section
                      </label>
                      <select
                        value={block.targetSection || "portfolio_showcase"}
                        onChange={(e) => {
                          const next = [...viewer360Blocks];
                          next[bIdx] = { ...next[bIdx], targetSection: e.target.value };
                          setViewer360Blocks(next);
                        }}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                      >
                        <option value="hero_below">Below Hero Section</option>
                        <option value="portfolio_showcase">Below Portfolio Showcase</option>
                        <option value="about_intro">Below About Section</option>
                        <option value="get_started_cta">Below Get Started Bar</option>
                        <option value="services_showcase">Below Services Showcase</option>
                        <option value="home_testimonials">Below Client Testimonials</option>
                        <option value="faqs">Below FAQ Section</option>
                        <option value="enquiry_form">Below Enquiry Form</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-800 mb-1.5">Eyebrow Badge</label>
                      <input
                        type="text"
                        value={block.badge || ""}
                        onChange={(e) => {
                          const next = [...viewer360Blocks];
                          next[bIdx] = { ...next[bIdx], badge: e.target.value };
                          setViewer360Blocks(next);
                        }}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-800 mb-1.5">Section Heading</label>
                      <input
                        type="text"
                        value={block.title || ""}
                        onChange={(e) => {
                          const next = [...viewer360Blocks];
                          next[bIdx] = { ...next[bIdx], title: e.target.value };
                          setViewer360Blocks(next);
                        }}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1.5">Description</label>
                    <textarea
                      rows={2}
                      value={block.description || ""}
                      onChange={(e) => {
                        const next = [...viewer360Blocks];
                        next[bIdx] = { ...next[bIdx], description: e.target.value };
                        setViewer360Blocks(next);
                      }}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-800 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-slate-800">360° Panorama Image</span>
                        <ImageUploadButton
                          folder="panorama360"
                          label="Upload 360° Image"
                          currentValue={block.imageSrc}
                          onUploadSuccess={(url) => {
                            const next = [...viewer360Blocks];
                            next[bIdx] = { ...next[bIdx], imageSrc: url };
                            setViewer360Blocks(next);
                            showToast("360° panorama image uploaded!");
                          }}
                        />
                      </div>
                      {block.imageSrc && (
                        <div className="w-full aspect-[2/1] bg-slate-900 rounded-xl overflow-hidden border border-slate-200">
                          <img src={block.imageSrc} alt="360 preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <input
                        type="text"
                        value={block.imageSrc || ""}
                        onChange={(e) => {
                          const next = [...viewer360Blocks];
                          next[bIdx] = { ...next[bIdx], imageSrc: e.target.value };
                          setViewer360Blocks(next);
                        }}
                        placeholder="https://res.cloudinary.com/..."
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                      />
                    </div>

                    <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-slate-800">Optional Before 360° Image</span>
                        <ImageUploadButton
                          folder="panorama360"
                          label="Upload Before 360°"
                          currentValue={block.beforeImageSrc}
                          onUploadSuccess={(url) => {
                            const next = [...viewer360Blocks];
                            next[bIdx] = { ...next[bIdx], beforeImageSrc: url };
                            setViewer360Blocks(next);
                            showToast("Before 360° panorama image uploaded!");
                          }}
                        />
                      </div>
                      {block.beforeImageSrc && (
                        <div className="w-full aspect-[2/1] bg-slate-900 rounded-xl overflow-hidden border border-slate-200">
                          <img src={block.beforeImageSrc} alt="Before 360 preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <input
                        type="text"
                        value={block.beforeImageSrc || ""}
                        onChange={(e) => {
                          const next = [...viewer360Blocks];
                          next[bIdx] = { ...next[bIdx], beforeImageSrc: e.target.value };
                          setViewer360Blocks(next);
                        }}
                        placeholder="Optional empty/raw 360° image URL"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-800 mb-1.5">Optional CTA Button Text</label>
                      <input
                        type="text"
                        value={block.ctaText || ""}
                        onChange={(e) => {
                          const next = [...viewer360Blocks];
                          next[bIdx] = { ...next[bIdx], ctaText: e.target.value };
                          setViewer360Blocks(next);
                        }}
                        placeholder="e.g. Order 360° Editing"
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-800 mb-1.5">Optional CTA Link</label>
                      <input
                        type="text"
                        value={block.ctaLink || ""}
                        onChange={(e) => {
                          const next = [...viewer360Blocks];
                          next[bIdx] = { ...next[bIdx], ctaLink: e.target.value };
                          setViewer360Blocks(next);
                        }}
                        placeholder="/contact-us"
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl font-mono text-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <span className="block font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                      Live 360° Interactive Preview (Drag to Move &amp; Inspect)
                    </span>
                    <Panorama360Viewer
                      src={block.imageSrc || ""}
                      beforeSrc={block.beforeImageSrc}
                      title={block.title}
                      autoRotate={block.autoRotate !== false}
                      heightClass="h-[260px] sm:h-[320px]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom Sticky Action Bar */}
      <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <i className="fa-solid fa-circle-info text-[#331638]"></i>
          <span>Make sure to click <strong>Save Home Page</strong> to persist all updates to PostgreSQL.</span>
        </div>
        <button
          type="button"
          onClick={() => handleSaveAll()}
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#331638] to-[#5B2866] hover:from-[#4A2052] hover:to-[#6B3278] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-[#331638]/20 transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
          <span>{saving ? "Saving Changes..." : "Save Home Page"}</span>
        </button>
      </div>
    </div>
  );
};
