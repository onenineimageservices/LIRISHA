"use client";

import React, { useEffect, useRef, useState } from "react";
import type { Viewer } from "@photo-sphere-viewer/core";
import "@photo-sphere-viewer/core/index.css";
import { normalizeLegacyCloudUrl } from "@/lib/portfolio360";

export interface Panorama360ViewerProps {
  src: string;
  beforeSrc?: string;
  title?: string;
  subtitle?: string;
  heightClass?: string;
  autoRotate?: boolean;
  comparisonLayout?: "dual" | "toggle";
  className?: string;
}

type PaneKey = "before" | "after";

function buildPanoData(image: HTMLImageElement) {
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
}

function resolvePanoramaUrl(raw: string, useProxy: boolean): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return useProxy && /^https?:\/\//i.test(trimmed)
    ? `/api/panorama-proxy?url=${encodeURIComponent(trimmed)}`
    : trimmed;
}

export const Panorama360Viewer: React.FC<Panorama360ViewerProps> = ({
  src,
  beforeSrc,
  title,
  subtitle,
  heightClass = "h-[360px] sm:h-[460px] lg:h-[520px]",
  autoRotate = true,
  comparisonLayout = "dual",
  className = "",
}) => {
  const normalizedSrc = normalizeLegacyCloudUrl(src);
  const normalizedBeforeSrc = normalizeLegacyCloudUrl(beforeSrc);
  const hasBeforeAfter = Boolean(normalizedBeforeSrc && normalizedSrc);
  const isDualMode = hasBeforeAfter && comparisonLayout === "dual";

  const dualWrapperRef = useRef<HTMLDivElement>(null);
  const singleWrapperRef = useRef<HTMLDivElement>(null);
  const afterContainerRef = useRef<HTMLDivElement>(null);
  const beforeContainerRef = useRef<HTMLDivElement>(null);

  const afterViewerRef = useRef<Viewer | null>(null);
  const beforeViewerRef = useRef<Viewer | null>(null);

  const rafRef = useRef<number | null>(null);
  const userInteractingRef = useRef<boolean>(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeLeadRef = useRef<PaneKey | null>(null);
  const isSyncingRef = useRef<boolean>(false);

  const [toggleMode, setToggleMode] = useState<PaneKey>("after");
  const [syncEnabled, setSyncEnabled] = useState<boolean>(true);
  const syncEnabledRef = useRef<boolean>(true);
  const [isRotating, setIsRotating] = useState<boolean>(autoRotate);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showFsToolbar, setShowFsToolbar] = useState<boolean>(false);

  const [afterLoading, setAfterLoading] = useState<boolean>(true);
  const [afterError, setAfterError] = useState<string | null>(null);
  const [afterUseProxy, setAfterUseProxy] = useState<boolean>(false);

  const [beforeLoading, setBeforeLoading] = useState<boolean>(true);
  const [beforeError, setBeforeError] = useState<string | null>(null);
  const [beforeUseProxy, setBeforeUseProxy] = useState<boolean>(false);

  useEffect(() => {
    syncEnabledRef.current = syncEnabled;
  }, [syncEnabled]);

  useEffect(() => {
    setIsRotating(autoRotate);
  }, [autoRotate]);

  const rawAfter =
    !isDualMode && hasBeforeAfter && toggleMode === "before"
      ? normalizedBeforeSrc
      : normalizedSrc;
  const rawBefore = isDualMode ? normalizedBeforeSrc : "";

  const activeAfterSrc = resolvePanoramaUrl(rawAfter, afterUseProxy);
  const activeBeforeSrc = resolvePanoramaUrl(rawBefore, beforeUseProxy);

  useEffect(() => {
    setAfterUseProxy(false);
  }, [rawAfter]);

  useEffect(() => {
    setBeforeUseProxy(false);
  }, [rawBefore]);

  useEffect(() => {
    const triggerViewerResize = () => {
      requestAnimationFrame(() => {
        try {
          afterViewerRef.current?.autoSize();
        } catch {}
        try {
          beforeViewerRef.current?.autoSize();
        } catch {}
      });
      setTimeout(() => {
        try {
          afterViewerRef.current?.autoSize();
        } catch {}
        try {
          beforeViewerRef.current?.autoSize();
        } catch {}
      }, 90);
    };

    const syncFsState = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const fsEl = document.fullscreenElement || doc.webkitFullscreenElement || null;
      const targetEl = isDualMode ? dualWrapperRef.current : singleWrapperRef.current;
      const active = Boolean(targetEl && fsEl === targetEl);
      setIsFullscreen(active);
      if (!active) setShowFsToolbar(false);
      triggerViewerResize();
    };

    const targetEl = isDualMode ? dualWrapperRef.current : singleWrapperRef.current;
    document.addEventListener("fullscreenchange", syncFsState);
    document.addEventListener("webkitfullscreenchange", syncFsState);
    targetEl?.addEventListener("fullscreenchange", syncFsState);
    targetEl?.addEventListener("webkitfullscreenchange", syncFsState);

    return () => {
      document.removeEventListener("fullscreenchange", syncFsState);
      document.removeEventListener("webkitfullscreenchange", syncFsState);
      targetEl?.removeEventListener("fullscreenchange", syncFsState);
      targetEl?.removeEventListener("webkitfullscreenchange", syncFsState);
    };
  }, [isDualMode]);

  const syncTargetFromSource = (
    sourceKey: PaneKey,
    payload: { position?: { yaw: number; pitch: number }; zoomLevel?: number }
  ) => {
    if (!syncEnabledRef.current || isSyncingRef.current) return;
    if (activeLeadRef.current && activeLeadRef.current !== sourceKey) return;

    const targetViewer =
      sourceKey === "after" ? beforeViewerRef.current : afterViewerRef.current;
    if (!targetViewer || !targetViewer.state?.ready) return;

    isSyncingRef.current = true;
    try {
      if (payload.position) {
        const curPos = targetViewer.getPosition();
        if (
          Math.abs(curPos.yaw - payload.position.yaw) > 0.0002 ||
          Math.abs(curPos.pitch - payload.position.pitch) > 0.0002
        ) {
          targetViewer.rotate(payload.position);
        }
      }
      if (typeof payload.zoomLevel === "number") {
        const curZoom = targetViewer.getZoomLevel();
        if (Math.abs(curZoom - payload.zoomLevel) > 0.05) {
          targetViewer.zoom(payload.zoomLevel);
        }
      }
    } catch {
      // Ignore sync errors while viewer is resetting/unmounting
    } finally {
      isSyncingRef.current = false;
    }
  };

  // Mount / update After (or single active) 360° viewer
  useEffect(() => {
    if (!afterContainerRef.current || !activeAfterSrc) {
      setAfterLoading(false);
      return;
    }

    let cancelled = false;
    setAfterLoading(true);
    setAfterError(null);

    const init = async () => {
      try {
        const { Viewer: PSVViewer } = await import("@photo-sphere-viewer/core");
        if (cancelled || !afterContainerRef.current) return;

        if (afterViewerRef.current) {
          try {
            afterViewerRef.current.destroy();
          } catch {}
          afterViewerRef.current = null;
        }

        const viewer = new PSVViewer({
          container: afterContainerRef.current,
          panorama: activeAfterSrc,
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

        afterViewerRef.current = viewer;

        viewer.addEventListener("ready", () => {
          if (!cancelled) {
            setAfterLoading(false);
            setAfterError(null);
            if (isDualMode && syncEnabledRef.current && beforeViewerRef.current?.state?.ready) {
              try {
                const pos = beforeViewerRef.current.getPosition();
                const zoom = beforeViewerRef.current.getZoomLevel();
                isSyncingRef.current = true;
                viewer.rotate(pos);
                viewer.zoom(zoom);
              } catch {
              } finally {
                isSyncingRef.current = false;
              }
            }
          }
        });

        viewer.addEventListener("position-updated", (e: any) => {
          if (!cancelled && isDualMode && e?.position) {
            syncTargetFromSource("after", { position: e.position });
          }
        });

        viewer.addEventListener("zoom-updated", (e: any) => {
          if (!cancelled && isDualMode && typeof e?.zoomLevel === "number") {
            syncTargetFromSource("after", { zoomLevel: e.zoomLevel });
          }
        });

        viewer.addEventListener("fullscreen", (e: any) => {
          if (!cancelled) {
            const enabled = Boolean(e?.fullscreenEnabled);
            setIsFullscreen(enabled);
            if (!enabled) setShowFsToolbar(false);
          }
        });

        viewer.addEventListener("panorama-error", () => {
          if (!cancelled) {
            if (!afterUseProxy && /^https?:\/\//i.test(rawAfter)) {
              setAfterUseProxy(true);
              return;
            }
            setAfterLoading(false);
            setAfterError("Could not load this 360° panorama image.");
          }
        });
      } catch (err) {
        if (!cancelled) {
          setAfterLoading(false);
          setAfterError(
            err instanceof Error ? err.message : "Failed to initialize 360° viewer."
          );
        }
      }
    };

    init();

    return () => {
      cancelled = true;
      if (afterViewerRef.current) {
        try {
          afterViewerRef.current.destroy();
        } catch {}
        afterViewerRef.current = null;
      }
    };
  }, [activeAfterSrc, rawAfter, afterUseProxy, isDualMode]);

  // Mount / update Before 360° viewer in Dual Mode
  useEffect(() => {
    if (!isDualMode || !beforeContainerRef.current || !activeBeforeSrc) {
      setBeforeLoading(false);
      if (beforeViewerRef.current) {
        try {
          beforeViewerRef.current.destroy();
        } catch {}
        beforeViewerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    setBeforeLoading(true);
    setBeforeError(null);

    const init = async () => {
      try {
        const { Viewer: PSVViewer } = await import("@photo-sphere-viewer/core");
        if (cancelled || !beforeContainerRef.current) return;

        if (beforeViewerRef.current) {
          try {
            beforeViewerRef.current.destroy();
          } catch {}
          beforeViewerRef.current = null;
        }

        const viewer = new PSVViewer({
          container: beforeContainerRef.current,
          panorama: activeBeforeSrc,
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

        beforeViewerRef.current = viewer;

        viewer.addEventListener("ready", () => {
          if (!cancelled) {
            setBeforeLoading(false);
            setBeforeError(null);
            if (syncEnabledRef.current && afterViewerRef.current?.state?.ready) {
              try {
                const pos = afterViewerRef.current.getPosition();
                const zoom = afterViewerRef.current.getZoomLevel();
                isSyncingRef.current = true;
                viewer.rotate(pos);
                viewer.zoom(zoom);
              } catch {
              } finally {
                isSyncingRef.current = false;
              }
            }
          }
        });

        viewer.addEventListener("position-updated", (e: any) => {
          if (!cancelled && e?.position) {
            syncTargetFromSource("before", { position: e.position });
          }
        });

        viewer.addEventListener("zoom-updated", (e: any) => {
          if (!cancelled && typeof e?.zoomLevel === "number") {
            syncTargetFromSource("before", { zoomLevel: e.zoomLevel });
          }
        });

        viewer.addEventListener("panorama-error", () => {
          if (!cancelled) {
            if (!beforeUseProxy && /^https?:\/\//i.test(rawBefore)) {
              setBeforeUseProxy(true);
              return;
            }
            setBeforeLoading(false);
            setBeforeError("Could not load the Before 360° panorama image.");
          }
        });
      } catch (err) {
        if (!cancelled) {
          setBeforeLoading(false);
          setBeforeError(
            err instanceof Error ? err.message : "Failed to initialize Before 360° viewer."
          );
        }
      }
    };

    init();

    return () => {
      cancelled = true;
      if (beforeViewerRef.current) {
        try {
          beforeViewerRef.current.destroy();
        } catch {}
        beforeViewerRef.current = null;
      }
    };
  }, [isDualMode, activeBeforeSrc, rawBefore, beforeUseProxy]);

  // Auto-rotation loop for active viewer(s)
  useEffect(() => {
    const canRotateAfter = !afterLoading && !afterError;
    const canRotateBefore = isDualMode ? !beforeLoading && !beforeError : false;

    if (!isRotating || (!canRotateAfter && !canRotateBefore)) {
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

      if (!userInteractingRef.current) {
        const afterV = afterViewerRef.current;
        const beforeV = beforeViewerRef.current;
        const deltaYaw = dt * 0.14;

        isSyncingRef.current = true;
        try {
          if (afterV && afterV.state?.ready && canRotateAfter) {
            const pos = afterV.getPosition();
            const nextPos = { yaw: pos.yaw + deltaYaw, pitch: pos.pitch };
            afterV.rotate(nextPos);
            if (isDualMode && syncEnabledRef.current && beforeV?.state?.ready && canRotateBefore) {
              beforeV.rotate(nextPos);
            }
          }
          if (
            isDualMode &&
            (!syncEnabledRef.current || !afterV?.state?.ready) &&
            beforeV &&
            beforeV.state?.ready &&
            canRotateBefore
          ) {
            const bPos = beforeV.getPosition();
            beforeV.rotate({ yaw: bPos.yaw + deltaYaw, pitch: bPos.pitch });
          }
        } catch {
        } finally {
          isSyncingRef.current = false;
        }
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
  }, [isRotating, afterLoading, afterError, beforeLoading, beforeError, isDualMode]);

  const handleInteractionStart = (pane: PaneKey) => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    activeLeadRef.current = pane;
    userInteractingRef.current = true;
  };

  const handleInteractionEnd = () => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = setTimeout(() => {
      userInteractingRef.current = false;
      activeLeadRef.current = null;
    }, 1200);
  };

  const getActiveViewers = (): Viewer[] => {
    const list: Viewer[] = [];
    if (afterViewerRef.current?.state?.ready) list.push(afterViewerRef.current);
    if (isDualMode && beforeViewerRef.current?.state?.ready) {
      list.push(beforeViewerRef.current);
    }
    return list;
  };

  const handleToggleSync = () => {
    const next = !syncEnabled;
    setSyncEnabled(next);
    if (next && afterViewerRef.current?.state?.ready && beforeViewerRef.current?.state?.ready) {
      isSyncingRef.current = true;
      try {
        const pos = afterViewerRef.current.getPosition();
        const zoom = afterViewerRef.current.getZoomLevel();
        beforeViewerRef.current.rotate(pos);
        beforeViewerRef.current.zoom(zoom);
      } catch {
      } finally {
        isSyncingRef.current = false;
      }
    }
  };

  const handleZoomDelta = (delta: number) => {
    const viewers = getActiveViewers();
    if (viewers.length === 0) return;
    isSyncingRef.current = true;
    try {
      const baseZoom = afterViewerRef.current?.state?.ready
        ? afterViewerRef.current.getZoomLevel()
        : viewers[0].getZoomLevel();
      const targetZoom = Math.max(0, Math.min(100, baseZoom + delta));
      viewers.forEach((v) => {
        try {
          if (isDualMode && syncEnabledRef.current) {
            v.zoom(targetZoom);
          } else {
            const z = v.getZoomLevel();
            v.zoom(Math.max(0, Math.min(100, z + delta)));
          }
        } catch {}
      });
    } finally {
      isSyncingRef.current = false;
    }
  };

  const handleResetView = () => {
    const viewers = getActiveViewers();
    if (viewers.length === 0) return;
    activeLeadRef.current = null;
    isSyncingRef.current = true;
    try {
      viewers.forEach((v) => {
        try {
          v.animate({ yaw: 0, pitch: 0, zoom: 45, speed: "4rpm" });
        } catch {}
      });
    } finally {
      setTimeout(() => {
        isSyncingRef.current = false;
      }, 350);
    }
  };

  const handleToggleFullscreen = () => {
    const targetEl = isDualMode ? dualWrapperRef.current : singleWrapperRef.current;
    if (!targetEl) return;

    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const el = targetEl as HTMLDivElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const activeFs = document.fullscreenElement || doc.webkitFullscreenElement;
    if (activeFs) {
      const exitPromise = document.exitFullscreen
        ? document.exitFullscreen()
        : doc.webkitExitFullscreen?.();
      Promise.resolve(exitPromise)
        .then(() => {
          setIsFullscreen(false);
          setShowFsToolbar(false);
        })
        .catch(() => {});
    } else {
      const reqPromise = el.requestFullscreen
        ? el.requestFullscreen()
        : el.webkitRequestFullscreen?.();
      Promise.resolve(reqPromise)
        .then(() => {
          setIsFullscreen(true);
          setShowFsToolbar(false);
        })
        .catch(() => {});
    }
  };

  if (!rawAfter) {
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

  // Dual Synchronized Before & After 360° Viewer
  if (isDualMode) {
    return (
      <div
        ref={dualWrapperRef}
        onMouseMove={(e) => {
          if (!isFullscreen) return;
          const rect = e.currentTarget.getBoundingClientRect();
          setShowFsToolbar(e.clientY >= rect.bottom - 105);
        }}
        onTouchStart={(e) => {
          if (!isFullscreen || e.touches.length === 0) return;
          const rect = e.currentTarget.getBoundingClientRect();
          if (e.touches[0].clientY >= rect.bottom - 105) {
            setShowFsToolbar((prev) => !prev);
          }
        }}
        onMouseLeave={() => {
          if (isFullscreen) setShowFsToolbar(false);
        }}
        className={`dual-360-wrapper relative w-full bg-[#160819] overflow-hidden select-none ${
          isFullscreen
            ? "w-screen h-screen h-[100dvh] p-0 rounded-none border-0"
            : "rounded-2xl border border-[#E5DCE8] shadow-md"
        } ${className}`}
      >
        {/* Side-by-side 360° Viewers */}
        <div
          className={`dual-360-grid grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 ${
            isFullscreen
              ? "absolute inset-2.5 grid-rows-2 md:grid-rows-1 p-0"
              : "p-2.5 sm:p-3"
          }`}
        >
          {/* BEFORE 360° PANE */}
          <div
            className={`dual-360-pane relative w-full ${
              isFullscreen ? "h-full min-h-0" : heightClass
            } rounded-xl overflow-hidden border border-white/15 bg-[#160819]`}
            onPointerDown={() => handleInteractionStart("before")}
            onPointerUp={handleInteractionEnd}
            onPointerCancel={handleInteractionEnd}
            onWheel={() => {
              handleInteractionStart("before");
              handleInteractionEnd();
            }}
            onMouseLeave={handleInteractionEnd}
          >
            <div
              ref={beforeContainerRef}
              className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
            />
            <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#160819]/85 backdrop-blur-md border border-white/25 text-white text-[10.5px] font-bold uppercase tracking-wider shadow-sm">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span>Before 360°</span>
              </span>
            </div>

            {beforeLoading && !beforeError && (
              <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#160819]/75 backdrop-blur-xs text-white">
                <div className="w-8 h-8 rounded-full border-2 border-[#D8B4FE]/30 border-t-[#D8B4FE] animate-spin mb-2" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#E9D5FF]">
                  Loading Before 360°...
                </span>
              </div>
            )}

            {beforeError && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#160819]/90 p-5 text-center text-white">
                <i className="fa-solid fa-triangle-exclamation text-amber-400 text-2xl mb-2" />
                <p className="text-xs font-semibold text-white/90 max-w-xs mb-3">{beforeError}</p>
                <img
                  src={rawBefore}
                  alt={title ? `${title} Before 360°` : "Before 360° Preview"}
                  data-ignore-strict="true"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  className="max-h-36 rounded-lg object-contain border border-white/15"
                />
              </div>
            )}
          </div>

          {/* AFTER 360° PANE */}
          <div
            className={`dual-360-pane relative w-full ${
              isFullscreen ? "h-full min-h-0" : heightClass
            } rounded-xl overflow-hidden border border-[#D8B4FE]/30 bg-[#160819]`}
            onPointerDown={() => handleInteractionStart("after")}
            onPointerUp={handleInteractionEnd}
            onPointerCancel={handleInteractionEnd}
            onWheel={() => {
              handleInteractionStart("after");
              handleInteractionEnd();
            }}
            onMouseLeave={handleInteractionEnd}
          >
            <div
              ref={afterContainerRef}
              className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
            />
            <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#331638]/90 backdrop-blur-md border border-[#D8B4FE]/40 text-white text-[10.5px] font-bold uppercase tracking-wider shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#D8B4FE]" />
                <span>After 360°</span>
              </span>
              {title && (
                <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-white text-[10.5px] font-semibold truncate max-w-[240px]">
                  {title}
                </span>
              )}
            </div>

            {afterLoading && !afterError && (
              <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#160819]/75 backdrop-blur-xs text-white">
                <div className="w-8 h-8 rounded-full border-2 border-[#D8B4FE]/30 border-t-[#D8B4FE] animate-spin mb-2" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#E9D5FF]">
                  Loading After 360°...
                </span>
              </div>
            )}

            {afterError && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#160819]/90 p-5 text-center text-white">
                <i className="fa-solid fa-triangle-exclamation text-amber-400 text-2xl mb-2" />
                <p className="text-xs font-semibold text-white/90 max-w-xs mb-3">{afterError}</p>
                <img
                  src={rawAfter}
                  alt={title ? `${title} After 360°` : "After 360° Preview"}
                  data-ignore-strict="true"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  className="max-h-36 rounded-lg object-contain border border-white/15"
                />
              </div>
            )}
          </div>
        </div>

        {/* Compact Floating Glossy Common Toolbar (hidden in fullscreen until hovering bottom edge) */}
        <div
          onMouseEnter={() => {
            if (isFullscreen) setShowFsToolbar(true);
          }}
          className={`dual-360-toolbar absolute bottom-3 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-gradient-to-b from-white/20 via-[#240F29]/75 to-[#160819]/85 backdrop-blur-2xl border border-white/30 shadow-[0_10px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.35)] ring-1 ring-white/10 transition-all duration-200 max-w-[calc(100%-1.5rem)] ${
            isFullscreen
              ? showFsToolbar
                ? "opacity-100 translate-y-0 pointer-events-auto"
                : "opacity-0 translate-y-3 pointer-events-none"
              : "opacity-95 hover:opacity-100 pointer-events-auto"
          }`}
        >
          <button
            type="button"
            onClick={handleToggleSync}
            aria-pressed={syncEnabled}
            title={
              syncEnabled
                ? "Common movement & zoom enabled (click to move independently)"
                : "Independent mode (click to sync both 360° views)"
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold tracking-wide transition-all border whitespace-nowrap ${
              syncEnabled
                ? "bg-gradient-to-b from-[#7E3C8E] to-[#562462] text-white border-[#E9D5FF]/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
                : "bg-white/10 text-white/80 border-white/20 hover:bg-white/15 hover:text-white"
            }`}
          >
            <i className={`fa-solid ${syncEnabled ? "fa-link" : "fa-link-slash"} text-[9.5px]`} />
            <span>{syncEnabled ? "Sync" : "Unsynced"}</span>
          </button>

          <div className="w-px h-4 bg-white/20 shrink-0" />

          <div className="inline-flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setIsRotating((r) => !r)}
              title={isRotating ? "Pause Auto-Rotate Both" : "Start Auto-Rotate Both"}
              aria-label={isRotating ? "Pause Auto-Rotate Both" : "Start Auto-Rotate Both"}
              className={`w-7 h-7 rounded-full flex items-center justify-center text-[10.5px] transition-colors ${
                isRotating
                  ? "bg-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
                  : "text-white/85 hover:bg-white/15 hover:text-white"
              }`}
            >
              <i className={`fa-solid ${isRotating ? "fa-pause" : "fa-play"}`} />
            </button>
            <button
              type="button"
              onClick={() => handleZoomDelta(15)}
              title="Zoom In Both"
              aria-label="Zoom In Both"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[10.5px] text-white/85 hover:bg-white/15 hover:text-white transition-colors"
            >
              <i className="fa-solid fa-plus" />
            </button>
            <button
              type="button"
              onClick={() => handleZoomDelta(-15)}
              title="Zoom Out Both"
              aria-label="Zoom Out Both"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[10.5px] text-white/85 hover:bg-white/15 hover:text-white transition-colors"
            >
              <i className="fa-solid fa-minus" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              title="Reset Both Views"
              aria-label="Reset Both Views"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[10.5px] text-white/85 hover:bg-white/15 hover:text-white transition-colors"
            >
              <i className="fa-solid fa-compass" />
            </button>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Dual 360°"}
              aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen Dual 360°"}
              className="w-7 h-7 rounded-full flex items-center justify-center text-[10.5px] text-white/85 hover:bg-white/15 hover:text-white transition-colors"
            >
              <i className={`fa-solid ${isFullscreen ? "fa-compress" : "fa-expand"}`} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Single 360° Viewer (or compact card toggle mode)
  return (
    <div
      ref={singleWrapperRef}
      className={`single-360-wrapper relative w-full overflow-hidden bg-[#160819] select-none ${
        isFullscreen
          ? "w-screen h-screen h-[100dvh] rounded-none border-0"
          : `${heightClass} rounded-2xl border border-[#E5DCE8] shadow-md`
      } ${className}`}
      onPointerDown={() => handleInteractionStart("after")}
      onPointerUp={handleInteractionEnd}
      onPointerCancel={handleInteractionEnd}
      onMouseMove={(e) => {
        if (!isFullscreen) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setShowFsToolbar(e.clientY >= rect.bottom - 110);
      }}
      onTouchStart={(e) => {
        if (!isFullscreen || e.touches.length === 0) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (e.touches[0].clientY >= rect.bottom - 110) {
          setShowFsToolbar((prev) => !prev);
        }
      }}
      onMouseLeave={() => {
        handleInteractionEnd();
        if (isFullscreen) setShowFsToolbar(false);
      }}
    >
      {/* Absolute-pinned Photo Sphere Viewer mount so WebGL always gets definite dimensions */}
      <div
        ref={afterContainerRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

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

      {/* Top Right Before / After 360 Switcher (only in compact toggle layout) */}
      {hasBeforeAfter && (
        <div className="absolute top-3 right-3 z-20 inline-flex items-center p-0.5 rounded-full bg-[#160819]/85 backdrop-blur-md border border-white/20 shadow-lg">
          <button
            type="button"
            onClick={() => setToggleMode("before")}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
              toggleMode === "before"
                ? "bg-white text-[#331638] shadow-xs"
                : "text-white/80 hover:text-white"
            }`}
          >
            Before 360°
          </button>
          <button
            type="button"
            onClick={() => setToggleMode("after")}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
              toggleMode === "after"
                ? "bg-[#6B3278] text-white shadow-xs"
                : "text-white/80 hover:text-white"
            }`}
          >
            After 360°
          </button>
        </div>
      )}

      {/* Loading Overlay */}
      {afterLoading && !afterError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#160819]/75 backdrop-blur-xs text-white">
          <div className="w-9 h-9 rounded-full border-2 border-[#D8B4FE]/30 border-t-[#D8B4FE] animate-spin mb-2.5" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#E9D5FF]">
            Loading 360° Panorama...
          </span>
        </div>
      )}

      {/* Error State Fallback */}
      {afterError && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#160819]/90 p-5 text-center text-white">
          <i className="fa-solid fa-triangle-exclamation text-amber-400 text-2xl mb-2" />
          <p className="text-xs font-semibold text-white/90 max-w-xs mb-3">{afterError}</p>
          <img
            src={rawAfter}
            alt={title || "360 Panorama Preview"}
            data-ignore-strict="true"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
            className="max-h-36 rounded-lg object-contain border border-white/15"
          />
        </div>
      )}

      {/* Bottom Floating Controls & Hint (auto-hides in fullscreen until hovering bottom edge) */}
      <div
        onMouseEnter={() => {
          if (isFullscreen) setShowFsToolbar(true);
        }}
        className={`absolute bottom-3 inset-x-3 z-20 flex items-center justify-between gap-2 transition-all duration-200 ${
          isFullscreen
            ? showFsToolbar
              ? "opacity-100 translate-y-0 pointer-events-none"
              : "opacity-0 translate-y-4 pointer-events-none"
            : "pointer-events-none"
        }`}
      >
        <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#160819]/75 backdrop-blur-md border border-white/15 text-[10.5px] font-medium text-white/90">
          <i className="fa-solid fa-hand-pointer text-[#D8B4FE] text-[10px]" />
          <span>{subtitle || "Drag or swipe to look around 360°"}</span>
        </div>

        <div
          className={`ml-auto inline-flex items-center gap-0.5 p-1 rounded-full bg-gradient-to-b from-white/20 via-[#240F29]/75 to-[#160819]/85 backdrop-blur-2xl border border-white/30 shadow-[0_10px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.35)] ring-1 ring-white/10 ${
            isFullscreen && !showFsToolbar ? "pointer-events-none" : "pointer-events-auto"
          }`}
        >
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
