"use client";

import React, { useMemo } from "react";
import { useSettings } from "@/context/SettingsContext";
import { Panorama360Section, Viewer360BlockConfig } from "./Panorama360Section";

interface Panorama360SlotProps {
  /** Target section identifier, e.g. "home:portfolio_showcase", "gallery:top", "services:hub", "service:real-estate", "subservice:360-virtual-staging" */
  sectionKey: string;
  /** Optional legacy/home-page blocks passed from server component */
  initialBlocks?: Viewer360BlockConfig[];
}

function normalizeTarget(raw: string | undefined): string {
  const clean = (raw || "").trim();
  if (!clean) return "";
  if (clean.includes(":")) return clean;
  // Backward compatibility for bare HomePageEditor targetSection values
  return `home:${clean}`;
}

export const Panorama360Slot: React.FC<Panorama360SlotProps> = ({
  sectionKey,
  initialBlocks = [],
}) => {
  const { settings } = useSettings();
  const rawSettingsJson = settings?.viewer_360_sections?.value || "";

  const matchedBlocks = useMemo(() => {
    let settingsBlocks: Viewer360BlockConfig[] = [];
    if (rawSettingsJson) {
      try {
        const parsed = JSON.parse(rawSettingsJson);
        if (Array.isArray(parsed)) {
          settingsBlocks = parsed;
        }
      } catch {
        settingsBlocks = [];
      }
    }

    const byId = new Map<string, Viewer360BlockConfig>();
    for (const blk of initialBlocks) {
      if (blk && blk.id) byId.set(blk.id, blk);
    }
    for (const blk of settingsBlocks) {
      if (blk && blk.id) byId.set(blk.id, blk);
    }

    const normalizedKey = normalizeTarget(sectionKey);
    return Array.from(byId.values()).filter(
      (b) =>
        b.enabled !== false &&
        Boolean(b.imageSrc?.trim()) &&
        normalizeTarget(b.targetSection) === normalizedKey
    );
  }, [rawSettingsJson, initialBlocks, sectionKey]);

  if (matchedBlocks.length === 0) return null;

  return <Panorama360Section blocks={matchedBlocks} />;
};

export default Panorama360Slot;
