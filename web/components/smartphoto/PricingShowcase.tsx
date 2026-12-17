"use client";

import React, { useState } from "react";
import Link from "next/link";
import { normalizeFaIcon } from "@/lib/icons";

export interface PricingTier {
  name: string;
  price: string;
  description?: string;
  turnaround?: string;
  icon?: string;
  features?: string[];
  featured?: boolean;
}

const DEFAULT_PRICING_TIERS: PricingTier[] = [
  {
    name: "Handcrafted Clipping",
    price: "From $0.45 / img",
    turnaround: "12–24 Hours",
    icon: "fa-solid fa-scissors",
    description:
      "Pixel-accurate vector pen paths, #FFFFFF marketplace backgrounds, natural drop shadows, and alpha hair masking.",
    features: [
      "100% Handmade Pen Tool Paths",
      "Amazon & Shopify Ready Specs",
      "Multi-Layer Clipping Available",
    ],
  },
  {
    name: "Real Estate HDR",
    price: "From $0.80 / img",
    turnaround: "12 Hours",
    icon: "fa-solid fa-house-chimney",
    description:
      "Multi-exposure HDR blending, vertical alignment, bright sky swaps, and virtual twilight for MLS listings.",
    features: [
      "Natural Window Pulls & White Balance",
      "TV & Fire Screen Replacement",
      "Object & Wire Decluttering",
    ],
  },
  {
    name: "Portrait & Fashion",
    price: "From $1.50 / img",
    turnaround: "24 Hours",
    icon: "fa-solid fa-user-check",
    description:
      "Magazine-grade frequency separation, natural pore texture retention, flyaway hair cleanup, and color grading.",
    features: [
      "Non-Destructive Layered PSD",
      "Corporate & Editorial Retouching",
      "Color Profile Matched",
    ],
  },
  {
    name: "Dedicated Studio FTE",
    price: "Custom Retainer",
    turnaround: "Dedicated Shift",
    icon: "fa-solid fa-users",
    featured: true,
    description:
      "Assign dedicated Adobe-certified artists trained on your presets with guaranteed daily throughput quotas.",
    features: [
      "Exclusive Dedicated Editor Desk",
      "Priority Queue & Same-Day Turnaround",
      "Up to 25% Lower Effective Unit Cost",
    ],
  },
];

const DISCIPLINES = [
  { id: "clipping", label: "Clipping Path & Bg Removal", baseRate: 0.45 },
  { id: "realestate", label: "Real Estate HDR & Twilight", baseRate: 0.8 },
  { id: "ecommerce", label: "E-Commerce Product Polish", baseRate: 1.1 },
  { id: "portrait", label: "Portrait & Editorial Retouch", baseRate: 1.5 },
];

const VOLUME_PRESETS = [
  { count: 250, label: "250 / mo", discount: 0 },
  { count: 1000, label: "1,000 / mo", discount: 0.1 },
  { count: 2500, label: "2,500 / mo", discount: 0.18 },
  { count: 5000, label: "5,000+ / mo", discount: 0.25 },
];

export interface PricingMatrixConfig {
  badge?: string;
  heading?: string;
  subtext?: string;
  popularBadge?: string;
  freeTrialBadge?: string;
  tierCtaText?: string;
  estimatorBadge?: string;
  estimatorHeading?: string;
  estimatorSubtitle?: string;
  estimatorCtaText?: string;
  estimatorFootnote?: string;
  perks?: { icon: string; title: string; desc: string }[];
}

export interface PricingShowcaseProps {
  tiers?: PricingTier[] | null;
  matrixConfig?: PricingMatrixConfig | null;
}

const DEFAULT_PRICING_PERKS = [
  { icon: "fa-solid fa-wand-magic-sparkles", title: "5 Free Pilot Edits", desc: "Validate quality on your raw images first" },
  { icon: "fa-solid fa-check-double", title: "3-Stage QC Audit", desc: "Independent supervisor check per batch" },
  { icon: "fa-solid fa-rotate-left", title: "Unlimited Revisions", desc: "Zero-fee tweaks until 100% compliant" },
  { icon: "fa-solid fa-shield-halved", title: "NDA & SFTP Security", desc: "Encrypted transfer & strict data purge" },
];

