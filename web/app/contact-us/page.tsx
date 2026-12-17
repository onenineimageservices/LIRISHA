import type { Metadata } from "next";
import { ContactUsContent } from "@/components/smartphoto/ContactUsContent";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { StrictPageGuard } from "@/components/strict/StrictPageGuard";
import { getPageContentResult, getSettingsResult } from "@/lib/api/content";
import { getDynamicPageMetadata } from "@/lib/seo";
import { COMPANY_FACTS } from "@/constants/companyFacts";
import {
  evaluateStrictPageGate,
  extractImageUrlsFromPage,
} from "@/lib/strict/strictContentGuard";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return await getDynamicPageMetadata(
    "contact-us",
    `Contact ${COMPANY_FACTS.brandName}`,
    `Get in touch with ${COMPANY_FACTS.brandName} for professional image editing requests, ${COMPANY_FACTS.samplePolicy.freeImageCount} free sample edits, and custom quote inquiries.`
  );
}

export default async function ContactUsPage() {
  const [pageRes, settingsRes] = await Promise.all([
    getPageContentResult("contact-us"),
    getSettingsResult(),
  ]);

  const pageImages = extractImageUrlsFromPage(pageRes.data);
  const gate = await evaluateStrictPageGate({
    route: "/contact-us",
    pageLabel: "Contact Us",
    backendChecks: [
      {
        name: "Contact Us Page CMS",
        endpoint: "/pages/contact-us",
        result: pageRes,
        requireNonEmpty: false,
      },
      {
        name: "Site Settings",
        endpoint: "/settings",
        result: settingsRes,
      },
    ],
    imageUrls: pageImages,
    requireCloudImages: pageImages.length > 0,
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
    <StrictPageGuard pageLabel="Contact Us">
      <ContactUsContent initialPage={pageRes.data} />
    </StrictPageGuard>
  );
}
