import { COMPANY_FACTS } from "@/constants/companyFacts";
import type { PageContent, SiteSettingsMap } from "@/types/content";

export interface LegacyViolation {
  rule: string;
  category:
    | "brand"
    | "email"
    | "phone"
    | "address"
    | "asset"
    | "metric"
    | "domain"
    | "encoding"
    | "link";
  match: string;
  field?: string;
}

export interface FooterLocation {
  id: string;
  title: string;
  address: string;
  countryCode?: string;
  phone?: string;
}

export interface FooterLinkItem {
  id: string;
  label: string;
  url: string;
}

interface LegacyRule {
  id: string;
  category: LegacyViolation["category"];
  pattern: RegExp;
  label: string;
}

/**
 * Single canonical registry of forbidden old / legacy / boilerplate data.
 * Any value matching these rules MUST NEVER render on the website or be saved via Admin.
 */
export const LEGACY_DATA_RULES: LegacyRule[] = [
  // Legacy Brand Names
  {
    id: "legacy_brand_smartphoto",
    category: "brand",
    pattern:
      /(?:\b(?:SmartPHOTOeditors|SmartPhotoEditors|Smart\s*Photo\s*Editors|Smart\s*Photo\s*Edits|smartphotoediting)\b|Smart%20Photo%20Edits)/i,
    label: "Legacy brand name (SmartPHOTOeditors / Smart Photo Edits)",
  },
  {
    id: "legacy_brand_spe_acronym",
    category: "brand",
    pattern: /\(SPE\)|\bSPE\s+(?:provides|deployed|set\s+up|is\s+a)\b/i,
    label: "Legacy SPE brand acronym",
  },
  {
    id: "legacy_brand_boilerplate",
    category: "brand",
    pattern: /Production\s+Boilerplate\s+Template/i,
    label: "Boilerplate footer placeholder",
  },
  {
    id: "legacy_brand_lirisha_display",
    category: "brand",
    pattern: /\bLIRISHA\b/i,
    label: "Legacy internal brand name (LIRISHA)",
  },

  // Legacy Domains / CDNs
  {
    id: "legacy_domain_smartphoto",
    category: "domain",
    pattern: /(?:smartphotoeditors\.com|smartphoto\.com|nitrocdn\.com)/i,
    label: "Legacy SmartPHOTOeditors / NitroCDN domain",
  },
  {
    id: "legacy_domain_imageeditingagency",
    category: "domain",
    pattern: /imageeditingagency\.com/i,
    label: "Legacy imageeditingagency.com domain",
  },

  // Legacy Emails
  {
    id: "legacy_email",
    category: "email",
    pattern:
      /\b(?:info\*+@smartphotoeditors\.com|info@smartphotoeditors\.com|sales@smartphotoeditors\.com|info@imageeditingagency\.com|admin@lirisha\.com)\b/i,
    label: "Legacy email address",
  },

  // Legacy Phone Numbers
  {
    id: "legacy_phone_formatted",
    category: "phone",
    pattern:
      /(?:\+?1[-\s.]?)?855[-\s.]?(?:695[-\s.]?6028|924[-\s.]?0830|729[-\s.]?1549)/i,
    label: "Legacy toll-free US phone number",
  },

  // Legacy Office Addresses & Old Studio Hubs
  {
    id: "legacy_address_usa",
    category: "address",
    pattern: /(?:116\s+Village\s+Blvd|Princeton,\s*NJ\s*08540|\b08540\b)/i,
    label: "Legacy Princeton, NJ USA address",
  },
  {
    id: "legacy_address_bangalore_old",
    category: "address",
    pattern: /(?:Dodda\s+Banaswadi|Banaswadi\s+Main\s+Road|560\s*043)/i,
    label: "Legacy Banaswadi Bangalore address (560043)",
  },
  {
    id: "legacy_address_philippines",
    category: "address",
    pattern: /(?:Aeon\s+Towers|J\.?P\.?\s*Laurel\s+Avenue|Bajada,\s*Davao|Davao\s+City\s*8000|Davao\s+8000)/i,
    label: "Legacy Philippines (Davao) address",
  },

  // Legacy Logos / Assets
  {
    id: "legacy_asset_logo",
    category: "asset",
    pattern: /(?:SPE-logo|SPE_Showreel|camera-logo|lirisha-logo|\/images\/lirisha)/i,
    label: "Legacy logo or media asset",
  },

  // Legacy Outdated Metrics & Claims
  {
    id: "legacy_metric_200_editors",
    category: "metric",
    pattern: /(?:over\s+200\s+professional\s+editors|200\+\s*(?:professional\s+)?(?:editors|artists|retouchers))/i,
    label: "Legacy team size metric (200+ editors; official is 50+)",
  },
  {
    id: "legacy_metric_since_2010",
    category: "metric",
    pattern: /\bsince\s+2010\b/i,
    label: "Legacy founding year claim (since 2010)",
  },

  // Encoding Corruption (Mojibake)
  {
    id: "legacy_mojibake_copyright",
    category: "encoding",
    pattern: /Â©/,
    label: "Corrupted UTF-8 copyright symbol (Â©)",
  },
];

