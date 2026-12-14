"use client";

import React from "react";
import { useSettings } from "@/context/SettingsContext";
import { COMPANY_FACTS } from "@/constants/companyFacts";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const WhatsAppFloat: React.FC = () => {
  const { getSettingValue } = useSettings();
  const whatsappNumber = getSettingValue(
    "contact_whatsapp",
    COMPANY_FACTS.contact.whatsappNumber
  );
  const href = buildWhatsAppUrl(
    "Hi One Nine team, I'd like to discuss photo editing services and claim 5 free trial edits.",
    whatsappNumber
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with One Nine on WhatsApp"
      className="fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-40 group inline-flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-full bg-[#15803D] hover:bg-[#166534] text-white shadow-[0_12px_32px_-6px_rgba(21,128,61,0.55)] border border-white/25 transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
    >
      <span className="relative flex items-center justify-center w-6 h-6 rounded-full bg-white/15">
        <i className="fa-brands fa-whatsapp text-base" />
      </span>
      <span className="text-xs font-bold tracking-wide whitespace-nowrap">
        WhatsApp Us
      </span>
    </a>
  );
};

export default WhatsAppFloat;
