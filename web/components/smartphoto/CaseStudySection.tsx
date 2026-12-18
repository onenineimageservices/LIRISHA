"use client";

import React, { useState } from "react";
import Link from "next/link";
import { normalizeFaIcon } from "@/lib/icons";

export interface CaseStudyItem {
  id?: string | number;
  img: string;
  alt: string;
  title: string;
  desc: string;
  link: string;
  metricBadge?: string;
}

export interface CaseStudySectionData {
  badge?: string;
  heading?: string;
  ctaText?: string;
  ctaLink?: string;
  ctaIcon?: string;
  items?: CaseStudyItem[];
}

interface CaseStudySectionProps {
  initialData?: CaseStudySectionData;
}

const defaultCaseStudies: CaseStudyItem[] = [
  {
    id: 1,
    img: "/images/homepage/case-study-1.webp",
    alt: "15K Edited Images Delivered to French Studio as Part of Continuous Engagement Project",
    title: "15,000+ Commercial Assets Delivered to Paris Studio",
    desc: "A French visual studio servicing 500+ luxury brands required overnight scaling without sacrificing retouching fidelity.",
    link: "/sample-images",
  },
  {
    id: 2,
    img: "/images/homepage/case-study-2.webp",
    alt: "Aerial Videography Company in the UK Outsources Drone Imaging Stitching",
    title: "Drone Imaging & 360 Panorama Stitching for UK Studio",
    desc: "Seamless 360-degree aerial panorama stitching and color grading for high-end architectural real estate marketing.",
    link: "/sample-images",
  },
  {
    id: 3,
    img: "/images/homepage/case-study-3.webp",
    alt: "Image Clipping for a Leading US-Based Tech Firm To Enhance Their Product Catalog",
    title: "E-Commerce Catalog Clipping for US Tech Firm",
    desc: "Complex multi-path clipping and vector masking across 4,000 technical hardware components with 99.8% first-pass approval.",
    link: "/sample-images",
  },
];

const highlightMetrics = ["15,000+ Assets", "360° Aerial Stitching", "99.8% First-Pass QA"];

export const CaseStudySection: React.FC<CaseStudySectionProps> = ({ initialData }) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const badge = initialData?.badge || "Proven Client Outcomes";
  const heading = initialData?.heading || "Photo Editing Success Stories";
  const ctaText = initialData?.ctaText || "Explore Sample Gallery";
  const ctaLink = initialData?.ctaLink || "/sample-images";
  const ctaIcon = initialData?.ctaIcon || "fa-solid fa-arrow-right";
  const caseStudies =
    initialData?.items && initialData.items.length > 0 ? initialData.items : defaultCaseStudies;

  return (
    <section className="py-12 sm:py-16 lg:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 sm:gap-6 mb-8 sm:mb-14 reveal-header">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-[#331638] bg-[#F7F1F8] border border-[#E5D4E8] mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-[#331638]" />
              <span>{badge}</span>
            </div>

            <h2 className="text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-[#1B0B1E] tracking-tight leading-[1.15]">
              {heading}
            </h2>
          </div>

          <Link
            href={ctaLink}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider text-[#331638] bg-[#F4EFF6] border border-[#E2D6E7] hover:bg-[#331638] hover:text-white hover:border-[#331638] transition-all duration-200 active:scale-[0.97] shrink-0"
          >
            <span>{ctaText}</span>
            <i className={`${normalizeFaIcon(ctaIcon, "fa-solid fa-arrow-right")} text-[10px]`} />
          </Link>
        </div>

        {/* 3-Column Modern Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7 lg:gap-8 reveal-group">
          {caseStudies.map((study, idx) => {
            const rawLink = study.link ? study.link.replace(/\.php$/, "") : "/sample-images";
            const cleanLink = rawLink.includes("case-study") ? "/sample-images" : rawLink;
            const badgeLabel = study.metricBadge || highlightMetrics[idx % highlightMetrics.length];
            return (
              <div
                key={study.id || idx}
                className="group flex flex-col justify-between bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-[#E5DCE8] shadow-[0_6px_24px_-8px_rgba(51,22,56,0.06)] hover:shadow-[0_22px_45px_-12px_rgba(51,22,56,0.18)] hover:border-[#331638]/40 transition-all duration-300 hover:-translate-y-1 reveal-card"
              >
                <div>
                  <div className="relative overflow-hidden rounded-2xl aspect-[16/10] bg-slate-100 mb-5 shadow-inner img-reveal-container flex items-center justify-center">
                    {study.img?.trim() && !failedImages[String(study.id ?? idx)] ? (
                      <img
                        src={study.img}
                        alt={study.alt || study.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 rounded-2xl img-reveal"
                        onError={() => {
                          setFailedImages((prev) => ({
                            ...prev,
                            [String(study.id ?? idx)]: true,
                          }));
                        }}
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-[#6B3278]/50 gap-2">
                        <i className="fa-solid fa-image text-2xl" />
                        <span className="text-[11px] font-semibold">Case Study Preview</span>
                      </div>
                    )}
                    <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-slate-950/75 backdrop-blur-md text-white text-[10.5px] font-bold tracking-wide border border-white/15">
                      {badgeLabel}
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-[#1B0B1E] group-hover:text-[#331638] transition-colors leading-snug mb-2.5">
                    {study.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-[#5C4D61] leading-relaxed mb-6">
                    {study.desc}
                  </p>
                </div>

                <Link
                  href={cleanLink}
                  className="inline-flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#331638] group-hover:text-[#4A2052] pt-3.5 border-t border-[#E5DCE8]"
                >
                  <span>View Portfolio Samples</span>
                  <i className="fa-solid fa-arrow-right text-[10px] transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
