import type { Metadata } from "next";
import { ServicesContent } from "@/components/smartphoto/ServicesContent";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { StrictPageGuard } from "@/components/strict/StrictPageGuard";
import {
  getPageContentResult,
  getServicesResult,
  getSettingsResult,
} from "@/lib/api/content";
import { getDynamicPageMetadata } from "@/lib/seo";
import {
  evaluateStrictPageGate,
  extractImageUrlsFromPage,
  extractImageUrlsFromServices,
} from "@/lib/strict/strictContentGuard";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return await getDynamicPageMetadata(
    "services",
    "Professional Image Editing Services | One Nine",
    "Explore full-spectrum image editing solutions: Real Estate HDR, Portrait Retouching, Handcrafted Clipping Paths, Fashion Ghost Mannequin, Jewelry Polish, and Photo Restoration."
  );
}

export default async function ServicesPage() {
  const [servicesRes, servicesPageRes, settingsRes] = await Promise.all([
    getServicesResult(),
    getPageContentResult("services"),
    getSettingsResult(),
  ]);

  const imageUrls = Array.from(
    new Set([
      ...extractImageUrlsFromServices(servicesRes.data),
      ...extractImageUrlsFromPage(servicesPageRes.data),
    ])
  );

  const gate = await evaluateStrictPageGate({
    route: "/services",
    pageLabel: "Services Catalog",
    backendChecks: [
      {
        name: "Services Catalog",
        endpoint: "/services",
        result: servicesRes,
      },
      {
        name: "Services Page CMS",
        endpoint: "/pages/services",
        result: servicesPageRes,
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
    <StrictPageGuard pageLabel="Services Catalog">
      <ServicesContent
        initialServices={servicesRes.data ?? []}
        initialPage={servicesPageRes.data}
        initialError={false}
      />
    </StrictPageGuard>
  );
}
