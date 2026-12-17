import type { Metadata } from "next";
import { SubServiceDetailContent } from "@/components/smartphoto/SubServiceDetailContent";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import {
  getServiceBySlug,
  getServiceResultBySlug,
  getSettingsResult,
} from "@/lib/api/content";
import {
  evaluateStrictPageGate,
  extractImageUrlsFromSubService,
} from "@/lib/strict/strictContentGuard";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const category = await getServiceBySlug("real-estate");
  const matched = category?.subServices?.find((s) => s.id === "floor-plans");

  return {
    title: "Floor Plans | Real Estate Architectural Drafting | One Nine",
    description:
      matched?.description ||
      "Professional 2D floor plans, 3D photorealistic floor plans, and site plans for real estate listings.",
  };
}

export default async function RealEstateFloorPlansPage() {
  const [res, settingsRes] = await Promise.all([
    getServiceResultBySlug("real-estate"),
    getSettingsResult(),
  ]);
  const category = res.data;
  const matched = category?.subServices?.find((s) => s.id === "floor-plans");

  const gate = await evaluateStrictPageGate({
    route: "/real-estate/floor-plans",
    pageLabel: matched?.name || "Floor Plans",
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
    <SubServiceDetailContent
      categorySlug="real-estate"
      subServiceSlug="floor-plans"
      title={matched?.name || "Floor Plans"}
      description={
        matched?.description ||
        "Convert blueprints, Matterport scans, or rough sketches into clean 2D floor plans, 3D textured isometric cutaways, and comprehensive site plans."
      }
      parentCategory={category}
    />
  );
}