export const LEGACY_PHONE_DIGITS = new Set([
  "8556956028",
  "18556956028",
  "8559240830",
  "18559240830",
  "8557291549",
  "18557291549",
]);

export const DEPRECATED_SETTING_KEYS = new Set([
  "footer_address_usa",
  "footer_address_usa_title",
  "footer_address_india",
  "footer_address_india_title",
  "footer_address_philippines",
  "footer_address_philippines_title",
]);

export const LEGACY_COUNTER_COUNTS = new Set(["13+", "1000+", "1300+", "05+"]);

export const EXCLUDED_FOOTER_URLS = new Set([
  "/blog",
  "/sitemap",
  "/sitemap.php",
  "/case-study",
  "/resources",
  "/benefits",
  "/benefits.php",
  "/turnaround-time",
  "/turnaround-time.php",
  "/compliant-software",
  "/compliant-software.php",
  "/adobe-specialized-artists",
  "/adobe-specialized-artists.php",
  "/articles",
  "/articles.php",
  "/accessories",
  "/accessories.php",
  "/testimonials",
  "/testimonials.php",
  "/privacy-policy",
  "/privacy-policy.php",
  "/glossary",
  "/glossary.php",
  "/247-coverage",
  "/247-coverage.php",
]);

export const EXCLUDED_FOOTER_LABELS = new Set([
  "blog",
  "sitemap",
  "case studies",
  "resources",
  "benefits",
  "quick delivery",
  "12h rush turnaround",
  "outsource benefits",
  "100% compliance software",
  "compliant software",
  "adobe specialized artists",
  "adobe-certified artists",
  "resource articles",
  "articles",
  "accessories",
  "testimonials",
  "privacy policy",
  "glossary",
  "photo terminology glossary",
  "24/7 coverage",
  "24/7 global production",
]);

export const CANONICAL_DEFAULT_SETTINGS: SiteSettingsMap = {
  site_name: { value: COMPANY_FACTS.brandName },
  site_tagline: { value: "Outsource Image Editing Services" },
  site_logo: { value: "/images/onenine-logo-dark.png" },
  site_footer_logo: { value: "/images/logo-white.png" },
  site_favicon: { value: "/favicon.png?v=2" },
  contact_phone: { value: COMPANY_FACTS.contact.phone },
  contact_email: { value: COMPANY_FACTS.contact.email },
  contact_whatsapp: { value: COMPANY_FACTS.contact.whatsappNumber },
  footer_locations_json: {
    value: JSON.stringify([COMPANY_FACTS.contact.headquarters]),
  },
  footer_copyright: {
    value: `© ${new Date().getFullYear()} ${COMPANY_FACTS.brandName}. All Rights Reserved.`,
  },
};

