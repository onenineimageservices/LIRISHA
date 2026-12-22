"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { PageContent } from "@/types/content";
import { IconPicker } from "@/components/admin/IconPicker";
import type { PricingMatrixConfig } from "@/components/smartphoto/PricingShowcase";
import {
  calculatePricingBreakdown,
  calculatorSettingsForEditor,
  formatMoney,
  formatRate,
  resolveCalculatorSettings,
  resolveOffer,
  validateCalculatorSettings,
  validateOffer,
  type CalculatorSettings,
} from "@/lib/pricingOffer";

interface PricingPageEditorProps {
  page?: PageContent;
  onSave: (updatedPage: PageContent) => Promise<void>;
  showToast: (message: string, type?: "success" | "error") => void;
}

export const PricingPageEditor: React.FC<PricingPageEditorProps> = ({
  page,
  onSave,
  showToast,
}) => {
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"banner" | "tiers" | "cta">("banner");

  const [pageTitle, setPageTitle] = useState(
    page?.title || "Transparent Pricing | One Nine"
  );
  const [metaDescription, setMetaDescription] = useState(
    page?.metaDescription ||
      "Affordable image editing pricing packages tailored to your project volume."
  );

  // Hero
  const [heroBadge, setHeroBadge] = useState(
    page?.hero?.badge || "Pricing Guide"
  );
  const [heroIcon, setHeroIcon] = useState(
    page?.hero?.icon || "fa-solid fa-tag"
  );
  const [heroTitle, setHeroTitle] = useState(
    page?.hero?.title || "Simple, Scalable Pricing"
  );
  const [heroTagline, setHeroTagline] = useState(
    page?.hero?.tagline ||
      "Pay per image or choose volume-based dedicated artist retainers."
  );
  const [ctaText, setCtaText] = useState(page?.hero?.ctaText || "Request a Custom Quote");
  const [ctaLink, setCtaLink] = useState(page?.hero?.ctaLink || "/contact-us");

  // Pricing Tiers
  const defaultTiers = [
    { name: "Handcrafted Clipping", price: "From $0.45 / img", turnaround: "12â€“24 Hours", icon: "fa-solid fa-scissors", description: "Pixel-accurate vector pen paths, #FFFFFF marketplace backgrounds, natural drop shadows, and alpha hair masking." },
    { name: "Real Estate HDR", price: "From $0.80 / img", turnaround: "12 Hours", icon: "fa-solid fa-house-chimney", description: "Multi-exposure HDR blending, vertical alignment, bright sky swaps, and virtual twilight for MLS listings." },
    { name: "Portrait & Fashion", price: "From $1.50 / img", turnaround: "24 Hours", icon: "fa-solid fa-user-check", description: "Magazine-grade frequency separation, natural pore texture retention, flyaway hair cleanup, and color grading." },
    { name: "Dedicated Studio FTE", price: "Custom Retainer", turnaround: "Dedicated Shift", icon: "fa-solid fa-users", featured: true, description: "Assign dedicated Adobe-certified artists trained on your presets with guaranteed daily throughput quotas." },
  ];

  const tiersSection = page?.sections?.find((s: any) => s.type === "pricing_tiers");
  const [tiers, setTiers] = useState<any[]>(tiersSection?.tiers || defaultTiers);

  // Popular: multiple tiers can be featured at once. Legacy CMS records
  // carry no featured flag on any tier; only then does the last tier
  // (when there are 4+) show as Popular, matching the public page.
  // Once any explicit flag exists, flags are respected exactly
  // (including all-false = none Popular).
  const hasExplicitFeatured = tiers.some(
    (tier) => typeof tier.featured === "boolean"
  );
  const isTierPopular = (tier: any, idx: number) =>
    hasExplicitFeatured
      ? Boolean(tier.featured)
      : tiers.length >= 4 && idx === tiers.length - 1;
  // Materialize current Popular state as explicit flags so reordering,
  // adding, or toggling never silently moves the badge to another tier.
  const withExplicitFeatured = (list: any[]) =>
    list.map((tier, i) => ({ ...tier, featured: isTierPopular(tier, i) }));
  const moveTier = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= tiers.length) return;
    const updated = withExplicitFeatured(tiers);
    [updated[idx], updated[target]] = [updated[target], updated[idx]];
    setTiers(updated);
  };
  const [matrixConfig, setMatrixConfig] = useState<PricingMatrixConfig>(
    tiersSection?.matrixConfig || {}
  );

  // Fully editable calculator settings: volume options + discounts,
  // delivery options + fees, defaults and savings %. Stored in the
  // pricing CMS section as calculatorSettings; legacy records resolve
  // to the previous defaults. Admin preview uses UNSAVED settings +
  // tier edits live; public calculator uses the saved settings.
  const [calcSettings, setCalcSettings] = useState<CalculatorSettings>(() =>
    calculatorSettingsForEditor(tiersSection?.calculatorSettings)
  );
  const calcSettingsError = validateCalculatorSettings(calcSettings);
  const resolvedCalcSettings = resolveCalculatorSettings(calcSettings);
  const updateCalcSettings = (patch: Partial<CalculatorSettings>) =>
    setCalcSettings((prev) => ({ ...prev, ...patch }));
  const moveListItem = <T,>(list: T[], idx: number, direction: -1 | 1): T[] => {
    const target = idx + direction;
    if (target < 0 || target >= list.length) return list;
    const updated = [...list];
    [updated[idx], updated[target]] = [updated[target], updated[idx]];
    return updated;
  };
  const newOptionId = (prefix: string) =>
    `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  // Pricing Calculator Preview: uses the CURRENT (unsaved) tier edits,
  // so changing a price or offer below updates the calculation at once,
  // before Save. Same shared math as the public calculator.
  const [calcTierIdx, setCalcTierIdx] = useState<number | null>(null);
  const [calcVolumeId, setCalcVolumeId] = useState<string | null>(null);
  const [calcDeliveryId, setCalcDeliveryId] = useState<string | null>(null);
  const calcTiers = tiers
    .map((tier, idx) => ({ tier, idx, offer: resolveOffer(tier) }))
    .filter((entry) => entry.offer.baseRate !== null);
  const calcSelected =
    calcTiers.find((entry) => entry.idx === calcTierIdx) ||
    calcTiers.find((entry) => entry.offer.valid) ||
    calcTiers[Math.min(1, calcTiers.length - 1)];
  const calcVolObj =
    resolvedCalcSettings.volumeOptions.find((v) => v.id === calcVolumeId) ||
    resolvedCalcSettings.volumeOptions.find(
      (v) => v.id === resolvedCalcSettings.defaultVolumeId
    ) ||
    resolvedCalcSettings.volumeOptions[0];
  const calcDeliveryObj =
    resolvedCalcSettings.deliveryOptions.find((d) => d.id === calcDeliveryId) ||
    resolvedCalcSettings.deliveryOptions.find(
      (d) => d.id === resolvedCalcSettings.defaultDeliveryId
    ) ||
    resolvedCalcSettings.deliveryOptions[0];
  const calcRush = calcDeliveryObj.feePercent > 0;
  const calcBreakdown = calcSelected
    ? calculatePricingBreakdown(
        calcSelected.offer,
        calcVolObj,
        calcDeliveryObj,
        resolvedCalcSettings.savingsPercent
      )
    : null;

  const ctaSection = page?.sections?.find((s: any) => s.type === "cta");
  const [bottomCtaHeading, setBottomCtaHeading] = useState(
    ctaSection?.heading || "Need Custom Volume Pricing?"
  );
  const [bottomCtaText, setBottomCtaText] = useState(
    ctaSection?.text || "Send us 3â€“5 sample RAW files and receive a bespoke quote and free trial edit within 12 hours."
  );
  const [bottomCtaBtnText, setBottomCtaBtnText] = useState(
    ctaSection?.buttonText || "Request Custom Quote"
  );
  const [bottomCtaBtnLink, setBottomCtaBtnLink] = useState(
    ctaSection?.buttonLink || "/contact-us"
  );
  const [bottomCtaIcon, setBottomCtaIcon] = useState(
    ctaSection?.icon || "fa-solid fa-paper-plane"
  );

  useEffect(() => {
    if (page) {
      if (page.title) setPageTitle(page.title);
      if (page.metaDescription) setMetaDescription(page.metaDescription);
      if (page.hero?.badge) setHeroBadge(page.hero.badge);
      if (page.hero?.icon) setHeroIcon(page.hero.icon);
      if (page.hero?.title) setHeroTitle(page.hero.title);
      if (page.hero?.tagline) setHeroTagline(page.hero.tagline);
      if (page.hero?.ctaText) setCtaText(page.hero.ctaText);
      if (page.hero?.ctaLink) setCtaLink(page.hero.ctaLink);

      const sec = page.sections?.find((s: any) => s.type === "pricing_tiers");
      if (sec?.tiers) setTiers(sec.tiers);
      if (sec?.matrixConfig) setMatrixConfig(sec.matrixConfig);
      if (sec) setCalcSettings(calculatorSettingsForEditor(sec.calculatorSettings));

      const cSec = page.sections?.find((s: any) => s.type === "cta");
      if (cSec) {
        if (cSec.heading) setBottomCtaHeading(cSec.heading);
        if (cSec.text) setBottomCtaText(cSec.text);
        if (cSec.buttonText) setBottomCtaBtnText(cSec.buttonText);
        if (cSec.buttonLink) setBottomCtaBtnLink(cSec.buttonLink);
        if (cSec.icon) setBottomCtaIcon(cSec.icon);
      }
    }
  }, [page]);

  const updateTier = (idx: number, patch: Record<string, any>) => {
    setTiers((prev) =>
      prev.map((tier, i) => (i === idx ? { ...tier, ...patch } : tier))
    );
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    // Block saving an invalid enabled offer so a wrong price never goes live.
    for (let i = 0; i < tiers.length; i++) {
      const offerError = validateOffer(tiers[i]);
      if (offerError) {
        showToast(
          `Tier #${i + 1} (${tiers[i].name || "Untitled"}): ${offerError}`,
          "error"
        );
        setActiveTab("tiers");
        return;
      }
    }
    const settingsError = validateCalculatorSettings(calcSettings);
    if (settingsError) {
      showToast(`Calculator Settings: ${settingsError}`, "error");
      setActiveTab("tiers");
      return;
    }
    setSaving(true);
    try {
      const payload: PageContent = {
        slug: "pricing",
        title: pageTitle,
        metaDescription: metaDescription,
        hero: {
          badge: heroBadge,
          icon: heroIcon,
          title: heroTitle,
          tagline: heroTagline,
          ctaText: ctaText,
          ctaLink: ctaLink,
        },
        sections: [
          {
            type: "pricing_tiers",
            tiers: withExplicitFeatured(tiers),
            matrixConfig: matrixConfig,
            calculatorSettings: {
              volumeOptions: calcSettings.volumeOptions.map((v) => ({
                id: v.id,
                count: Number(v.count),
                discountPercent: Number(v.discountPercent),
                labelSuffix: (v.labelSuffix || "").trim(),
              })),
              deliveryOptions: calcSettings.deliveryOptions.map((d) => ({
                id: d.id,
                name: d.name.trim(),
                note: (d.note || "").trim(),
                feePercent: Number(d.feePercent),
              })),
              defaultVolumeId: calcSettings.defaultVolumeId,
              defaultDeliveryId: calcSettings.defaultDeliveryId,
              savingsPercent: Number(calcSettings.savingsPercent),
            },
          },
          {
            type: "cta",
            heading: bottomCtaHeading,
            text: bottomCtaText,
            buttonText: bottomCtaBtnText,
            buttonLink: bottomCtaBtnLink,
            icon: bottomCtaIcon,
          },
        ],
      };

      await onSave(payload);
      showToast("Pricing Page saved successfully!");
    } catch (err: any) {
      showToast(err.message || "Failed to save Pricing page", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#331638] to-[#5B2866] text-white flex items-center justify-center text-xl shadow-md shrink-0 aspect-square">
            <i className="fa-solid fa-tag"></i>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-gray-900 sm:whitespace-nowrap">Pricing Page Studio</h2>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-[#F3E8F6] text-[#331638] font-bold whitespace-nowrap shrink-0">
                Route: /pricing
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5 truncate sm:whitespace-normal">
              Control image editing rates, custom retainers, and volume discounts.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          <Link
            href="/pricing"
            target="_blank"
            className="px-4 py-2.5 rounded-xl border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center gap-2 transition-all shadow-sm whitespace-nowrap shrink-0"
          >
            <i className="fa-solid fa-arrow-up-right-from-square text-[#331638]"></i>
            <span>View Live Page</span>
          </Link>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
            <span>{saving ? "Saving Changes..." : "Save Pricing"}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto scrollbar-none">
        {[
          { id: "banner", label: "Hero Banner & Icon", icon: "fa-image" },
          { id: "tiers", label: `Pricing Tiers (${tiers.length})`, icon: "fa-money-bill-wave" },
          { id: "cta", label: "Bottom CTA Banner", icon: "fa-bullhorn" },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                isActive
                  ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
                  : "bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-200 shadow-sm"
              }`}
            >
              <i className={`fa-solid ${tab.icon} ${isActive ? "text-[#E9D5FF]" : "text-slate-400"}`}></i>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. HERO BANNER */}
      {activeTab === "banner" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5 text-xs">
          <div className="border-b border-slate-100 pb-5">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                <i className="fa-solid fa-image"></i>
              </span>
              <h3 className="text-base font-extrabold text-slate-900">Hero Banner Copy</h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">Top headline and call-to-action on the Pricing page.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">
                Hero Badge Label
              </label>
              <input
                type="text"
                value={heroBadge}
                onChange={(e) => setHeroBadge(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
              />
            </div>
            <IconPicker
              label="Hero Badge Icon"
              value={heroIcon}
              onChange={setHeroIcon}
              defaultIcon="fa-solid fa-tag"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1.5">
              <i className="fa-solid fa-heading text-[#331638] mr-1.5"></i>
              Headline Title
            </label>
            <input
              type="text"
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold text-sm border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1.5">
              <i className="fa-regular fa-comment-dots text-[#331638] mr-1.5"></i>
              Sub-Headline / Tagline
            </label>
            <textarea
              rows={3}
              value={heroTagline}
              onChange={(e) => setHeroTagline(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none leading-relaxed transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">
                <i className="fa-solid fa-circle-check text-emerald-500 mr-1.5"></i>
                CTA Button Text
              </label>
              <input
                type="text"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">
                <i className="fa-solid fa-link text-[#4A2052] mr-1.5"></i>
                CTA Button Link
              </label>
              <input
                type="text"
                value={ctaLink}
                onChange={(e) => setCtaLink(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. TIERS */}
      {activeTab === "tiers" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm font-bold">
                  <i className="fa-solid fa-money-bill-wave"></i>
                </span>
                <h3 className="text-base font-extrabold text-slate-900">Pricing Packages & Rates</h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">Manage per-image rate cards and turnaround times.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setTiers([
                  ...withExplicitFeatured(tiers),
                  { name: "New Service Tier", price: "From $1.00 / image", turnaround: "24 Hours", icon: "fa-solid fa-tag", featured: false, description: "", offerEnabled: false, offerType: "percentage", offerValue: "", offerLabel: "" },
                ]);
              }}
              className="px-4 py-2 rounded-xl bg-[#FAF5FB] text-[#331638] border border-[#E5D4E8] hover:bg-[#EBD8F0] text-xs font-bold flex items-center gap-1.5 transition-all self-start"
            >
              <i className="fa-solid fa-plus"></i> Add Tier
            </button>
          </div>


          {/* Calculator Settings — fully editable, saved with pricing */}
          <div className="rounded-3xl border border-[#E2D6E7] bg-white p-[16px] sm:p-[24px] shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1">
              <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-sm">
                  <i className="fa-solid fa-sliders"></i>
                </span>
                Calculator Settings
              </h4>
              <span className="font-mono text-[10px] font-extrabold px-2.5 py-1 rounded-md bg-[#F7F1F8] border border-[#E2D6E7] text-[#331638] self-start">
                FULLY EDITABLE · APPLIES TO LIVE CALCULATOR ON SAVE
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Change any volume (e.g. 250 → 300), volume discount, delivery fee or savings %.
              Preview below updates live from these unsaved settings.
            </p>
            {calcSettingsError && (
              <p className="mb-4 text-[11.5px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                <i className="fa-solid fa-triangle-exclamation mr-1.5"></i>
                {calcSettingsError} Invalid options are excluded from the preview and Save is blocked until fixed.
              </p>
            )}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 text-xs">
              {/* Volume options */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h5 className="font-extrabold text-slate-900 mb-0">Monthly Volume Options</h5>
                  <button
                    type="button"
                    onClick={() => {
                      const counts = calcSettings.volumeOptions.map((v) => Number(v.count) || 0);
                      const nextCount = Math.max(...counts, 0) + 500;
                      updateCalcSettings({
                        volumeOptions: [
                          ...calcSettings.volumeOptions,
                          {
                            id: newOptionId("vol"),
                            count: nextCount,
                            discountPercent:
                              calcSettings.volumeOptions[calcSettings.volumeOptions.length - 1]?.discountPercent ?? 0,
                            labelSuffix: "",
                          },
                        ],
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white text-[#331638] border border-[#E5D4E8] hover:bg-[#EBD8F0] text-[11px] font-bold"
                  >
                    <i className="fa-solid fa-plus mr-1"></i> Add Volume
                  </button>
                </div>
                {calcSettings.volumeOptions.map((vol, idx) => (
                  <div key={vol.id} className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <label className="block min-w-0">
                        <span className="block font-bold text-slate-600 mb-1">Images / Month</span>
                        <input
                          type="text" inputMode="numeric" value={vol.count}
                          aria-label={`Volume option ${idx + 1} images per month`}
                          onChange={(e) => updateCalcSettings({ volumeOptions: calcSettings.volumeOptions.map((v, i) => i === idx ? { ...v, count: e.target.value as any } : v) })}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-200 font-bold outline-none focus:border-[#331638]"
                        />
                      </label>
                      <label className="block min-w-0">
                        <span className="block font-bold text-slate-600 mb-1">Discount %</span>
                        <input
                          type="text" inputMode="decimal" value={vol.discountPercent}
                          aria-label={`Volume option ${idx + 1} discount percent`}
                          onChange={(e) => updateCalcSettings({ volumeOptions: calcSettings.volumeOptions.map((v, i) => i === idx ? { ...v, discountPercent: e.target.value as any } : v) })}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-200 font-bold outline-none focus:border-[#331638]"
                        />
                      </label>
                      <label className="block min-w-0">
                        <span className="block font-bold text-slate-600 mb-1">Suffix</span>
                        <input
                          type="text" value={vol.labelSuffix || ""} placeholder="e.g. +"
                          aria-label={`Volume option ${idx + 1} label suffix`}
                          onChange={(e) => updateCalcSettings({ volumeOptions: calcSettings.volumeOptions.map((v, i) => i === idx ? { ...v, labelSuffix: e.target.value } : v) })}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-200 font-bold outline-none focus:border-[#331638]"
                        />
                      </label>
                    </div>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="inline-flex items-center gap-1.5 font-bold text-slate-600 cursor-pointer">
                        <input
                          type="radio" name="calc-default-volume"
                          checked={calcSettings.defaultVolumeId === vol.id}
                          onChange={() => updateCalcSettings({ defaultVolumeId: vol.id })}
                        />
                        Default selected
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button type="button" title="Move Up" aria-label={`Move volume option ${idx + 1} up`} disabled={idx === 0}
                          onClick={() => updateCalcSettings({ volumeOptions: moveListItem(calcSettings.volumeOptions, idx, -1) })}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center disabled:opacity-40">
                          <i className="fa-solid fa-arrow-up"></i>
                        </button>
                        <button type="button" title="Move Down" aria-label={`Move volume option ${idx + 1} down`} disabled={idx === calcSettings.volumeOptions.length - 1}
                          onClick={() => updateCalcSettings({ volumeOptions: moveListItem(calcSettings.volumeOptions, idx, 1) })}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center disabled:opacity-40">
                          <i className="fa-solid fa-arrow-down"></i>
                        </button>
                        <button type="button" title="Delete" aria-label={`Delete volume option ${idx + 1}`} disabled={calcSettings.volumeOptions.length <= 1}
                          onClick={() => {
                            const remaining = calcSettings.volumeOptions.filter((_, i) => i !== idx);
                            updateCalcSettings({
                              volumeOptions: remaining,
                              defaultVolumeId: calcSettings.defaultVolumeId === vol.id ? remaining[0].id : calcSettings.defaultVolumeId,
                            });
                          }}
                          className="w-7 h-7 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 flex items-center justify-center disabled:opacity-40">
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery options */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h5 className="font-extrabold text-slate-900 mb-0">Delivery Options</h5>
                  <button
                    type="button"
                    onClick={() => updateCalcSettings({
                      deliveryOptions: [
                        ...calcSettings.deliveryOptions,
                        { id: newOptionId("delivery"), name: "New Delivery", note: "", feePercent: 0 },
                      ],
                    })}
                    className="px-3 py-1.5 rounded-lg bg-white text-[#331638] border border-[#E5D4E8] hover:bg-[#EBD8F0] text-[11px] font-bold"
                  >
                    <i className="fa-solid fa-plus mr-1"></i> Add Delivery
                  </button>
                </div>
                {calcSettings.deliveryOptions.map((delivery, idx) => (
                  <div key={delivery.id} className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <label className="block min-w-0">
                        <span className="block font-bold text-slate-600 mb-1">Name</span>
                        <input
                          type="text" value={delivery.name}
                          aria-label={`Delivery option ${idx + 1} name`}
                          onChange={(e) => updateCalcSettings({ deliveryOptions: calcSettings.deliveryOptions.map((d, i) => i === idx ? { ...d, name: e.target.value } : d) })}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-200 font-bold outline-none focus:border-[#331638]"
                        />
                      </label>
                      <label className="block min-w-0">
                        <span className="block font-bold text-slate-600 mb-1">Note</span>
                        <input
                          type="text" value={delivery.note || ""} placeholder="e.g. +20% rush fee"
                          aria-label={`Delivery option ${idx + 1} note`}
                          onChange={(e) => updateCalcSettings({ deliveryOptions: calcSettings.deliveryOptions.map((d, i) => i === idx ? { ...d, note: e.target.value } : d) })}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-200 font-bold outline-none focus:border-[#331638]"
                        />
                      </label>
                      <label className="block min-w-0">
                        <span className="block font-bold text-slate-600 mb-1">Fee %</span>
                        <input
                          type="text" inputMode="decimal" value={delivery.feePercent}
                          aria-label={`Delivery option ${idx + 1} fee percent`}
                          onChange={(e) => updateCalcSettings({ deliveryOptions: calcSettings.deliveryOptions.map((d, i) => i === idx ? { ...d, feePercent: e.target.value as any } : d) })}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-200 font-bold outline-none focus:border-[#331638]"
                        />
                      </label>
                    </div>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="inline-flex items-center gap-1.5 font-bold text-slate-600 cursor-pointer">
                        <input
                          type="radio" name="calc-default-delivery"
                          checked={calcSettings.defaultDeliveryId === delivery.id}
                          onChange={() => updateCalcSettings({ defaultDeliveryId: delivery.id })}
                        />
                        Default selected
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button type="button" title="Move Up" aria-label={`Move delivery option ${idx + 1} up`} disabled={idx === 0}
                          onClick={() => updateCalcSettings({ deliveryOptions: moveListItem(calcSettings.deliveryOptions, idx, -1) })}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center disabled:opacity-40">
                          <i className="fa-solid fa-arrow-up"></i>
                        </button>
                        <button type="button" title="Move Down" aria-label={`Move delivery option ${idx + 1} down`} disabled={idx === calcSettings.deliveryOptions.length - 1}
                          onClick={() => updateCalcSettings({ deliveryOptions: moveListItem(calcSettings.deliveryOptions, idx, 1) })}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center disabled:opacity-40">
                          <i className="fa-solid fa-arrow-down"></i>
                        </button>
                        <button type="button" title="Delete" aria-label={`Delete delivery option ${idx + 1}`} disabled={calcSettings.deliveryOptions.length <= 1}
                          onClick={() => {
                            const remaining = calcSettings.deliveryOptions.filter((_, i) => i !== idx);
                            updateCalcSettings({
                              deliveryOptions: remaining,
                              defaultDeliveryId: calcSettings.defaultDeliveryId === delivery.id ? remaining[0].id : calcSettings.defaultDeliveryId,
                            });
                          }}
                          className="w-7 h-7 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 flex items-center justify-center disabled:opacity-40">
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="block min-w-0 sm:w-44">
                    <span className="block font-bold text-slate-600 mb-1">Savings vs In-House %</span>
                    <input
                      type="text" inputMode="decimal" value={calcSettings.savingsPercent}
                      aria-label="Savings versus in-house percent"
                      onChange={(e) => updateCalcSettings({ savingsPercent: e.target.value as any })}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 font-bold outline-none focus:border-[#331638]"
                    />
                  </label>
                  <p className="text-[11px] text-slate-500 mb-0">
                    Estimated savings shown as this % of the final monthly total. Set 0 to hide the savings strip.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Pricing Calculator Preview — live from unsaved edits above/below */}
          <div className="rounded-3xl border border-[#E2D6E7] bg-gradient-to-br from-[#FBF7FC] via-white to-[#F3EAF6] p-[16px] sm:p-[24px] shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-[#331638] text-white flex items-center justify-center text-sm">
                    <i className="fa-solid fa-calculator"></i>
                  </span>
                  Pricing Calculator Preview
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  See exactly how price + offer discount + volume discount calculate.
                  Updates live from your edits — even before Save Pricing.
                </p>
              </div>
              <span className="font-mono text-[10px] font-extrabold px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 whitespace-nowrap self-start">
                LIVE PREVIEW · UNSAVED EDITS INCLUDED
              </span>
            </div>

            {calcSelected && calcBreakdown ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Controls */}
                <div className="col-span-1 lg:col-span-7 space-y-4 text-xs min-w-0">
                  <div>
                    <label
                      htmlFor="admin-pricing-calculator-service"
                      className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2"
                    >
                      <span className="w-5 h-5 rounded-md bg-[#331638] text-white inline-flex items-center justify-center text-[10px]">1</span>
                      Select Service
                    </label>
                    <div className="relative">
                      <select
                        id="admin-pricing-calculator-service"
                        value={calcSelected.idx}
                        onChange={(e) => setCalcTierIdx(Number(e.target.value))}
                        className="w-full appearance-none px-4 py-3 pr-11 rounded-2xl border bg-white text-[#1B0B1E] border-[#DCC9E4] hover:border-[#331638]/55 focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all text-sm font-bold cursor-pointer truncate"
                      >
                        {calcTiers.map((entry) => (
                          <option key={entry.idx} value={entry.idx}>
                            {entry.offer.valid
                              ? `${entry.tier.name || `Tier ${entry.idx + 1}`} — ${formatRate(entry.offer.effectiveRate || 0)} / image (${entry.offer.badgeText}, was ${formatRate(entry.offer.baseRate || 0)})`
                              : `${entry.tier.name || `Tier ${entry.idx + 1}`} — ${formatRate(entry.offer.baseRate || 0)} / image`}
                          </option>
                        ))}
                      </select>
                      <i className="fa-solid fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#331638] text-xs" />
                    </div>
                    {calcSelected.offer.enabled && !calcSelected.offer.valid && (
                      <p className="mt-2 mb-0 text-[11.5px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                        <i className="fa-solid fa-triangle-exclamation mr-1.5"></i>
                        Offer for this service is invalid ({calcSelected.offer.error}) — excluded
                        from this calculation until fixed. Base price is used.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2">
                      <span className="w-5 h-5 rounded-md bg-[#331638] text-white inline-flex items-center justify-center text-[10px]">2</span>
                      Monthly Volume
                    </label>
                    <div className={`grid grid-cols-2 gap-2 ${resolvedCalcSettings.volumeOptions.length === 3 ? "sm:grid-cols-3" : resolvedCalcSettings.volumeOptions.length > 4 ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}>
                      {resolvedCalcSettings.volumeOptions.map((vol) => {
                        const active = calcVolObj.id === vol.id;
                        return (
                          <button
                            key={vol.id}
                            type="button"
                            onClick={() => setCalcVolumeId(vol.id)}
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

                  <div>
                    <label className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2">
                      <span className="w-5 h-5 rounded-md bg-[#331638] text-white inline-flex items-center justify-center text-[10px]">3</span>
                      Delivery Speed
                    </label>
                    <div className={`grid gap-2 ${resolvedCalcSettings.deliveryOptions.length === 1 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
                      {resolvedCalcSettings.deliveryOptions.map((delivery) => {
                        const active = calcDeliveryObj.id === delivery.id;
                        return (
                          <button
                            key={delivery.id}
                            type="button"
                            onClick={() => setCalcDeliveryId(delivery.id)}
                            aria-pressed={active}
                            className={`px-3 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                              active
                                ? "bg-[#331638] text-white border-[#331638] shadow-md shadow-[#331638]/25"
                                : "bg-white text-[#1B0B1E] border-[#E2DAE6] hover:border-[#331638]/50"
                            }`}
                          >
                            <div className="font-mono text-[13px] font-extrabold">
                              <i className={`${delivery.feePercent > 0 ? "fa-solid fa-bolt" : "fa-regular fa-clock"} mr-2 ${active && delivery.feePercent > 0 ? "text-amber-300" : delivery.feePercent > 0 ? "text-amber-500" : ""}`}></i>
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

                {/* Breakdown */}
                <div className="col-span-1 lg:col-span-5 bg-white border border-[#E2D6E7] rounded-3xl p-[20px] shadow-sm min-w-0">
                  <div className="flex items-center justify-between pb-3 border-b border-[#EFE7F2]">
                    <span className="font-mono text-[10px] font-extrabold uppercase tracking-widest text-[#331638]">
                      Calculation Breakdown
                    </span>
                    <span className="font-mono text-[10px] font-extrabold px-2 py-1 rounded-md bg-[#F7F1F8] border border-[#E2D6E7] text-[#331638] truncate max-w-[55%]">
                      {calcSelected.tier.name || `Tier ${calcSelected.idx + 1}`}
                    </span>
                  </div>
                  <dl className="mt-3 space-y-2.5 text-[13px]">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[#5C4D61] font-medium">
                        Base Total
                        <span className="block text-[11px] text-slate-400">
                          {formatRate(calcBreakdown.baseRate)} × {calcBreakdown.volumeCount.toLocaleString()} images
                        </span>
                      </dt>
                      <dd className="font-bold text-[#1B0B1E] tabular-nums whitespace-nowrap shrink-0 mb-0">{formatMoney(calcBreakdown.baseTotal)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className={`font-semibold ${calcBreakdown.offerValid ? "text-emerald-700" : "text-[#5C4D61]"}`}>
                        Offer Discount
                        {calcSelected.offer.label ? ` (${calcSelected.offer.label})` : ""}
                        <span className={`block text-[11px] font-medium ${calcBreakdown.offerValid ? "text-emerald-600" : "text-slate-400"}`}>
                          {calcBreakdown.offerValid
                            ? `${calcSelected.offer.badgeText} · −${formatRate(calcBreakdown.offerDiscountPerImage)} / image`
                            : calcSelected.offer.enabled
                              ? "Invalid offer — excluded"
                              : "No offer on this service"}
                        </span>
                      </dt>
                      <dd className={`font-bold tabular-nums whitespace-nowrap shrink-0 mb-0 ${calcBreakdown.offerValid ? "text-emerald-700" : "text-slate-400"}`}>
                        −{formatMoney(calcBreakdown.offerDiscountTotal)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[#5C4D61] font-medium">
                        Subtotal after Offer
                        <span className="block text-[11px] text-slate-400">
                          {formatRate(calcBreakdown.rateAfterOffer)} / image
                        </span>
                      </dt>
                      <dd className="font-bold text-[#1B0B1E] tabular-nums whitespace-nowrap shrink-0 mb-0">{formatMoney(calcBreakdown.subtotalAfterOffer)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className={`font-semibold ${calcBreakdown.volumeDiscountRate > 0 ? "text-emerald-700" : "text-[#5C4D61]"}`}>
                        Volume Discount ({calcVolObj.discountPercent}%)
                      </dt>
                      <dd className={`font-bold tabular-nums whitespace-nowrap shrink-0 mb-0 ${calcBreakdown.volumeDiscountRate > 0 ? "text-emerald-700" : "text-slate-400"}`}>
                        −{formatMoney(calcBreakdown.volumeDiscountTotal)}
                      </dd>
                    </div>
                    {calcRush && (
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-amber-700 font-semibold">Delivery Fee ({calcDeliveryObj.name} +{calcDeliveryObj.feePercent}%)</dt>
                        <dd className="font-bold text-amber-700 tabular-nums whitespace-nowrap shrink-0 mb-0">+{formatMoney(calcBreakdown.rushFee)}</dd>
                      </div>
                    )}
                    <div className="border-t border-[#E2D6E7] pt-3 flex items-center justify-between gap-3">
                      <dt className="font-extrabold text-[#1B0B1E]">
                        Final Total / month
                        <span className="block text-[11px] font-semibold text-[#5C4D61]">
                          Effective rate ${calcBreakdown.unitRate.toFixed(2)} / image
                        </span>
                      </dt>
                      <dd className="font-display text-[22px] leading-none font-extrabold text-[#331638] tabular-nums whitespace-nowrap shrink-0 mb-0">
                        {formatMoney(calcBreakdown.finalTotal)}
                      </dd>
                    </div>
                  </dl>
                  <p className="text-[11px] text-slate-500 mt-3 mb-0">
                    Same calculation customers see in Calculate Your Studio Savings.
                    Save Pricing to publish these prices/offers live.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs font-semibold text-slate-500 mb-0">
                Add a tier with a numeric price label (e.g. “From $12.00 / image”) to preview the calculation.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {tiers.map((t, idx) => (
              <div key={idx} className="p-5 border border-slate-200 rounded-2xl bg-slate-50/70 hover:border-[#331638]/40 hover:bg-slate-50 transition-all space-y-3.5 shadow-sm text-xs">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
                  <span className="font-extrabold text-slate-900">Tier #{idx + 1}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveTier(idx, -1)}
                      disabled={idx === 0}
                      title="Move Up"
                      aria-label={`Move ${t.name || `Tier ${idx + 1}`} up`}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white"
                    >
                      <i className="fa-solid fa-arrow-up"></i>
                    </button>
                    <button
                      type="button"
                      onClick={() => moveTier(idx, 1)}
                      disabled={idx === tiers.length - 1}
                      title="Move Down"
                      aria-label={`Move ${t.name || `Tier ${idx + 1}`} down`}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs shadow-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white"
                    >
                      <i className="fa-solid fa-arrow-down"></i>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTiers(tiers.filter((_, i) => i !== idx))}
                      title="Remove Tier"
                      aria-label={`Remove ${t.name || `Tier ${idx + 1}`}`}
                      className="w-7 h-7 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 flex items-center justify-center text-xs shadow-xs transition-all"
                    >
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">Tier Name</label>
                  <input
                    type="text"
                    value={t.name}
                    onChange={(e) => {
                      const updated = [...tiers];
                      updated[idx] = { ...updated[idx], name: e.target.value };
                      setTiers(updated);
                    }}
                    className="w-full px-3 py-2 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                  />
                </div>

                <IconPicker
                  label="Tier Card Icon"
                  value={t.icon || "fa-solid fa-tag"}
                  onChange={(val) => {
                    const updated = [...tiers];
                    updated[idx] = { ...updated[idx], icon: val };
                    setTiers(updated);
                  }}
                  defaultIcon="fa-solid fa-tag"
                />

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">Short Scope Description</label>
                  <input
                    type="text"
                    value={t.description || ""}
                    onChange={(e) => {
                      const updated = [...tiers];
                      updated[idx] = { ...updated[idx], description: e.target.value };
                      setTiers(updated);
                    }}
                    placeholder="Optional short scope summary..."
                    className="w-full px-3 py-2 bg-white text-slate-800 border border-slate-300 rounded-xl focus:border-[#331638] outline-none transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">Price Label</label>
                    <input
                      type="text"
                      value={t.price}
                      onChange={(e) => {
                        const updated = [...tiers];
                        updated[idx] = { ...updated[idx], price: e.target.value };
                        setTiers(updated);
                      }}
                      className="w-full px-3 py-2 bg-white text-emerald-700 font-extrabold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">Turnaround</label>
                    <input
                      type="text"
                      value={t.turnaround}
                      onChange={(e) => {
                        const updated = [...tiers];
                        updated[idx] = { ...updated[idx], turnaround: e.target.value };
                        setTiers(updated);
                      }}
                      className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 px-3 py-2.5 bg-white border border-slate-300 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isTierPopular(t, idx)}
                    onChange={(e) => {
                      const makePopular = e.target.checked;
                      setTiers(
                        withExplicitFeatured(tiers).map((tier, i) =>
                          i === idx ? { ...tier, featured: makePopular } : tier
                        )
                      );
                    }}
                    className="w-4 h-4 shrink-0 accent-[#331638]"
                  />
                  <span className="font-bold text-slate-800">Mark as Popular</span>
                  {isTierPopular(t, idx) && (
                    <span className="ml-auto font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-300 text-emerald-700">
                      {matrixConfig.popularBadge || "POPULAR"}
                    </span>
                  )}
                </label>

                {/* Offer / Discount for this service */}
                <div className="px-3 py-3 bg-white border border-slate-300 rounded-xl space-y-3">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(t.offerEnabled)}
                      onChange={(e) =>
                        updateTier(idx, {
                          offerEnabled: e.target.checked,
                          offerType: t.offerType || "percentage",
                        })
                      }
                      className="w-4 h-4 shrink-0 accent-emerald-600"
                    />
                    <span className="font-bold text-slate-800">
                      <i className="fa-solid fa-tag text-emerald-600 mr-1.5"></i>
                      Enable Offer / Discount
                    </span>
                    {resolveOffer(t).valid && (
                      <span className="ml-auto font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-600 text-white">
                        {resolveOffer(t).badgeText}
                      </span>
                    )}
                  </label>

                  {!Boolean(t.offerEnabled) && resolveOffer(t).baseRate !== null && (
                    <p className="text-[11px] font-semibold text-slate-500 mb-0 tabular-nums">
                      Final Price: {formatRate(resolveOffer(t).baseRate || 0)} / image
                      <span className="font-medium text-slate-400"> (no discount)</span>
                    </p>
                  )}

                  {Boolean(t.offerEnabled) && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1.5">Discount Type</label>
                          <select
                            value={t.offerType || "percentage"}
                            onChange={(e) => updateTier(idx, { offerType: e.target.value })}
                            className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
                          >
                            <option value="percentage">Percentage (%)</option>
                            <option value="dollar">Dollar ($)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1.5">
                            {(t.offerType || "percentage") === "dollar" ? "Amount Off ($)" : "Percent Off (%)"}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={t.offerValue ?? ""}
                            onChange={(e) =>
                              updateTier(idx, {
                                offerValue:
                                  e.target.value === "" ? "" : Number(e.target.value),
                              })
                            }
                            placeholder={(t.offerType || "percentage") === "dollar" ? "e.g. 2" : "e.g. 20"}
                            className="w-full px-3 py-2 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1.5">
                          Offer Label <span className="font-medium text-slate-400">(optional)</span>
                        </label>
                        <input
                          type="text"
                          value={t.offerLabel || ""}
                          onChange={(e) => updateTier(idx, { offerLabel: e.target.value })}
                          placeholder="e.g. Launch Offer"
                          className="w-full px-3 py-2 bg-white text-slate-800 border border-slate-300 rounded-xl focus:border-[#331638] outline-none"
                        />
                      </div>
                      {validateOffer(t) ? (
                        <p className="text-[11px] font-bold text-red-600 mb-0">
                          <i className="fa-solid fa-triangle-exclamation mr-1"></i>
                          {validateOffer(t)}
                        </p>
                      ) : (
                        <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 px-3 py-2 space-y-1 text-[11.5px] tabular-nums">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-600">Base Price</span>
                            <span className="font-bold text-slate-800">
                              {formatRate(resolveOffer(t).baseRate || 0)} / image
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-emerald-700">
                              Discount ({resolveOffer(t).badgeText})
                            </span>
                            <span className="font-bold text-emerald-700">
                              −{formatRate((resolveOffer(t).baseRate || 0) - (resolveOffer(t).effectiveRate || 0))} / image
                            </span>
                          </div>
                          <div className="flex items-center justify-between border-t border-emerald-100 pt-1">
                            <span className="font-extrabold text-slate-900">
                              Final Price{t.offerLabel ? ` (${t.offerLabel})` : ""}
                            </span>
                            <span className="font-extrabold text-[#331638]">
                              {formatRate(resolveOffer(t).effectiveRate || 0)} / image
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Small Labels, Rate Matrix Header & Volume Estimator Copy */}
          <div className="border-t border-slate-100 pt-6 space-y-4 text-xs">
            <h4 className="font-extrabold text-slate-900 text-sm">
              Rate Matrix Labels, Card Badges &amp; Estimator Copy
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Section Eyebrow Badge</label>
                <input
                  type="text"
                  value={matrixConfig.badge || ""}
                  onChange={(e) => setMatrixConfig({ ...matrixConfig, badge: e.target.value })}
                  placeholder="Transparent Rate Matrix"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Matrix Heading</label>
                <input
                  type="text"
                  value={matrixConfig.heading || ""}
                  onChange={(e) => setMatrixConfig({ ...matrixConfig, heading: e.target.value })}
                  placeholder="Flexible Plans Built for Production Scale"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Matrix Side Note</label>
                <input
                  type="text"
                  value={matrixConfig.subtext || ""}
                  onChange={(e) => setMatrixConfig({ ...matrixConfig, subtext: e.target.value })}
                  placeholder="Zero setup fees, zero long-term lock-in contracts..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Featured Badge Text</label>
                <input
                  type="text"
                  value={matrixConfig.popularBadge || ""}
                  onChange={(e) => setMatrixConfig({ ...matrixConfig, popularBadge: e.target.value })}
                  placeholder="POPULAR"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Card Trial Label</label>
                <input
                  type="text"
                  value={matrixConfig.freeTrialBadge || ""}
                  onChange={(e) => setMatrixConfig({ ...matrixConfig, freeTrialBadge: e.target.value })}
                  placeholder="5 Free Edits"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Card CTA Button Label</label>
                <input
                  type="text"
                  value={matrixConfig.tierCtaText || ""}
                  onChange={(e) => setMatrixConfig({ ...matrixConfig, tierCtaText: e.target.value })}
                  placeholder="Start Free Trial"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Estimator Eyebrow Badge</label>
                <input
                  type="text"
                  value={matrixConfig.estimatorBadge || ""}
                  onChange={(e) => setMatrixConfig({ ...matrixConfig, estimatorBadge: e.target.value })}
                  placeholder="INTERACTIVE // VOLUME ESTIMATOR"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Estimator Heading</label>
                <input
                  type="text"
                  value={matrixConfig.estimatorHeading || ""}
                  onChange={(e) => setMatrixConfig({ ...matrixConfig, estimatorHeading: e.target.value })}
                  placeholder="Calculate Your Studio Savings"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Estimator Button Label</label>
                <input
                  type="text"
                  value={matrixConfig.estimatorCtaText || ""}
                  onChange={(e) => setMatrixConfig({ ...matrixConfig, estimatorCtaText: e.target.value })}
                  placeholder="Lock Volume Quote & 5 Free Edits"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. BOTTOM CTA BANNER */}
      {activeTab === "cta" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5 text-xs">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-extrabold text-slate-900">Bottom Pricing CTA Banner</h3>
            <p className="text-xs text-slate-500 mt-1">Customize the bottom callout block displayed below pricing cards.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">CTA Heading</label>
              <input
                type="text"
                value={bottomCtaHeading}
                onChange={(e) => setBottomCtaHeading(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
              />
            </div>
            <IconPicker
              label="CTA Button Icon"
              value={bottomCtaIcon}
              onChange={setBottomCtaIcon}
              defaultIcon="fa-solid fa-paper-plane"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-800 mb-1.5">CTA Description</label>
            <textarea
              rows={2}
              value={bottomCtaText}
              onChange={(e) => setBottomCtaText(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-slate-800 border border-slate-300 rounded-xl outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">CTA Button Label</label>
              <input
                type="text"
                value={bottomCtaBtnText}
                onChange={(e) => setBottomCtaBtnText(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">CTA Button Link</label>
              <input
                type="text"
                value={bottomCtaBtnLink}
                onChange={(e) => setBottomCtaBtnLink(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Save Bar */}
      <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <i className="fa-solid fa-circle-info text-[#331638]"></i>
          <span>Save your changes to publish updated pricing live.</span>
        </div>
        <button
          type="button"
          onClick={() => handleSave()}
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#331638] to-[#5B2866] hover:from-[#4A2052] hover:to-[#6B3278] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-[#331638]/20 transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
          <span>{saving ? "Saving Changes..." : "Save Pricing"}</span>
        </button>
      </div>
    </div>
  );
};
