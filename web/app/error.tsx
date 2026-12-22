"use client";

import { useEffect, useState } from "react";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import { claimChunkReload, isChunkLoadError } from "@/lib/strict/chunkReload";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const chunkError = isChunkLoadError(error);
  // For a chunk load failure, hold the Under Work screen back until the
  // one-time silent reload has had its chance. The site is usually fine
  // and a single chunk failed in the visitor browser (seen in the
  // Facebook in-app browser). A second failure inside the guard window
  // falls through to Under Work plus the alert below.
  const [reloadDecided, setReloadDecided] = useState(!chunkError);

  useEffect(() => {
    if (!chunkError) return;
    const route = window.location.pathname || "/";
    if (claimChunkReload(route, window.sessionStorage)) {
      window.location.reload();
      return;
    }
    setReloadDecided(true);
  }, [chunkError]);

  if (!reloadDecided) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[60vh] items-center justify-center px-4"
      >
        <p className="text-sm text-slate-500">Loading...</p>
      </div>
    );
  }

  const errorCode = error?.digest
    ? `ERR-${error.digest.slice(0, 8)}`
    : "RUNTIME_ERROR";

  return (
    <BackendMaintenanceState
      title="This Page Is Currently Under Work"
      message={
        error?.message && !error.message.includes("NEXT_")
          ? `We hit a temporary issue while loading backend content (${error.message}). Please refresh or return shortly.`
          : "We are syncing live content from our backend servers. Please refresh in a moment or reach out to our team."
      }
      errorCode={errorCode}
      onRetry={reset}
      alertPayload={{
        route:
          typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search || ""}`
            : "/",
        triggerSource: "error_boundary",
        reasonCode: "RUNTIME_ERROR",
        errorCode,
        message: error?.message || "Unhandled Next.js runtime error",
      }}
    />
  );
}