export const OFFICIAL_BRAND_DESC = `${COMPANY_FACTS.brandName} is a global outsourced image editing studio with ${COMPANY_FACTS.metrics.teamSize} dedicated photo artists, delivering ${COMPANY_FACTS.turnaround.standardCompact} turnaround, multi-stage QA consistency, and pixel-level accuracy for top commercial photographers and e-commerce brands.`;

export const OFFICIAL_GOOGLE_MAPS_EMBED =
  "https://www.google.com/maps?q=No+9,+1st+Floor,+KVN+Complex,+NRI+Layout+Main+Road,+Ramamurthy+Nagar,+Bangalore+560016&output=embed";

export function isLegacyPhoneNumber(raw?: string | null): boolean {
  if (!raw) return false;
  const digits = raw.replace(/\D/g, "");
  return LEGACY_PHONE_DIGITS.has(digits);
}

export function isLegacyEmail(raw?: string | null): boolean {
  if (!raw) return false;
  const lower = raw.trim().toLowerCase();
  return (
    lower.includes("smartphotoeditors.com") ||
    lower.includes("smartphoto.com") ||
    lower.includes("imageeditingagency.com") ||
    lower === "admin@lirisha.com"
  );
}

export function isLegacyLogoPath(raw?: string | null): boolean {
  if (!raw) return false;
  return /lirisha|camera-logo|SPE-logo/i.test(raw.trim());
}

/**
 * Finds all forbidden legacy/old data violations in a string.
 */
export function findLegacyViolations(
  value: string | undefined | null,
  field?: string
): LegacyViolation[] {
  if (!value || typeof value !== "string") return [];
  const violations: LegacyViolation[] = [];

  for (const rule of LEGACY_DATA_RULES) {
    const match = rule.pattern.exec(value);
    if (match) {
      violations.push({
        rule: rule.id,
        category: rule.category,
        match: match[0],
        field,
      });
    }
  }

  if (field && /phone|tel|whatsapp/i.test(field) && isLegacyPhoneNumber(value)) {
    if (!violations.some((v) => v.category === "phone")) {
      violations.push({
        rule: "legacy_phone_digits",
        category: "phone",
        match: value,
        field,
      });
    }
  }

  return violations;
}

export function hasLegacyData(value: string | undefined | null, field?: string): boolean {
  return findLegacyViolations(value, field).length > 0;
}

/**
 * Recursively asserts that an object/array/string contains zero legacy values.
 * Throws an Error listing every violation when strict validation fails.
 */
export function assertNoLegacyData(value: unknown, context: string = "data"): void {
  const found: LegacyViolation[] = [];
  const visit = (node: unknown, path: string) => {
    if (typeof node === "string") {
      found.push(...findLegacyViolations(node, path));
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, idx) => visit(item, `${path}[${idx}]`));
      return;
    }
    if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        visit(v, `${path}.${k}`);
      }
    }
  };
  visit(value, context);

  if (found.length > 0) {
    const details = found
      .slice(0, 8)
      .map((v) => `${v.field || context}: ${v.rule} ("${v.match}")`)
      .join("; ");
    throw new Error(`Strict fresh-data validator rejected legacy data: ${details}`);
  }
}

/**
 * Strictly returns the given text only if it passes fresh-data validation.
 * Otherwise returns the canonical fallback string.
 */
export function sanitizePublicText(
  value: string | undefined | null,
  fallback: string = "",
  field?: string
): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (hasLegacyData(trimmed, field)) {
    return fallback;
  }
  return trimmed;
}

