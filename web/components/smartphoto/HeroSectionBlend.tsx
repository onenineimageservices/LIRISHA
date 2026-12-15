"use client";

import React from "react";
import Link from "next/link";
const marqueeItems = [
  { label: "HDR Exposure Blending", href: "#before-after-portfolio" },
  { label: "Virtual Staging", href: "#before-after-portfolio" },
  { label: "Day-to-Dusk Conversion", href: "#before-after-portfolio" },
  { label: "Object Removal", href: "#before-after-portfolio" },
  { label: "Window Masking", href: "#before-after-portfolio" },
  { label: "Perspective Correction", href: "#before-after-portfolio" },
  { label: "Editorial Skin Retouching", href: "/portrait" },
  { label: "Handcrafted Pen Clipping", href: "/image-clipping" },
];

/**
 * Architectural Dark-to-Light Studio Horizon
 * Blends the deep #160819 HeroSlider into the pure #FFFFFF AboutSection
 * via a seamless concave lens arc, subtle violet rim-light, and an
 * edge-faded borderless studio craft ribbon (zero cards).
 */
export const HeroSectionBlend: React.FC = () => {
  return (
    <section
      aria-label="Studio Craft Transition"
      className="relative z-20 -mt-7 md:-mt-12 w-full overflow-hidden select-none"
    >
      {/* Curved Dark-to-White Studio Lens Horizon */}
      <div className="relative w-full h-16 sm:h-24 md:h-40 overflow-hidden pointer-events-none">
        {/* Top dark backdrop: feathers invisibly from transparent over hero bottom -> 100% solid #160819 across the seam */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(22, 8, 25, 0) 0%, #160819 22%, #160819 100%)",
          }}
        />

        {/* Subtle architectural grid continuing from HeroSlider & fading before the arc */}
        <div
          className="absolute inset-x-0 top-0 h-3/4 opacity-[0.055]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "linear-gradient(to bottom, black 10%, transparent 90%)",
            WebkitMaskImage: "linear-gradient(to bottom, black 10%, transparent 90%)",
          }}
        />

        {/* Soft rim-light violet studio aura cradling the center of the lens arc */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(52% 65% at 50% 82%, rgba(168, 85, 247, 0.28) 0%, rgba(107, 50, 120, 0.14) 48%, transparent 82%)",
          }}
        />

        {/* Sculptural Concave Lens Curve & Luminous Horizon Rim */}
        <svg
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-full h-full block -mb-px"
        >
          <defs>
            <linearGradient id="lens-rim-glow" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6B3278" stopOpacity="0" />
              <stop offset="20%" stopColor="#9333EA" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#E9D5FF" stopOpacity="0.95" />
              <stop offset="80%" stopColor="#9333EA" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#6B3278" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="lens-rim-halo" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#A855F7" stopOpacity="0" />
              <stop offset="50%" stopColor="#D8B4FE" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Soft ambient upper rim halo */}
          <path
            d="M0,66 Q720,144 1440,66"
            fill="none"
            stroke="url(#lens-rim-halo)"
            strokeWidth="10"
          />

          {/* Pure White Foreground Horizon */}
          <path
            d="M0,68 Q720,146 1440,68 L1440,160 L0,160 Z"
            fill="#FFFFFF"
          />

          {/* Crisp Luminous Hairline Crest */}
          <path
            d="M0,68 Q720,146 1440,68"
            fill="none"
            stroke="url(#lens-rim-glow)"
            strokeWidth="1.75"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      {/* Edge-Faded Borderless Studio Craft Marquee */}
      <div className="relative bg-white pt-1 pb-2 -mt-px">
        <div
          className="relative w-full overflow-hidden py-2.5"
          style={{
            maskImage:
              "linear-gradient(90deg, transparent 0%, black 12%, black 88%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(90deg, transparent 0%, black 12%, black 88%, transparent 100%)",
          }}
        >
          <div className="animate-studio-marquee items-center">
            {[0, 1].map((dupIdx) => (
              <div key={dupIdx} className="flex items-center shrink-0">
                {marqueeItems.map((item, idx) => (
                  <React.Fragment key={`${dupIdx}-${idx}`}>
                    <Link
                      href={item.href}
                      className="font-mono text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#5C4D61] hover:text-[#331638] transition-colors whitespace-nowrap px-4 sm:px-6"
                    >
                      {item.label}
                    </Link>
                    <span
                      aria-hidden="true"
                      className="inline-block w-1.5 h-1.5 rotate-45 bg-[#A855F7]/65 shrink-0"
                    />
                  </React.Fragment>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Subtle centered hairline stem guiding the eye into AboutSection */}
        <div className="flex flex-col items-center pt-1 pb-2">
          <div className="w-px h-6 bg-gradient-to-b from-[#6B3278]/45 via-[#A855F7]/25 to-transparent" />
        </div>
      </div>
    </section>
  );
};

export default HeroSectionBlend;
