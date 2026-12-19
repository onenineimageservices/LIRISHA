import { NextRequest, NextResponse } from "next/server";

/**
 * Server-side guards for Next.js API routes.
 * Admin identity is verified against the backend (/auth/me) with the
 * caller's Bearer token; the role claim is never trusted from the client.
 */

function apiBaseUrl(): string {
  const raw = (
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://lirisha-api.onrender.com/api/v1"
  ).replace(/\/$/, "");
  // A localhost API base must never be used by a production deployment.
  if (
    process.env.NODE_ENV === "production" &&
    /(^|\/\/)(localhost|127\.0\.0\.1)(:|\/|$)/.test(raw)
  ) {
    return "https://lirisha-api.onrender.com/api/v1";
  }
  return raw;
}

export function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return (
    forwarded.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

/** Returns an error response when the caller is not a verified admin, else null. */
export async function requireAdmin(
  request: NextRequest
): Promise<NextResponse | null> {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) {
    return NextResponse.json(
      { success: false, error: "Authentication required." },
      { status: 401 }
    );
  }
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/auth/me`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not verify your session. Please try again." },
      { status: 503 }
    );
  }
  if (response.status === 401 || response.status === 403) {
    return NextResponse.json(
      { success: false, error: "Authentication required." },
      { status: 401 }
    );
  }
  if (!response.ok) {
    return NextResponse.json(
      { success: false, error: "Could not verify your session. Please try again." },
      { status: 503 }
    );
  }
  const json = (await response.json().catch(() => null)) as
    | { data?: { role?: string }; role?: string }
    | null;
  const role = json?.data?.role ?? json?.role;
  if (role !== "admin") {
    return NextResponse.json(
      { success: false, error: "Admin access required." },
      { status: 403 }
    );
  }
  return null;
}

// Simple per-instance in-memory rate limit (best-effort; resets on redeploy
// and is not shared across instances).
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  request: NextRequest,
  key: string,
  limit: number,
  windowMs: number
): NextResponse | null {
  const now = Date.now();
  const bucketKey = `${key}:${clientIp(request)}`;
  const bucket = buckets.get(bucketKey);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return null;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return NextResponse.json(
      { success: false, error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))),
        },
      }
    );
  }
  return null;
}
