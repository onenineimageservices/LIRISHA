"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ServiceCategory, SiteSettingsMap } from "@/types/content";
import { ImageUploadButton } from "@/components/admin/ImageUploadButton";
import { Panorama360Viewer } from "@/components/smartphoto/Panorama360Viewer";
import type { Viewer360BlockConfig } from "@/components/smartphoto/Panorama360Section";

interface Viewer360PageEditorProps {
  siteSettings: SiteSettingsMap;
  services: ServiceCategory[];
  onSaveSettings: (payload: Record<string, string>) => Promise<void>;
  showToast: (message: string, type?: "success" | "error") => void;
}

const SAMPLE_360_AFTER =
  "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492290/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1_final.jpg";
const SAMPLE_360_BEFORE =
  "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492283/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1.jpg";

function createDefaultBlock(enabled: boolean = false): Viewer360BlockConfig {
  return {
    id: `v360-${Date.now()}`,
    enabled,
    targetSection: "home:portfolio_showcase",
    badge: "Interactive 360° Showcase",
    title: "Explore Our 360° Panorama & Virtual Staging",
    description:
      "Drag or swipe in any direction to look around the 360° scene, zoom in on details, or switch Before / After 360°.",
    imageSrc: SAMPLE_360_AFTER,
    beforeImageSrc: "",
    autoRotate: true,
    ctaText: "Order 360° Editing",
    ctaLink: "/contact-us",
  };
}

function parseBlocks(raw?: string): Viewer360BlockConfig[] {
  if (!raw) return [createDefaultBlock(false)];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {}
  return [createDefaultBlock(false)];
}

