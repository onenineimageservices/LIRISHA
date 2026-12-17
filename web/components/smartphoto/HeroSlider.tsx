"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, Autoplay, EffectCreative, EffectCoverflow } from "swiper/modules";
import { normalizeFaIcon } from "@/lib/icons";
import { COMPANY_FACTS } from "@/constants/companyFacts";
import { useStrictGuard } from "@/components/strict/StrictPageGuard";

// Import Swiper styles
import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/effect-creative";
import "swiper/css/effect-coverflow";

interface SlideData {
  id: number;
  image: string;
  category: string;
  title: string;
  description: string;
  link: string;
  alt: string;
}

const slides: SlideData[] = [
  {
    id: 1,
    image: "/Portfolio/Real Estate/Day to Dusk/Real Estate11_1.jpg",
    category: "Real Estate Media",
    title: "Real Estate Image Editing & Floor Plans",
    description:
      "Transform MLS listings into magazine-grade visuals with HDR exposure blending, day-to-dusk twilight, virtual staging, window masking, and precision 2D/3D floor plans.",
    link: "/real-estate",
    alt: "Real Estate Image Editing Services",
  },
  {
    id: 2,
    image: "/Portfolio/Portrait Editing/1a.jpg",
    category: "Portrait Retouching",
    title: "High-End Portrait Editing Services",
    description:
      "Flawless frequency separation, natural skin pore retention, corporate headshot grooming, and subtle stray hair removal that elevates editorial beauty while keeping authentic textures.",
    link: "/portrait",
    alt: "Portrait Photo Editing Services",
  },
  {
    id: 3,
    image: "/Portfolio/CLipping/1_2.jpg",
    category: "Image Clipping",
    title: "Handcrafted Image Clipping & Masking",
    description:
      "Pixel-perfect handmade Photoshop pen tool clipping paths, pure #FFFFFF Amazon white backgrounds, and alpha channel hair masking with 100% vector accuracy.",
    link: "/image-clipping",
    alt: "Image Clipping and Background Removal Services",
  },
  {
    id: 4,
    image: "/Portfolio/Portrait Editing/DSC_5619_1.jpg",
    category: "Wedding & Events",
    title: "Wedding Photo Post Processing",
    description:
      "Comprehensive backend post-production for wedding photographers. High-volume RAW culling, custom Lightroom preset matching, ceremony tone balancing, and album cover hero retouching.",
    link: "/wedding-photo-post-processing",
    alt: "Wedding Photo Post Processing Services",
  },
];

export interface HeroTrustBadge {
  icon: string;
  text: string;
}

export type HeroTransitionEffect = "creative" | "slide" | "coverflow";

export interface HeroSliderProps {
  initialSlides?: SlideData[];
  heroConfig?: {
    primaryCtaText?: string;
    primaryCtaLink?: string;
    primaryCtaIcon?: string;
    secondaryCtaText?: string;
    transitionEffect?: HeroTransitionEffect;
    trustBadges?: HeroTrustBadge[];
  };
}

