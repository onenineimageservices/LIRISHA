import type { Metadata } from "next";
import { PortfolioGallery } from "@/components/smartphoto/PortfolioGallery";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { StrictPageGuard } from "@/components/strict/StrictPageGuard";
import {
  getGalleryTabsResult,
  getPageContentResult,
  getSettingsResult,
} from "@/lib/api/content";
import { getDynamicPageMetadata } from "@/lib/seo";
import {
  evaluateStrictPageGate,
  extractImageUrlsFromGalleryTabs,
  extractImageUrlsFromPage,
} from "@/lib/strict/strictContentGuard";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return await getDynamicPageMetadata(
    "sample-images",
    "Sample Images & Portfolio Gallery | One Nine",
    "Sample images for image clipping, image manipulation, Panorama 360, photo restoration, portrait and real estate imaging services from One Nine."
  );
}

export default async function SampleImagesRoutePage() {
  const [tabsRes, pageRes, settingsRes] = await Promise.all([
    getGalleryTabsResult(),
    getPageContentResult("sample-images"),
    getSettingsResult(),
  ]);

  const imageUrls = Array.from(
    new Set([
      ...extractImageUrlsFromGalleryTabs(tabsRes.data),
      ...extractImageUrlsFromPage(pageRes.data),
    ])
  );

  const gate = await evaluateStrictPageGate({
    route: "/sample-images",
    pageLabel: "Sample Portfolio Gallery",
    backendChecks: [
      {
        name: "Portfolio Gallery Tabs",
        endpoint: "/gallery",
        result: tabsRes,
      },
      {
        name: "Sample Images Page CMS",
        endpoint: "/pages/sample-images",
        result: pageRes,
        requireNonEmpty: false,
      },
      {
        name: "Site Settings",
        endpoint: "/settings",
        result: settingsRes,
      },
    ],
    imageUrls,
    requireCloudImages: true,
    triggerSource: "ssr_gate",
  });

  if (!gate.ok) {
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
    <StrictPageGuard pageLabel="Sample Portfolio Gallery">
      <PortfolioGallery
        initialTabs={tabsRes.data ?? []}
        initialPage={pageRes.data}
      />
    </StrictPageGuard>
  );
}
