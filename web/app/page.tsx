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
import { FAQSection } from "@/components/smartphoto/FAQSection";
import { EnquiryForm } from "@/components/smartphoto/EnquiryForm";
import { Viewer360BlockConfig } from "@/components/smartphoto/Panorama360Section";
import { Panorama360Slot } from "@/components/smartphoto/Panorama360Slot";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { StrictPageGuard } from "@/components/strict/StrictPageGuard";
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
  const heroSlides = (pageData?.hero as any)?.slides;
  const portfolioShowcaseSection = pageData?.sections?.find(
    (s: any) => s.type === "portfolio_showcase"
  );
  const customPortfolioItems: FeaturedPortfolioItem[] | undefined =
    Array.isArray(portfolioShowcaseSection?.items) &&
    portfolioShowcaseSection.items.length > 0
      ? portfolioShowcaseSection.items
      : undefined;

  const hasHeroSlides = Array.isArray(heroSlides) && heroSlides.length > 0;
  const hasPortfolioData =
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
  const aboutSection = pageData?.sections?.find((s: any) => s.type === "about_intro");
  const ctaSection = pageData?.sections?.find((s: any) => s.type === "get_started_cta");
  const servicesScrollSection = pageData?.sections?.find(
    (s: any) => s.type === "services_showcase"
  );
  const homeTestimonialsSection = pageData?.sections?.find(
    (s: any) => s.type === "home_testimonials"
  );
  const faqSection = pageData?.sections?.find((s: any) => s.type === "faqs");
  const enquirySection = pageData?.sections?.find((s: any) => s.type === "enquiry_form");
  const viewer360Section = pageData?.sections?.find((s: any) => s.type === "viewer_360");
  const viewer360Blocks: Viewer360BlockConfig[] = Array.isArray(viewer360Section?.items)
    ? viewer360Section.items
    : [];

  return (
    <StrictPageGuard pageLabel="Home Page">
      {/* Hero Swiper Slider with Ken Burns Effect */}
      <HeroSlider initialSlides={heroSlides} heroConfig={pageData?.hero as any} />

      {/* Seamless Color & Curve Blend between Hero and About */}
      <HeroSectionBlend />
      <Panorama360Slot sectionKey="home:hero_below" initialBlocks={viewer360Blocks} />

      {/* About One Nine Intro */}
      <AboutSection initialData={aboutSection as any} />
      <Panorama360Slot sectionKey="home:about_intro" initialBlocks={viewer360Blocks} />

      {/* Get Started Quick Action Bar */}
      <GetStartedCTA initialData={ctaSection as any} />
      <Panorama360Slot sectionKey="home:get_started_cta" initialBlocks={viewer360Blocks} />

      {/* GSAP ScrollTrigger Pinned Overlapping Services Cards */}
      <ServicesScroll initialData={servicesScrollSection as any} />
      <Panorama360Slot sectionKey="home:services_showcase" initialBlocks={viewer360Blocks} />

      {/* Prominent Homepage Before & After Portfolio Showcase */}
      <HomePortfolioShowcase
        initialItems={customPortfolioItems}
        initialGalleryTabs={galleryRes.data ?? undefined}
        initialServices={servicesRes.data ?? undefined}
      />
      <Panorama360Slot sectionKey="home:portfolio_showcase" initialBlocks={viewer360Blocks} />

      {/* Testimonials Section */}
      <TestimonialsSection initialData={homeTestimonialsSection as any} />
      <Panorama360Slot sectionKey="home:home_testimonials" initialBlocks={viewer360Blocks} />

      {/* FAQ Accordion Section */}
      <FAQSection
        initialFaqs={faqSection?.items}
        heading={faqSection?.heading}
        badge={faqSection?.badge}
        subtitle={faqSection?.subtitle}
      />
      <Panorama360Slot sectionKey="home:faqs" initialBlocks={viewer360Blocks} />

      {/* Animated Clouds Enquiry Form Section */}
      <EnquiryForm initialData={enquirySection as any} />
      <Panorama360Slot sectionKey="home:enquiry_form" initialBlocks={viewer360Blocks} />
    </StrictPageGuard>
  );
}
