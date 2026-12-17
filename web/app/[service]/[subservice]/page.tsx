import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SubServiceDetailContent } from "@/components/smartphoto/SubServiceDetailContent";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { getServiceResultBySlug, getSettingsResult } from "@/lib/api/content";
import { SITE_BRAND_NAME } from "@/lib/seo";
import {
  evaluateStrictPageGate,
  extractImageUrlsFromSubService,
} from "@/lib/strict/strictContentGuard";

interface PageProps {
  params: Promise<{
    service: string;
    subservice: string;
  }>;
}

export const dynamic = "force-dynamic";

function findMatchingSubService(
  subServices: any[] | undefined,
  cleanSubSlug: string
) {
  if (!Array.isArray(subServices)) return undefined;
  return subServices.find((s) => {
    if (!s) return false;
    const linkSlug = s.link
      ? s.link.split("/").filter(Boolean).pop()?.replace(/\.php$/, "")
      : "";
    const normalizedName = s.name
      ? s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")
      : "";
    return (
      s.id === cleanSubSlug ||
      linkSlug === cleanSubSlug ||
      normalizedName === cleanSubSlug
    );
  });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { service, subservice } = await params;
  const cleanServiceSlug = service.replace(/\.php$/, "");
  const cleanSubSlug = subservice.replace(/\.php$/, "");

  const res = await getServiceResultBySlug(cleanServiceSlug);
  const category = res.data;
  const matched = findMatchingSubService(category?.subServices, cleanSubSlug);

  if (!category || !matched) {
    return { title: `Service Not Found | ${SITE_BRAND_NAME}` };
  }

  const title = matched.name || cleanSubSlug.replace(/-/g, " ");
  const description =
    matched.description ||
    matched.tagline ||
    `Professional ${title} services with 12-24h turnaround.`;

  return {
    title: `${title} | ${category.name} | ${SITE_BRAND_NAME}`,
    description,
    alternates: {
      canonical: `/${cleanServiceSlug}/${cleanSubSlug}`,
    },
  };
}

export default async function DynamicSubServicePage({ params }: PageProps) {
  const { service, subservice } = await params;
  const cleanServiceSlug = service.replace(/\.php$/, "");
  const cleanSubSlug = subservice.replace(/\.php$/, "");

  const [res, settingsRes] = await Promise.all([
    getServiceResultBySlug(cleanServiceSlug),
    getSettingsResult(),
  ]);

  if (res.status === "not_found") {
    notFound();
  }

  const category = res.data;
  const matched = findMatchingSubService(category?.subServices, cleanSubSlug);
  if (res.status === "ok" && category && (!matched || matched.isActive === false)) {
    notFound();
  }

  const gate = await evaluateStrictPageGate({
    route: `/${cleanServiceSlug}/${cleanSubSlug}`,
    pageLabel: matched?.name || "Service Page",
    backendChecks: [
      {
        name: `Service '${cleanServiceSlug}'`,
        endpoint: `/services/${cleanServiceSlug}`,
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

  if (!gate.ok || !category || !matched) {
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
      categorySlug={cleanServiceSlug}
      subServiceSlug={cleanSubSlug}
      title={matched.name}
      tagline={matched.tagline}
      description={matched.description}
      beforeSrc={matched.beforeSrc}
      afterSrc={matched.afterSrc}
      features={matched.features}
      parentCategory={category}
    />
  );
}
