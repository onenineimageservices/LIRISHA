"use client";

import React from "react";
import { useDropboxFolder } from "../hooks/useDropboxFolder";
import { DropboxImageCard } from "./DropboxImageCard";
import { DropboxSkeleton } from "./DropboxSkeleton";
import { DropboxFile } from "../types/dropbox.types";
import { BackendMaintenanceState } from "@/components/ui/BackendMaintenanceState";

interface DropboxGalleryProps {
  /** Absolute Dropbox folder path (e.g. "/lirisha-media/gallery/portrait") */
  folderPath: string;
  /** Section heading rendered above the grid */
  title?: string;
  /** Tailwind grid-cols classes — defaults to a responsive 4-column layout */
  gridCols?: string;
  /** Maximum images to display (shows all if omitted) */
  limit?: number;
  /** Whether to show a "↻ Refresh" button that bypasses the cache */
  showRefreshButton?: boolean;
  /** Whether the hook should wait for an explicit `refetch()` call before fetching */
  lazy?: boolean;
  /** Optional click handler forwarded to each DropboxImageCard */
  onImageClick?: (file: DropboxFile) => void;
}

/**
 * DropboxGallery
 * Full self-contained gallery component that:
 * 1. Fetches images from the given Dropbox folder via the Flask API.
 * 2. Renders a loading skeleton while fetching.
 * 3. Displays a responsive image grid on success.
 * 4. Shows a friendly error state with a retry button on failure.
 *
 * Usage:
 * ```tsx
 * <DropboxGallery
 *   folderPath="/lirisha-media/gallery/portrait"
 *   title="Portrait Gallery"
 *   limit={12}
 * />
 * ```
 */
export function DropboxGallery({
  folderPath,
  title,
  gridCols = "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
  limit,
  showRefreshButton = false,
  lazy = false,
  onImageClick,
}: DropboxGalleryProps) {
  const { files, state, error, isCached, refetch } = useDropboxFolder({
    path: folderPath,
    lazy,
  });

  const displayFiles = limit ? files.slice(0, limit) : files;
  const isLoading = state === "loading";
  const isError = state === "error";
  const isEmpty = state === "success" && displayFiles.length === 0;
  const hasImages = state === "success" && displayFiles.length > 0;

  return (
    <section className="dropbox-gallery w-full">

      {/* ── Header ────────────────────────────────────────────────────── */}
      {(title || showRefreshButton || isCached) && (
        <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
          {title && (
            <h2 className="text-2xl font-semibold text-gray-800">{title}</h2>
          )}
          <div className="flex items-center gap-3 ml-auto">
            {isCached && (
              <span className="text-xs text-gray-400 italic select-none">
                Served from cache
              </span>
            )}
            {showRefreshButton && (
              <button
                onClick={() => refetch(true)}
                disabled={isLoading}
                aria-label="Refresh gallery"
                className="
                  inline-flex items-center gap-1 px-3 py-1.5 text-sm
                  bg-[#331638] text-white rounded-md
                  hover:bg-[#4A2052] active:bg-blue-800
                  disabled:opacity-50 disabled:cursor-not-allowed
                  transition-colors duration-150
                "
              >
                <span aria-hidden="true" className={isLoading ? "animate-spin inline-block" : ""}>
                  ↻
                </span>
                {isLoading ? "Refreshing…" : "Refresh"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Loading ───────────────────────────────────────────────────── */}
      {isLoading && (
        <DropboxSkeleton count={limit ?? 8} gridCols={gridCols} />
      )}

      {/* ── Error ─────────────────────────────────────────────────────── */}
      {isError && (
        <div className="py-8">
          <BackendMaintenanceState
            compact
            badge="GALLERY // UNDER WORK"
            title="Cloud Gallery Is Currently Under Work"
            message={error || "We could not load images from the backend right now. Please refresh in a moment."}
            errorCode="DROPBOX_GALLERY_FAILED"
            onRetry={() => refetch(true)}
            alertPayload={{
              route: "/dropbox-gallery",
              triggerSource: "dropbox_gallery",
              reasonCode: "DROPBOX_GALLERY_FAILED",
              errorCode: "DROPBOX_GALLERY_FAILED",
              message: error || `Failed to load Dropbox cloud folder '${folderPath}'`,
              backendCheck: {
                ok: false,
                endpoint: `/dropbox/folder?path=${encodeURIComponent(folderPath)}`,
                error: error || "Dropbox gallery API failed",
              },
              cloudCheck: {
                ok: false,
                error: error || "Dropbox folder fetch failed",
              },
            }}
          />
        </div>
      )}

      {/* ── Empty ─────────────────────────────────────────────────────── */}
      {isEmpty && (
        <div className="py-16 text-center">
          <p className="text-gray-500">No images found in this folder.</p>
          <p className="text-sm text-gray-400 mt-1 font-mono">{folderPath}</p>
        </div>
      )}

      {/* ── Image Grid ────────────────────────────────────────────────── */}
      {hasImages && (
        <>
          <div className={`grid ${gridCols} gap-4`}>
            {displayFiles.map((file) => (
              <DropboxImageCard
                key={file.id}
                file={file}
                onClick={onImageClick}
              />
            ))}
          </div>

          {/* "Showing X of Y" counter when limit is applied */}
          {limit && files.length > limit && (
            <p className="mt-6 text-center text-sm text-gray-500">
              Showing <strong>{limit}</strong> of <strong>{files.length}</strong> images
            </p>
          )}
        </>
      )}
    </section>
  );
}
