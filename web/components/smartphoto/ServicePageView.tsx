import React from "react";
import { notFound } from "next/navigation";
import { ServiceDetailContent } from "@/components/smartphoto/ServiceDetailContent";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { StrictPageGuard } from "@/components/strict/StrictPageGuard";
import {
  getPageContentResult,
  getServiceResultBySlug,
  getSettingsResult,
} from "@/lib/api/content";
import { resolveServiceDetailConfig } from "@/lib/serviceDetailConfig";
import {
  evaluateStrictPageGate,
  extractImageUrlsFromService,
} from "@/lib/strict/strictContentGuard";

export async function ServicePageView({
  slug,
  fallbackSlug,
}: {
  slug: string;
  fallbackSlug?: string;
}) {
  const [primaryRes, settingsRes, servicesPageRes] = await Promise.all([
    getServiceResultBySlug(slug),
    getSettingsResult(),
    getPageContentResult("services"),
  ]);

  let activeRes = primaryRes;
  let activeSlug = slug;

  if (primaryRes.status !== "ok" && fallbackSlug) {
    const fallbackRes = await getServiceResultBySlug(fallbackSlug);
    if (fallbackRes.status === "ok" || fallbackRes.status === "error") {
      activeRes = fallbackRes;
      activeSlug = fallbackSlug;
    }
  }

  if (activeRes.status === "not_found") {
    notFound();
  }

  const service = activeRes.data;
  const gate = await evaluateStrictPageGate({
    route: `/${slug}`,
    pageLabel: service?.name || "Service Page",
    backendChecks: [
      {
        name: `Service '${activeSlug}'`,
        endpoint: `/services/${activeSlug}`,
        result: activeRes,
      },
      {
        name: "Site Settings",
        endpoint: "/settings",
        result: settingsRes,
      },
    ],
    imageUrls: extractImageUrlsFromService(service),
    requireCloudImages: true,
    triggerSource: "ssr_gate",
  });

  if (!gate.ok || !service) {
    return (
      <BackendMaintenanceState
        badge={gate.badge || "SERVICE // UNDER WORK"}
        title={gate.title || "Service Content Is Currently Under Work"}
        message={
          gate.message ||
          "We could not verify live service details or cloud images right now. Please refresh in a moment or contact our studio team."
        }
        errorCode={gate.errorCode || "BACKEND_UNAVAILABLE"}
        alertPayload={gate.alertInput}
      />
    );
  }

  const detailConfig = resolveServiceDetailConfig(
    servicesPageRes.data,
    service.id,
    service.slug
  );

  return (
    <StrictPageGuard pageLabel={service.name}>
      <ServiceDetailContent service={service} detailConfig={detailConfig} />
    </StrictPageGuard>
  );
}