export const Viewer360PageEditor: React.FC<Viewer360PageEditorProps> = ({
  siteSettings,
  services,
  onSaveSettings,
  showToast,
}) => {
  const [blocks, setBlocks] = useState<Viewer360BlockConfig[]>(() =>
    parseBlocks(siteSettings?.viewer_360_sections?.value)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const raw = siteSettings?.viewer_360_sections?.value;
    if (raw) {
      setBlocks(parseBlocks(raw));
    }
  }, [siteSettings?.viewer_360_sections?.value]);

  const handleSave = async (nextBlocks: Viewer360BlockConfig[] = blocks) => {
    setSaving(true);
    try {
      await onSaveSettings({
        viewer_360_sections: JSON.stringify(nextBlocks),
      });
      const enabledCount = nextBlocks.filter((b) => b.enabled !== false && b.imageSrc?.trim()).length;
      showToast(
        enabledCount > 0
          ? `360° Viewer saved! ${enabledCount} section(s) active on the website.`
          : "360° Viewer settings saved!"
      );
    } catch (err: any) {
      showToast(err.message || "Failed to save 360° Viewer settings", "error");
    } finally {
      setSaving(false);
    }
  };

  const updateBlock = (index: number, patch: Partial<Viewer360BlockConfig>) => {
    setBlocks((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  };

  const getPreviewHref = (targetSection: string): string => {
    if (targetSection.startsWith("home:")) return "/";
    if (targetSection.startsWith("gallery:")) return "/sample-images";
    if (targetSection === "services:hub") return "/services";
    if (targetSection.startsWith("service:")) {
      return `/${targetSection.replace("service:", "")}`;
    }
    if (targetSection.startsWith("subservice:")) {
      const subSlug = targetSection.replace("subservice:", "");
      for (const srv of services) {
        const found = (srv.subServices || []).find((sub) => {
          const tail = sub.link?.split("/").filter(Boolean).pop()?.replace(/\.php$/, "");
          return sub.id === subSlug || tail === subSlug;
        });
        if (found?.link) return found.link.replace(/\.php$/, "");
      }
      return `/real-estate/${subSlug}`;
    }
    return "/";
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Top Header */}
      <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#331638] to-[#6B3278] text-white flex items-center justify-center text-xl shadow-md shrink-0 aspect-square">
            <i className="fa-solid fa-street-view"></i>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-gray-900">
                360° Interactive Panorama Viewer Studio
              </h2>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-[#F3E8F6] text-[#331638] font-bold">
                {blocks.filter((b) => b.enabled !== false && b.imageSrc?.trim()).length} Active
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Enable a 360° viewer section, select where it appears on your website, upload your 360° photo, and drag to test it live below.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() =>
              setBlocks((prev) => [...prev, createDefaultBlock(true)])
            }
            className="px-4 py-2.5 rounded-xl bg-[#FAF5FB] text-[#331638] border border-[#E5D4E8] hover:bg-[#EBD8F0] font-bold flex items-center gap-2 transition-all"
          >
            <i className="fa-solid fa-plus"></i>
            <span>Add 360° Section</span>
          </button>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50"
          >
            <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
            <span>{saving ? "Saving..." : "Save & Publish 360°"}</span>
          </button>
        </div>
      </div>

      {/* 360° Blocks */}
      <div className="space-y-6">
        {blocks.map((block, idx) => {
          const isEnabled = block.enabled !== false;
          const previewHref = getPreviewHref(block.targetSection || "home:portfolio_showcase");

          return (
            <div
              key={block.id || idx}
              className={`bg-white rounded-3xl p-6 sm:p-8 border shadow-sm space-y-6 transition-all ${
                isEnabled ? "border-[#331638]/40" : "border-slate-200"
              }`}
            >
              {/* Card Header with Big Enable Switch */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-[#331638] text-white font-black flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {block.title || `360° Viewer Section #${idx + 1}`}
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500">
                      Target: {block.targetSection}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => updateBlock(idx, { enabled: !isEnabled })}
                    className={`px-4 py-2 rounded-xl font-bold border flex items-center gap-2 transition-all ${
                      isEnabled
                        ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                        : "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
                    }`}
                  >
                    <i className={`fa-solid ${isEnabled ? "fa-toggle-on text-emerald-600 text-base" : "fa-toggle-off text-amber-600 text-base"}`}></i>
                    <span>{isEnabled ? "Enabled on Website" : "Disabled (Click to Enable)"}</span>
                  </button>

                  <Link
                    href={previewHref}
                    target="_blank"
                    className="px-3.5 py-2 rounded-xl bg-[#FAF5FB] text-[#331638] border border-[#E5D4E8] hover:bg-[#EBD8F0] font-bold flex items-center gap-1.5"
                  >
                    <i className="fa-solid fa-arrow-up-right-from-square"></i>
                    <span>View Live Page</span>
                  </Link>

                  {blocks.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setBlocks(blocks.filter((_, i) => i !== idx))
                      }
                      className="px-3 py-2 rounded-xl bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 font-bold"
                    >
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  )}
                </div>
              </div>

              {/* Section Selector & Labels */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1.5">
                    Select Section Where 360° Viewer Appears
                  </label>
                  <select
                    value={block.targetSection || "home:portfolio_showcase"}
                    onChange={(e) =>
                      updateBlock(idx, { targetSection: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none focus:border-[#331638]"
                  >
                    <optgroup label="Home Page (/)">
                      <option value="home:hero_below">Home Page — Below Hero Banner</option>
                      <option value="home:portfolio_showcase">Home Page — Below Portfolio Showcase</option>
                      <option value="home:about_intro">Home Page — Below About Section</option>
                      <option value="home:get_started_cta">Home Page — Below Get Started Bar</option>
                      <option value="home:services_showcase">Home Page — Below Services Cards</option>
                      <option value="home:home_testimonials">Home Page — Below Testimonials</option>
                      <option value="home:faqs">Home Page — Below FAQ Section</option>
                      <option value="home:enquiry_form">Home Page — Below Enquiry Form</option>
                    </optgroup>
                    <optgroup label="Portfolio & Services Hub">
                      <option value="gallery:top">Portfolio Page (/sample-images) — Top</option>
                      <option value="gallery:bottom">Portfolio Page (/sample-images) — Bottom</option>
                      <option value="services:hub">All Services Hub (/services)</option>
                    </optgroup>
                    <optgroup label="Service Pages">
                      {services.map((srv) => (
                        <option key={srv.id} value={`service:${srv.slug}`}>
                          Service: {srv.name} (/{srv.slug})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="360° & Sub-Service Pages">
                      <option value="subservice:360-virtual-staging">
                        360° Virtual Staging (/real-estate/360-virtual-staging)
                      </option>
                      <option value="subservice:360-virtual-tours">
                        360° Virtual Tours (/real-estate/360-virtual-tours)
                      </option>
                      {services.flatMap((srv) =>
                        (srv.subServices || []).map((sub) => {
                          const tail =
                            sub.link?.split("/").filter(Boolean).pop()?.replace(/\.php$/, "") ||
                            sub.id;
                          return (
                            <option key={`${srv.id}-${sub.id}`} value={`subservice:${tail}`}>
                              {srv.name} → {sub.name}
                            </option>
                          );
                        })
                      )}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1.5">Section Badge</label>
                  <input
                    type="text"
                    value={block.badge || ""}
                    onChange={(e) => updateBlock(idx, { badge: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                    placeholder="Interactive 360° Showcase"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1.5">Section Heading</label>
                  <input
                    type="text"
                    value={block.title || ""}
                    onChange={(e) => updateBlock(idx, { title: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                    placeholder="Explore Our 360° Panorama"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Section Description</label>
                <textarea
                  rows={2}
                  value={block.description || ""}
                  onChange={(e) => updateBlock(idx, { description: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-800 outline-none"
                />
              </div>

              {/* Image Upload & URL Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-extrabold text-slate-900">
                      <i className="fa-solid fa-street-view text-[#331638] mr-1.5"></i>
                      360° Panorama Image (Required)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateBlock(idx, { imageSrc: SAMPLE_360_AFTER })}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-[11px] font-bold text-slate-700"
                      >
                        Use Sample 360°
                      </button>
                      <ImageUploadButton
                        folder="panorama360"
                        label="Upload 360° Image"
                        currentValue={block.imageSrc}
                        onUploadSuccess={(url) => {
                          updateBlock(idx, { imageSrc: url });
                          showToast("360° image uploaded! Drag the live preview below to move around.");
                        }}
                        onUploadError={(err) => showToast(err, "error")}
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={block.imageSrc || ""}
                    onChange={(e) => updateBlock(idx, { imageSrc: e.target.value })}
                    placeholder={SAMPLE_360_AFTER}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-extrabold text-slate-900">
                      <i className="fa-solid fa-camera-rotate text-slate-500 mr-1.5"></i>
                      Optional Before 360° Image
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateBlock(idx, { beforeImageSrc: SAMPLE_360_BEFORE })}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-[11px] font-bold text-slate-700"
                      >
                        Use Sample Before
                      </button>
                      <ImageUploadButton
                        folder="panorama360"
                        label="Upload Before 360°"
                        currentValue={block.beforeImageSrc}
                        onUploadSuccess={(url) => {
                          updateBlock(idx, { beforeImageSrc: url });
                          showToast("Before 360° image uploaded!");
                        }}
                        onUploadError={(err) => showToast(err, "error")}
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={block.beforeImageSrc || ""}
                    onChange={(e) => updateBlock(idx, { beforeImageSrc: e.target.value })}
                    placeholder="Leave blank for single 360° view, or paste Before 360° URL"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                  />
                </div>
              </div>

              {/* Options */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-slate-800 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="checkbox"
                    checked={block.autoRotate !== false}
                    onChange={(e) => updateBlock(idx, { autoRotate: e.target.checked })}
                    className="rounded border-slate-300 text-[#331638]"
                  />
                  <span>Auto-Rotate Gently</span>
                </label>
                <input
                  type="text"
                  value={block.ctaText || ""}
                  onChange={(e) => updateBlock(idx, { ctaText: e.target.value })}
                  placeholder="Optional CTA Label (e.g. Order 360° Editing)"
                  className="px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                />
                <input
                  type="text"
                  value={block.ctaLink || ""}
                  onChange={(e) => updateBlock(idx, { ctaLink: e.target.value })}
                  placeholder="Optional CTA Link (e.g. /contact-us)"
                  className="px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-mono text-slate-900 outline-none"
                />
              </div>

              {/* Live Interactive 360° Preview right inside Admin */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-800 uppercase tracking-wider text-[11px]">
                    Live 360° Interactive Preview (Drag / Move Inside Image to Test)
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Mouse drag, scroll zoom, and fullscreen supported
                  </span>
                </div>
                <Panorama360Viewer
                  key={`${block.id || idx}-${block.imageSrc || ""}-${block.beforeImageSrc || ""}`}
                  src={block.imageSrc || ""}
                  beforeSrc={block.beforeImageSrc}
                  title={block.title}
                  autoRotate={block.autoRotate !== false}
                  heightClass="h-[300px] sm:h-[360px]"
                />
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleSave()}
                  disabled={saving}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#331638] to-[#5B2866] hover:from-[#4A2052] hover:to-[#6B3278] text-white font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50"
                >
                  <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
                  <span>{saving ? "Saving..." : "Save & Publish 360° Viewer"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Viewer360PageEditor;
