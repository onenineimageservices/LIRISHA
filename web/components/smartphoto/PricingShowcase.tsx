"use client";

import React, { useState } from "react";
import Link from "next/link";
import { normalizeFaIcon } from "@/lib/icons";
import { useShowPricing } from "@/context/GeoPricingContext";
import {
  calculatePricingBreakdown,
  formatMoney,
  formatRate,
  resolveCalculatorSettings,
  resolveOffer,
  type CalculatorSettings,
  type OfferType,
} from "@/lib/pricingOffer";

export interface PricingTier {
  name: string;
  price: string;
  description?: string;
  turnaround?: string;
  icon?: string;
  features?: string[];
  featured?: boolean;
  // Per-service offer / discount (optional, legacy tiers have none).
  offerEnabled?: boolean;
  offerType?: OfferType;
  offerValue?: number;
  offerLabel?: string;
}

// Estimator rates come from the CMS pricing tiers themselves (including
// tiers added later in admin), parsed from the tier price label
// (e.g. "From $0.45 / img"), with any enabled offer discount applied.
// Tiers with no numeric rate (e.g. "Custom Retainer") cannot be
// estimated, so they are left out of the calculator.
// Volume presets + breakdown math live in @/lib/pricingOffer, shared
// with the admin Pricing Calculator Preview so both always agree.

// Accent colours per card (brand plum leads; accents rotate so 16 cards
// stay scannable without looking repetitive).
const CARD_ACCENTS = [
  { bar: "from-[#331638] to-[#8B3FA0]", chip: "bg-[#F4EFF6] border-[#E2D6E7] text-[#331638]", check: "text-[#8B3FA0]" },
  { bar: "from-[#0F766E] to-[#2DD4BF]", chip: "bg-teal-50 border-teal-200 text-teal-700", check: "text-teal-600" },
  { bar: "from-[#B45309] to-[#F59E0B]", chip: "bg-amber-50 border-amber-200 text-amber-700", check: "text-amber-600" },
  { bar: "from-[#1D4ED8] to-[#60A5FA]", chip: "bg-blue-50 border-blue-200 text-blue-700", check: "text-blue-600" },
  { bar: "from-[#BE185D] to-[#F472B6]", chip: "bg-pink-50 border-pink-200 text-pink-700", check: "text-pink-600" },
  { bar: "from-[#047857] to-[#34D399]", chip: "bg-emerald-50 border-emerald-200 text-emerald-700", check: "text-emerald-600" },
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
  calculatorSettings?: CalculatorSettings | any;
}

