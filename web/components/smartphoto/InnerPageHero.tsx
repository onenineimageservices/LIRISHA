"use client";

import React from "react";
import Link from "next/link";
import { normalizeFaIcon } from "@/lib/icons";

export interface InnerPageHeroProps {
  breadcrumbCurrent: string;
  parentBreadcrumb?: { label: string; href: string };
  badge: string;
  badgeIcon?: string;
  title: string;
  description?: string | string[] | React.ReactNode;
  actions?: React.ReactNode;
  metaPills?: React.ReactNode;
}

export const InnerPageHero: React.FC<InnerPageHeroProps> = ({
  breadcrumbCurrent,
  parentBreadcrumb,
  badge,
  badgeIcon = "fa-solid fa-wand-magic-sparkles",
  title,
  description,
  actions,
  metaPills,
}) => {
  const iconClass = normalizeFaIcon(badgeIcon, "fa-solid fa-wand-magic-sparkles");

  return (
    <section className="relative overflow-hidden bg-[#160819] bg-gradient-to-br from-[#130616] via-[#220D27] to-[#331638] border-b border-[#331638] pt-28 pb-9 sm:pt-36 sm:pb-12 text-white">
      {/* Subtle architectural grid & ambient depth */}
      <div className="absolute inset-0 industrial-grid-dark pointer-events-none" />
      <div className="absolute -top-28 right-0 w-[420px] h-[420px] bg-[#6B3278]/20 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="max-w-4xl space-y-4">
          {/* Compact Breadcrumb + Eyebrow */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <nav aria-label="Breadcrumb" className="max-w-full">
              <ol className="flex items-center gap-2 font-mono text-[11px] sm:text-xs text-[#C7B3CC] list-none p-0 m-0 flex-wrap">
                <li>
                  <Link
                    href="/"
                    className="text-[#E9D5FF] hover:text-white transition-colors font-semibold"
                  >
                    Home
                  </Link>
                </li>
                {parentBreadcrumb && (
                  <>
                    <li className="text-[#8E7696]">/</li>
                    <li>
                      <Link
                        href={parentBreadcrumb.href}
                        className="text-[#E9D5FF] hover:text-white transition-colors font-semibold"
                      >
                        {parentBreadcrumb.label}
                      </Link>
                    </li>
                  </>
                )}
                <li className="text-[#8E7696]">/</li>
                <li className="text-white/95 font-semibold">{breadcrumbCurrent}</li>
              </ol>
            </nav>
            <span className="hidden sm:inline text-[#6B5474]">•</span>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg font-mono text-[10.5px] sm:text-[11px] font-bold uppercase tracking-widest text-[#E9D5FF] bg-white/10 border border-white/20 backdrop-blur-sm max-w-full">
              <i className={`${iconClass} text-[#D8B4FE] text-[10px] shrink-0`} />
              <span className="break-words">{badge}</span>
            </div>
          </div>

          {/* Crisp Display Title */}
          <h1 className="font-display text-2xl sm:text-4xl lg:text-[2.95rem] font-extrabold !text-white tracking-tight leading-[1.12] sm:leading-[1.1] !mb-0">
            {title}
          </h1>

          {/* High-Contrast Light Description */}
          {description && (
            Array.isArray(description) ? (
              <div className="space-y-3 max-w-3xl">
                {description.map((para, i) => (
                  <p
                    key={i}
                    style={{ color: "rgba(234, 221, 240, 0.92)" }}
                    className="text-sm sm:text-base leading-relaxed !mb-0"
                  >
                    {para}
                  </p>
                ))}
              </div>
            ) : typeof description === "string" ? (
              <p
                style={{ color: "rgba(234, 221, 240, 0.92)" }}
                className="text-sm sm:text-base leading-relaxed max-w-3xl !mb-0"
              >
                {description}
              </p>
            ) : (
              <div
                style={{ color: "rgba(234, 221, 240, 0.92)" }}
                className="text-sm sm:text-base leading-relaxed max-w-3xl"
              >
                {description}
              </div>
            )
          )}

          {/* Optional Compact Actions / Inline Pills */}
          {(actions || metaPills) && (
            <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
              {actions}
              {metaPills}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default InnerPageHero;