export function isValidLocation(loc: unknown): loc is FooterLocation {
  if (!loc || typeof loc !== "object") return false;
  const candidate = loc as Partial<FooterLocation>;
  const title = typeof candidate.title === "string" ? candidate.title.trim() : "";
  const address = typeof candidate.address === "string" ? candidate.address.trim() : "";
  if (!title || !address) return false;
  // Block any legacy office names or addresses
  if (hasLegacyData(title, "location.title") || hasLegacyData(address, "location.address")) {
    return false;
  }
  if (/^(?:usa|united states|philippines)$/i.test(title)) {
    return false;
  }
  return true;
}

/**
 * Parses and strictly validates footer locations JSON.
 * Never falls back to legacy USA/Philippines/Banaswadi addresses — always uses COMPANY_FACTS HQ.
 */
export function sanitizeFooterLocations(rawJson?: string | null): FooterLocation[] {
  if (rawJson && typeof rawJson === "string" && rawJson.trim()) {
    try {
      const parsed = JSON.parse(rawJson);
      if (Array.isArray(parsed)) {
        const clean = parsed.filter(isValidLocation).map((loc, idx) => ({
          id:
            typeof loc.id === "string" && loc.id.trim()
              ? loc.id.trim()
              : `loc-${idx + 1}`,
          title: loc.title.trim(),
          address: loc.address.trim(),
          ...(loc.countryCode ? { countryCode: loc.countryCode } : {}),
          ...(loc.phone && !isLegacyPhoneNumber(loc.phone) ? { phone: loc.phone } : {}),
        }));
        if (clean.length > 0) return clean;
      }
    } catch {
      // Invalid JSON falls through to canonical headquarters
    }
  }
  return [COMPANY_FACTS.contact.headquarters];
}

export function sanitizeFooterLinks(
  rawJson: string | undefined | null,
  defaults: FooterLinkItem[]
): FooterLinkItem[] {
  const filterItems = (items: FooterLinkItem[]) =>
    items.filter((item) => {
      if (!item || typeof item !== "object") return false;
      const url = typeof item.url === "string" ? item.url.trim() : "";
      const label = typeof item.label === "string" ? item.label.trim() : "";
      if (!url || !label) return false;
      const cleanUrl = url.toLowerCase().replace(/\/+$/, "");
      const cleanLabel = label.toLowerCase();
      if (EXCLUDED_FOOTER_URLS.has(cleanUrl) || EXCLUDED_FOOTER_LABELS.has(cleanLabel)) {
        return false;
      }
      if (hasLegacyData(url, "footer.link.url") || hasLegacyData(label, "footer.link.label")) {
        return false;
      }
      // Block unsafe URL schemes
      if (/^(?:javascript|data|vbscript):/i.test(url)) return false;
      return true;
    });

  if (rawJson && typeof rawJson === "string" && rawJson.trim()) {
    try {
      const parsed = JSON.parse(rawJson);
      if (Array.isArray(parsed)) {
        const filtered = filterItems(parsed);
        if (filtered.length > 0) return filtered;
      }
    } catch {
      // Fall back to canonical defaults
    }
  }
  return filterItems(defaults);
}

export function normalizeSafeSocialUrl(raw?: string | null): string | null {
  const trimmed = (raw || "").trim();
  if (!trimmed || trimmed === "#") return null;
  if (hasLegacyData(trimmed, "social_url")) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return null;
  return `https://${trimmed.replace(/^\/+/, "")}`;
}

/**
 * Strictly validates and sanitizes an entire SiteSettingsMap coming from DB, API, SWR cache, or localStorage.
 * Any setting carrying old/legacy data is rejected and replaced with the canonical COMPANY_FACTS value.
 */
