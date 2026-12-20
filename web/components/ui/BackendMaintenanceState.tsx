"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { clearClientApiCache } from "@/lib/api/client";
import { APP_CONFIG } from "@/constants/config";
import {
  BACKEND_RETRY_BUDGET_MS,
  BACKEND_RETRY_OFFSETS_S,
  buildProbeUrl,
  isRetryableBackendFailure,
  probeTimeoutMs,
} from "@/lib/strict/backendRetry";
import type { UnderWorkAlertInput } from "@/lib/alerts/underWorkMailer";

export interface BackendMaintenanceStateProps {
  badge?: string;
  title?: string;
  message?: string;
  imageSrc?: string;
  compact?: boolean;
  errorCode?: string;
  onRetry?: () => void;
  alertPayload?: UnderWorkAlertInput;
  notifyOnMount?: boolean;
  /**
   * Set false when the caller already exhausted the cold-start retry
   * budget retrying the actual data fetch: show Under Work (and alert)
   * immediately instead of starting a second probe cycle.
   */
  retryBeforeUnderWork?: boolean;
}

const CLIENT_DEDUP_PREFIX = "lirisha_uw_notified_v1:";
const CLIENT_DEDUP_TTL_MS = 5 * 60 * 1000;
const AUTO_RELOAD_PREFIX = "lirisha_auto_reload_v1:";
/** Max automatic reloads per route inside the window (loop guard). */
const AUTO_RELOAD_MAX = 2;
const AUTO_RELOAD_WINDOW_MS = 3 * 60 * 1000;

function autoReloadAllowed(route: string): boolean {
  try {
    const key = `${AUTO_RELOAD_PREFIX}${route}`;
    const now = Date.now();
    const raw = window.sessionStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as { count?: number; firstAt?: number }) : null;
    if (!parsed || !parsed.firstAt || now - parsed.firstAt > AUTO_RELOAD_WINDOW_MS) {
      window.sessionStorage.setItem(key, JSON.stringify({ count: 1, firstAt: now }));
      return true;
    }
    if ((parsed.count ?? 0) >= AUTO_RELOAD_MAX) return false;
    window.sessionStorage.setItem(
      key,
      JSON.stringify({ count: (parsed.count ?? 0) + 1, firstAt: parsed.firstAt })
    );
    return true;
  } catch {
    return true;
  }
}


/**
 * Branded cold-start loader shared by every strict gate (home SSR gate,
 * sub-service client gate, ...): dark studio screen, logo, progress bar
 * and attempt counter while the backend wakes / data retries run.
 */
export const BackendRetryLoader: React.FC<{
  elapsedS: number;
  attempt: number;
}> = ({ elapsedS, attempt }) => {
  const budgetS = Math.round(BACKEND_RETRY_BUDGET_MS / 1000);
  const progress = Math.min(100, Math.round((elapsedS / budgetS) * 100));
  return (
    <div className="relative overflow-hidden bg-[#160819] bg-gradient-to-br from-[#130616] via-[#220D27] to-[#331638] min-h-[78vh] flex items-center justify-center px-4 py-28">
      <div className="absolute inset-0 industrial-grid-dark pointer-events-none" />
      <div
        role="status"
        aria-live="polite"
        className="relative z-10 flex flex-col items-center text-center max-w-md w-full"
      >
        <img
          src="/images/logo-white.png"
          alt="One Nine Image Services"
          data-ignore-strict="true"
          className="h-12 sm:h-14 w-auto object-contain mb-8"
        />
        <svg
          className="w-12 h-12 animate-spin text-[#C9A7E8]"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle
            cx="12"
            cy="12"
            r="9.5"
            stroke="currentColor"
            strokeWidth="2.5"
            className="opacity-20"
          />
          <path
            d="M12 2.5C6.75329 2.5 2.5 6.75329 2.5 12"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
        <p className="mt-6 font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight mb-0">
          Loading...
        </p>
        <p className="mt-2 text-sm text-[#CBB8D6] leading-relaxed mb-0">
          Connecting to our studio servers. This can take a few seconds —
          please stay on this page.
        </p>
        <div className="mt-7 w-full max-w-xs">
          <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#C9A7E8] transition-[width] duration-500 ease-linear"
              style={{ width: `${Math.max(4, progress)}%` }}
            />
          </div>
          <p className="mt-3 font-mono text-[10.5px] font-semibold uppercase tracking-widest text-[#9D84AD] mb-0">
            {elapsedS}s
            {attempt > 0
              ? ` · attempt ${attempt} of ${BACKEND_RETRY_OFFSETS_S.length}`
              : ""}
          </p>
        </div>
      </div>
    </div>
  );
};

