import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  GEO_COUNTRY_HEADER,
  GEO_SHOW_PRICING_HEADER,
  clientIpFromHeaders,
  countryFromPlatformHeaders,
  isPricingPath,
  normalizeCountry,
  shouldShowPricing,
} from "@/lib/geoPricing";

const NOINDEX_PREFIXES = ["/admin", "/portal", "/login", "/api/"];
// Routes that never need a geo decision (no public pricing UI). Admin is
// deliberately excluded so the pricing editor always works from India.
const GEO_SKIP_PREFIXES = ["/admin", "/portal", "/login", "/api/"];

// Best-effort fallback cache for the IP lookup below (per server isolate).
const lookupCache = new Map<string, { country: string | null; expires: number }>();
const LOOKUP_TTL_MS = 6 * 60 * 60 * 1000;

/**
 * Fallback country lookup, used only when the hosting platform does not
 * supply a geo header (e.g. plain Render without Cloudflare/Vercel in
 * front). Free, no API key. Any failure returns null (= unknown = pricing
 * shown), never an error page.
 */
async function lookupCountryByIp(ip: string): Promise<string | null> {
  const cached = lookupCache.get(ip);
  if (cached && cached.expires > Date.now()) return cached.country;
  let country: string | null = null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 700);
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: controller.signal,
      headers: { accept: "application/json" },
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data && data.success !== false) {
        country = normalizeCountry(data.country_code);
      }
    }
  } catch {
    country = null;
  }
  if (lookupCache.size > 5000) lookupCache.clear();
  lookupCache.set(ip, { country, expires: Date.now() + LOOKUP_TTL_MS });
  return country;
}

async function resolveCountry(request: NextRequest): Promise<string | null> {
  // Local/dev-only override for testing geo states. Ignored in production,
  // so it can never be used to reveal pricing to India visitors live.
  if (process.env.NODE_ENV !== "production") {
    const forced = normalizeCountry(process.env.GEO_PRICING_FORCE_COUNTRY);
    if (forced) return forced;
  }
  const platformCountry = countryFromPlatformHeaders((name) =>
    request.headers.get(name)
  );
  if (platformCountry) return platformCountry;
  const ip = clientIpFromHeaders((name) => request.headers.get(name));
  if (!ip) return null;
  return lookupCountryByIp(ip);
}

function applySecurityHeaders(response: NextResponse, pathname: string) {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  if (NOINDEX_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix))) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const needsGeo = !GEO_SKIP_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  );

  // Overwrite any client-supplied internal geo headers; only the values
  // decided here may reach server components.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(GEO_COUNTRY_HEADER);
  requestHeaders.delete(GEO_SHOW_PRICING_HEADER);

  let showPricing = true;
  if (needsGeo) {
    const country = await resolveCountry(request);
    showPricing = shouldShowPricing(country);
    if (country) requestHeaders.set(GEO_COUNTRY_HEADER, country);
    requestHeaders.set(GEO_SHOW_PRICING_HEADER, showPricing ? "show" : "hide");

    // India: direct pricing URL redirects Home, pricing never renders.
    if (!showPricing && isPricingPath(pathname)) {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = "/";
      homeUrl.search = "";
      const redirect = NextResponse.redirect(homeUrl, 302);
      redirect.headers.set(GEO_SHOW_PRICING_HEADER, "hide");
      return applySecurityHeaders(redirect, pathname);
    }
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (needsGeo) {
    response.headers.set(GEO_SHOW_PRICING_HEADER, showPricing ? "show" : "hide");
    // Geo-dependent HTML must not be shared from a cache across countries.
    response.headers.set("Vary", "x-vercel-ip-country, cf-ipcountry, x-forwarded-for");
  }
  return applySecurityHeaders(response, pathname);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