export function sanitizeSiteSettings(settings?: SiteSettingsMap | null): {
  clean: SiteSettingsMap;
  rejectedKeys: string[];
  violations: LegacyViolation[];
} {
  const clean: SiteSettingsMap = { ...CANONICAL_DEFAULT_SETTINGS };
  const rejectedKeys: string[] = [];
  const violations: LegacyViolation[] = [];

  if (!settings || typeof settings !== "object") {
    return { clean, rejectedKeys, violations };
  }

  for (const [key, entry] of Object.entries(settings)) {
    // Drop deprecated legacy address keys completely so they can never resurface
    if (DEPRECATED_SETTING_KEYS.has(key)) {
      rejectedKeys.push(key);
      continue;
    }

    const rawVal = entry && typeof entry === "object" ? String(entry.value ?? "") : "";
    const trimmed = rawVal.trim();

    if (key === "footer_locations_json") {
      const sanitizedLocs = sanitizeFooterLocations(trimmed);
      const rawViolations = findLegacyViolations(trimmed, key);
      if (rawViolations.length > 0) {
        rejectedKeys.push(key);
        violations.push(...rawViolations);
      }
      clean[key] = {
        ...entry,
        value: JSON.stringify(sanitizedLocs),
      };
      continue;
    }

    if (key === "contact_phone" || key === "contact_whatsapp") {
      if (!trimmed || isLegacyPhoneNumber(trimmed) || hasLegacyData(trimmed, key)) {
        if (trimmed) {
          rejectedKeys.push(key);
          violations.push(...findLegacyViolations(trimmed, key));
        }
        clean[key] = {
          value:
            key === "contact_whatsapp"
              ? COMPANY_FACTS.contact.whatsappNumber
              : COMPANY_FACTS.contact.phone,
        };
      } else {
        clean[key] = { ...entry, value: trimmed };
      }
      continue;
    }

    if (key === "contact_email") {
      if (!trimmed || isLegacyEmail(trimmed) || hasLegacyData(trimmed, key)) {
        if (trimmed) {
          rejectedKeys.push(key);
          violations.push(...findLegacyViolations(trimmed, key));
        }
        clean[key] = { value: COMPANY_FACTS.contact.email };
      } else {
        clean[key] = { ...entry, value: trimmed };
      }
      continue;
    }

    if (key === "site_logo" || key === "site_footer_logo") {
      if (!trimmed || isLegacyLogoPath(trimmed) || hasLegacyData(trimmed, key)) {
        if (trimmed) {
          rejectedKeys.push(key);
          violations.push(...findLegacyViolations(trimmed, key));
        }
        clean[key] = {
          value:
            key === "site_footer_logo"
              ? "/images/logo-white.png"
              : "/images/onenine-logo-dark.png",
        };
      } else {
        clean[key] = { ...entry, value: trimmed };
      }
      continue;
    }

    if (key === "footer_quick_links_json" || key === "footer_feature_links_json") {
      const rawViolations = findLegacyViolations(trimmed, key);
      if (rawViolations.length > 0) {
        rejectedKeys.push(key);
        violations.push(...rawViolations);
      }
      const cleanedLinks = sanitizeFooterLinks(trimmed, []);
      if (cleanedLinks.length > 0) {
        clean[key] = { ...entry, value: JSON.stringify(cleanedLinks) };
      }
      continue;
    }

    if (key.startsWith("footer_social_")) {
      const safeUrl = normalizeSafeSocialUrl(trimmed);
      if (trimmed && !safeUrl) {
        rejectedKeys.push(key);
        violations.push(...findLegacyViolations(trimmed, key));
      }
      clean[key] = { ...entry, value: safeUrl || "" };
      continue;
    }

    const fieldViolations = findLegacyViolations(trimmed, key);
    if (fieldViolations.length > 0) {
      rejectedKeys.push(key);
      violations.push(...fieldViolations);
      if (CANONICAL_DEFAULT_SETTINGS[key]) {
        clean[key] = CANONICAL_DEFAULT_SETTINGS[key];
      } else if (key === "footer_brand_desc") {
        clean[key] = { value: OFFICIAL_BRAND_DESC };
      } else {
        // Omit unknown legacy setting so it never renders
        delete clean[key];
      }
      continue;
    }

    clean[key] = { ...entry, value: rawVal };
  }

  return { clean, rejectedKeys, violations };
}

