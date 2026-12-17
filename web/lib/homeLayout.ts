export type HomeSectionKey =
  | "hero"
  | "hero_blend"
  | "about_intro"
  | "get_started_cta"
  | "services_showcase"
  | "portfolio_showcase"
  | "home_testimonials"
  | "case_studies"
  | "faqs"
  | "enquiry_form";

export interface HomeSectionLayoutItem {
  key: HomeSectionKey;
  label: string;
  description: string;
  enabled: boolean;
}

export interface HeroMarqueeItem {
  label: string;
  href: string;
}

export const DEFAULT_HERO_MARQUEE_ITEMS: HeroMarqueeItem[] = [
  { label: "HDR Exposure Blending", href: "#before-after-portfolio" },
  { label: "Virtual Staging", href: "#before-after-portfolio" },
  { label: "Day-to-Dusk Conversion", href: "#before-after-portfolio" },
  { label: "Object Removal", href: "#before-after-portfolio" },
  { label: "Window Masking", href: "#before-after-portfolio" },
  { label: "Perspective Correction", href: "#before-after-portfolio" },
  { label: "Editorial Skin Retouching", href: "/portrait" },
  { label: "Handcrafted Pen Clipping", href: "/image-clipping" },
];

export const DEFAULT_HOME_SECTION_LAYOUT: HomeSectionLayoutItem[] = [
  {
    key: "hero",
    label: "Hero Carousel & Trust Badges",
    description: "Top full-width hero slider, CTAs, and trust highlights.",
    enabled: true,
  },
  {
    key: "hero_blend",
    label: "Studio Lens Horizon & Craft Ribbon",
    description: "Curved dark-to-light horizon and scrolling studio specialties marquee.",
    enabled: true,
  },
  {
    key: "about_intro",
    label: "About One Nine Intro",
    description: "Company introduction, core pillars, and dual call-to-action buttons.",
    enabled: true,
  },
  {
    key: "get_started_cta",
    label: "Get Started Bar",
    description: "Compact contact strip with email, phone, and quick action button.",
    enabled: true,
  },
  {
    key: "services_showcase",
    label: "Services Cards Showcase",
    description: "Interactive service specialty cards linking to sub-pages.",
    enabled: true,
  },
  {
    key: "portfolio_showcase",
    label: "Before & After Portfolio",
    description: "Interactive comparison sliders and featured 360° viewer showcase.",
    enabled: true,
  },
  {
    key: "home_testimonials",
    label: "Client Reviews & Testimonials",
    description: "Verified client quotes, 5-star ratings, and reviewer profiles.",
    enabled: true,
  },
  {
    key: "case_studies",
    label: "Success Stories & Case Studies",
    description: "Editorial before/after transformation stories with client results.",
    enabled: false,
  },
  {
    key: "faqs",
    label: "Frequently Asked Questions",
    description: "Expandable accordion answering pricing, turnaround, and NDA queries.",
    enabled: true,
  },
  {
    key: "enquiry_form",
    label: "Free Trial & Enquiry Form",
    description: "Bottom conversion section for test file uploads and scope selection.",
    enabled: true,
  },
];

const DEFAULT_META_BY_KEY: Record<HomeSectionKey, Omit<HomeSectionLayoutItem, "enabled">> =
  DEFAULT_HOME_SECTION_LAYOUT.reduce(
    (acc, item) => {
      acc[item.key] = {
        key: item.key,
        label: item.label,
        description: item.description,
      };
      return acc;
    },
    {} as Record<HomeSectionKey, Omit<HomeSectionLayoutItem, "enabled">>
  );

/**
 * Merges saved section layout entries with canonical HomeSectionKey definitions so
 * ordering and enabled flags persist while new section keys remain available.
 */
export function normalizeHomeSectionLayout(savedItems?: unknown): HomeSectionLayoutItem[] {
  if (!Array.isArray(savedItems) || savedItems.length === 0) {
    return DEFAULT_HOME_SECTION_LAYOUT.map((item) => ({ ...item }));
  }

  const seen = new Set<HomeSectionKey>();
  const normalized: HomeSectionLayoutItem[] = [];

  for (const raw of savedItems) {
    if (!raw || typeof raw !== "object") continue;
    const key = (raw as { key?: unknown }).key as HomeSectionKey | undefined;
    if (!key || !(key in DEFAULT_META_BY_KEY) || seen.has(key)) continue;
    seen.add(key);
    const meta = DEFAULT_META_BY_KEY[key];
    const customLabel =
      typeof (raw as { label?: unknown }).label === "string" &&
      (raw as { label: string }).label.trim()
        ? (raw as { label: string }).label
        : meta.label;
    normalized.push({
      key,
      label: customLabel,
      description: meta.description,
      enabled: (raw as { enabled?: unknown }).enabled !== false,
    });
  }

  for (const fallback of DEFAULT_HOME_SECTION_LAYOUT) {
    if (!seen.has(fallback.key)) {
      normalized.push({ ...fallback });
    }
  }

  return normalized;
}