export const PricingShowcase: React.FC<PricingShowcaseProps> = ({ tiers, matrixConfig, calculatorSettings }) => {
  const showPricing = useShowPricing();
  // Fail closed: pricing is CMS-owned. With no valid CMS tiers we render
  // nothing (no invented rates, and no estimator quoting invented rates).
  const validTiers = (Array.isArray(tiers) ? tiers : []).filter(
    (t): t is PricingTier =>
      Boolean(t) &&
      typeof t === "object" &&
      typeof t.name === "string" &&
      t.name.trim().length > 0 &&
      typeof t.price === "string" &&
      t.price.trim().length > 0
  );
  // Multiple tiers can be Popular. Legacy CMS records carry no featured
  // flag on any tier; only then does the last tier (when there are 4+)
  // fall back to Popular. Explicit flags are respected exactly,
  // including all-false meaning none Popular.
  const hasExplicitFeatured = validTiers.some(
    (t) => typeof t.featured === "boolean"
  );
  const activeTiers = validTiers.map((t, idx) => ({
    ...t,
    features: Array.isArray(t.features)
      ? t.features.filter((f): f is string => typeof f === "string" && f.trim().length > 0)
      : undefined,
    featured: hasExplicitFeatured
      ? Boolean(t.featured)
      : validTiers.length >= 4 && idx === validTiers.length - 1,
    offer: resolveOffer(t),
  }));
  const activePerks = (Array.isArray(matrixConfig?.perks) ? matrixConfig.perks : []).filter(
    (perk) =>
      Boolean(perk) &&
      typeof perk.title === "string" &&
      perk.title.trim().length > 0 &&
      typeof perk.desc === "string"
  );
  const calculatorTiers = activeTiers.flatMap((tier) => {
    if (tier.offer.baseRate === null || tier.offer.effectiveRate === null) return [];
    return [
      {
        label: tier.name,
        baseRate: tier.offer.baseRate,
        effectiveRate: tier.offer.effectiveRate,
        offer: tier.offer,
      },
    ];
  });
  // Fully admin-editable calculator settings (volume options + discounts,
  // delivery options + fees, defaults, savings %). Legacy records with
  // no settings resolve to the previous defaults exactly.
  const calcSettings = resolveCalculatorSettings(calculatorSettings);
  const [selectedDiscipline, setSelectedDiscipline] = useState(1);
  const [selectedVolumeId, setSelectedVolumeId] = useState<string | null>(null);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string | null>(null);

  const selectedDisciplineIdx = calculatorTiers[selectedDiscipline]
    ? selectedDiscipline
    : 0;
  const discObj = calculatorTiers[selectedDisciplineIdx];
  const volObj =
    calcSettings.volumeOptions.find((v) => v.id === selectedVolumeId) ||
    calcSettings.volumeOptions.find((v) => v.id === calcSettings.defaultVolumeId) ||
    calcSettings.volumeOptions[0];
  const deliveryObj =
    calcSettings.deliveryOptions.find((d) => d.id === selectedDeliveryId) ||
    calcSettings.deliveryOptions.find((d) => d.id === calcSettings.defaultDeliveryId) ||
    calcSettings.deliveryOptions[0];
  const rushDelivery = deliveryObj.feePercent > 0;

  const breakdown = discObj
    ? calculatePricingBreakdown(discObj.offer, volObj, deliveryObj, calcSettings.savingsPercent)
    : null;
  const unitRate = breakdown?.unitRate ?? 0;
  const monthlyTotal = breakdown?.finalTotal ?? 0;
  const estimatedSavings = breakdown?.estimatedSavings ?? 0;

  // Geo gate: pricing never renders for India visitors, wherever this
  // section is embedded.
  if (!showPricing || activeTiers.length === 0) {
    return null;
  }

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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          {activeTiers.map((tier, tIdx) => {
            const isFeatured = Boolean(tier.featured);
            const offer = tier.offer;
            const accent = CARD_ACCENTS[tIdx % CARD_ACCENTS.length];
            return (
              <div
                key={tIdx}
                className={`group relative rounded-3xl border transition-all duration-200 hover:-translate-y-1 flex flex-col overflow-hidden h-full ${
                  isFeatured
                    ? "bg-gradient-to-b from-[#F7EFFA] via-white to-white border-2 border-[#8B3FA0] shadow-[0_22px_50px_-16px_rgba(51,22,56,0.35)]"
                    : "bg-white text-[#1B0B1E] border-[#E7DEEC] hover:border-[#331638]/45 shadow-sm hover:shadow-[0_18px_40px_-14px_rgba(51,22,56,0.20)]"
                }`}
              >
                <div className={`h-1.5 bg-gradient-to-r ${isFeatured ? "from-[#331638] via-[#8B3FA0] to-[#D8B4FE]" : accent.bar}`} />
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center text-lg shrink-0 border shadow-sm ${
                        isFeatured
                          ? "bg-[#331638] border-[#331638] text-white"
                          : accent.chip
                      }`}
                    >
                      <i className={normalizeFaIcon(tier.icon, "fa-solid fa-tag")} />
                    </div>
                    <div className="flex flex-col items-end gap-1.5 min-w-0">
                      {isFeatured && (
                        <span className="font-mono text-[10px] font-extrabold tracking-wider px-2.5 py-1 rounded-full bg-[#331638] text-white whitespace-nowrap">
                          ★ {matrixConfig?.popularBadge || "POPULAR"}
                        </span>
                      )}
                      {offer.valid && (
                        <span className="font-mono text-[10px] font-extrabold tracking-wider px-2.5 py-1 rounded-full bg-emerald-600 text-white whitespace-nowrap">
                          {offer.badgeText}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display text-[17px] leading-snug font-extrabold !text-[#1B0B1E] mb-2">
                    {tier.name}
                  </h3>

                  <div className="mb-3 min-h-[52px]">
                    {offer.valid && offer.baseRate !== null && offer.effectiveRate !== null ? (
                      <>
                        <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                          <span className="font-display text-[26px] leading-none font-extrabold text-[#331638] tabular-nums">
                            {formatRate(offer.effectiveRate)}
                          </span>
                          <span className="text-xs font-semibold text-[#5C4D61]">/ image</span>
                          <span className="text-sm font-bold text-slate-400 line-through tabular-nums">
                            {formatRate(offer.baseRate)}
                          </span>
                        </div>
                        {offer.label && (
                          <span className="inline-block mt-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                            {offer.label}
                          </span>
                        )}
                      </>
                    ) : (
                      <div className="font-display text-[22px] leading-tight font-extrabold text-[#331638] tabular-nums">
                        {tier.price}
                      </div>
                    )}
                  </div>

                  {tier.description && (
                    <p className="text-xs leading-relaxed text-[#5C4D61] mb-4">
                      {tier.description}
                    </p>
                  )}

                  {tier.features && tier.features.length > 0 && (
                    <ul className="space-y-2 mb-5 p-0 list-none">
                      {tier.features.map((feat, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-2 text-xs text-[#493B4E]">
                          <i className={`fa-solid fa-circle-check text-[11px] mt-0.5 shrink-0 ${accent.check}`} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-auto pt-4 border-t border-[#EFE7F2] flex flex-col gap-3">
                    <div className="flex items-center justify-between font-mono text-[11px] font-semibold text-[#5C4D61]">
                      <span className="inline-flex items-center gap-1.5">
                        <i className="fa-regular fa-clock text-[#331638]" />
                        <span>{tier.turnaround || "12–24 Hours"}</span>
                      </span>
                      <span className="text-emerald-700 font-bold">
                        {matrixConfig?.freeTrialBadge || "5 Free Edits"}
                      </span>
                    </div>

                    <Link
                      href="/contact-us"
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-center inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                        isFeatured
                          ? "bg-gradient-to-r from-[#331638] to-[#6B3278] hover:from-[#4A2052] hover:to-[#8B3FA0] text-white shadow-md shadow-[#331638]/25"
                          : "bg-[#F7F1F8] hover:bg-[#331638] text-[#331638] hover:text-white border border-[#E2D6E7] hover:border-[#331638]"
                      }`}
                    >
                      <span>{matrixConfig?.tierCtaText || "Start Free Trial"}</span>
                      <i className="fa-solid fa-arrow-right text-[10px]" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. INTERACTIVE STUDIO VOLUME COST ESTIMATOR (CMS tiers with a numeric rate) */}
      {calculatorTiers.length > 0 && discObj && (
      <div className="rounded-3xl border border-[#E2D6E7] bg-gradient-to-br from-[#FBF7FC] via-white to-[#F3EAF6] shadow-[0_24px_60px_-24px_rgba(51,22,56,0.28)] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Configuration Panel */}
          <div className="col-span-1 lg:col-span-7 p-5 sm:p-8 space-y-6 min-w-0">
            <div>
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-widest text-[#331638] bg-white border border-[#E2D6E7] px-2.5 py-1 rounded-md">
                {matrixConfig?.estimatorBadge || "INTERACTIVE // VOLUME ESTIMATOR"}
              </span>
              <h3 className="font-display text-2xl sm:text-[28px] font-extrabold text-[#1B0B1E] mt-3 mb-1">
                {matrixConfig?.estimatorHeading || "Calculate Your Studio Savings"}
              </h3>
              <p className="text-xs sm:text-sm text-[#5C4D61] mb-0">
                {matrixConfig?.estimatorSubtitle ||
                  "Select your editing workflow and monthly batch volume to estimate per-image rates and volume discounts."}
              </p>
            </div>

            {/* Editing Discipline Picker */}
            <div>
              <label
                htmlFor="pricing-calculator-service"
                className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2"
              >
                <span className="w-5 h-5 rounded-md bg-[#331638] text-white inline-flex items-center justify-center text-[10px]">1</span>
                Select Service
              </label>
              <div className="relative">
                <select
                  id="pricing-calculator-service"
                  value={selectedDisciplineIdx}
                  onChange={(e) => setSelectedDiscipline(Number(e.target.value))}
                  className="w-full appearance-none px-4 py-3.5 pr-11 rounded-2xl border bg-white text-[#1B0B1E] border-[#DCC9E4] hover:border-[#331638]/55 focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all text-sm font-bold cursor-pointer truncate"
                >
                  {calculatorTiers.map((disc, discIdx) => (
                    <option key={discIdx} value={discIdx}>
                      {disc.offer.valid
                        ? `${disc.label} — ${formatRate(disc.effectiveRate)} / image (${disc.offer.badgeText}, was ${formatRate(disc.baseRate)})`
                        : `${disc.label} — ${formatRate(disc.effectiveRate)} / image`}
                    </option>
                  ))}
                </select>
                <i className="fa-solid fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#331638] text-xs" />
              </div>
              {discObj.offer.valid && (
                <p className="mt-2 mb-0 text-xs font-semibold text-emerald-700">
                  <i className="fa-solid fa-tag mr-1.5" />
                  {discObj.offer.label ? `${discObj.offer.label}: ` : "Offer applied: "}
                  {discObj.offer.badgeText} — {formatRate(discObj.baseRate)} → {formatRate(discObj.effectiveRate)} / image
                </p>
              )}
            </div>

            {/* Monthly Volume */}
            <div>
              <label className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2">
                <span className="w-5 h-5 rounded-md bg-[#331638] text-white inline-flex items-center justify-center text-[10px]">2</span>
                Monthly Volume
              </label>
              <div className={`grid grid-cols-2 gap-2 ${calcSettings.volumeOptions.length === 3 ? "sm:grid-cols-3" : calcSettings.volumeOptions.length > 4 ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}>
                {calcSettings.volumeOptions.map((vol) => {
                  const active = volObj.id === vol.id;
                  return (
                    <button
                      key={vol.id}
                      type="button"
                      onClick={() => setSelectedVolumeId(vol.id)}
                      aria-pressed={active}
                      className={`px-2.5 py-3 rounded-2xl border text-center transition-all cursor-pointer ${
                        active
                          ? "bg-[#331638] text-white border-[#331638] shadow-md shadow-[#331638]/25"
                          : "bg-white text-[#1B0B1E] border-[#E2DAE6] hover:border-[#331638]/50"
                      }`}
                    >
                      <div className="font-mono text-[13px] font-extrabold">{vol.label}</div>
                      <div className={`font-mono text-[9.5px] mt-0.5 font-bold ${active ? "text-emerald-300" : "text-emerald-700"}`}>
                        {vol.discountPercent > 0 ? `Save ${vol.discountPercent}%` : "Standard rate"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Delivery Queue */}
            <div>
              <label className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2">
                <span className="w-5 h-5 rounded-md bg-[#331638] text-white inline-flex items-center justify-center text-[10px]">3</span>
                Delivery Speed
              </label>
              <div className={`grid gap-2 ${calcSettings.deliveryOptions.length === 1 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
                {calcSettings.deliveryOptions.map((delivery) => {
                  const active = deliveryObj.id === delivery.id;
                  return (
                    <button
                      key={delivery.id}
                      type="button"
                      onClick={() => setSelectedDeliveryId(delivery.id)}
                      aria-pressed={active}
                      className={`px-3 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        active
                          ? "bg-[#331638] text-white border-[#331638] shadow-md shadow-[#331638]/25"
                          : "bg-white text-[#1B0B1E] border-[#E2DAE6] hover:border-[#331638]/50"
                      }`}
                    >
                      <div className="font-mono text-[13px] font-extrabold flex items-center gap-2">
                        <i className={`${delivery.feePercent > 0 ? "fa-solid fa-bolt" : "fa-regular fa-clock"} ${active ? (delivery.feePercent > 0 ? "text-amber-300" : "text-[#E9D5FF]") : delivery.feePercent > 0 ? "text-amber-500" : "text-[#331638]"}`} />
                        {delivery.name}
                      </div>
                      <div className={`font-mono text-[9.5px] mt-0.5 font-bold ${active ? "text-[#E9D5FF]" : "text-[#5C4D61]"}`}>
                        {delivery.note || (delivery.feePercent > 0 ? `+${delivery.feePercent}% fee` : "Included in base rate")}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Live Quote Summary (light panel) */}
          <div className="col-span-1 lg:col-span-5 bg-white/80 backdrop-blur border-t lg:border-t-0 lg:border-l border-[#E2D6E7] p-5 sm:p-8 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE7F2]">
              <span className="font-mono text-[10px] font-extrabold uppercase tracking-widest text-[#331638]">
                Your Estimated Quote
              </span>
              <span className="font-mono text-[10px] font-extrabold px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700">
                {volObj.discountPercent > 0 ? `${volObj.discountPercent}% VOLUME DISCOUNT` : "BASE RATE"}
              </span>
            </div>

            <dl className="mt-4 space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#5C4D61] font-medium">Service</dt>
                <dd className="font-bold text-[#1B0B1E] text-right mb-0">{discObj.label}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#5C4D61] font-medium">Delivery</dt>
                <dd className="font-bold text-[#1B0B1E] mb-0">{deliveryObj.feePercent > 0 ? `${deliveryObj.name} (+${deliveryObj.feePercent}%)` : deliveryObj.name}</dd>
              </div>
              {breakdown && (
                <>
                  <div className="border-t border-dashed border-[#E2D6E7] pt-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[#5C4D61] font-medium">
                      Base Total
                      <span className="block text-[11px] text-slate-400">
                        {formatRate(breakdown.baseRate)} × {breakdown.volumeCount.toLocaleString()} images
                      </span>
                    </dt>
                    <dd className="font-bold text-[#1B0B1E] tabular-nums whitespace-nowrap shrink-0 mb-0">{formatMoney(breakdown.baseTotal)}</dd>
                  </div>
                  {breakdown.offerValid && (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-emerald-700 font-semibold">
                          Offer Discount{discObj.offer.label ? ` (${discObj.offer.label})` : ""}
                          <span className="block text-[11px] font-medium text-emerald-600">
                            {discObj.offer.badgeText} · −{formatRate(breakdown.offerDiscountPerImage)} / image
                          </span>
                        </dt>
                        <dd className="font-bold text-emerald-700 tabular-nums whitespace-nowrap shrink-0 mb-0">−{formatMoney(breakdown.offerDiscountTotal)}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-[#5C4D61] font-medium">Subtotal after Offer</dt>
                        <dd className="font-bold text-[#1B0B1E] tabular-nums whitespace-nowrap shrink-0 mb-0">{formatMoney(breakdown.subtotalAfterOffer)}</dd>
                      </div>
                    </>
                  )}
                  {breakdown.volumeDiscountRate > 0 && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-emerald-700 font-semibold">
                        Volume Discount ({volObj.discountPercent}%)
                      </dt>
                      <dd className="font-bold text-emerald-700 tabular-nums whitespace-nowrap shrink-0 mb-0">−{formatMoney(breakdown.volumeDiscountTotal)}</dd>
                    </div>
                  )}
                  {rushDelivery && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-amber-700 font-semibold">Delivery Fee ({deliveryObj.name} +{deliveryObj.feePercent}%)</dt>
                      <dd className="font-bold text-amber-700 tabular-nums whitespace-nowrap shrink-0 mb-0">+{formatMoney(breakdown.rushFee)}</dd>
                    </div>
                  )}
                  <div className="border-t border-[#E2D6E7] pt-2.5 flex items-center justify-between gap-3">
                    <dt className="font-extrabold text-[#1B0B1E]">Final Total / month</dt>
                    <dd className="font-extrabold text-[#331638] tabular-nums whitespace-nowrap shrink-0 mb-0">{formatMoney(breakdown.finalTotal)}</dd>
                  </div>
                </>
              )}
            </dl>

            <div className="grid grid-cols-2 gap-3 mt-5">
              <div className="rounded-2xl bg-[#F7F1F8] border border-[#E2D6E7] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#5C4D61] font-bold">
                  Effective Rate
                </div>
                <div className="font-display text-[26px] leading-tight font-extrabold text-[#331638] mt-1 tabular-nums">
                  ${unitRate.toFixed(2)}
                  <span className="text-xs font-semibold text-[#5C4D61]"> / img</span>
                </div>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#331638] to-[#6B3278] p-4 shadow-md shadow-[#331638]/25">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#E9D5FF] font-bold">
                  Monthly Total
                </div>
                <div className="font-display text-[26px] leading-tight font-extrabold text-white mt-1 tabular-nums">
                  ${monthlyTotal.toLocaleString()}
                </div>
              </div>
            </div>

            {calcSettings.savingsPercent > 0 && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-800">
                <i className="fa-solid fa-piggy-bank mr-1.5" />
                Est. Savings vs In-House
              </span>
              <span className="font-mono text-sm font-extrabold text-emerald-700 tabular-nums">
                ~${estimatedSavings.toLocaleString()} / mo
              </span>
            </div>
            )}

            <div className="mt-auto pt-6 space-y-3">
              <Link
                href="/contact-us"
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#331638] to-[#6B3278] hover:from-[#4A2052] hover:to-[#8B3FA0] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-[#331638]/25 transition-all hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <span>{matrixConfig?.estimatorCtaText || "Lock Volume Quote & 5 Free Edits"}</span>
                <i className="fa-solid fa-arrow-right text-[10px]" />
              </Link>
              <p className="font-mono text-[10px] text-center text-[#5C4D61] mb-0">
                {matrixConfig?.estimatorFootnote ||
                  "Estimates guide onboarding; final quotes calibrated from your 5 free sample files."}
              </p>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* 3. INCLUDED IN EVERY PLAN BAR (CMS perks only) */}
      {activePerks.length > 0 && (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {activePerks.map((perk, idx) => (
          <div
            key={idx}
            className="group bg-white hover:bg-[#FBF7FC] rounded-2xl p-4 sm:p-5 border border-[#E7DEEC] hover:border-[#331638]/45 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white flex items-center justify-center text-base mb-3 transition-colors">
              <i className={perk.icon} />
            </div>
            <h4 className="font-display text-sm font-bold text-[#1B0B1E] mb-1">{perk.title}</h4>
            <p className="text-xs text-[#5C4D61] leading-relaxed mb-0">{perk.desc}</p>
          </div>
        ))}
      </div>
      )}
    </div>
  );
};
export default PricingShowcase;
