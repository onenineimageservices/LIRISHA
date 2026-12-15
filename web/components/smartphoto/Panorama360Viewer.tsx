"use client";

import React, { useEffect, useRef, useState } from "react";
import type { Viewer } from "@photo-sphere-viewer/core";
import "@photo-sphere-viewer/core/index.css";

export interface Panorama360ViewerProps {
  src: string;
  beforeSrc?: string;
  title?: string;
  subtitle?: string;
  heightClass?: string;
  autoRotate?: boolean;
  className?: string;
}

export const Panorama360Viewer: React.FC<Panorama360ViewerProps> = ({
  src,
  beforeSrc,
  title,
  subtitle,
  heightClass = "h-[320px] sm:h-[420px] lg:h-[480px]",
  autoRotate = true,
  className = "",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const rafRef = useRef<number | null>(null);
  const userInteractingRef = useRef<boolean>(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasBeforeAfter = Boolean(beforeSrc && beforeSrc.trim() && src && src.trim());
  const [activeMode, setActiveMode] = useState<"after" | "before">("after");
  const [isRotating, setIsRotating] = useState<boolean>(autoRotate);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [useProxy, setUseProxy] = useState<boolean>(false);

  const rawSrc =
    activeMode === "before" && beforeSrc?.trim() ? beforeSrc.trim() : (src || "").trim();

  const activeSrc =
    useProxy && /^https?:\/\//i.test(rawSrc)
      ? `/api/panorama-proxy?url=${encodeURIComponent(rawSrc)}`
      : rawSrc;

  useEffect(() => {
    setUseProxy(false);
  }, [rawSrc]);

  useEffect(() => {
    setIsRotating(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    if (!containerRef.current || !activeSrc) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    const buildPanoData = (image: HTMLImageElement) => {
      const w = image.naturalWidth || image.width || 4000;
      const h = image.naturalHeight || image.height || 2000;
      const ratio = w / Math.max(1, h);
      if (Math.abs(ratio - 2) < 0.08) {
        return {
          isEquirectangular: true as const,
          fullWidth: w,
          fullHeight: h,
          croppedWidth: w,
          croppedHeight: h,
          croppedX: 0,
          croppedY: 0,
        };
      }
      const fullWidth = Math.max(w, h * 2);
      const fullHeight = Math.round(fullWidth / 2);
      return {
        isEquirectangular: true as const,
        fullWidth,
        fullHeight,
        croppedWidth: w,
        croppedHeight: h,
        croppedX: Math.round((fullWidth - w) / 2),
        croppedY: Math.round((fullHeight - h) / 2),
      };
    };

    const initViewer = async () => {
      try {
        const { Viewer: PSVViewer } = await import("@photo-sphere-viewer/core");
        if (cancelled || !containerRef.current) return;

        if (viewerRef.current) {
          try {
            viewerRef.current.destroy();
          } catch {}
          viewerRef.current = null;
        }

        const viewer = new PSVViewer({
          container: containerRef.current,
          panorama: activeSrc,
          panoData: buildPanoData,
          size: { width: "100%", height: "100%" },
          defaultZoomLvl: 45,
          minFov: 30,
          maxFov: 95,
          moveSpeed: 1.25,
          zoomSpeed: 1.2,
          mousemove: true,
          mousewheel: true,
          touchmoveTwoFingers: false,
          navbar: false,
          loadingTxt: "",
          canvasBackground: "#160819",
          withCredentials: false,
        });

        viewerRef.current = viewer;

        viewer.addEventListener("ready", () => {
          if (!cancelled) {
            setIsLoading(false);
            setLoadError(null);
          }
        });

        viewer.addEventListener("fullscreen", (e: any) => {
          if (!cancelled) {
            setIsFullscreen(Boolean(e?.fullscreenEnabled));
          }
        });

        viewer.addEventListener("panorama-error", () => {
          if (!cancelled) {
            if (!useProxy && /^https?:\/\//i.test(rawSrc)) {
              setUseProxy(true);
              return;
            }
            setIsLoading(false);
            setLoadError("Could not load this 360° panorama image.");
          }
        });
      } catch (err) {
        if (!cancelled) {
          setIsLoading(false);
          setLoadError(
            err instanceof Error ? err.message : "Failed to initialize 360° viewer."
          );
        }
      }
    };

    initViewer();

    return () => {
      cancelled = true;
      if (resumeTimerRef.current) {
        clearTimeout(resumeTimerRef.current);
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (viewerRef.current) {
        try {
          viewerRef.current.destroy();
        } catch {}
        viewerRef.current = null;
      }
    };
  }, [activeSrc, rawSrc, useProxy]);

  useEffect(() => {
    if (!isRotating || isLoading || loadError) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const viewer = viewerRef.current;
      if (viewer && !userInteractingRef.current && viewer.state?.ready) {
        try {
          const pos = viewer.getPosition();
          viewer.rotate({
            yaw: pos.yaw + dt * 0.14,
            pitch: pos.pitch,
          });
        } catch {}
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isRotating, isLoading, loadError]);

  const handleInteractionStart = () => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    userInteractingRef.current = true;
  };

  const handleInteractionEnd = () => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = setTimeout(() => {
      userInteractingRef.current = false;
    }, 1200);
  };

  const handleZoomDelta = (delta: number) => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    try {
      const current = viewer.getZoomLevel();
      viewer.zoom(Math.max(0, Math.min(100, current + delta)));
    } catch {}
  };

  const handleResetView = () => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    try {
      viewer.animate({ yaw: 0, pitch: 0, zoom: 45, speed: "3rpm" });
    } catch {}
  };

  const handleToggleFullscreen = () => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    try {
      viewer.toggleFullscreen();
    } catch {}
  };

  if (!rawSrc) {
    return (
      <div
        className={`relative w-full ${heightClass} rounded-2xl border border-[#E5DCE8] bg-[#FAF8FB] flex flex-col items-center justify-center text-center p-6 ${className}`}
      >
        <i className="fa-solid fa-street-view text-3xl text-[#331638]/40 mb-2" />
        <p className="text-xs font-bold text-[#5C4D61] !mb-0">
          No 360° panorama image configured yet.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#E5DCE8] bg-[#160819] shadow-md select-none ${className}`}
      onPointerDown={handleInteractionStart}
      onPointerUp={handleInteractionEnd}
      onPointerCancel={handleInteractionEnd}
      onMouseLeave={handleInteractionEnd}
    >
      {/* Absolute-pinned Photo Sphere Viewer mount so WebGL always gets definite dimensions */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Left 360° Badge & Optional Title */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 max-w-[calc(100%-6rem)]">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#160819]/80 backdrop-blur-md border border-white/20 text-white text-[10.5px] font-bold uppercase tracking-wider shadow-sm">
          <i className="fa-solid fa-street-view text-[#D8B4FE]" />
          <span>360° Interactive</span>
        </span>
        {title && (
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-white text-[10.5px] font-semibold truncate max-w-[260px]">
            {title}
          </span>
        )}
      </div>

      {/* Top Right Before / After 360 Switcher (when beforeSrc is also provided) */}
      {hasBeforeAfter && (
        <div className="absolute top-3 right-3 z-20 inline-flex items-center p-0.5 rounded-full bg-[#160819]/85 backdrop-blur-md border border-white/20 shadow-lg">
          <button
            type="button"
            onClick={() => setActiveMode("before")}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
              activeMode === "before"
                ? "bg-white text-[#331638] shadow-xs"
                : "text-white/80 hover:text-white"
            }`}
          >
            Before 360°
          </button>
          <button
            type="button"
            onClick={() => setActiveMode("after")}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
              activeMode === "after"
                ? "bg-[#6B3278] text-white shadow-xs"
                : "text-white/80 hover:text-white"
            }`}
          >
            After 360°
          </button>
        </div>
      )}

      {/* Loading Overlay */}
      {isLoading && !loadError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#160819]/75 backdrop-blur-xs text-white">
          <div className="w-9 h-9 rounded-full border-2 border-[#D8B4FE]/30 border-t-[#D8B4FE] animate-spin mb-2.5" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#E9D5FF]">
            Loading 360° Panorama...
          </span>
        </div>
      )}

      {/* Error State Fallback */}
      {loadError && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#160819]/90 p-5 text-center text-white">
          <i className="fa-solid fa-triangle-exclamation text-amber-400 text-2xl mb-2" />
          <p className="text-xs font-semibold text-white/90 max-w-xs mb-3">{loadError}</p>
          <img
            src={rawSrc}
            alt={title || "360 Panorama Preview"}
            className="max-h-36 rounded-lg object-contain border border-white/15"
          />
        </div>
      )}

      {/* Bottom Floating Controls & Hint */}
      <div className="absolute bottom-3 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#160819]/75 backdrop-blur-md border border-white/15 text-[10.5px] font-medium text-white/90">
          <i className="fa-solid fa-hand-pointer text-[#D8B4FE] text-[10px]" />
          <span>{subtitle || "Drag or swipe to look around 360°"}</span>
        </div>

        <div className="pointer-events-auto ml-auto inline-flex items-center gap-1 p-1 rounded-full bg-[#160819]/85 backdrop-blur-md border border-white/20 shadow-lg">
          <button
            type="button"
            onClick={() => setIsRotating((r) => !r)}
            title={isRotating ? "Pause Auto-Rotate" : "Start Auto-Rotate"}
            aria-label={isRotating ? "Pause Auto-Rotate" : "Start Auto-Rotate"}
            className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] transition-colors ${
              isRotating
                ? "bg-[#6B3278] text-white"
                : "text-white/80 hover:bg-white/15 hover:text-white"
            }`}
          >
            <i className={`fa-solid ${isRotating ? "fa-pause" : "fa-play"}`} />
          </button>
          <button
            type="button"
            onClick={() => handleZoomDelta(15)}
            title="Zoom In"
            aria-label="Zoom In"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] text-white/80 hover:bg-white/15 hover:text-white transition-colors"
          >
            <i className="fa-solid fa-plus" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomDelta(-15)}
            title="Zoom Out"
            aria-label="Zoom Out"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] text-white/80 hover:bg-white/15 hover:text-white transition-colors"
          >
            <i className="fa-solid fa-minus" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            title="Reset Camera View"
            aria-label="Reset Camera View"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] text-white/80 hover:bg-white/15 hover:text-white transition-colors"
          >
            <i className="fa-solid fa-compass" />
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen 360°"}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen 360°"}
            className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] text-white/80 hover:bg-white/15 hover:text-white transition-colors"
          >
            <i className={`fa-solid ${isFullscreen ? "fa-compress" : "fa-expand"}`} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Panorama360Viewer;
