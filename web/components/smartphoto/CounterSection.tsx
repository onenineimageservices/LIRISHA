"use client";

import React from "react";
import Link from "next/link";
import { normalizeFaIcon } from "@/lib/icons";
import { COMPANY_FACTS } from "@/constants/companyFacts";

export interface StatItem {
  count: string;
  label: string;
  icon: string;
  alt?: string;
  iconClass?: string;
}

export interface CounterSectionProps {
  initialStats?: StatItem[];
}

const LEGACY_PLACEHOLDER_COUNTS = new Set(["13+", "1000+", "1300+", "05+"]);

const verifiedStats: StatItem[] = [
  {
    count: COMPANY_FACTS.metrics.experienceYears,
    label: "Years of Studio Craft",
    icon: "fa-solid fa-award",
    iconClass: "fa-solid fa-award",
    alt: "Years of Studio Craft",
  },
  {
    count: COMPANY_FACTS.metrics.teamSize,
    label: "Adobe Certified Artists",
    icon: "fa-solid fa-users",
    iconClass: "fa-solid fa-users",
    alt: "Adobe Certified Artists",
  },
  {
    count: COMPANY_FACTS.metrics.imageVolume,
    label: "Frames Delivered",
    icon: "fa-solid fa-images",
    iconClass: "fa-solid fa-images",
    alt: "Frames Delivered",
  },
  {
    count: COMPANY_FACTS.metrics.qaAccuracy,
    label: "First-Pass QA Accuracy",
    icon: "fa-solid fa-circle-check",
    iconClass: "fa-solid fa-circle-check",
    alt: "First-Pass QA Accuracy",
  },
];

const studioAssurances = [
  {
    icon: "fa-solid fa-bolt",
    title: `${COMPANY_FACTS.turnaround.standardCompact} Turnaround SLA`,
    detail: "Overnight delivery across global shifts",
    href: "/turnaround-time",
  },
  {
    icon: "fa-solid fa-shield-halved",
    title: "Bilateral NDA & Encrypted SFTP",
    detail: "Strict access controls for unpublished listings",
    href: "/security",
  },
  {
    icon: "fa-solid fa-wand-magic-sparkles",
    title: COMPANY_FACTS.samplePolicy.shortLabel,
    detail: "Benchmark our quality before committing",
    href: "/contact-us",
  },
];

export const CounterSection: React.FC<CounterSectionProps> = ({ initialStats }) => {
  const hasLegacyPlaceholder =
    !initialStats ||
    initialStats.length === 0 ||
    initialStats.every((s) => LEGACY_PLACEHOLDER_COUNTS.has((s.count || "").trim()));

  const activeStats = hasLegacyPlaceholder ? verifiedStats : initialStats;

  return (
    <section
      aria-label="Verified Studio Statistics and Trust Standards"
      className="py-8 sm:py-12 bg-white relative z-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#FAF8FB] border border-[#E5DCE8] p-5 sm:p-8 lg:p-10 shadow-[0_14px_40px_-16px_rgba(51,22,56,0.12)]">
          {/* Header Row */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg font-mono text-[11px] font-bold uppercase tracking-widest text-[#331638] bg-white border border-[#DFC7E5] mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Verified Studio Credentials</span>
              </div>
              <h2 className="font-display text-xl sm:text-3xl font-extrabold text-[#1B0B1E] tracking-tight leading-tight !mb-0">
                Built for Speed, Security &amp; Measurable Precision
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#5C4D61] max-w-md leading-relaxed !mb-0">
              Every project is backed by our dedicated Bangalore production headquarters, 3-stage QA inspection, and strict data confidentiality.
            </p>
          </div>

          {/* 4 Verified Statistics Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 reveal-group">
            {activeStats.map((stat, idx) => (
              <div
                key={idx}
                className="group industrial-card relative reveal-card overflow-hidden bg-white border border-[#E2DAE6] rounded-2xl p-4 sm:p-6 shadow-[0_8px_24px_-12px_rgba(27,11,30,0.10)] hover:shadow-[0_18px_40px_-12px_rgba(51,22,56,0.2)] hover:border-[#331638]/55 transition-all duration-300 hover:-translate-y-0.5"
              >
                <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#331638] via-[#5B2866] to-[#9333EA] opacity-85 group-hover:opacity-100 transition-opacity" />

                <div className="flex items-center justify-between gap-2 sm:gap-3 mb-2">
                  <span className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight tabular-nums text-[#1B0B1E] group-hover:text-[#331638] transition-colors">
                    {stat.count}
                  </span>
                  <div className="industrial-icon-socket w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] flex items-center justify-center group-hover:bg-[#331638] group-hover:border-[#331638] text-[#331638] group-hover:text-white transition-all duration-200 shrink-0">
                    {stat.iconClass && stat.iconClass.includes("fa-") ? (
                      <i
                        className={`${normalizeFaIcon(stat.iconClass, "fa-solid fa-award")} text-sm sm:text-base text-[#331638] group-hover:text-white transition-colors`}
                      />
                    ) : stat.icon && stat.icon.includes("fa-") ? (
                      <i
                        className={`${normalizeFaIcon(stat.icon, "fa-solid fa-award")} text-sm sm:text-base text-[#331638] group-hover:text-white transition-colors`}
                      />
                    ) : stat.icon ? (
                      <img
                        src={stat.icon}
                        alt={stat.alt || stat.label}
                        className="w-4 h-4 sm:w-5 sm:h-5 object-contain transition-all duration-200 group-hover:brightness-0 group-hover:invert"
                      />
                    ) : (
                      <i className="fa-solid fa-award text-sm sm:text-base text-[#331638] group-hover:text-white transition-colors" />
                    )}
                  </div>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#5C4D61] leading-snug mb-0">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          {/* Single Unified Studio Guarantees Bar */}
          <div className="mt-5 sm:mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
            {studioAssurances.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-white border border-[#E2DAE6] hover:border-[#331638]/50 transition-all"
              >
                <span className="w-9 h-9 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                  <i className={`${item.icon} text-xs`} />
                </span>
                <div className="min-w-0">
                  <div className="text-xs sm:text-[13px] font-bold text-[#1B0B1E] group-hover:text-[#331638] truncate">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[#5C4D61] truncate">
                    {item.detail}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
