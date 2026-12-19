"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { CloudinaryUsageSnapshot } from "@/app/api/cloudinary/usage/route";
import { getToken } from "@/lib/auth/token";

function formatTimestamp(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CloudinaryUsageCard() {
  const [usage, setUsage] = useState<CloudinaryUsageSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string>("");

  const loadUsage = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setFetchError("");

    try {
      const endpoint = forceRefresh
        ? "/api/cloudinary/usage?refresh=1"
        : "/api/cloudinary/usage";
      const token = getToken();
      const response = await fetch(endpoint, {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data = (await response.json()) as CloudinaryUsageSnapshot;
      setUsage(data);
      if (data.error && !data.configured) {
        setFetchError(data.error);
      } else if (data.error) {
        setFetchError(data.error);
      }
    } catch (err) {
      setFetchError(
        err instanceof Error
          ? err.message
          : "Unable to load Cloudinary usage right now.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadUsage(false);
  }, [loadUsage]);

  const percent = usage ? Math.min(100, Math.max(0, usage.credits.usedPercent)) : 0;
  const barColor = usage?.blocked
    ? "bg-red-600"
    : usage?.warning
      ? "bg-amber-500"
      : "bg-emerald-500";

  return (
    <section
      aria-label="Cloudinary Storage & Daily Usage Monitor"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              Cloudinary Storage &amp; Daily Quota Monitor
            </h2>
            {usage?.configured ? (
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  usage.blocked
                    ? "bg-red-100 text-red-800"
                    : usage.warning
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {usage.blocked
                  ? "Limit Reached"
                  : usage.warning
                    ? "Near Limit (>=80%)"
                    : `${usage.plan} Plan Active`}
              </span>
            ) : (
              !loading && (
                <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  Setup Required
                </span>
              )
            )}
            {usage?.cached && (
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                Daily Cached Check
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Free tier includes 25 monthly credits (1 GB storage or 1 GB bandwidth
            or 1,000 transformations = 1 credit). Contact form uploads are capped
            at 2 MB images only (JPG, PNG, WEBP).
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadUsage(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {refreshing ? "Checking..." : "Refresh Usage"}
        </button>
      </div>

      {loading && !usage ? (
        <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-4 text-xs text-slate-500">
          Checking Cloudinary storage and monthly credit usage...
        </div>
      ) : null}

      {usage && !usage.configured ? (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <p className="font-semibold">Cloudinary credentials are not configured yet.</p>
          <p className="mt-1 text-amber-800">
            Add <code className="rounded bg-amber-100 px-1 py-0.5">CLOUDINARY_CLOUD_NAME</code>,{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5">CLOUDINARY_API_KEY</code>, and{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5">CLOUDINARY_API_SECRET</code>{" "}
            to <code className="rounded bg-amber-100 px-1 py-0.5">web/.env.local</code> and
            your hosting environment variables (Vercel) to enable uploads and daily usage tracking.
          </p>
        </div>
      ) : null}

      {fetchError && usage?.configured ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          Could not fetch live Cloudinary usage: {fetchError}
        </div>
      ) : null}

      {usage?.configured && !usage.error ? (
        <div className="mt-4 space-y-4">
          {usage.blocked ? (
            <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-900">
              <strong>Monthly Free Credit Limit Reached ({usage.credits.used.toFixed(2)} / {usage.credits.limit} credits):</strong>{" "}
              Cloudinary delivery or transformations may be throttled until credits reset or the plan is upgraded.
            </div>
          ) : usage.warning ? (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <strong>Approaching Monthly Limit ({usage.credits.usedPercent.toFixed(1)}% used):</strong>{" "}
              Consider deleting unused assets in Cloudinary Media Library or upgrading before hitting 25 credits.
            </div>
          ) : null}

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">
                Monthly Credits Used: {usage.credits.used.toFixed(2)} / {usage.credits.limit}
              </span>
              <span className="font-semibold text-slate-900">
                {usage.credits.usedPercent.toFixed(1)}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full transition-all duration-300 ${barColor}`}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Storage Used
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {usage.storage.usedMB.toFixed(2)} MB
              </p>
              <p className="text-[11px] text-slate-500">
                {usage.storage.creditsUsed.toFixed(3)} credits
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                CDN Bandwidth
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {usage.bandwidth.usedMB.toFixed(2)} MB
              </p>
              <p className="text-[11px] text-slate-500">
                {usage.bandwidth.creditsUsed.toFixed(3)} credits
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Transformations
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {usage.transformations.used.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500">
                {usage.transformations.creditsUsed.toFixed(3)} credits
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Stored Files
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {usage.objects.used.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500">
                Checked: {formatTimestamp(usage.checkedAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              Cloudinary usage snapshot updated: {formatTimestamp(usage.lastUpdated)}
            </span>
            {usage.adminApiRateLimit.limit !== null && (
              <span>
                Admin API hourly quota remaining: {usage.adminApiRateLimit.remaining ?? "—"} /{" "}
                {usage.adminApiRateLimit.limit}
              </span>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
