import type { Metadata } from "next";
import { SubServiceDetailContent } from "@/components/smartphoto/SubServiceDetailContent";
import { FAQSection } from "@/components/smartphoto/FAQSection";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { StrictPageGuard } from "@/components/strict/StrictPageGuard";
import { getServiceResultBySlug, getSettingsResult } from "@/lib/api/content";
import {
  evaluateStrictPageGate,
  extractImageUrlsFromSubService,
} from "@/lib/strict/strictContentGuard";
import { DEFAULT_OG_IMAGE, SEO_KEYWORDS, SITE_BRAND_NAME, SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `360 Virtual Staging Services | Real Estate 360° Furniture Staging | ${SITE_BRAND_NAME}`,
  description:
    "Photorealistic 360 Virtual Staging services by One Nine Image Services. Furnish vacant 360° equirectangular panoramas and virtual tours with designer 3D furniture in 12–24 hours.",
  keywords: [
    "360 Virtual Staging",
    "360 Virtual Staging services",
    "360 degree virtual staging",
    "virtual staging 360 tour",
    "Matterport virtual staging",
    ...SEO_KEYWORDS,
  ],
  alternates: {
    canonical: "/real-estate/360-virtual-staging",
  },
  openGraph: {
    title: `360 Virtual Staging Services | ${SITE_BRAND_NAME}`,
    description:
      "Transform empty 360° property panoramas into photorealistic furnished rooms for Matterport, Kuula, CloudPano, and Zillow 3D virtual tours.",
    url: `${SITE_URL}/real-estate/360-virtual-staging`,
    siteName: SITE_BRAND_NAME,
    type: "website",
    images: [
      {
        url: `${SITE_URL}/Portfolio/Real%20Estate/360%20Virtual%20Staging/bedroom1_final.jpg`,
        alt: "360 Virtual Staging Before and After Real Estate Panorama",
      },
      {
        url: DEFAULT_OG_IMAGE,
        alt: SITE_BRAND_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `360 Virtual Staging Services | ${SITE_BRAND_NAME}`,
    description:
      "Photorealistic 360° virtual staging for vacant real estate panoramas in 12–24 hours.",
  },
};

const virtualStaging360Faqs = [
  {
    question: "What is 360 Virtual Staging and how does it work?",
    answer:
      "360 Virtual Staging adds photorealistic 3D furniture, decor, rugs, and lighting directly inside 360° equirectangular panoramas while preserving true spherical perspective, natural shadows, and window reflections.",
  },
  {
    question: "Which 360° cameras and virtual tour platforms are supported?",
    answer:
      "We accept 360° equirectangular JPEGs or stitched captures from Ricoh Theta, Insta360, Matterport, and DSLR spherical rigs, and deliver tour-ready panoramas compatible with Kuula, CloudPano, Zillow 3D Home, and custom web players.",
  },
  {
    question: "How fast is your 360 Virtual Staging turnaround time?",
    answer:
      "Most 360 Virtual Staging orders are delivered within 12 to 24 hours, including unlimited revisions for furniture layout, interior style, or color adjustments.",
  },
  {
    question: "What interior design styles can we choose for 360 Virtual Staging?",
    answer:
      "You can request Modern, Contemporary Luxury, Scandinavian, Coastal, Farmhouse, Industrial, or Transitional styling matched to your property architecture and target buyer profile.",
  },
];

export default async function VirtualStaging360Page() {
  const [res, settingsRes] = await Promise.all([
    getServiceResultBySlug("real-estate"),
    getSettingsResult(),
  ]);

  const category = res.data;
  const matched = category?.subServices?.find(
    (s) =>
      s.id === "360-virtual-staging" ||
      (s.link && s.link.replace(/\.php$/, "").endsWith("360-virtual-staging"))
  );

  const gate = await evaluateStrictPageGate({
    route: "/real-estate/360-virtual-staging",
    pageLabel: matched?.name || "360° Virtual Staging Services",
    backendChecks: [
      {
        name: "Real Estate Service",
        endpoint: "/services/real-estate",
        result: res,
      },
      {
        name: "Site Settings",
        endpoint: "/settings",
        result: settingsRes,
      },
    ],
    imageUrls: extractImageUrlsFromSubService(matched, category),
    requireCloudImages: true,
    triggerSource: "ssr_gate",
  });

  if (!gate.ok || !category) {
    return (
      <BackendMaintenanceState
        badge={gate.badge}
        title={gate.title}
        message={gate.message}
        errorCode={gate.errorCode}
        alertPayload={gate.alertInput}
      />
    );
  }

  return (
    <StrictPageGuard pageLabel={matched?.name || "360° Virtual Staging Services"}>
      <SubServiceDetailContent
        categorySlug="real-estate"
        subServiceSlug="360-virtual-staging"
        title="360° Virtual Staging Services"
        tagline="Photorealistic 360 Virtual Staging & Designer Furniture Placement Inside Panoramic Tours"
        description="Transform vacant 360° equirectangular panoramas into warmly furnished, buyer-ready virtual spaces. Our 360 Virtual Staging specialists match perspective curvature, natural window lighting, and realistic surface shadows across the full spherical field of view."
        beforeSrc={matched?.beforeSrc}
        afterSrc={matched?.afterSrc}
        parentCategory={category}
        features={[
          "True 360° spherical perspective & scale-accurate furniture placement",
          "Natural lighting, reflections, and floor shadow integration",
          "Design styles: Modern, Luxury, Scandinavian, Coastal & Farmhouse",
          "Compatible with Matterport, Kuula, CloudPano, and Zillow 3D",
          "Unlimited revisions with 12–24 hour turnaround",
        ]}
      />
      <FAQSection
        initialFaqs={virtualStaging360Faqs}
        badge="360° Staging FAQ"
        heading="360 Virtual Staging Questions"
        subtitle="Everything real estate photographers, brokerages, and 360° tour creators ask before starting."
      />
    </StrictPageGuard>
  );
}