export const PricingShowcase: React.FC<PricingShowcaseProps> = ({ tiers, matrixConfig }) => {
  const activePerks =
    matrixConfig?.perks && matrixConfig.perks.length > 0
      ? matrixConfig.perks
      : DEFAULT_PRICING_PERKS;
  const activeTiers =
    tiers && Array.isArray(tiers) && tiers.length > 0
      ? tiers.map((t, idx) => ({
          ...t,
          featured: Boolean(t.featured ?? (tiers.length >= 4 && idx === tiers.length - 1)),
        }))
      : DEFAULT_PRICING_TIERS;

  const [selectedDiscipline, setSelectedDiscipline] = useState(DISCIPLINES[1].id);
  const [selectedVolume, setSelectedVolume] = useState(VOLUME_PRESETS[1].count);
  const [rushDelivery, setRushDelivery] = useState(false);

  const discObj = DISCIPLINES.find((d) => d.id === selectedDiscipline) || DISCIPLINES[1];
  const volObj = VOLUME_PRESETS.find((v) => v.count === selectedVolume) || VOLUME_PRESETS[1];

  const multiplier = (1 - volObj.discount) * (rushDelivery ? 1.2 : 1);
  const unitRate = discObj.baseRate * multiplier;
  const monthlyTotal = Math.round(unitRate * volObj.count);
  const inHouseBenchmark = Math.round(monthlyTotal * 2.05);
  const estimatedSavings = Math.max(0, inHouseBenchmark - monthlyTotal);

  return (
    <div className="space-y-12">
      {/* 1. RATE TIERS GRID */}
      <div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-[#331638] bg-[#F4EFF6] border border-[#DFC7E5] px-3 py-1 rounded-lg mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#331638]" />
              {matrixConfig?.badge || "Transparent Rate Matrix"}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B0B1E] tracking-tight mb-0">
              {matrixConfig?.heading || "Flexible Plans Built for Production Scale"}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#5C4D61] max-w-md mb-0">
            {matrixConfig?.subtext ||
              "Zero setup fees, zero long-term lock-in contracts, and 5 free trial sample edits included for every new studio."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {activeTiers.map((tier, tIdx) => {
            const isFeatured = Boolean(tier.featured);
            return (
              <div
                key={tIdx}
                className={`group industrial-card relative rounded-2xl p-5 sm:p-6 border transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between ${
                  isFeatured
                    ? "bg-[#160819] bg-gradient-to-br from-[#160819] via-[#240F29] to-[#331638] text-white border-[#8B3FA0]/50 shadow-[0_22px_50px_-14px_rgba(51,22,56,0.45)]"
                    : "bg-[#FAF8FB] hover:bg-white text-[#1B0B1E] border-[#E2DAE6] hover:border-[#331638]/55 shadow-sm hover:shadow-[0_18px_40px_-12px_rgba(51,22,56,0.18)]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg transition-all duration-200 shadow-sm shrink-0 ${
                        isFeatured
                          ? "bg-white/15 border border-white/25 text-[#E9D5FF]"
                          : "industrial-icon-socket bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white"
                      }`}
                    >
                      <i
                        className={`${normalizeFaIcon(tier.icon, "fa-solid fa-tag")} ${
                          isFeatured
                            ? "text-[#E9D5FF]"
                            : "text-[#331638] group-hover:text-white transition-colors"
                        }`}
                      />
                    </div>
                    {isFeatured && (
                      <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-md border bg-emerald-500/20 border-emerald-400/30 text-emerald-300">
                        {matrixConfig?.popularBadge || "POPULAR"}
                      </span>
                    )}
                  </div>

                  <h3
                    className={`font-display text-lg font-bold mb-1.5 ${
                      isFeatured ? "!text-white" : "!text-[#1B0B1E]"
                    }`}
                  >
                    {tier.name}
                  </h3>

                  <div
                    className={`font-display text-2xl font-extrabold mb-3 tabular-nums ${
                      isFeatured ? "text-[#E9D5FF]" : "text-[#331638]"
                    }`}
                  >
                    {tier.price}
                  </div>

                  {tier.description && (
                    <p
                      className={`text-xs leading-relaxed mb-4 ${
                        isFeatured ? "!text-[#EADDF0]/90" : "text-[#5C4D61]"
                      }`}
                    >
                      {tier.description}
                    </p>
                  )}

                  {tier.features && tier.features.length > 0 && (
                    <ul className="space-y-2 mb-5 p-0 list-none">
                      {tier.features.map((feat, fIdx) => (
                        <li
                          key={fIdx}
                          className={`flex items-start gap-2 text-xs ${
                            isFeatured ? "text-[#EADDF0]" : "text-[#493B4E]"
                          }`}
                        >
                          <i
                            className={`fa-solid fa-circle-check text-[11px] mt-0.5 shrink-0 ${
                              isFeatured ? "text-[#D8B4FE]" : "text-[#331638]"
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div
                  className={`pt-4 border-t flex flex-col gap-3 ${
                    isFeatured ? "border-white/15" : "border-[#E5DCE8]"
                  }`}
                >
                  <div
                    className={`flex items-center justify-between font-mono text-[11px] font-semibold ${
                      isFeatured ? "text-[#D7C8DB]" : "text-[#5C4D61]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <i
                        className={`fa-regular fa-clock ${
                          isFeatured ? "text-[#D8B4FE]" : "text-[#331638]"
                        }`}
                      />
                      <span>{tier.turnaround || "12–24 Hours"}</span>
                    </span>
                    <span className={isFeatured ? "text-emerald-300" : "text-[#331638]"}>
                      {matrixConfig?.freeTrialBadge || "5 Free Edits"}
                    </span>
                  </div>

                  <Link
                    href="/contact-us"
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-center inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                      isFeatured
                        ? "bg-white hover:bg-[#FAF5FB] text-[#331638] shadow-md"
                        : "bg-[#331638] hover:bg-[#4A2052] text-white shadow-sm"
                    }`}
                  >
                    <span>{matrixConfig?.tierCtaText || "Start Free Trial"}</span>
                    <i className="fa-solid fa-arrow-right text-[10px]" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. INTERACTIVE STUDIO VOLUME COST ESTIMATOR */}
      <div className="bg-white rounded-2xl border border-[#E2DAE6] shadow-[0_18px_48px_-18px_rgba(27,11,30,0.12)] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Configuration Panel */}
          <div className="lg:col-span-7 p-4 sm:p-8 space-y-5 sm:space-y-6">
            <div>
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-widest text-[#331638] bg-[#F4EFF6] border border-[#E2D6E7] px-2.5 py-1 rounded-md">
                {matrixConfig?.estimatorBadge || "INTERACTIVE // VOLUME ESTIMATOR"}
              </span>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#1B0B1E] mt-2.5 mb-1">
                {matrixConfig?.estimatorHeading || "Calculate Your Studio Savings"}
              </h3>
              <p className="text-xs sm:text-sm text-[#5C4D61] mb-0">
                {matrixConfig?.estimatorSubtitle ||
                  "Select your editing workflow and monthly batch volume to estimate per-image rates and volume discounts."}
              </p>
            </div>

            {/* Editing Discipline Picker */}
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2">
                1. Primary Workflow Discipline
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DISCIPLINES.map((disc) => {
                  const active = selectedDiscipline === disc.id;
                  return (
                    <button
                      key={disc.id}
                      type="button"
                      onClick={() => setSelectedDiscipline(disc.id)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                        active
                          ? "bg-[#331638] text-white border-[#331638] shadow-sm"
                          : "bg-[#FAF8FB] text-[#1B0B1E] border-[#E2DAE6] hover:border-[#331638]/45"
                      }`}
                    >
                      <span className="text-xs font-bold truncate">{disc.label}</span>
                      <span
                        className={`font-mono text-[11px] font-bold shrink-0 ${
                          active ? "text-[#E9D5FF]" : "text-[#331638]"
                        }`}
                      >
                        ${disc.baseRate.toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Monthly Volume + Turnaround Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-8">
                <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2">
                  2. Monthly Volume Tier
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {VOLUME_PRESETS.map((vol) => {
                    const active = selectedVolume === vol.count;
                    return (
                      <button
                        key={vol.count}
                        type="button"
                        onClick={() => setSelectedVolume(vol.count)}
                        className={`px-2.5 py-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                          active
                            ? "bg-[#331638] text-white border-[#331638]"
                            : "bg-[#FAF8FB] text-[#1B0B1E] border-[#E2DAE6] hover:border-[#331638]/45"
                        }`}
                      >
                        <div className="font-mono text-xs font-bold">{vol.label}</div>
                        <div
                          className={`font-mono text-[9.5px] mt-0.5 ${
                            active ? "text-emerald-300" : "text-[#5C4D61]"
                          }`}
                        >
                          {vol.discount > 0 ? `Save ${Math.round(vol.discount * 100)}%` : "Standard"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-4">
                <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2">
                  3. Delivery Queue
                </label>
                <button
                  type="button"
                  onClick={() => setRushDelivery(!rushDelivery)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    rushDelivery
                      ? "bg-[#331638] text-white border-[#331638]"
                      : "bg-[#FAF8FB] text-[#1B0B1E] border-[#E2DAE6] hover:border-[#331638]/45"
                  }`}
                >
                  <div className="font-mono text-xs font-bold flex items-center justify-between">
                    <span>{rushDelivery ? "12h Express" : "24h Standard"}</span>
                    <i className={`fa-solid ${rushDelivery ? "fa-bolt text-amber-300" : "fa-clock text-[#331638]"} text-xs`} />
                  </div>
                  <div className={`font-mono text-[9.5px] mt-0.5 ${rushDelivery ? "text-[#E9D5FF]" : "text-[#5C4D61]"}`}>
                    {rushDelivery ? "+20% Rush SLA" : "Included Base Rate"}
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Right Live Quote Summary */}
          <div className="lg:col-span-5 bg-[#160819] bg-gradient-to-br from-[#130616] via-[#220D27] to-[#331638] text-white p-5 sm:p-8 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute inset-0 industrial-grid-dark pointer-events-none" />
            <div className="relative z-10 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#E9D5FF]">
                  ESTIMATED STUDIO QUOTE
                </span>
                <span className="font-mono text-[10px] font-bold text-emerald-400">
                  {volObj.discount > 0 ? `${Math.round(volObj.discount * 100)}% TIER DISCOUNT` : "BASE RATE"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#C7B3CC]">
                    Effective Unit Rate
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">
                    ${unitRate.toFixed(2)}
                    <span className="text-xs font-normal text-[#C7B3CC]"> / img</span>
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#C7B3CC]">
                    Est. Monthly Total
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#E9D5FF] mt-1 tabular-nums">
                    ${monthlyTotal.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-200">
                  Est. Monthly Savings vs In-House
                </span>
                <span className="font-mono text-sm font-extrabold text-emerald-300 tabular-nums">
                  ~${estimatedSavings.toLocaleString()} / mo
                </span>
              </div>
            </div>

            <div className="relative z-10 mt-6 pt-4 border-t border-white/10 space-y-3">
              <Link
                href="/contact-us"
                className="w-full py-3.5 px-5 rounded-xl bg-white hover:bg-[#FAF5FB] text-[#331638] font-bold text-xs uppercase tracking-wider shadow-lg transition-all hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <span>{matrixConfig?.estimatorCtaText || "Lock Volume Quote & 5 Free Edits"}</span>
                <i className="fa-solid fa-arrow-right text-[10px]" />
              </Link>
              <p className="font-mono text-[10px] text-center text-[#C7B3CC] mb-0">
                {matrixConfig?.estimatorFootnote ||
                  "Estimates guide onboarding; final quotes calibrated from your 5 free sample files."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. INCLUDED IN EVERY PLAN BAR */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {activePerks.map((perk, idx) => (
          <div
            key={idx}
            className="group industrial-card bg-[#FAF8FB] hover:bg-white rounded-2xl p-4 sm:p-5 border border-[#E2DAE6] hover:border-[#331638]/50 transition-all"
          >
            <div className="industrial-icon-socket w-10 h-10 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white flex items-center justify-center text-base mb-3 transition-colors">
              <i className={`${perk.icon} text-[#331638] group-hover:text-white transition-colors`} />
            </div>
            <h4 className="font-display text-sm font-bold text-[#1B0B1E] mb-1">{perk.title}</h4>
            <p className="text-xs text-[#5C4D61] leading-relaxed mb-0">{perk.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
export default PricingShowcase;
