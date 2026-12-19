import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/api/_lib/security";

export interface CloudinaryUsageSnapshot {
  configured: boolean;
  plan: string;
  lastUpdated: string;
  checkedAt: string;
  cached: boolean;
  credits: {
    used: number;
    limit: number;
    usedPercent: number;
  };
  storage: {
    usedBytes: number;
    usedMB: number;
    creditsUsed: number;
  };
  bandwidth: {
    usedBytes: number;
    usedMB: number;
    creditsUsed: number;
  };
  transformations: {
    used: number;
    creditsUsed: number;
  };
  objects: {
    used: number;
  };
  adminApiRateLimit: {
    limit: number | null;
    remaining: number | null;
    resetAt: string | null;
  };
  warning: boolean;
  blocked: boolean;
  error?: string;
}

const DAILY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
let cachedSnapshot: { expiresAt: number; data: CloudinaryUsageSnapshot } | null = null;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export async function GET(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json({
        configured: false,
        plan: "Not Configured",
        lastUpdated: "",
        checkedAt: new Date().toISOString(),
        cached: false,
        credits: { used: 0, limit: 25, usedPercent: 0 },
        storage: { usedBytes: 0, usedMB: 0, creditsUsed: 0 },
        bandwidth: { usedBytes: 0, usedMB: 0, creditsUsed: 0 },
        transformations: { used: 0, creditsUsed: 0 },
        objects: { used: 0 },
        adminApiRateLimit: { limit: null, remaining: null, resetAt: null },
        warning: false,
        blocked: false,
        error: "Image storage usage is not available right now.",
      } satisfies CloudinaryUsageSnapshot);
    }

    const forceRefresh = request.nextUrl.searchParams.get("refresh") === "1";
    if (!forceRefresh && cachedSnapshot && cachedSnapshot.expiresAt > Date.now()) {
      return NextResponse.json({
        ...cachedSnapshot.data,
        cached: true,
      });
    }

    const authHeader = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/usage`,
      {
        headers: {
          Authorization: `Basic ${authHeader}`,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    const rateLimitHeader = response.headers.get("x-featureratelimit-limit");
    const rateRemainingHeader = response.headers.get("x-featureratelimit-remaining");
    const rateResetHeader = response.headers.get("x-featureratelimit-reset");

    const raw = (await response.json().catch(() => null)) as Record<string, any> | null;

    if (!response.ok || !raw) {
      return NextResponse.json(
        {
          configured: true,
          plan: "Unknown",
          lastUpdated: "",
          checkedAt: new Date().toISOString(),
          cached: false,
          credits: { used: 0, limit: 25, usedPercent: 0 },
          storage: { usedBytes: 0, usedMB: 0, creditsUsed: 0 },
          bandwidth: { usedBytes: 0, usedMB: 0, creditsUsed: 0 },
          transformations: { used: 0, creditsUsed: 0 },
          objects: { used: 0 },
          adminApiRateLimit: {
            limit: rateLimitHeader ? Number(rateLimitHeader) : null,
            remaining: rateRemainingHeader ? Number(rateRemainingHeader) : null,
            resetAt: rateResetHeader || null,
          },
          warning: false,
          blocked: false,
          error: "Image storage usage check failed. Please try again later.",
        } satisfies CloudinaryUsageSnapshot,
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const creditsUsed = Number(raw.credits?.usage ?? 0);
    const creditsLimit = Number(raw.credits?.limit ?? 25) || 25;
    const usedPercent = round2(
      raw.credits?.used_percent !== undefined
        ? Number(raw.credits.used_percent)
        : (creditsUsed / creditsLimit) * 100
    );

    const storageBytes = Number(raw.storage?.usage ?? 0);
    const bandwidthBytes = Number(raw.bandwidth?.usage ?? 0);

    const snapshot: CloudinaryUsageSnapshot = {
      configured: true,
      plan: String(raw.plan || "Free"),
      lastUpdated: String(raw.last_updated || ""),
      checkedAt: new Date().toISOString(),
      cached: false,
      credits: {
        used: round2(creditsUsed),
        limit: creditsLimit,
        usedPercent,
      },
      storage: {
        usedBytes: storageBytes,
        usedMB: round2(storageBytes / (1024 * 1024)),
        creditsUsed: round2(Number(raw.storage?.credits_usage ?? 0)),
      },
      bandwidth: {
        usedBytes: bandwidthBytes,
        usedMB: round2(bandwidthBytes / (1024 * 1024)),
        creditsUsed: round2(Number(raw.bandwidth?.credits_usage ?? 0)),
      },
      transformations: {
        used: Number(raw.transformations?.usage ?? 0),
        creditsUsed: round2(Number(raw.transformations?.credits_usage ?? 0)),
      },
      objects: {
        used: Number(raw.objects?.usage ?? 0),
      },
      adminApiRateLimit: {
        limit: rateLimitHeader ? Number(rateLimitHeader) : null,
        remaining: rateRemainingHeader ? Number(rateRemainingHeader) : null,
        resetAt: rateResetHeader || null,
      },
      warning: usedPercent >= 80 && usedPercent < 100,
      blocked: usedPercent >= 100,
    };

    cachedSnapshot = {
      expiresAt: Date.now() + DAILY_CACHE_TTL_MS,
      data: snapshot,
    };

    return NextResponse.json(snapshot);
  } catch (err) {
    console.error("[api/cloudinary/usage] Error:", err);
    return NextResponse.json(
      {
        configured: true,
        plan: "Unknown",
        lastUpdated: "",
        checkedAt: new Date().toISOString(),
        cached: false,
        credits: { used: 0, limit: 25, usedPercent: 0 },
        storage: { usedBytes: 0, usedMB: 0, creditsUsed: 0 },
        bandwidth: { usedBytes: 0, usedMB: 0, creditsUsed: 0 },
        transformations: { used: 0, creditsUsed: 0 },
        objects: { used: 0 },
        adminApiRateLimit: { limit: null, remaining: null, resetAt: null },
        warning: false,
        blocked: false,
        error: "Failed to query image storage usage.",
      } satisfies CloudinaryUsageSnapshot,
      { status: 500 }
    );
  }
}