export const BackendMaintenanceState: React.FC<BackendMaintenanceStateProps> = ({
  badge = "SYSTEM // UNDER WORK",
  title = "This Page Is Currently Under Work",
  message = "We are syncing live content from our backend servers and cloud media storage. Our team has been notified—please click Refresh in a moment or contact our 24/7 studio desk.",
  imageSrc = "/images/under-work.svg",
  compact = false,
  errorCode,
  onRetry,
  alertPayload,
  notifyOnMount = true,
  retryBeforeUnderWork = true,
}) => {
  const [refreshing, setRefreshing] = useState(false);

  // Cold-start handling: a BACKEND_UNAVAILABLE failure is usually the
  // Render free-tier API waking from sleep (25-60s), not a real outage.
  // Show a branded loader and re-probe for ~90s first; the Under Work
  // screen (and its alert email) only appears if every probe fails.
  const retryable =
    !compact &&
    retryBeforeUnderWork &&
    isRetryableBackendFailure(errorCode, alertPayload?.reasonCode);
  const [phase, setPhase] = useState<"retrying" | "failed">(
    retryable ? "retrying" : "failed"
  );
  const [elapsedS, setElapsedS] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const onRetryRef = useRef(onRetry);
  onRetryRef.current = onRetry;
  const probeEndpoint = alertPayload?.backendCheck?.endpoint;

  useEffect(() => {
    if (!retryable || phase !== "retrying" || typeof window === "undefined") return;
    let cancelled = false;
    const startedAt = Date.now();
    const ticker = window.setInterval(() => {
      if (!cancelled) setElapsedS(Math.floor((Date.now() - startedAt) / 1000));
    }, 500);

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => window.setTimeout(resolve, ms));

    (async () => {
      const probeUrl = buildProbeUrl(APP_CONFIG.apiUrl, probeEndpoint);
      for (let i = 0; i < BACKEND_RETRY_OFFSETS_S.length; i++) {
        const waitMs = BACKEND_RETRY_OFFSETS_S[i] * 1000 - (Date.now() - startedAt);
        if (waitMs > 0) await sleep(waitMs);
        if (cancelled) return;
        setAttempt(i + 1);
        try {
          const controller = new AbortController();
          const timeout = window.setTimeout(
            () => controller.abort(),
            probeTimeoutMs(Date.now() - startedAt)
          );
          const res = await fetch(probeUrl, {
            cache: "no-store",
            signal: controller.signal,
          }).finally(() => window.clearTimeout(timeout));
          if (cancelled) return;
          if (res.ok) {
            // Backend is awake: reload live cloud content, no Under Work,
            // no alert. Loop-guarded so a persistent data problem still
            // surfaces as Under Work instead of reloading forever.
            clearClientApiCache();
            if (onRetryRef.current) {
              onRetryRef.current();
              return;
            }
            const route = `${window.location.pathname}${window.location.search || ""}`;
            if (autoReloadAllowed(route)) {
              window.location.reload();
              return;
            }
            setPhase("failed");
            return;
          }
        } catch {
          // Still waking / unreachable: fall through to the next attempt.
        }
        if (Date.now() - startedAt >= BACKEND_RETRY_BUDGET_MS) break;
      }
      if (!cancelled) setPhase("failed");
    })();

    return () => {
      cancelled = true;
      window.clearInterval(ticker);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryable, phase, probeEndpoint]);

  useEffect(() => {
    if (phase !== "failed") return;
    if (!notifyOnMount || typeof window === "undefined") return;

    const currentRoute =
      alertPayload?.route ||
      `${window.location.pathname}${window.location.search || ""}`;
    const reasonCode =
      alertPayload?.reasonCode || errorCode || "UNDER_WORK";
    const dedupKey = `${CLIENT_DEDUP_PREFIX}${reasonCode}::${currentRoute}`;

    try {
      const lastSentRaw = window.sessionStorage.getItem(dedupKey);
      if (lastSentRaw) {
        const lastSent = Number(lastSentRaw);
        if (Number.isFinite(lastSent) && Date.now() - lastSent < CLIENT_DEDUP_TTL_MS) {
          return;
        }
      }
      window.sessionStorage.setItem(dedupKey, String(Date.now()));
    } catch {
      // Ignore storage restrictions
    }

    const payload: UnderWorkAlertInput = {
      route: currentRoute,
      fullUrl: alertPayload?.fullUrl || window.location.href,
      triggerSource: alertPayload?.triggerSource || "client_gate",
      reasonCode,
      errorCode: alertPayload?.errorCode || errorCode || reasonCode,
      message: alertPayload?.message || message,
      backendCheck: alertPayload?.backendCheck || { ok: true },
      cloudCheck: alertPayload?.cloudCheck || { ok: true },
      clientContext: {
        userAgent: window.navigator?.userAgent,
        referrer: document.referrer || undefined,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
      },
      extra: {
        ...(alertPayload?.extra || {}),
        uiTitle: title,
        compact,
      },
    };

    fetch("/api/alerts/under-work", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  }, [phase, notifyOnMount, alertPayload, errorCode, message, title, compact]);

  const handleRetry = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      clearClientApiCache();
      await fetch("/api/revalidate", { method: "POST" }).catch(() => {});
      if (onRetry) {
        onRetry();
      } else if (typeof window !== "undefined") {
        window.location.reload();
      }
    } finally {
      setTimeout(() => setRefreshing(false), 1200);
    }
  };

  if (phase === "retrying") {
    return <BackendRetryLoader elapsedS={elapsedS} attempt={attempt} />;
  }

  const card = (
    <div className="bg-white rounded-3xl border border-[#E2DAE6] shadow-[0_24px_60px_-18px_rgba(27,11,30,0.16)] overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
        {/* Illustration Panel */}
        <div className="lg:col-span-6 bg-[#FAF8FB] border-b lg:border-b-0 lg:border-r border-[#E2DAE6] p-6 sm:p-8 flex items-center justify-center">
          <img
            src={imageSrc}
            alt="Content Under Work Illustration"
            data-ignore-strict="true"
            className="w-full max-w-[440px] h-auto object-contain"
          />
        </div>

        {/* Message & Actions Panel */}
        <div className="lg:col-span-6 p-6 sm:p-10 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg font-mono text-[10.5px] font-bold uppercase tracking-widest bg-amber-50 border border-amber-200 text-amber-800">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>{badge}</span>
            </span>
            {errorCode && (
              <span className="font-mono text-[10px] font-semibold px-2.5 py-1 rounded-md bg-[#F4EFF6] border border-[#E2D6E7] text-[#5C4D61]">
                {errorCode}
              </span>
            )}
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B0B1E] tracking-tight leading-tight mb-0">
            {title}
          </h2>

          <p className="text-sm sm:text-base text-[#5C4D61] leading-relaxed mb-0">
            {message}
          </p>

          <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap gap-3">
            <button
              type="button"
              onClick={handleRetry}
              disabled={refreshing}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-[#331638] via-[#4A2052] to-[#6B3278] hover:from-[#4A2052] hover:to-[#7B398A] shadow-md shadow-[#331638]/20 transition-all hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer disabled:opacity-60"
            >
              <i
                className={`fa-solid fa-rotate-right text-xs ${refreshing ? "animate-spin" : ""}`}
              />
              <span>{refreshing ? "Refreshing..." : "Refresh Page"}</span>
            </button>

            <Link
              href="/contact-us"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider text-[#331638] bg-[#FAF8FB] hover:bg-[#F4EFF6] border border-[#E2D6E7] transition-all"
            >
              <i className="fa-regular fa-paper-plane text-xs" />
              <span>Contact Studio</span>
            </Link>

            {!compact && (
              <Link
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider text-[#5C4D61] hover:text-[#1B0B1E] bg-white hover:bg-slate-50 border border-[#E2DAE6] transition-all"
              >
                <i className="fa-solid fa-house text-xs" />
                <span>Return Home</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (compact) {
    return <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">{card}</div>;
  }

  return (
    <div className="bg-[#FAF8FB] min-h-[78vh]">
      {/* Dark top header strip so fixed white transparent navbar stays crisp & legible */}
      <div className="relative overflow-hidden bg-[#160819] bg-gradient-to-br from-[#130616] via-[#220D27] to-[#331638] border-b border-[#331638] pt-28 pb-14 sm:pt-36 sm:pb-16">
        <div className="absolute inset-0 industrial-grid-dark pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg font-mono text-[10.5px] font-bold uppercase tracking-widest bg-white/10 border border-white/20 text-[#E9D5FF] mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            <span>Studio Status // Under Work</span>
          </span>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight mb-0">
            Temporarily Under Work
          </h1>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 pb-16 relative z-20">
        {card}
      </div>
    </div>
  );
};

export default BackendMaintenanceState;
