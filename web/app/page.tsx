import React from "react";
import type { Metadata } from "next";
import { HeroSlider } from "@/components/smartphoto/HeroSlider";
import { HeroSectionBlend } from "@/components/smartphoto/HeroSectionBlend";
import {
  FeaturedPortfolioItem,
  HomePortfolioShowcase,
} from "@/components/smartphoto/HomePortfolioShowcase";
import { AboutSection } from "@/components/smartphoto/AboutSection";
import { GetStartedCTA } from "@/components/smartphoto/GetStartedCTA";
import { ServicesScroll } from "@/components/smartphoto/ServicesScroll";
import { TestimonialsSection } from "@/components/smartphoto/TestimonialsSection";
import { CaseStudySection } from "@/components/smartphoto/CaseStudySection";
import { FAQSection } from "@/components/smartphoto/FAQSection";
import { EnquiryForm } from "@/components/smartphoto/EnquiryForm";
import { Viewer360BlockConfig } from "@/components/smartphoto/Panorama360Section";
import { Panorama360Slot } from "@/components/smartphoto/Panorama360Slot";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { StrictPageGuard } from "@/components/strict/StrictPageGuard";
import {
  normalizeHomeSectionLayout,
  type HomeSectionKey,
} from "@/lib/homeLayout";
import {
  getGalleryTabsResult,
  getPageContentResult,
  getServicesResult,
  getSettingsResult,
} from "@/lib/api/content";
import { getDynamicPageMetadata } from "@/lib/seo";
import {
  evaluateStrictPageGate,
  extractImageUrlsFromGalleryTabs,
  extractImageUrlsFromPage,
  extractImageUrlsFromServices,
} from "@/lib/strict/strictContentGuard";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return await getDynamicPageMetadata(
    "home",
    "One Nine Image Services | Outsource Photo Editing & 360 Virtual Staging",
    "One Nine Image Services is an outsourced photo editing company providing real estate photo editing, HDR blending, 360 virtual staging, clipping path, portrait retouching, e-commerce product editing, and wedding post-production with 12–24 hr turnaround."
  );
}

