import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { GEO_SHOW_PRICING_HEADER } from "@/lib/geoPricing";
import "./globals.css";
import { AuthProvider } from "@/hooks/useAuth";
import { SiteShell } from "@/components/layout/SiteShell";
import { SettingsProvider } from "@/context/SettingsContext";
import { FadeInObserver } from "@/components/smartphoto/FadeInObserver";
import {
  DEFAULT_OG_IMAGE,
  SEO_KEYWORDS,
  SITE_BRAND_ALT_NAME,
  SITE_BRAND_NAME,
  SITE_URL,
} from "@/lib/seo";
import { getServices, getSettings } from "@/lib/api/content";
import { serializeJsonLd } from "@/lib/jsonLd";
import { COMPANY_FACTS } from "@/constants/companyFacts";
import {
  normalizeSafeSocialUrl,
  sanitizeFooterLocations,
  sanitizePublicText,
  sanitizeSiteSettings,
} from "@/lib/strict/freshDataValidator";

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#160819",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "One Nine Image Services | Outsource Photo Editing & 360 Virtual Staging",
    template: "%s",
  },
  description:
    "One Nine Image Services is a trusted photo editing outsourcing company offering real estate photo editing, HDR blending, sky replacement, digital declutter, day to twilight, virtual staging, 360 virtual staging, portrait retouching, clipping path, background removal, e-commerce product photo editing, 360 panorama editing, and wedding post-production.",
  keywords: SEO_KEYWORDS,
  // No root canonical/OG url: each route sets its own via lib/seo helpers
  // (getDynamicPageMetadata / getDynamicServiceMetadata), so inner pages
  // never inherit the homepage canonical.
  openGraph: {
    title: "One Nine Image Services | Outsource Photo Editing & 360 Virtual Staging",
    description:
      "Trusted global photo editing outsourcing company for real estate HDR, 360 virtual staging, clipping paths, portrait retouching, and e-commerce product imagery.",
    siteName: SITE_BRAND_NAME,
    locale: "en_US",
    type: "website",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: SITE_BRAND_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "One Nine Image Services | Outsource Photo Editing & 360 Virtual Staging",
    description:
      "Real estate photo editing, 360 virtual staging, clipping path, portrait retouching, and e-commerce post-production in 12–24 hours.",
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.png?v=2", type: "image/png" },
      { url: "/favicon.ico?v=2" },
    ],
    shortcut: "/favicon.png?v=2",
    apple: "/favicon.png?v=2",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [rawSettings, initialServices, requestHeaders] = await Promise.all([
    getSettings(),
    getServices(),
    headers(),
  ]);
  // Middleware geo decision: pricing hidden for India, shown elsewhere.
  const showPricing =
    requestHeaders.get(GEO_SHOW_PRICING_HEADER) !== "hide";
  const { clean: initialSettings } = sanitizeSiteSettings(rawSettings);

  const dynamicLocations = sanitizeFooterLocations(
    initialSettings?.footer_locations_json?.value
  );

  const socialUrls = [
    initialSettings?.footer_social_facebook?.value,
    initialSettings?.footer_social_instagram?.value,
    initialSettings?.footer_social_twitter?.value,
    initialSettings?.footer_social_linkedin?.value,
    initialSettings?.footer_social_pinterest?.value,
  ]
    .map((u) => normalizeSafeSocialUrl(u))
    .filter((u): u is string => Boolean(u));

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_BRAND_NAME,
        alternateName: [SITE_BRAND_ALT_NAME, "One Nine"],
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "ProfessionalService",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_BRAND_NAME,
        alternateName: [SITE_BRAND_ALT_NAME, "One Nine"],
        url: SITE_URL,
        logo: `${SITE_URL}/images/onenine-logo-dark.png`,
        image: DEFAULT_OG_IMAGE,
        email: sanitizePublicText(
          initialSettings?.contact_email?.value,
          COMPANY_FACTS.contact.email,
          "contact_email"
        ),
        telephone: sanitizePublicText(
          initialSettings?.contact_phone?.value,
          COMPANY_FACTS.contact.phone,
          "contact_phone"
        ),
        description:
          "Outsourced photo editing company delivering real estate HDR blending, 360 virtual staging, clipping paths, portrait retouching, e-commerce imagery, and wedding post-production.",
        ...(dynamicLocations.length > 0
          ? {
              address: dynamicLocations
                .filter((loc) => loc?.address)
                .map((loc) => ({
                  "@type": "PostalAddress",
                  name: loc.title || "Office",
                  streetAddress: loc.address,
                })),
            }
          : {}),
        ...(socialUrls.length > 0 ? { sameAs: socialUrls } : {}),
        serviceType: [
          "Real Estate Photo Editing",
          "360 Virtual Staging",
          "Virtual Staging Services",
          "Real Estate HDR Blending Services",
          "Clipping Path Services",
          "Portrait Retouching",
          "E-Commerce Product Photo Editing",
          "Wedding Photo Post Processing",
        ],
      },
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap"
        />
        <link rel="stylesheet" href="/css/fonts.css" />
        <link rel="stylesheet" href="/css/bootstrap.min.css" />
        <link rel="stylesheet" href="/css/all.min.css" />
        <link rel="stylesheet" href="/css/style.css" />
        <link rel="stylesheet" href="/css/new-template.css" />
        <link rel="stylesheet" href="/css/support-style.css" />
        <link rel="stylesheet" href="/css/swiper-bundle.min.css" />
        <link rel="stylesheet" href="/css/homepage.css" />
        <link rel="stylesheet" href="/css/contact-us.css" />
        <link rel="stylesheet" href="/css/about-us.css" />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
        />
      </head>
      <body className="font-sans antialiased text-[var(--text-primary)] bg-[var(--background)]" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd) }}
        />
        <AuthProvider>
          <SettingsProvider initialSettings={initialSettings}>
            <FadeInObserver />
            <SiteShell initialServices={initialServices} showPricing={showPricing}>{children}</SiteShell>
          </SettingsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
