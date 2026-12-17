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

interface PageProps {
  params: Promise<{
    subplan: string;
  }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { subplan } = await params;
  const cleanSlug = subplan.replace(/\.php$/, "");
  const category = await getServiceBySlug("real-estate");

  const matched = category?.subServices?.find(
    (s) =>
      s.id === cleanSlug ||
      (s.link && s.link.replace(/\.php$/, "").endsWith(cleanSlug))
  );

  const title =
    matched?.name ||
    cleanSlug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    title: `${title} | Real Estate Floor Plans | One Nine`,
    description:
      matched?.description ||
      `Professional ${title} drafting services with 12-24h turnaround.`,
  };
}

export default async function RealEstateFloorPlanSubServicePage({
  params,
}: PageProps) {
  const { subplan } = await params;
  const cleanSlug = subplan.replace(/\.php$/, "");
  const [res, settingsRes] = await Promise.all([
    getServiceResultBySlug("real-estate"),
    getSettingsResult(),
  ]);
  const category = res.data;

  const matched = category?.subServices?.find(
    (s) =>
      s.id === cleanSlug ||
      (s.link && s.link.replace(/\.php$/, "").endsWith(cleanSlug))
  );

  const fallbackTitle = cleanSlug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const gate = await evaluateStrictPageGate({
    route: `/real-estate/floor-plans/${cleanSlug}`,
    pageLabel: matched?.name || fallbackTitle,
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
      subServiceSlug={cleanSlug}
      title={matched?.name || fallbackTitle}
      description={
        matched?.description ||
        `High-precision ${fallbackTitle} drafting for realtors, architects, and property developers.`
      }
      parentCategory={category}
    />
  );
}
