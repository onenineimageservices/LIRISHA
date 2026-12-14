import { COMPANY_FACTS } from "@/constants/companyFacts";

/**
 * Builds a clean WhatsApp click-to-chat URL using either a CMS-configured
 * number or the verified studio number in COMPANY_FACTS.
 */
export function buildWhatsAppUrl(
  message = "Hi One Nine team, I'd like to try 5 free sample photo edits.",
  phoneOverride?: string
): string {
  const raw = (phoneOverride || COMPANY_FACTS.contact.whatsappNumber).trim();
  const digits = raw.replace(/\D/g, "");
  const cleanDigits = digits || "917719191992";
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${cleanDigits}?text=${encodedMessage}`;
}
