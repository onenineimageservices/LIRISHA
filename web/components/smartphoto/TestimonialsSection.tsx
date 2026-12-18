"use client";

import React, { useState } from "react";
import Link from "next/link";
import { normalizeFaIcon } from "@/lib/icons";

export interface HomeReviewItem {
  id?: string | number;
  quote: string;
  authorRole: string;
  authorCompany: string;
  avatar: string;
  boxStyle?: "dark" | "white";
}

export interface HomeTestimonialsData {
  badge?: string;
  headingLine1?: string;
  headingLine2?: string;
  ctaText?: string;
  ctaLink?: string;
  ctaIcon?: string;
  verifiedLabel?: string;
  verifiedIcon?: string;
  starIcon?: string;
  items?: HomeReviewItem[];
}

interface TestimonialsSectionProps {
  initialData?: HomeTestimonialsData;
}

const defaultReviews: HomeReviewItem[] = [
  {
    id: 1,
    quote:
      "Sending 400+ bracketed property shoots a night used to bottleneck our entire MLS calendar. One Nine blends clean window pulls, natural skies, and true-to-life interiors before our agents wake up.",
    authorRole: "Director of Property Media",
    authorCompany: "Harborline Architectural Visuals, USA",
    avatar: "/images/homepage/client-avatar-1.jpg",
  },
  {
    id: 2,
    quote:
      "Every ghost mannequin curve, jewelry highlight, and color match arrives catalog-ready. Across 8,000 seasonal SKUs, our internal QA team barely had to flag a single revision.",
    authorRole: "Head of Studio Production",
    authorCompany: "Kensington Apparel Group, UK",
    avatar: "/images/homepage/client-avatar-2.jpg",
  },
  {
    id: 3,
    quote:
      "Their colorists matched our custom Lightroom profiles down to skin-tone warmth and shadow roll-off. Getting 1,500 culled and graded wedding frames back in 24 hours gave us our weekends back.",
    authorRole: "Principal Photographer",
    authorCompany: "Lumina Event Collective, Canada",
    avatar: "/images/homepage/client-avatar-3.jpg",
  },
];

export const TestimonialsSection: React.FC<TestimonialsSectionProps> = ({ initialData }) => {
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});
  const badge = initialData?.badge || "Client Endorsements";
  const heading1 = initialData?.headingLine1 || "Trusted by Professional";
  const heading2 = initialData?.headingLine2 || "Photographers & Studios Worldwide";
  const ctaText = initialData?.ctaText && initialData.ctaText !== "Read All Reviews" ? initialData.ctaText : "Start 5 Free Edits";
  const ctaLink =
    initialData?.ctaLink && !initialData.ctaLink.includes("testimonials")
      ? initialData.ctaLink
      : "/contact-us";
  const ctaIcon = initialData?.ctaIcon || "fa-solid fa-arrow-right";
  const verifiedLabel = initialData?.verifiedLabel || "Verified Studio";
  const verifiedIcon = initialData?.verifiedIcon || "fa-solid fa-circle-check";
  const starIcon = initialData?.starIcon || "fa-solid fa-star";
  const reviews =
    initialData?.items && initialData.items.length > 0 ? initialData.items : defaultReviews;

  return (
    <section className="py-12 sm:py-16 lg:py-24 bg-[#F7F1F8] text-[#1B0B1E] relative overflow-hidden border-y border-[#E5DCE8]">
      {/* Subtle Ambient Accent Glows */}
      <div className="absolute top-0 right-1/4 w-[460px] h-[460px] bg-[#331638]/[0.05] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[380px] h-[380px] bg-[#6B3278]/[0.05] rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 sm:gap-6 mb-8 sm:mb-14 reveal-header">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-mono text-[11px] font-bold uppercase tracking-widest text-[#331638] bg-white border border-[#DFC7E5] shadow-sm mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-[#331638] animate-pulse" />
              <span>{badge}</span>
            </div>

            <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-[#1B0B1E] tracking-tight leading-[1.15]">
              {heading1}{" "}
              <span className="bg-gradient-to-r from-[#331638] via-[#6B3278] to-[#9333EA] bg-clip-text text-transparent">
                {heading2}
              </span>
            </h2>
          </div>

          <Link
            href={ctaLink}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-[#331638] hover:bg-[#4A2052] shadow-md shadow-[#331638]/20 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] shrink-0"
          >
            <span>{ctaText}</span>
            <i className={`${normalizeFaIcon(ctaIcon, "fa-solid fa-arrow-right")} text-[10px]`} />
          </Link>
        </div>

        {/* Testimonials 3-Card Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 lg:gap-7 reveal-group">
          {reviews.map((rev, idx) => (
            <div
              key={rev.id || idx}
              className="group relative bg-white border border-[#E2DAE6] rounded-2xl p-5 sm:p-7 lg:p-8 flex flex-col justify-between shadow-[0_10px_32px_-14px_rgba(27,11,30,0.12)] hover:shadow-[0_22px_48px_-14px_rgba(51,22,56,0.2)] hover:border-[#331638]/50 transition-all duration-300 hover:-translate-y-1 reveal-card"
            >
              <div>
                {/* 5 Stars + Verified Badge */}
                <div className="flex items-center justify-between gap-2 mb-5 pb-3 border-b border-[#EFE9F2]">
                  <div className="flex items-center gap-1 text-amber-400 text-xs">
                    {[...Array(5)].map((_, i) => (
                      <i key={i} className={normalizeFaIcon(starIcon, "fa-solid fa-star")} />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#331638] bg-[#F4EFF6] border border-[#E2D6E7] px-2.5 py-1 rounded-md">
                    <i className={`${normalizeFaIcon(verifiedIcon, "fa-solid fa-circle-check")} text-[9px] text-[#331638]`} />
                    {verifiedLabel}
                  </span>
                </div>

                <p className="text-[#3A2B3F] text-sm sm:text-[15px] leading-relaxed mb-6">
                  &ldquo;{rev.quote}&rdquo;
                </p>
              </div>

              {/* Author Info */}
              <div className="flex items-center gap-3.5 pt-5 border-t border-[#E5DCE8]">
                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#E5D4E8] flex-shrink-0 bg-[#FAF5FB] flex items-center justify-center">
                  {rev.avatar?.trim() && !failedAvatars[String(rev.id ?? idx)] ? (
                    <img
                      src={rev.avatar}
                      alt={rev.authorRole}
                      className="w-full h-full object-cover"
                      onError={() => {
                        setFailedAvatars((prev) => ({
                          ...prev,
                          [String(rev.id ?? idx)]: true,
                        }));
                      }}
                    />
                  ) : (
                    <i className="fa-solid fa-user text-[#6B3278] text-base" />
                  )}
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-[#1B0B1E] group-hover:text-[#331638] transition-colors">
                    {rev.authorRole}
                  </h4>
                  <p className="text-xs text-[#5C4D61] !mb-0">{rev.authorCompany}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
