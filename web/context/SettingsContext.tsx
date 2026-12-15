"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { getSettings } from "@/lib/api/content";
import { SiteSettingsMap } from "@/types/content";

interface SettingsContextType {
  settings: SiteSettingsMap;
  loading: boolean;
  getSettingValue: (key: string, fallback?: string) => string;
  refreshSettings: () => Promise<void>;
}

const defaultSettings: SiteSettingsMap = {
  site_name: { value: "One Nine" },
  site_tagline: { value: "Outsource Image Editing Services" },
  site_logo: { value: "/images/onenine-logo-dark.png" },
  site_footer_logo: { value: "/images/logo-white.png" },
  site_favicon: { value: "/favicon.png?v=2" },
  contact_phone: { value: "1-855-695-6028" },
  contact_email: { value: "info@onenineimageservices.com" },
};

function normalizeBrandSetting(value: string): string {
  if (!value || value.startsWith("http") || value.startsWith("/") || value.includes("@")) {
    return value;
  }
  return value.replace(
    /\b(?:SmartPHOTOeditors|SmartPhotoEditors|Smart\s*Photo\s*Editors|LIRISHA)\b/gi,
    "One Nine"
  );
}

const SETTINGS_CACHE_KEY = "lirisha_settings_cache_v1";

const SettingsContext = createContext<SettingsContextType>({
  settings: defaultSettings,
  loading: false,
  getSettingValue: (key, fallback = "") => defaultSettings[key]?.value || fallback,
  refreshSettings: async () => {},
});

export const SettingsProvider: React.FC<{
  children: React.ReactNode;
  initialSettings?: SiteSettingsMap;
}> = ({ children, initialSettings }) => {
  const [settings, setSettings] = useState<SiteSettingsMap>(() => ({
    ...defaultSettings,
    ...(initialSettings || {}),
  }));
  const [loading, setLoading] = useState(false);

  const fetchSettings = async (skipCache: boolean = false) => {
    try {
      const data = await getSettings(skipCache);
      if (data && Object.keys(data).length > 0) {
        setSettings((prev) => {
          const merged = { ...prev, ...data };
          if (typeof window !== "undefined") {
            try {
              window.localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(merged));
            } catch {}
          }
          return merged;
        });
      }
    } catch (err) {
      console.warn("Could not load dynamic settings, using defaults", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined" && (!initialSettings || Object.keys(initialSettings).length === 0)) {
      try {
        const cachedRaw = window.localStorage.getItem(SETTINGS_CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw) as SiteSettingsMap;
          if (cached && Object.keys(cached).length > 0) {
            setSettings((prev) => ({ ...prev, ...cached }));
          }
        }
      } catch {}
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
    const raw = settings[key]?.value || defaultSettings[key]?.value || fallback;
    return normalizeBrandSetting(raw);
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
