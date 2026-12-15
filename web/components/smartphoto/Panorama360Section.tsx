"use client";

import React from "react";
import Link from "next/link";
import { Panorama360Viewer } from "./Panorama360Viewer";

export interface Viewer360BlockConfig {
  id: string;
  enabled: boolean;
  targetSection: string;
  badge?: string;
  title?: string;
  description?: string;
  imageSrc: string;
  beforeImageSrc?: string;
  autoRotate?: boolean;
  ctaText?: string;
  ctaLink?: string;
}

interface Panorama360SectionProps {
  blocks: Viewer360BlockConfig[];
}

export const Panorama360Section: React.FC<Panorama360SectionProps> = ({ blocks }) => {
  const activeBlocks = (blocks || []).filter((b) => b.enabled !== false && b.imageSrc?.trim());
  if (activeBlocks.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 bg-white border-y border-[#E5DCE8]/80 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {activeBlocks.map((block) => (
          <div key={block.id} className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-[#331638] bg-[#F3E8F6] border border-[#DFC7E5] mb-3">
                  <i className="fa-solid fa-street-view text-[11px]" />
                  <span>{block.badge || "Interactive 360° Showcase"}</span>
                </div>
                {block.title && (
                  <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1B0B1E] tracking-tight leading-[1.15] !mb-0">
                    {block.title}
                  </h2>
                )}
                {block.description && (
                  <p className="text-sm sm:text-base text-[#5C4D61] mt-2.5 leading-relaxed !mb-0">
                    {block.description}
                  </p>
                )}
              </div>

              {block.ctaText && block.ctaLink && (
                <Link
                  href={block.ctaLink}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-[#331638] hover:bg-[#4A2052] shadow-md shadow-[#331638]/20 transition-all shrink-0 self-start md:self-auto"
                >
                  <span>{block.ctaText}</span>
                  <i className="fa-solid fa-arrow-right text-[10px]" />
                </Link>
              )}
            </div>

            <div className="p-2.5 sm:p-3.5 rounded-3xl bg-[#FAF8FB] border border-[#E5DCE8] shadow-sm">
              <Panorama360Viewer
                src={block.imageSrc}
                beforeSrc={block.beforeImageSrc}
                title={block.title}
                autoRotate={block.autoRotate !== false}
                heightClass="h-[320px] sm:h-[440px] lg:h-[520px]"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Panorama360Section;
