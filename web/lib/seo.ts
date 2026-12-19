import type { Metadata } from "next";
import { getPageContent, getServiceBySlug } from "./api/content";
import { COMPANY_FACTS } from "@/constants/companyFacts";
import { hasLegacyData } from "@/lib/strict/freshDataValidator";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || COMPANY_FACTS.siteUrl
).replace(/\/+$/, "");

export const SITE_BRAND_NAME = COMPANY_FACTS.brandName;
export const SITE_BRAND_ALT_NAME = COMPANY_FACTS.brandAltName;
export const DEFAULT_OG_IMAGE = `${SITE_URL}/images/onenine-og.png`;

export const SEO_KEYWORDS: string[] = [
  "One Nine Image Services",
  "One Nine Image Editing Services",
  "Outsource Image Editing Services",
  "outsourcing photo editing services",
  "Photo Editing Services",
  "image editing services",
  "image editing company",
  "Real estate photo editing",
  "Real estate Image editing",
  "Property photo editing",
  "Real Estate HDR Blending services",
  "Sky replacement services",
  "Item Removal",
  "Digital Declutter",
  "Day to Twilight",
  "portrait retouching",
  "clipping path service",
  "Image clipping",
  "photo clipping services",
  "Background removal",
  "Background replacement services",
  "Cut out image",
  "Ecommerce photo editing",
  "Product Photo Editing",
  "360 panorama photo editor",
  "360 Virtual Staging",
  "360 Virtual Staging services",
  "Virtual Staging services",
  "Virtual Renovation",
  "Virtual Home Staging",
  "Virtual Furniture",
  "Wedding Photo Editing",
  "Wedding Image Editing",
  "Image Enhancement",
];

function normalizeBrandTitle(title: string): string {
  const normalized = title
    .replace(
      /\b(?:SmartPHOTOeditors|SmartPhotoEditors|Smart\s*Photo\s*Editors|Smart\s*Photo\s*Edits|smartphotoediting|LIRISHA)\b/gi,
      "One Nine Image Services"
    )
    .replace(/Â©/g, "©")
    .trim();
  if (!normalized || hasLegacyData(normalized, "seo.title")) return SITE_BRAND_NAME;
  if (!/\bOne Nine\b/i.test(normalized)) {
    return `${normalized} | ${SITE_BRAND_NAME}`;
  }
  return normalized;
}

function buildCanonicalPath(slug: string): string {
  const clean = slug.replace(/^\/+|\/+$/g, "").replace(/\.php$/i, "");
  if (!clean || clean === "home") return "/";
  return `/${clean}`;
}

/**
 * Dynamically resolves SEO and meta tags for pages configured in Admin Studio.
 * Fetches page content (title, metaDescription) from PostgreSQL via API,
 * falling back gracefully to defaults if the API is offline.
 */
