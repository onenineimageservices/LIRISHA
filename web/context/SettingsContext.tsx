"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { getSettingsResult } from "@/lib/api/content";
import { SiteSettingsMap } from "@/types/content";
import {
  CANONICAL_DEFAULT_SETTINGS,
  sanitizePublicText,
  sanitizeSiteSettings,
} from "@/lib/strict/freshDataValidator";

interface SettingsContextType {
  settings: SiteSettingsMap;
  loading: boolean;
  getSettingValue: (key: string, fallback?: string) => string;
  refreshSettings: () => Promise<void>;
}

// Settings are never served from (or written to) localStorage: a cached copy
// has no expiry and would keep showing stale contact/branding data
// indefinitely. These keys are only purged from returning browsers.
const LEGACY_SETTINGS_CACHE_KEYS = [
  "lirisha_settings_cache_v1",
  "onenine_settings_cache_v2",
];

const SettingsContext = createContext<SettingsContextType>({
  settings: CANONICAL_DEFAULT_SETTINGS,
  loading: false,
  getSettingValue: (key, fallback = "") =>
    sanitizePublicText(CANONICAL_DEFAULT_SETTINGS[key]?.value, fallback, key),
  refreshSettings: async () => {},
});

export const SettingsProvider: React.FC<{
  children: React.ReactNode;
  initialSettings?: SiteSettingsMap;
}> = ({ children, initialSettings }) => {
  const [settings, setSettings] = useState<SiteSettingsMap>(() => {
    const { clean } = sanitizeSiteSettings(initialSettings);
    return clean;
  });
  const [loading, setLoading] = useState<boolean>(
    () => !initialSettings || Object.keys(initialSettings).length === 0
  );

  const applySanitizedSettings = (incoming: SiteSettingsMap) => {
    const { clean, rejectedKeys } = sanitizeSiteSettings(incoming);
    if (rejectedKeys.length > 0) {
      console.warn(
        `[freshDataValidator] Rejected ${rejectedKeys.length} legacy setting(s):`,
        rejectedKeys
      );
    }
    setSettings(clean);
  };

  const fetchSettings = async (skipCache: boolean = false) => {
    setLoading(true);
    try {
      const res = await getSettingsResult(skipCache);
      if (res.status === "ok" && res.data && Object.keys(res.data).length > 0) {
        applySanitizedSettings(res.data);
      } else {
        // Keep the server-provided/canonical settings already in state;
        // never fall back to a browser-cached copy.
        console.warn(
          "Could not load dynamic settings, keeping current settings",
          res.error || res.status
        );
      }
    } catch (err) {
      console.warn("Could not load dynamic settings, keeping current settings", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      for (const legacyKey of LEGACY_SETTINGS_CACHE_KEYS) {
        try {
          window.localStorage.removeItem(legacyKey);
        } catch {}
      }
    }

    fetchSettings();

    const handleCmsUpdate = (e: Event) => {
      const custom = e as CustomEvent<{ type?: string }>;
      if (!custom.detail || custom.detail.type === "settings") {
        fetchSettings(true);
      }
    };
    window.addEventListener("lirisha_cms_update", handleCmsUpdate);
    return () => window.removeEventListener("lirisha_cms_update", handleCmsUpdate);
  }, []);

  const getSettingValue = (key: string, fallback: string = ""): string => {
    const raw = settings[key]?.value ?? CANONICAL_DEFAULT_SETTINGS[key]?.value ?? fallback;
    return sanitizePublicText(raw, sanitizePublicText(fallback, "", key), key);
  };

  // Always keep Chrome/browser tab favicon pinned to the brand icon
  useEffect(() => {
    const faviconUrl = "/favicon.png?v=2";
    if (typeof document !== "undefined") {
      const links = document.querySelectorAll<HTMLLinkElement>("link[rel*='icon']");
      if (links.length > 0) {
        links.forEach((l) => {
          l.type = "image/png";
          l.href = faviconUrl;
        });
      } else {
        const link = document.createElement("link");
        link.rel = "icon";
        link.type = "image/png";
        link.href = faviconUrl;
        document.head.appendChild(link);
      }
    }
  }, [settings]);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        loading,
        getSettingValue,
        refreshSettings: () => fetchSettings(true),
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