export default async function HomePage() {
  const [pageRes, servicesRes, galleryRes, settingsRes] = await Promise.all([
    getPageContentResult("home"),
    getServicesResult(),
    getGalleryTabsResult(),
    getSettingsResult(),
  ]);

  const pageData = pageRes.data;
  const sectionLayoutSection = pageData?.sections?.find(
    (s: any) => s.type === "section_layout"
  );
  const orderedSections = normalizeHomeSectionLayout(sectionLayoutSection?.items);
  const enabledSet = new Set<HomeSectionKey>(
    orderedSections.filter((s) => s.enabled).map((s) => s.key)
  );
  const heroSlides = (pageData?.hero as any)?.slides;
  const portfolioShowcaseSection = pageData?.sections?.find(
    (s: any) => s.type === "portfolio_showcase"
  );
  const customPortfolioItems: FeaturedPortfolioItem[] | undefined =
    Array.isArray(portfolioShowcaseSection?.items) &&
    portfolioShowcaseSection.items.length > 0
      ? portfolioShowcaseSection.items
      : undefined;

  const hasHeroSlides =
    !enabledSet.has("hero") || (Array.isArray(heroSlides) && heroSlides.length > 0);
  const hasPortfolioData =
    !enabledSet.has("portfolio_showcase") ||
    Boolean(customPortfolioItems && customPortfolioItems.length > 0) ||
    Boolean(galleryRes.data && galleryRes.data.length > 0);

  const imageUrls = Array.from(
    new Set([
      ...extractImageUrlsFromPage(pageData),
      ...extractImageUrlsFromServices(servicesRes.data),
      ...extractImageUrlsFromGalleryTabs(
        customPortfolioItems ? [] : galleryRes.data
      ),
    ])
  );

  const gate = await evaluateStrictPageGate({
    route: "/",
    pageLabel: "Home Page",
    backendChecks: [
      {
        name: "Home Page CMS",
        endpoint: "/pages/home",
        result: hasHeroSlides
          ? pageRes
          : {
              ...pageRes,
              status: pageRes.status === "ok" ? "error" : pageRes.status,
              error:
                pageRes.error || "Home page hero slides are missing from backend.",
            },
      },
      {
        name: "Services Catalog",
        endpoint: "/services",
        result: servicesRes,
      },
      {
        name: "Portfolio Gallery",
        endpoint: "/gallery",
        result: hasPortfolioData
          ? galleryRes
          : {
              ...galleryRes,
              status: galleryRes.status === "ok" ? "error" : galleryRes.status,
              error:
                galleryRes.error || "Portfolio showcase items are missing from backend.",
            },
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

  // Extract dynamic sections
  const heroMarqueeSection = pageData?.sections?.find(
    (s: any) => s.type === "hero_marquee"
  );
  const aboutSection = pageData?.sections?.find((s: any) => s.type === "about_intro");
  const ctaSection = pageData?.sections?.find((s: any) => s.type === "get_started_cta");
  const servicesScrollSection = pageData?.sections?.find(
    (s: any) => s.type === "services_showcase"
  );
  const homeTestimonialsSection = pageData?.sections?.find(
    (s: any) => s.type === "home_testimonials"
  );
  const caseStudiesSection = pageData?.sections?.find(
    (s: any) => s.type === "case_studies" || s.type === "success_stories"
  );
  const faqSection = pageData?.sections?.find((s: any) => s.type === "faqs");
  const enquirySection = pageData?.sections?.find((s: any) => s.type === "enquiry_form");
  const viewer360Section = pageData?.sections?.find((s: any) => s.type === "viewer_360");
  const viewer360Blocks: Viewer360BlockConfig[] = Array.isArray(viewer360Section?.items)
    ? viewer360Section.items
    : [];

  const renderSection = (key: HomeSectionKey): React.ReactNode => {
    switch (key) {
      case "hero":
        return <HeroSlider initialSlides={heroSlides} heroConfig={pageData?.hero as any} />;
      case "hero_blend":
        return (
          <>
            <HeroSectionBlend marqueeItems={heroMarqueeSection?.items} />
            <Panorama360Slot sectionKey="home:hero_below" initialBlocks={viewer360Blocks} />
          </>
        );
      case "about_intro":
        return (
          <>
            <AboutSection initialData={aboutSection as any} />
            <Panorama360Slot sectionKey="home:about_intro" initialBlocks={viewer360Blocks} />
          </>
        );
      case "get_started_cta":
        return (
          <>
            <GetStartedCTA initialData={ctaSection as any} />
            <Panorama360Slot sectionKey="home:get_started_cta" initialBlocks={viewer360Blocks} />
          </>
        );
      case "services_showcase":
        return (
          <>
            <ServicesScroll initialData={servicesScrollSection as any} />
            <Panorama360Slot sectionKey="home:services_showcase" initialBlocks={viewer360Blocks} />
          </>
        );
      case "portfolio_showcase":
        return (
          <>
            <HomePortfolioShowcase
              initialItems={customPortfolioItems}
              initialGalleryTabs={galleryRes.data ?? undefined}
              initialServices={servicesRes.data ?? undefined}
              badge={portfolioShowcaseSection?.badge}
              headingLine1={portfolioShowcaseSection?.headingLine1}
              headingLine2={portfolioShowcaseSection?.headingLine2}
              subtitle={portfolioShowcaseSection?.subtitle}
            />
            <Panorama360Slot sectionKey="home:portfolio_showcase" initialBlocks={viewer360Blocks} />
          </>
        );
      case "home_testimonials":
        return (
          <>
            <TestimonialsSection initialData={homeTestimonialsSection as any} />
            <Panorama360Slot sectionKey="home:home_testimonials" initialBlocks={viewer360Blocks} />
          </>
        );
      case "case_studies":
        return <CaseStudySection initialData={caseStudiesSection as any} />;
      case "faqs":
        return (
          <>
            <FAQSection
              initialFaqs={faqSection?.items}
              heading={faqSection?.heading}
              badge={faqSection?.badge}
              subtitle={faqSection?.subtitle}
            />
            <Panorama360Slot sectionKey="home:faqs" initialBlocks={viewer360Blocks} />
          </>
        );
      case "enquiry_form":
        return (
          <>
            <EnquiryForm initialData={enquirySection as any} />
            <Panorama360Slot sectionKey="home:enquiry_form" initialBlocks={viewer360Blocks} />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <StrictPageGuard pageLabel="Home Page">
      {orderedSections
        .filter((section) => section.enabled)
        .map((section) => (
          <React.Fragment key={section.key}>{renderSection(section.key)}</React.Fragment>
        ))}
    </StrictPageGuard>
  );
}