export async function getDynamicPageMetadata(
  slug: string,
  defaultTitle: string,
  defaultDescription: string
): Promise<Metadata> {
  const fallbackTitle = normalizeBrandTitle(defaultTitle);
  const canonicalPath = buildCanonicalPath(slug);
  const canonicalUrl = `${SITE_URL}${canonicalPath === "/" ? "" : canonicalPath}`;

  try {
    const page = await getPageContent(slug);
    const title = normalizeBrandTitle(page?.title?.trim() || defaultTitle);
    const description = (page?.metaDescription?.trim() || defaultDescription).replace(
      /\b(?:SmartPHOTOeditors|SmartPhotoEditors|Smart\s*Photo\s*Editors|LIRISHA)\b/gi,
      "One Nine Image Services"
    );

    return {
      title,
      description,
      keywords: SEO_KEYWORDS,
      alternates: {
        canonical: canonicalPath,
      },
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: SITE_BRAND_NAME,
        locale: "en_US",
        type: "website",
        images: [
          {
            url: DEFAULT_OG_IMAGE,
            width: 1200,
            height: 630,
            alt: `${SITE_BRAND_NAME} — Outsourced Photo Editing`,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [DEFAULT_OG_IMAGE],
      },
    };
  } catch {
    return {
      title: fallbackTitle,
      description: defaultDescription.replace(
        /\b(?:SmartPHOTOeditors|SmartPhotoEditors|Smart\s*Photo\s*Editors|LIRISHA)\b/gi,
        "One Nine Image Services"
      ),
      keywords: SEO_KEYWORDS,
      alternates: {
        canonical: canonicalPath,
      },
    };
  }
}

/**
 * Dynamically resolves SEO and meta tags for service pages.
 * Prioritizes custom page overrides from Admin, then service category database entity,
 * and falls back gracefully to defaults.
 */
export async function getDynamicServiceMetadata(
  slug: string,
  defaultTitle: string,
  defaultDescription: string
): Promise<Metadata> {
  const fallbackTitle = normalizeBrandTitle(defaultTitle);
  const cleanDefaultDesc = defaultDescription.replace(
    /\b(?:SmartPHOTOeditors|SmartPhotoEditors|Smart\s*Photo\s*Editors|LIRISHA)\b/gi,
    "One Nine Image Services"
  );
  const canonicalPath = buildCanonicalPath(slug);
  const canonicalUrl = `${SITE_URL}${canonicalPath === "/" ? "" : canonicalPath}`;

  try {
    const page = await getPageContent(slug);
    if (page?.title || page?.metaDescription) {
      const title = normalizeBrandTitle(page?.title?.trim() || defaultTitle);
      const description = (page?.metaDescription?.trim() || cleanDefaultDesc).replace(
        /\b(?:SmartPHOTOeditors|SmartPhotoEditors|Smart\s*Photo\s*Editors|LIRISHA)\b/gi,
        "One Nine Image Services"
      );
      return {
        title,
        description,
        keywords: SEO_KEYWORDS,
        alternates: { canonical: canonicalPath },
        openGraph: {
          title,
          description,
          url: canonicalUrl,
          siteName: SITE_BRAND_NAME,
          locale: "en_US",
          type: "website",
          images: [
            {
              url: DEFAULT_OG_IMAGE,
              width: 1200,
              height: 630,
              alt: title,
            },
          ],
        },
        twitter: {
          card: "summary_large_image",
          title,
          description,
          images: [DEFAULT_OG_IMAGE],
        },
      };
    }
    const service = await getServiceBySlug(slug);
    const title = normalizeBrandTitle(
      service?.name ? `${service.name} | ${SITE_BRAND_NAME}` : defaultTitle
    );
    const description = (service?.tagline || service?.shortDesc || cleanDefaultDesc).replace(
      /\b(?:SmartPHOTOeditors|SmartPhotoEditors|Smart\s*Photo\s*Editors|LIRISHA)\b/gi,
      "One Nine Image Services"
    );
    const heroImg = service?.heroImage || "";
    const isCustomServiceOg =
      Boolean(heroImg) &&
      !/lirisha|camera-logo|SPE-logo|banner-bg|placeholder/i.test(heroImg);
    const ogImage =
      isCustomServiceOg && heroImg.startsWith("http")
        ? heroImg
        : isCustomServiceOg && heroImg.startsWith("/")
        ? `${SITE_URL}${heroImg}`
        : DEFAULT_OG_IMAGE;

    return {
      title,
      description,
      keywords: SEO_KEYWORDS,
      alternates: { canonical: canonicalPath },
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: SITE_BRAND_NAME,
        locale: "en_US",
        type: "website",
        images: [
          {
            url: ogImage,
            ...(ogImage === DEFAULT_OG_IMAGE ? { width: 1200, height: 630 } : {}),
            alt: title,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImage],
      },
    };
  } catch {
    return {
      title: fallbackTitle,
      description: cleanDefaultDesc,
      keywords: SEO_KEYWORDS,
      alternates: { canonical: canonicalPath },
    };
  }
}
