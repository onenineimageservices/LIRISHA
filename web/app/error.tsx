"use client";

import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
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
