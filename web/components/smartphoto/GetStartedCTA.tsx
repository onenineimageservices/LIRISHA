"use client";

import React, { useState } from "react";
import Link from "next/link";
import { normalizeFaIcon } from "@/lib/icons";
import { COMPANY_FACTS } from "@/constants/companyFacts";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export interface GetStartedCTAProps {
  initialData?: {
    badge?: string;
    title?: string;
    subtitle?: string;
    contactLink?: string;
    email?: string;
    phone?: string;
    buttonText?: string;
    buttonIcon?: string;
    emailIcon?: string;
    phoneIcon?: string;
    chatIcon?: string;
  };
}

export const GetStartedCTA: React.FC<GetStartedCTAProps> = ({ initialData }) => {
  const [copied, setCopied] = useState(false);

  const badge = initialData?.badge || "Zero Risk Free Trial";
  const title = initialData?.title || "Ready to Scale Your Studio's Visual Output?";
  const subtitle =
    initialData?.subtitle ||
    "Send us 5 sample images to calibrate styles and test our turnaround without any upfront commitment.";
  const contactLink = initialData?.contactLink || "/contact-us";
  const email = initialData?.email || COMPANY_FACTS.contact.email;
  const phone = initialData?.phone || COMPANY_FACTS.contact.phone;
  const buttonText = initialData?.buttonText || "Get Started";
  const buttonIcon = initialData?.buttonIcon || "fa-solid fa-arrow-right";
  const emailIcon = initialData?.emailIcon || "fa-regular fa-copy";
  const phoneIcon = initialData?.phoneIcon || "fa-solid fa-phone";
  const whatsappUrl = buildWhatsAppUrl(
    "Hi One Nine team, I'd like to start a free trial with 5 sample images."
  );

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(email).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      });
    }
  };

  return (
    <section className="py-8 sm:py-14 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-[#331638] bg-gradient-to-br from-[#331638] via-[#4A2052] to-[#6B3278] p-5 sm:p-8 lg:p-11 shadow-[0_24px_60px_-15px_rgba(51,22,56,0.42)] border border-[#8B3FA0]/35 reveal">
          {/* Architectural grid overlay on its own layer so gradient background-image stays intact */}
          <div className="absolute inset-0 industrial-grid-dark pointer-events-none" />
          {/* Decorative ambient background mesh */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#D8B4FE]/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-[#160819]/40 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
            {/* Title & Subtitle */}
            <div className="text-center lg:text-left max-w-xl">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-lg font-mono text-[11px] font-bold uppercase tracking-widest text-[#E9D5FF] bg-white/12 border border-white/20 mb-3.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D8B4FE] animate-pulse" />
                {badge}
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight">
                {title}
              </h2>
              <p className="mt-2.5 text-sm text-[#D7C8DB] leading-relaxed">
                {subtitle}
              </p>
            </div>

            {/* Multi-channel Action Badges */}
            <div className="w-full lg:w-auto grid grid-cols-3 sm:flex sm:flex-wrap items-center justify-center lg:justify-end gap-2 sm:gap-3">
              {/* Copy Email Button */}
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[11px] sm:text-xs font-semibold backdrop-blur-md transition-all active:scale-95"
                title={`Copy ${email}`}
              >
                <i className={copied ? "fa-regular fa-circle-check text-emerald-400" : `${normalizeFaIcon(emailIcon, "fa-regular fa-copy")} text-[#E9D5FF]`} />
                <span className="truncate">{copied ? "Copied!" : "Email Us"}</span>
              </button>

              {/* Call Button */}
              <a
                href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[11px] sm:text-xs font-semibold backdrop-blur-md transition-all active:scale-95"
              >
                <i className={`${normalizeFaIcon(phoneIcon, "fa-solid fa-phone")} text-[#E9D5FF]`} />
                <span className="truncate">Call Us</span>
              </a>

              {/* WhatsApp Direct Chat */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-300/35 text-white text-[11px] sm:text-xs font-semibold backdrop-blur-md transition-all active:scale-95"
              >
                <i className="fa-brands fa-whatsapp text-emerald-300 text-sm" />
                <span className="truncate">WhatsApp</span>
              </a>

              {/* Primary Action Button */}
              <Link
                href={contactLink}
                className="col-span-3 sm:col-span-1 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-[#F3E8FF] text-[#331638] text-xs font-bold uppercase tracking-wider shadow-lg shadow-black/25 transition-all hover:-translate-y-0.5 active:translate-y-0 active:scale-95"
              >
                <span>{buttonText}</span>
                <i className={`${normalizeFaIcon(buttonIcon, "fa-solid fa-arrow-right")} text-[10px]`} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
