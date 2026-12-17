"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";
import {
  isCloudImageUrl,
  isStrictCloudImagesEnabled,
} from "@/lib/strict/strictContentGuard";
import type { UnderWorkAlertInput } from "@/lib/alerts/underWorkMailer";

interface StrictFailureState {
  badge?: string;
  title?: string;
  message: string;
  errorCode: string;
  alertPayload: UnderWorkAlertInput;
}

interface StrictGuardContextValue {
  reportStrictFailure: (
    failure: Partial<UnderWorkAlertInput> & {
      message: string;
      badge?: string;
      title?: string;
    }
  ) => void;
  reportBrokenImage: (src: string, context?: string) => void;
}

const StrictGuardContext = createContext<StrictGuardContextValue>({
  reportStrictFailure: () => {},
  reportBrokenImage: () => {},
});

export function useStrictGuard(): StrictGuardContextValue {
  return useContext(StrictGuardContext);
}

interface StrictPageGuardProps {
  children: React.ReactNode;
  pageLabel?: string;
  initialFailure?: StrictFailureState | null;
}

export const StrictPageGuard: React.FC<StrictPageGuardProps> = ({
  children,
  pageLabel = "This Page",
  initialFailure = null,
}) => {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const [failure, setFailure] = useState<StrictFailureState | null>(
    initialFailure
  );

  // Reset transient client failure when navigating to another route
  useEffect(() => {
    setFailure(initialFailure);
  }, [pathname, initialFailure]);

  const reportStrictFailure = useCallback(
    (
      input: Partial<UnderWorkAlertInput> & {
        message: string;
        badge?: string;
        title?: string;
      }
    ) => {
      const route =
        input.route ||
        (typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search || ""}`
          : pathname || "/");
      const reasonCode = input.reasonCode || input.errorCode || "UNDER_WORK";
      const errorCode = input.errorCode || reasonCode;

      setFailure((prev) => {
        if (prev) return prev;
        return {
          badge: input.badge || "SYSTEM // UNDER WORK",
          title: input.title || `${pageLabel} Is Currently Under Work`,
          message:
            "We could not verify live backend data or cloud images for this page right now. Please click Refresh to try again.",
          errorCode,
          alertPayload: {
            route,
            fullUrl:
              input.fullUrl ||
              (typeof window !== "undefined" ? window.location.href : route),
            triggerSource: input.triggerSource || "client_gate",
            reasonCode,
            errorCode,
            message: input.message,
            backendCheck: input.backendCheck || { ok: true },
            cloudCheck: input.cloudCheck || { ok: true },
            extra: input.extra,
          },
        };
      });
    },
    [pageLabel, pathname]
  );

  const reportBrokenImage = useCallback(
    (src: string, context?: string) => {
      reportStrictFailure({
        badge: "CLOUD MEDIA // UNDER WORK",
        title: `${pageLabel} Is Currently Under Work`,
        triggerSource: "image_load_error",
        reasonCode: "CLOUD_IMAGE_LOAD_FAILED",
        errorCode: "CLOUD_IMAGE_LOAD_FAILED",
        message: `Cloud image failed to load in browser${context ? ` (${context})` : ""}: ${src || "(empty)"}`,
        backendCheck: { ok: true },
        cloudCheck: {
          ok: false,
          totalChecked: 1,
          failedUrls: [
            {
              url: src || "(empty)",
              reason: context || "Browser img onError",
            },
          ],
        },
      });
    },
    [pageLabel, reportStrictFailure]
  );

  // Capture-phase listener for any <img> load errors inside the guarded page
  useEffect(() => {
    const el = containerRef.current;
    if (!el || failure) return;

    const handleImageError = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLImageElement)) return;
      if (target.dataset.ignoreStrict === "true") return;
      const src = target.currentSrc || target.getAttribute("src") || "";
      reportBrokenImage(src, target.alt || "Image element failed to load");
    };

    const verifyExistingImages = () => {
      if (!el) return;
      const imgs = el.querySelectorAll<HTMLImageElement>("img");
      for (const img of imgs) {
        if (img.dataset.ignoreStrict === "true") continue;
        const src = img.getAttribute("src") || img.currentSrc || "";
        if (!src) {
          reportBrokenImage("(empty)", img.alt || "Missing image src");
          return;
        }
        if (isStrictCloudImagesEnabled() && !isCloudImageUrl(src)) {
          reportStrictFailure({
            badge: "CLOUD MEDIA // UNDER WORK",
            title: `${pageLabel} Is Currently Under Work`,
            triggerSource: "image_load_error",
            reasonCode: "CLOUD_IMAGE_INVALID",
            errorCode: "CLOUD_IMAGE_INVALID",
            message: `Non-cloud image URL detected on page: ${src}`,
            backendCheck: { ok: true },
            cloudCheck: {
              ok: false,
              totalChecked: 1,
              nonCloudUrls: [src],
            },
          });
          return;
        }
        if (img.complete && img.naturalWidth === 0) {
          reportBrokenImage(src, img.alt || "Image failed to decode");
          return;
        }
      }
    };

    el.addEventListener("error", handleImageError, true);
    const rafId = window.requestAnimationFrame(verifyExistingImages);
    const observer =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => verifyExistingImages())
        : null;
    if (observer) {
      observer.observe(el, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["src"],
      });
    }
    return () => {
      el.removeEventListener("error", handleImageError, true);
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [failure, pageLabel, reportBrokenImage, reportStrictFailure]);

  if (failure) {
    return (
      <BackendMaintenanceState
        badge={failure.badge}
        title={failure.title}
        message={failure.message}
        errorCode={failure.errorCode}
        alertPayload={failure.alertPayload}
        notifyOnMount={true}
      />
    );
  }

  return (
    <StrictGuardContext.Provider
      value={{ reportStrictFailure, reportBrokenImage }}
    >
      <div ref={containerRef}>{children}</div>
    </StrictGuardContext.Provider>
  );
};

export default StrictPageGuard;
