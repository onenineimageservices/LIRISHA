"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";

interface ImageComparisonSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeAlt?: string;
  afterAlt?: string;
  beforeLabel?: string;
  afterLabel?: string;
  title?: string;
}

export const ImageComparisonSlider: React.FC<ImageComparisonSliderProps> = ({
  beforeSrc,
  afterSrc,
  beforeAlt = "Before",
  afterAlt = "After",
  beforeLabel = "BEFORE",
  afterLabel = "AFTER",
  title,
}) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const [beforeFailed, setBeforeFailed] = useState(false);
  const [afterFailed, setAfterFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBeforeFailed(false);
  }, [beforeSrc]);

  useEffect(() => {
    setAfterFailed(false);
  }, [afterSrc]);

  useEffect(() => {
    if (!containerRef.current) return;
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.clientWidth);
      }
    };
    updateWidth();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateWidth) : null;
    if (ro && containerRef.current) {
      ro.observe(containerRef.current);
    }
    window.addEventListener("resize", updateWidth);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener("resize", updateWidth);
    };
  }, []);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  }, []);

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!isDragging) return;
      handleMove(e.touches[0].clientX);
    },
    [isDragging, handleMove]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;
      handleMove(e.clientX);
    },
    [isDragging, handleMove]
  );

  const handleEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleEnd);
      window.addEventListener("touchmove", handleTouchMove, { passive: true });
      window.addEventListener("touchend", handleEnd);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleEnd);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleEnd);
    };
  }, [isDragging, handleMouseMove, handleTouchMove, handleEnd]);

  return (
    <div className="w-full">
      <div
        ref={containerRef}
        className="twentytwenty-container group/slider relative overflow-hidden rounded-2xl shadow-md select-none cursor-ew-resize touch-pan-y bg-gray-100 aspect-[4/3] w-full"
        onMouseDown={(e) => {
          setIsDragging(true);
          handleMove(e.clientX);
        }}
        onTouchStart={(e) => {
          setIsDragging(true);
          handleMove(e.touches[0].clientX);
        }}
      >
        {/* After Image (Background, Full) */}
        {afterSrc?.trim() && !afterFailed ? (
          <img
            src={afterSrc}
            alt={afterAlt}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            loading="lazy"
            onError={() => setAfterFailed(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-100 text-slate-400 text-xs font-semibold">
            {afterFailed ? "After image unavailable" : "After image pending"}
          </div>
        )}

        {/* Before Image (Clipped overlay) */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ width: `${sliderPosition}%` }}
        >
          {beforeSrc?.trim() && !beforeFailed ? (
            <img
              src={beforeSrc}
              alt={beforeAlt}
              className="absolute top-0 left-0 max-w-none h-full object-cover pointer-events-none"
              style={{
                width: containerWidth
                  ? `${containerWidth}px`
                  : containerRef.current
                  ? `${containerRef.current.clientWidth}px`
                  : "100%",
              }}
              loading="lazy"
              onError={() => setBeforeFailed(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-slate-200 text-slate-500 text-xs font-semibold">
              {beforeFailed ? "Before image unavailable" : "Before image pending"}
            </div>
          )}
        </div>

        {/* Floating Tag Labels */}
        <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 bg-black/65 text-white text-[10px] sm:text-xs font-semibold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded backdrop-blur-sm pointer-events-none z-10">
          {beforeLabel}
        </span>
        <span className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 bg-black/65 text-white text-[10px] sm:text-xs font-semibold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded backdrop-blur-sm pointer-events-none z-10">
          {afterLabel}
        </span>

        {/* Divider Handle */}
        <div
          role="slider"
          tabIndex={0}
          aria-label={`Comparison slider for ${title || afterAlt}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(sliderPosition)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              setSliderPosition((p) => Math.max(0, p - 5));
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              setSliderPosition((p) => Math.min(100, p + 5));
            }
          }}
          className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] z-20 focus:outline-none"
          style={{ left: `${sliderPosition}%` }}
        >
          <div
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 bg-white rounded-full shadow-lg flex items-center justify-center border-2 border-[#331638] text-[#331638] transition-all duration-200 ease-out pointer-events-none ${
              isDragging
                ? "opacity-100 scale-100"
                : "opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 group-hover/slider:opacity-100 group-hover/slider:scale-100 group-focus-within/slider:opacity-100 group-focus-within/slider:scale-100"
            }`}
          >
            <svg
              className="w-4 h-4 text-gray-800"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M8 9l-4 3 4 3m8-6l4 3-4 3"
              />
            </svg>
          </div>
        </div>
      </div>

      {title && (
        <div className="mt-3 text-center font-semibold text-gray-800 text-base md:text-lg">
          {title}
        </div>
      )}
    </div>
  );
};