/**
 * Validates and sanitizes dynamic CMS page content before rendering on the public website.
 * Ensures old brands, phones, emails, addresses, map embeds, and placeholder metrics never appear.
 */
export function sanitizePageContent(page: PageContent): PageContent {
  const sanitizeValue = (val: unknown, keyPath: string): unknown => {
    if (typeof val === "string") {
      if (keyPath.endsWith("mapEmbedUrl") && hasLegacyData(val, keyPath)) {
        return OFFICIAL_GOOGLE_MAPS_EMBED;
      }
      if (keyPath.endsWith(".phone") && isLegacyPhoneNumber(val)) {
        return COMPANY_FACTS.contact.phone;
      }
      if (keyPath.endsWith(".email") && isLegacyEmail(val)) {
        return COMPANY_FACTS.contact.email;
      }
      if (hasLegacyData(val, keyPath)) {
        return val
          .replace(
            /\b(?:SmartPHOTOeditors|SmartPhotoEditors|Smart\s*Photo\s*Editors|Smart\s*Photo\s*Edits|smartphotoediting)\b/gi,
            COMPANY_FACTS.brandName
          )
          .replace(/\bLIRISHA\b/gi, COMPANY_FACTS.shortBrandName)
          .replace(
            /(?:over\s+200\s+professional\s+editors|200\+\s*(?:professional\s+)?(?:editors|artists|retouchers))/gi,
            `${COMPANY_FACTS.metrics.teamSize} dedicated Adobe-certified artists`
          )
          .replace(/\s*since\s+2010\b/gi, "")
          .replace(/Â©/g, "©")
          .replace(
            /(?:\+?1[-\s.]?)?855[-\s.]?(?:695[-\s.]?6028|924[-\s.]?0830|729[-\s.]?1549)/gi,
            COMPANY_FACTS.contact.phone
          )
          .replace(
            /\b(?:info\*+@smartphotoeditors\.com|info@smartphotoeditors\.com|sales@smartphotoeditors\.com|info@imageeditingagency\.com|admin@lirisha\.com)\b/gi,
            COMPANY_FACTS.contact.email
          )
          .replace(
            /(?:116\s+Village\s+Blvd[^|,\n]*(?:,\s*Suite\s*\d+)?(?:,\s*Princeton,\s*NJ\s*08540)?|No\.?\s*6,?\s*Banaswadi\s+Main\s+Road[^|\n]*560\s*043|Aeon\s+Towers[^|\n]*Davao(?:\s+City)?\s*8000)/gi,
            COMPANY_FACTS.contact.headquarters.address
          );
      }
      return val;
    }

    if (Array.isArray(val)) {
      if (keyPath.endsWith(".locations")) {
        const cleanLocs = val.filter(isValidLocation);
        return cleanLocs.length > 0 ? cleanLocs : [COMPANY_FACTS.contact.headquarters];
      }
      return val.map((item, idx) => sanitizeValue(item, `${keyPath}[${idx}]`));
    }

    if (val && typeof val === "object") {
      const next: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        next[k] = sanitizeValue(v, `${keyPath}.${k}`);
      }
      return next;
    }

    return val;
  };

  return sanitizeValue(page, "page") as PageContent;
}

/**
 * Validates admin form payloads before saving to PostgreSQL.
 * Blocks saving any old/legacy brand, phone, email, address, asset, or metric.
 */
export function validateSettingsForSave(payload: Record<string, string>): {
  ok: boolean;
  violations: LegacyViolation[];
} {
  const violations: LegacyViolation[] = [];

  for (const [key, value] of Object.entries(payload)) {
    if (DEPRECATED_SETTING_KEYS.has(key)) {
      continue;
    }
    violations.push(...findLegacyViolations(String(value ?? ""), key));
  }

  return {
    ok: violations.length === 0,
    violations,
  };
}
