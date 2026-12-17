import type { Metadata } from "next";
import { AboutUsContent } from "@/components/smartphoto/AboutUsContent";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { StrictPageGuard } from "@/components/strict/StrictPageGuard";
import { getPageContentResult, getSettingsResult } from "@/lib/api/content";
import { getDynamicPageMetadata } from "@/lib/seo";
import {
  evaluateStrictPageGate,
  extractImageUrlsFromPage,
} from "@/lib/strict/strictContentGuard";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return await getDynamicPageMetadata(
    "about-us",
    "About Us | One Nine",
    "One Nine provides value-focused, quality services from a team of skilled Adobe experts who sets the benchmark for image editing solutions"
  );
}

export default async function AboutUsPage() {
  const [pageRes, settingsRes] = await Promise.all([
    getPageContentResult("about-us"),
    getSettingsResult(),
  ]);

  const gate = await evaluateStrictPageGate({
    route: "/about-us",
    pageLabel: "About Us",
    backendChecks: [
      {
        name: "About Us Page CMS",
        endpoint: "/pages/about-us",
        result: pageRes,
      },
      {
        name: "Site Settings",
        endpoint: "/settings",
        result: settingsRes,
      },
    ],
    imageUrls: extractImageUrlsFromPage(pageRes.data),
    requireCloudImages: true,
    triggerSource: "ssr_gate",
  });

  if (!gate.ok || !pageRes.data) {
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
    <StrictPageGuard pageLabel="About Us">
      <AboutUsContent initialPage={pageRes.data} />
    </StrictPageGuard>
  );
}
