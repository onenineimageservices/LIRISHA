"use client";

import React from "react";
import Link from "next/link";
import { normalizeFaIcon } from "@/lib/icons";
import { COMPANY_FACTS } from "@/constants/companyFacts";

export interface AboutPillar {
  icon: string;
  title: string;
  desc: string;
}

export interface AboutAssuranceStat {
  value: string;
  label: string;
}

export interface AboutSectionProps {
  initialData?: {
    badge?: string;
    badgeIcon?: string;
    heading?: string;
    para1?: string;
    para2?: string;
    pillars?: AboutPillar[];
    assuranceStats?: AboutAssuranceStat[];
    primaryCtaText?: string;
    primaryCtaLink?: string;
    secondaryCtaText?: string;
    secondaryCtaLink?: string;
  };
}

const defaultPillars: AboutPillar[] = [
  {
    icon: "fa-solid fa-layer-group",
    title: "Dedicated Editing Pods",
    desc: "Specialized teams assigned to real estate HDR, clipping paths, portraits, and architectural staging.",
  },
  {
    icon: "fa-solid fa-magnifying-glass-chart",
    title: "Three-Stage Quality Audit",
    desc: "Artist self-check, senior lead review, and specification verification before any folder ships.",
  },
  {
    icon: "fa-solid fa-sliders",
    title: "Custom Style Calibration",
    desc: "We adapt directly to your presets, color profiles, layer conventions, and delivery formats.",
  },
  {
    icon: "fa-solid fa-cloud-arrow-up",
    title: "Seamless Cloud Delivery",
    desc: "Direct sync with Dropbox, Google Drive, or private SFTP folders matching your naming rules.",
  },
];

export const AboutSection: React.FC<AboutSectionProps> = ({ initialData }) => {
  const badge = initialData?.badge || "Who We Are";
  const badgeIcon = initialData?.badgeIcon || "";
  const heading = initialData?.heading || "About One Nine Image Editing Specialists";
  const para1 =
    initialData?.para1 ||
    "One Nine is a global team of skilled photo editing specialists dedicated to absolute quality, precision, and delivery excellence. Comprised of experienced artists, One Nine channels collective domain knowledge towards transforming raw photos and commercial assets while consistently surpassing studio expectations.";
  const para2 =
    initialData?.para2 ||
    "We observed busy commercial photographers and creative agencies juggling between demanding shoots and exhausting post-processing. We stepped in as a seamless extension of their in-house team — delivering overnight turnarounds with 100% style consistency.";
  const pillars =
    initialData?.pillars && initialData.pillars.length > 0 ? initialData.pillars : defaultPillars;
  const primaryCtaText = initialData?.primaryCtaText || "Learn More About Us";
  const primaryCtaLink = initialData?.primaryCtaLink || "/about-us";
  const secondaryCtaText = initialData?.secondaryCtaText || "Request Sample Batch";
  const secondaryCtaLink = initialData?.secondaryCtaLink || "/contact-us";

  return (
    <section className="pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-24 bg-gradient-to-b from-white via-[#FAF8FB] to-white overflow-hidden relative">
      {/* Subtle architectural background glow */}
      <div className="absolute top-20 left-0 w-96 h-96 bg-[#331638]/[0.05] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-0 w-96 h-96 bg-[#6B3278]/[0.05] rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 lg:gap-16 items-center">
          {/* Left Column: Narrative */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-6 reveal">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-mono text-[11px] font-bold uppercase tracking-widest text-[#331638] bg-[#F4EFF6] border border-[#E2D6E7]">
              {badgeIcon ? (
                <i className={`${normalizeFaIcon(badgeIcon)} text-[#331638] text-[11px]`} />
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-[#331638] animate-pulse" />
              )}
              <span>{badge}</span>
            </div>

            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#1B0B1E] tracking-tight leading-[1.15]">
              {heading}
            </h2>

            <div className="space-y-3.5 sm:space-y-4 text-sm sm:text-base text-[#5C4D61] leading-relaxed">
              <p>{para1}</p>
              <p>{para2}</p>
            </div>

            {/* Single Verified Studio Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3.5 px-4 rounded-xl bg-white border border-[#E2DAE6] shadow-sm">
              {[
                { value: COMPANY_FACTS.metrics.experienceYears, label: "Years Craft" },
                { value: COMPANY_FACTS.metrics.teamSize, label: "Certified Artists" },
                { value: COMPANY_FACTS.metrics.imageVolume, label: "Frames Delivered" },
                { value: COMPANY_FACTS.metrics.qaAccuracy, label: COMPANY_FACTS.metrics.qaLabel },
              ].map((st, sIdx) => (
                <div
                  key={st.label}
                  className={sIdx > 0 ? "sm:border-l sm:border-[#E2DAE6] sm:pl-3" : ""}
                >
                  <div className="font-mono text-lg sm:text-xl font-bold tracking-tight tabular-nums text-[#331638]">
                    {st.value}
                  </div>
                  <div className="text-[11px] font-semibold text-[#5C4D61] mt-0.5 leading-tight">
                    {st.label}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              <Link
                href={primaryCtaLink}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-[#331638] hover:bg-[#4A2052] transition-all duration-200 shadow-md shadow-[#331638]/20 hover:-translate-y-0.5 active:scale-[0.97]"
              >
                <span>{primaryCtaText}</span>
                <i className="fa-solid fa-arrow-right text-[10px]" />
              </Link>

              <Link
                href={secondaryCtaLink}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider text-[#331638] bg-white hover:bg-[#FAF5FB] border border-[#E2D6E7] hover:border-[#331638] transition-all duration-200 shadow-sm active:scale-[0.97]"
              >
                <span>{secondaryCtaText}</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Trust Pillars Industrial Grid */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5 reveal-group">
            {pillars.map((pillar, idx) => (
              <div
                key={idx}
                className="group industrial-card relative overflow-hidden p-4 sm:p-6 rounded-2xl bg-white border border-[#E2DAE6] shadow-[0_6px_24px_-10px_rgba(27,11,30,0.08)] hover:shadow-[0_20px_42px_-12px_rgba(51,22,56,0.2)] hover:border-[#331638]/55 transition-all duration-200 hover:-translate-y-1 reveal-card"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="industrial-icon-socket w-12 h-12 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] flex items-center justify-center text-[#331638] group-hover:bg-[#331638] group-hover:text-white group-hover:border-[#331638] transition-all duration-200 shadow-sm">
                    <i className={`${normalizeFaIcon(pillar.icon)} text-lg text-[#331638] group-hover:text-white transition-colors`} />
                  </div>
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#FAF8FB] border border-[#E2DAE6] text-[#7E6E85] group-hover:text-[#331638] group-hover:border-[#331638]/30 transition-colors">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-[#1B0B1E] mb-2 group-hover:text-[#331638] transition-colors">
                  {pillar.title}
                </h3>
                <p className="text-sm text-[#5C4D61] leading-relaxed mb-0">
                  {pillar.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
