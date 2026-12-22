// Geo gate for the public pricing page / menu.
//
// Pricing is shown outside India and hidden for visitors located in India
// (IP-location based; VPN use can bypass it, which the owner accepts).
// Unknown country = show pricing, so foreign clients are never blocked by
// a detection failure.
//
// Country comes only from platform-set headers (Vercel / Cloudflare /
// Netlify / CloudFront) or a server-side IP lookup in middleware. A
// browser-supplied country header/parameter is never trusted: middleware
// overwrites the internal x-geo-* request headers on every request.

export const GEO_COUNTRY_HEADER = "x-geo-country";
export const GEO_SHOW_PRICING_HEADER = "x-geo-show-pricing";

// Headers set by the hosting platform / CDN from the visitor IP. These are
// stripped/overwritten by the platform at the edge, unlike arbitrary
// client headers.
export const PLATFORM_COUNTRY_HEADERS = [
  "x-vercel-ip-country", // Vercel
  "cf-ipcountry", // Cloudflare
  "x-nf-country", // Netlify
  "cloudfront-viewer-country", // AWS CloudFront
] as const;

export function normalizeCountry(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  // Cloudflare uses XX for unknown and T1 for Tor exit nodes.
  if (code === "XX" || code === "T1") return null;
  return code;
}

export function countryFromPlatformHeaders(
  getHeader: (name: string) => string | null | undefined
): string | null {
  for (const name of PLATFORM_COUNTRY_HEADERS) {
    const country = normalizeCountry(getHeader(name));
    if (country) return country;
  }
  return null;
}

export function shouldShowPricing(country: string | null | undefined): boolean {
  return normalizeCountry(country) !== "IN";
}

export function isPricingPath(pathname: string): boolean {
  const path = (pathname || "").replace(/\/+$/, "") || "/";
  return path === "/pricing" || path === "/pricing.php";
}

export function isPricingUrl(url: unknown): boolean {
  if (typeof url !== "string" || !url) return false;
  const path = url.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  return path === "/pricing" || path === "/pricing.php";
}

export function filterPricingLinks<T extends { url?: unknown; href?: unknown; link?: unknown }>(
  links: T[],
  showPricing: boolean
): T[] {
  if (showPricing) return links;
  return links.filter(
    (item) =>
      !isPricingUrl(item?.url) && !isPricingUrl(item?.href) && !isPricingUrl(item?.link)
  );
}

export function isPrivateIp(ip: string): boolean {
  const value = (ip || "").trim().toLowerCase();
  if (!value) return true;
  if (value === "::1" || value.startsWith("fe80:") || value.startsWith("fc") || value.startsWith("fd")) {
    return true;
  }
  const parts = value.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    // Not an IPv4 address; treat unparseable values as unusable.
    return !value.includes(":");
  }
  const [a, b] = parts;
  return (
    a === 10 ||
    a === 127 ||
    a === 0 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254)
  );
}

export function clientIpFromHeaders(
  getHeader: (name: string) => string | null | undefined
): string | null {
  const forwarded = getHeader("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first && !isPrivateIp(first)) return first;
  }
  const realIp = getHeader("x-real-ip")?.trim();
  if (realIp && !isPrivateIp(realIp)) return realIp;
  return null;
}
