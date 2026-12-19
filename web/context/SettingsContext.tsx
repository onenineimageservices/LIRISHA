"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { getSettings } from "@/lib/api/content";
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

const OLD_SETTINGS_CACHE_KEYS = ["lirisha_settings_cache_v1"];
const SETTINGS_CACHE_KEY = "onenine_settings_cache_v2";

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
  const [loading, setLoading] = useState(false);

  const applySanitizedSettings = (incoming: SiteSettingsMap, persist: boolean = true) => {
    const { clean, rejectedKeys } = sanitizeSiteSettings(incoming);
    if (rejectedKeys.length > 0) {
      console.warn(
        `[freshDataValidator] Rejected ${rejectedKeys.length} legacy setting(s):`,
        rejectedKeys
      );
    }
    setSettings(clean);
    if (persist && typeof window !== "undefined") {
      try {
        window.localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(clean));
      } catch {}
    }
  };

  const fetchSettings = async (skipCache: boolean = false) => {
    try {
      const data = await getSettings(skipCache);
      if (data && Object.keys(data).length > 0) {
        applySanitizedSettings(data, true);
      }
    } catch (err) {
      console.warn("Could not load dynamic settings, using canonical defaults", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      // Purge any old legacy cache keys immediately so stale data can never linger in browsers
      for (const oldKey of OLD_SETTINGS_CACHE_KEYS) {
        try {
          window.localStorage.removeItem(oldKey);
        } catch {}
      }

      if (!initialSettings || Object.keys(initialSettings).length === 0) {
        try {
          const cachedRaw = window.localStorage.getItem(SETTINGS_CACHE_KEY);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw) as SiteSettingsMap;
            const { clean, rejectedKeys } = sanitizeSiteSettings(cached);
            if (rejectedKeys.length > 0) {
              // Stale/legacy cache detected — wipe it immediately
              window.localStorage.removeItem(SETTINGS_CACHE_KEY);
            } else {
              setSettings(clean);
            }
          }
        } catch {
          try {
            window.localStorage.removeItem(SETTINGS_CACHE_KEY);
          } catch {}
        }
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
