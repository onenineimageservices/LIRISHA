import type { Metadata } from "next";
import { ContactUsContent } from "@/components/smartphoto/ContactUsContent";
import { getPageContent } from "@/lib/api/content";
import { getDynamicPageMetadata } from "@/lib/seo";
import { COMPANY_FACTS } from "@/constants/companyFacts";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return await getDynamicPageMetadata(
    "contact-us",
    `Contact ${COMPANY_FACTS.brandName}`,
    `Get in touch with ${COMPANY_FACTS.brandName} for professional image editing requests, ${COMPANY_FACTS.samplePolicy.freeImageCount} free sample edits, and custom quote inquiries.`
  );
}

export default async function ContactUsPage() {
  const initialPage = await getPageContent("contact-us");
  return <ContactUsContent initialPage={initialPage} />;
}