export const HeroSlider: React.FC<HeroSliderProps> = ({ initialSlides, heroConfig }) => {
  const { reportStrictFailure, reportBrokenImage } = useStrictGuard();
  const activeSlides = initialSlides && initialSlides.length > 0 ? initialSlides : [];
  const primaryCtaText = heroConfig?.primaryCtaText || COMPANY_FACTS.samplePolicy.ctaLabel;
  const primaryCtaLink = heroConfig?.primaryCtaLink || "/contact-us";
  const primaryCtaIcon = heroConfig?.primaryCtaIcon || "fa-solid fa-arrow-right";
  const secondaryCtaText = heroConfig?.secondaryCtaText || "Explore Services";
  const rawEffect = heroConfig?.transitionEffect as string | undefined;
  const transitionEffect: HeroTransitionEffect =
    rawEffect === "slide" || rawEffect === "coverflow" ? rawEffect : "creative";
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    if (activeSlides.length === 0) {
      reportStrictFailure({
        reasonCode: "BACKEND_EMPTY_DATA",
        message: "Home hero slides missing from backend.",
        backendCheck: { ok: false, endpoint: "/pages/home", error: "hero.slides is empty" },
      });
    }
  }, [activeSlides.length, reportStrictFailure]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (activeSlides.length === 0) {
    return null;
  }

  const activeEffect: HeroTransitionEffect = isMobileViewport ? "slide" : transitionEffect;

  return (
    <div className="relative overflow-hidden w-full bg-[#160819]">
      <Swiper
        key={`${activeEffect}-${isMobileViewport ? "m" : "d"}`}
        modules={[Pagination, Autoplay, EffectCreative, EffectCoverflow]}
        effect={activeEffect}
        autoHeight={isMobileViewport}
        grabCursor={true}
        creativeEffect={
          activeEffect === "creative"
            ? {
                prev: {
                  shadow: true,
                  translate: ["-25%", 0, -1],
                  opacity: 0.65,
                },
                next: {
                  translate: ["100%", 0, 0],
                },
              }
            : undefined
        }
        coverflowEffect={
          activeEffect === "coverflow"
            ? {
                rotate: 25,
                stretch: 0,
                depth: 140,
                modifier: 1,
                slideShadows: true,
              }
            : undefined
        }
        speed={850}
        autoplay={{
          delay: 5000,
          disableOnInteraction: false,
        }}
        loop={true}
        pagination={{
          clickable: true,
          el: ".hero-custom-pagination",
          bulletClass: "swiper-pagination-bullet",
          bulletActiveClass: "swiper-pagination-bullet-active",
        }}
        className="slide-swiper relative w-full"
      >
        {activeSlides.map((slide, index) => {
          return (
            <SwiperSlide key={slide.id || index}>
              <div className="relative overflow-hidden w-full bg-[#160819] pt-[88px] sm:pt-[96px] md:pt-0 min-h-0 md:h-[80dvh] md:min-h-[600px] lg:h-[82dvh] lg:min-h-[650px] md:max-h-[780px] flex flex-col md:flex-row md:items-end">
                {/* Background Image: right-anchored on mobile so right subject stays visible (crops left side), full-bleed on desktop */}
                <div className="relative w-full aspect-[16/11] sm:aspect-[16/10] md:aspect-auto md:absolute md:inset-0 md:h-full overflow-hidden shrink-0 bg-[#160819]">
                  <img
                    src={slide.image}
                    alt={slide.alt || "Banner"}
                    className="slide-img no-reveal w-full h-full object-cover object-right md:object-center transition-opacity duration-700"
                    onError={() => {
                      reportBrokenImage(slide.image || "", `Hero slide: ${slide.title}`);
                    }}
                  />
                  {/* Subtle bottom edge feather on mobile */}
                  <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#160819] to-transparent md:hidden pointer-events-none" />
                </div>

                {/* Cinematic Vignette & Ambient Gradient Overlays (Desktop/Tablet overlay view only) */}
                <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#160819]/92 via-[#240F29]/68 to-[#160819]/20 pointer-events-none" />
                <div className="hidden md:block absolute inset-0 bg-gradient-to-t from-[#160819]/88 via-transparent to-[#160819]/45 pointer-events-none" />
                <div
                  className="hidden md:block absolute inset-0 opacity-[0.05] pointer-events-none"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)",
                    backgroundSize: "56px 56px",
                  }}
                />

                {/* Content Container */}
                <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-14 md:pt-40 md:pb-28 lg:pt-44 lg:pb-36">
                  <div className="w-full max-w-xl lg:max-w-3xl">
                    {/* Headline */}
                    <h1 className="font-display text-[1.55rem] sm:text-3xl md:text-[2.65rem] lg:text-[3.1rem] font-extrabold text-white tracking-tight leading-[1.14] sm:leading-[1.1] mb-2.5 md:mb-4 drop-shadow-md">
                      {slide.title}
                    </h1>

                    {/* Description */}
                    <p className="text-slate-200/95 text-[13.5px] sm:text-[15px] lg:text-base leading-relaxed mb-5 md:mb-7 drop-shadow max-w-xl lg:max-w-2xl">
                      {slide.description}
                    </p>

                    {/* Reduced CTA Button Group */}
                    <div className="flex flex-row flex-wrap items-center gap-2.5 sm:gap-3">
                      <Link
                        href={primaryCtaLink}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:px-5 sm:py-2.5 text-xs font-bold uppercase tracking-wider text-white rounded-lg sm:rounded-xl bg-gradient-to-r from-[#331638] via-[#4A2052] to-[#6B3278] border border-white/25 shadow-lg shadow-[#331638]/40 hover:shadow-[#331638]/65 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
                      >
                        <span>{primaryCtaText}</span>
                        <i className={`${normalizeFaIcon(primaryCtaIcon, "fa-solid fa-arrow-right")} text-[10px] sm:text-[11px]`} />
                      </Link>

                      <Link
                        href={slide.link}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:px-5 sm:py-2.5 text-xs font-bold uppercase tracking-wider text-white rounded-lg sm:rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
                        aria-label={`Explore ${slide.category}`}
                      >
                        <span>{secondaryCtaText}</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </SwiperSlide>
          );
        })}

        {/* Bottom Floating Glass Dock Pagination */}
        <div className="hero-custom-pagination swiper-pagination swiper-pagination-bullets z-30 pointer-events-auto"></div>
      </Swiper>
    </div>
  );
};

export default HeroSlider;
