"use client";

import React from "react";
import { DropboxFolderTabs } from "@/features/dropbox/components/DropboxFolderTabs";
import { DropboxGallery } from "@/features/dropbox/components/DropboxGallery";
import { StrictPageGuard } from "@/components/strict/StrictPageGuard";

/**
 * /dropbox-gallery — Dedicated page to view and browse all Dropbox images.
 * This page is the easiest place to see photos fetched live from Dropbox.
 *
 * URL: http://localhost:3000/dropbox-gallery
 */
export default function DropboxGalleryPage() {
  const galleryTabs = [
    { label: "Portrait",       folderPath: "/lirisha-media/gallery/portrait" },
    { label: "Real Estate",    folderPath: "/lirisha-media/gallery/real-estate" },
    { label: "E-commerce",     folderPath: "/lirisha-media/gallery/ecommerce" },
    { label: "Wedding",        folderPath: "/lirisha-media/gallery/wedding" },
    { label: "Automotive",     folderPath: "/lirisha-media/gallery/automotive" },
    { label: "Clipping Path",  folderPath: "/lirisha-media/gallery/clipping-path" },
  ];

  return (
    <StrictPageGuard pageLabel="Dropbox Photo Gallery">
    <main className="min-h-screen bg-gray-50">

      {/* ── Hero Banner ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[#160819] bg-gradient-to-br from-[#130616] via-[#220D27] to-[#331638] border-b border-[#331638] text-white pt-28 pb-10 sm:pt-36 sm:pb-12 px-4 text-center">
        <div className="absolute inset-0 industrial-grid-dark pointer-events-none" />
        <div className="relative z-10">
          <h1 className="font-display text-2xl sm:text-4xl md:text-5xl font-extrabold mb-3 text-white">
            Dropbox Photo Gallery
          </h1>
          <p className="text-[#EADDF0] text-sm sm:text-lg max-w-xl mx-auto">
            Images fetched live from Dropbox — cached for performance.
            Upload images to <code className="bg-white/10 px-2 py-0.5 rounded text-xs sm:text-sm break-all">/lirisha-media/</code> in your Dropbox to see them here.
          </p>
        </div>
      </section>

      {/* ── Gallery Tabs (Portrait, Real Estate, etc.) ──────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <DropboxFolderTabs
          tabs={galleryTabs}
          title="Browse by Category"
          gridCols="grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
        />
      </section>

      {/* ── Sample Images Section ────────────────────────────────────── */}
      <section className="bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <DropboxGallery
            folderPath="/lirisha-media/sample-images"
            title="Sample Images"
            gridCols="grid-cols-2 md:grid-cols-4 lg:grid-cols-5"
            showRefreshButton={true}
          />
        </div>
      </section>

      {/* ── Resources Section ───────────────────────────────────────── */}
      <section className="bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <DropboxGallery
            folderPath="/lirisha-media/resources"
            title="Resources"
            gridCols="grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
            showRefreshButton={true}
          />
        </div>
      </section>

    </main>
    </StrictPageGuard>
  );
}
