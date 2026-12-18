"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  GalleryTab,
  GalleryItem,
  PageContent,
  Portfolio360TabConfig,
} from "@/types/content";
import { ImageUploadButton } from "@/components/admin/ImageUploadButton";
import { IconPicker } from "@/components/admin/IconPicker";
import { Panorama360Viewer } from "@/components/smartphoto/Panorama360Viewer";
import {
  DEFAULT_REAL_ESTATE_360_ITEMS,
  PORTFOLIO_360_TAB_ID,
  parsePortfolio360Config,
  isCategoryMappedTo360,
  get360ItemsForTab,
  getMapped360Items,
  isRealEstateTab,
  is360GalleryItem,
  sortGalleryTabsByOrder,
  buildOrderedPortfolioTabEntries,
  OrderedPortfolioTabEntry,
} from "@/lib/portfolio360";

function formatOrdinal(position: number): string {
  const mod100 = position % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${position}th`;
  switch (position % 10) {
    case 1:
      return `${position}st`;
    case 2:
      return `${position}nd`;
    case 3:
      return `${position}rd`;
    default:
      return `${position}th`;
  }
}

interface GalleryPageEditorProps {
  galleryTabs: GalleryTab[];
  sampleImagesPage?: PageContent;
  onSaveTab: (tab: GalleryTab) => Promise<void>;
  onDeleteTab: (id: string) => Promise<void>;
  onReorderTabs?: (items: { id: string; displayOrder: number }[]) => Promise<void>;
  onSavePage?: (page: PageContent) => Promise<void>;
  showToast: (message: string, type?: "success" | "error") => void;
}

export const GalleryPageEditor: React.FC<GalleryPageEditorProps> = ({
  galleryTabs,
  sampleImagesPage,
  onSaveTab,
  onDeleteTab,
  onReorderTabs,
  onSavePage,
  showToast,
}) => {
  const sortedGalleryTabs = useMemo(
    () => sortGalleryTabsByOrder(galleryTabs),
    [galleryTabs]
  );

  const [mode, setMode] = useState<"tabs" | "page_settings" | "tab_order" | "tab_360">("tabs");
  const [selectedTabId, setSelectedTabId] = useState<string>(
    sortedGalleryTabs[0]?.id || ""
  );
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingPage, setSavingPage] = useState(false);
  const [mappingDirty, setMappingDirty] = useState(false);
  const [categoryMetaDirty, setCategoryMetaDirty] = useState(false);
  const [preview360Id, setPreview360Id] = useState<string>("");
  const [adding360CatId, setAdding360CatId] = useState<string | null>(null);
  const [saving360SceneKey, setSaving360SceneKey] = useState<string | null>(null);
  const [draft360Items, setDraft360Items] = useState<Record<string, GalleryItem>>({});
  const [draggedOrderIdx, setDraggedOrderIdx] = useState<number | null>(null);

  const activeTab =
    sortedGalleryTabs.find((t) => t.id === selectedTabId) || sortedGalleryTabs[0];

  const [tabForm, setTabForm] = useState<GalleryTab | null>(
    activeTab ? { ...activeTab } : null
  );

  // SEO Metadata
  const [seoTitle, setSeoTitle] = useState(
    sampleImagesPage?.title || "Sample Images & Portfolio Gallery | One Nine"
  );
  const [seoDescription, setSeoDescription] = useState(
    sampleImagesPage?.metaDescription ||
      "Sample images for image clipping, image manipulation, Panorama 360, photo restoration, portrait and real estate imaging services from One Nine."
  );

  // Hero Banner & Breadcrumb
  const [heroBadge, setHeroBadge] = useState(
    sampleImagesPage?.hero?.badge || "Retouching Portfolio & Deliverables"
  );
  const [heroIcon, setHeroIcon] = useState(
    sampleImagesPage?.hero?.icon || "fa-solid fa-images"
  );
  const [heroTitle, setHeroTitle] = useState(
    sampleImagesPage?.hero?.title || "Sample Image Gallery"
  );
  const [heroSubtitle, setHeroSubtitle] = useState(
    sampleImagesPage?.hero?.tagline ||
      "Explore side-by-side interactive before-and-after comparisons across our professional post-production specialties."
  );
  const [breadcrumbHomeLabel, setBreadcrumbHomeLabel] = useState(
    sampleImagesPage?.hero?.breadcrumbHomeLabel || "Home"
  );
  const [breadcrumbCurrentLabel, setBreadcrumbCurrentLabel] = useState(
    sampleImagesPage?.hero?.breadcrumbCurrentLabel || "Sample Images & Portfolio"
  );

  // Summary Stats Strip
  const initialStatsSec = sampleImagesPage?.sections?.find(
    (s: any) => s.type === "summary_stats"
  );
  const [showSummaryStats, setShowSummaryStats] = useState<boolean>(
    initialStatsSec?.visible !== false
  );
  const [stat1Value, setStat1Value] = useState(initialStatsSec?.stat1Value || "");
  const [stat1Label, setStat1Label] = useState(
    initialStatsSec?.stat1Label || "Specialties"
  );
  const [stat2Value, setStat2Value] = useState(initialStatsSec?.stat2Value || "");
  const [stat2Label, setStat2Label] = useState(
    initialStatsSec?.stat2Label || "Comparisons"
  );
  const [stat3Value, setStat3Value] = useState(
    initialStatsSec?.stat3Value || "12–24h"
  );
  const [stat3Label, setStat3Label] = useState(
    initialStatsSec?.stat3Label || "Turnaround"
  );

  // Gallery UI Labels & Card Defaults
  const initialGallerySec = sampleImagesPage?.sections?.find(
    (s: any) => s.type === "gallery_settings"
  );
  const [defaultCategorySubtitle, setDefaultCategorySubtitle] = useState(
    initialGallerySec?.categorySubtitle ||
      "Drag the horizontal handle on any card below to inspect Before vs. After precision"
  );
  const [categoryCtaText, setCategoryCtaText] = useState(
    initialGallerySec?.categoryCtaText || "Request Free Sample Edit"
  );
  const [categoryCtaLink, setCategoryCtaLink] = useState(
    initialGallerySec?.categoryCtaLink || "/contact-us"
  );
  const [cardCompareLabel, setCardCompareLabel] = useState(
    initialGallerySec?.cardCompareLabel || "â‡„ Slide to Compare"
  );
  const [beforeBadgeLabel, setBeforeBadgeLabel] = useState(
    initialGallerySec?.beforeLabel || "BEFORE"
  );
  const [afterBadgeLabel, setAfterBadgeLabel] = useState(
    initialGallerySec?.afterLabel || "AFTER"
  );
  const [defaultCardCtaText, setDefaultCardCtaText] = useState(
    initialGallerySec?.cardCtaText || "Try Free"
  );
  const [defaultCardCtaLink, setDefaultCardCtaLink] = useState(
    initialGallerySec?.cardCtaLink || "/contact-us"
  );
  const [emptyStateMessage, setEmptyStateMessage] = useState(
    initialGallerySec?.emptyStateMessage ||
      "No sample comparison items found for this service category."
  );

  // Category Icons & Custom Descriptions
  const initialTabIconsSec = sampleImagesPage?.sections?.find(
    (s: any) => s.type === "tab_icons"
  );
  const [tabIcons, setTabIcons] = useState<Record<string, string>>(
    initialTabIconsSec?.icons || {}
  );

  const initialTabDescSec = sampleImagesPage?.sections?.find(
    (s: any) => s.type === "tab_descriptions"
  );
  const [tabDescriptions, setTabDescriptions] = useState<Record<string, string>>(
    initialTabDescSec?.descriptions || {}
  );

  // Bottom CTA Section
  const initialCtaSec = sampleImagesPage?.sections?.find(
    (s: any) => s.type === "cta"
  );
  const [showCta, setShowCta] = useState<boolean>(initialCtaSec?.visible !== false);
  const [ctaBadge, setCtaBadge] = useState(
    initialCtaSec?.badge || "Free Pilot Assessment"
  );
  const [ctaBadgeIcon, setCtaBadgeIcon] = useState(
    initialCtaSec?.badgeIcon || "fa-solid fa-wand-magic-sparkles"
  );
  const [ctaTitle, setCtaTitle] = useState(
    initialCtaSec?.title || "Want to Test Our Quality on Your Own Images?"
  );
  const [ctaDescription, setCtaDescription] = useState(
    initialCtaSec?.description ||
      "Send us up to 5 raw photos today for a complimentary sample edit calibrated to your exact studio guidelines."
  );
  const [ctaBtnText, setCtaBtnText] = useState(
    initialCtaSec?.buttonText || "Claim 5 Free Edits"
  );
  const [ctaBtnLink, setCtaBtnLink] = useState(
    initialCtaSec?.buttonLink || "/contact-us"
  );
  const [ctaSecondaryText, setCtaSecondaryText] = useState(
    initialCtaSec?.secondaryButtonText || "Explore All Services"
  );
  const [ctaSecondaryLink, setCtaSecondaryLink] = useState(
    initialCtaSec?.secondaryButtonLink || "/services"
  );

  // 360° Portfolio Tab & Category Mapping Config
  const [tab360Config, setTab360Config] = useState<Portfolio360TabConfig>(() =>
    parsePortfolio360Config(sampleImagesPage)
  );
  const [orderedEntries, setOrderedEntries] = useState<OrderedPortfolioTabEntry[]>(() =>
    buildOrderedPortfolioTabEntries(
      sortedGalleryTabs,
      parsePortfolio360Config(sampleImagesPage)
    )
  );

  useEffect(() => {
    if (activeTab && !isCreatingNew) {
      setTabForm({
        ...activeTab,
        items: (activeTab.items || []).map((item) => ({ ...item })),
      });
    }
  }, [selectedTabId, galleryTabs, isCreatingNew]);

  useEffect(() => {
    setOrderedEntries(
      buildOrderedPortfolioTabEntries(sortedGalleryTabs, tab360Config)
    );
  }, [sortedGalleryTabs, tab360Config.enabled, tab360Config.tabOrder]);

  useEffect(() => {
    if (sampleImagesPage) {
      if (sampleImagesPage.title) setSeoTitle(sampleImagesPage.title);
      if (sampleImagesPage.metaDescription !== undefined) {
        setSeoDescription(sampleImagesPage.metaDescription);
      }
      if (sampleImagesPage.hero?.badge) setHeroBadge(sampleImagesPage.hero.badge);
      if (sampleImagesPage.hero?.icon) setHeroIcon(sampleImagesPage.hero.icon);
      if (sampleImagesPage.hero?.title) setHeroTitle(sampleImagesPage.hero.title);
      if (sampleImagesPage.hero?.tagline) setHeroSubtitle(sampleImagesPage.hero.tagline);
      if (sampleImagesPage.hero?.breadcrumbHomeLabel) {
        setBreadcrumbHomeLabel(sampleImagesPage.hero.breadcrumbHomeLabel);
      }
      if (sampleImagesPage.hero?.breadcrumbCurrentLabel) {
        setBreadcrumbCurrentLabel(sampleImagesPage.hero.breadcrumbCurrentLabel);
      }

      const ss = sampleImagesPage.sections?.find((s: any) => s.type === "summary_stats");
      if (ss) {
        setShowSummaryStats(ss.visible !== false);
        setStat1Value(ss.stat1Value || "");
        if (ss.stat1Label) setStat1Label(ss.stat1Label);
        setStat2Value(ss.stat2Value || "");
        if (ss.stat2Label) setStat2Label(ss.stat2Label);
        if (ss.stat3Value) setStat3Value(ss.stat3Value);
        if (ss.stat3Label) setStat3Label(ss.stat3Label);
      }

      const gs = sampleImagesPage.sections?.find((s: any) => s.type === "gallery_settings");
      if (gs) {
        if (gs.categorySubtitle) setDefaultCategorySubtitle(gs.categorySubtitle);
        if (gs.categoryCtaText) setCategoryCtaText(gs.categoryCtaText);
        if (gs.categoryCtaLink) setCategoryCtaLink(gs.categoryCtaLink);
        if (gs.cardCompareLabel) setCardCompareLabel(gs.cardCompareLabel);
        if (gs.beforeLabel) setBeforeBadgeLabel(gs.beforeLabel);
        if (gs.afterLabel) setAfterBadgeLabel(gs.afterLabel);
        if (gs.cardCtaText) setDefaultCardCtaText(gs.cardCtaText);
        if (gs.cardCtaLink) setDefaultCardCtaLink(gs.cardCtaLink);
        if (gs.emptyStateMessage) setEmptyStateMessage(gs.emptyStateMessage);
      }

      const ti = sampleImagesPage.sections?.find((s: any) => s.type === "tab_icons");
      if (ti?.icons) setTabIcons(ti.icons);

      const td = sampleImagesPage.sections?.find((s: any) => s.type === "tab_descriptions");
      if (td?.descriptions) setTabDescriptions(td.descriptions);

      setTab360Config(parsePortfolio360Config(sampleImagesPage));
      setMappingDirty(false);
      setCategoryMetaDirty(false);

      const ct = sampleImagesPage.sections?.find((s: any) => s.type === "cta");
      if (ct) {
        setShowCta(ct.visible !== false);
        if (ct.badge) setCtaBadge(ct.badge);
        if (ct.badgeIcon) setCtaBadgeIcon(ct.badgeIcon);
        if (ct.title) setCtaTitle(ct.title);
        if (ct.description) setCtaDescription(ct.description);
        if (ct.buttonText) setCtaBtnText(ct.buttonText);
        if (ct.buttonLink) setCtaBtnLink(ct.buttonLink);
        if (ct.secondaryButtonText) setCtaSecondaryText(ct.secondaryButtonText);
        if (ct.secondaryButtonLink) setCtaSecondaryLink(ct.secondaryButtonLink);
      }
    }
  }, [sampleImagesPage]);

  const handleAddNewTab = () => {
    const stamp = Date.now();
    const newId = `tab-${stamp}`;
    const newTab: GalleryTab = {
      id: newId,
      name: "New Gallery Category",
      displayOrder: galleryTabs.length,
      items: [
        {
          id: `item-${stamp}`,
          title: "Comparison Sample",
          beforeSrc: "",
          beforeAlt: "Before",
          afterSrc: "",
          afterAlt: "After",
        },
      ],
    };
    setIsCreatingNew(true);
    setTabForm(newTab);
    setSelectedTabId(newId);
    setMode("tabs");
    showToast("New category draft created — add a name and upload Before & After images, then save.");
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!tabForm) return;
    const trimmedName = tabForm.name.trim();
    if (!trimmedName) {
      showToast("Please enter a category name", "error");
      return;
    }

    const items = tabForm.items || [];
    if (items.length === 0) {
      showToast(
        "Add at least 1 comparison pair or 360° panorama before saving so this category is not empty on /sample-images.",
        "error"
      );
      return;
    }

    const isLocalPath = (url?: string) => Boolean(url && url.trim().startsWith("/"));
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const label = it.title?.trim() || `Item #${i + 1}`;
      if (it.viewMode === "360") {
        const pano = (it.panoramaSrc || it.afterSrc || "").trim();
        if (!pano) {
          showToast(`"${label}" needs a 360° Panorama cloud image before saving.`, "error");
          return;
        }
        if (isLocalPath(pano) || isLocalPath(it.panoramaBeforeSrc)) {
          showToast(`"${label}" uses a local "/" image path. Upload a cloud HTTPS image instead.`, "error");
          return;
        }
      } else {
        if (!it.beforeSrc?.trim() || !it.afterSrc?.trim()) {
          showToast(`"${label}" needs both Before and After cloud images before saving.`, "error");
          return;
        }
        if (isLocalPath(it.beforeSrc) || isLocalPath(it.afterSrc)) {
          showToast(`"${label}" uses a local "/" image path. Upload cloud HTTPS images instead.`, "error");
          return;
        }
      }
    }

    const payload: GalleryTab = {
      ...tabForm,
      name: trimmedName,
      displayOrder:
        typeof tabForm.displayOrder === "number"
          ? tabForm.displayOrder
          : galleryTabs.length,
    };
    setSaving(true);
    try {
      await onSaveTab(payload);
      if ((mappingDirty || categoryMetaDirty) && onSavePage) {
        await onSavePage(buildSampleImagesPayload());
        setMappingDirty(false);
        setCategoryMetaDirty(false);
      }
      setIsCreatingNew(false);
      setSelectedTabId(payload.id);
      setTabForm(payload);
      showToast(`Gallery category '${payload.name}' saved & published live!`);
    } catch (err: any) {
      showToast(err.message || "Failed to save gallery tab", "error");
    } finally {
      setSaving(false);
    }
  };

  const buildSampleImagesPayload = (
    override360Config?: Portfolio360TabConfig
  ): PageContent => {
    const active360Cfg = override360Config || tab360Config;
    return {
      slug: "sample-images",
      title: seoTitle.trim() || "Sample Images & Portfolio Gallery | One Nine",
      metaDescription: seoDescription,
      hero: {
        badge: heroBadge,
        icon: heroIcon,
        title: heroTitle,
        tagline: heroSubtitle,
        breadcrumbHomeLabel,
        breadcrumbCurrentLabel,
      },
      sections: [
        {
          type: "summary_stats",
          visible: showSummaryStats,
          stat1Value,
          stat1Label,
          stat2Value,
          stat2Label,
          stat3Value,
          stat3Label,
        },
        {
          type: "gallery_settings",
          categorySubtitle: defaultCategorySubtitle,
          categoryCtaText,
          categoryCtaLink,
          cardCompareLabel,
          beforeLabel: beforeBadgeLabel,
          afterLabel: afterBadgeLabel,
          cardCtaText: defaultCardCtaText,
          cardCtaLink: defaultCardCtaLink,
          emptyStateMessage,
        },
        {
          type: "tab_icons",
          icons: tabIcons,
        },
        {
          type: "tab_descriptions",
          descriptions: tabDescriptions,
        },
        {
          type: "tab_360_config",
          enabled: active360Cfg.enabled !== false,
          tabLabel: active360Cfg.tabLabel,
          tabIcon: active360Cfg.tabIcon,
          heading: active360Cfg.heading,
          subtitle: active360Cfg.subtitle,
          autoRotate: active360Cfg.autoRotate !== false,
          ...(typeof active360Cfg.tabOrder === "number"
            ? { tabOrder: active360Cfg.tabOrder }
            : {}),
          mappedCategoryIds: active360Cfg.mappedCategoryIds || {},
        },
        {
          type: "cta",
          visible: showCta,
          badge: ctaBadge,
          badgeIcon: ctaBadgeIcon,
          title: ctaTitle,
          description: ctaDescription,
          buttonText: ctaBtnText,
          buttonLink: ctaBtnLink,
          secondaryButtonText: ctaSecondaryText,
          secondaryButtonLink: ctaSecondaryLink,
        },
      ],
    };
  };

  const handleSavePageSettings = async () => {
    if (!onSavePage) return;
    setSavingPage(true);
    try {
      await onSavePage(buildSampleImagesPayload());
      setMappingDirty(false);
      showToast("Portfolio page content, stats, icons & SEO saved!");
    } catch (err: any) {
      showToast(err.message || "Failed to save portfolio page settings", "error");
    } finally {
      setSavingPage(false);
    }
  };

  const handleSave360Config = async (overrideConfig?: Portfolio360TabConfig) => {
    if (!onSavePage) return;
    setSavingPage(true);
    try {
      await onSavePage(buildSampleImagesPayload(overrideConfig));
      setMappingDirty(false);
      showToast("360° Portfolio Tab & category mapping saved!");
    } catch (err: any) {
      showToast(err.message || "Failed to save 360° tab mapping", "error");
    } finally {
      setSavingPage(false);
    }
  };

  const toggleCategory360Mapping = (tab: GalleryTab) => {
    const currentlyMapped = isCategoryMappedTo360(tab, tab360Config);
    setTab360Config((prev) => ({
      ...prev,
      mappedCategoryIds: {
        ...(prev.mappedCategoryIds || {}),
        [tab.id]: !currentlyMapped,
      },
    }));
    setMappingDirty(true);
  };

  const handleQuickAdd360ItemToCategory = async (tab: GalleryTab) => {
    const stamp = Date.now();
    const cloudDefault = DEFAULT_REAL_ESTATE_360_ITEMS[0];
    const newItem: GalleryItem = {
      id: `item-360-${stamp}`,
      title: `${tab.name} 360° Panorama`,
      beforeSrc: cloudDefault.beforeSrc,
      afterSrc: cloudDefault.afterSrc,
      beforeAlt: "Before 360° Panorama",
      afterAlt: "After 360° Panorama",
      viewMode: "360",
      panoramaBeforeSrc: cloudDefault.panoramaBeforeSrc,
      panoramaSrc: cloudDefault.panoramaSrc,
    };
    setAdding360CatId(tab.id);
    try {
      const updatedTab: GalleryTab = {
        ...tab,
        items: [...(tab.items || []), newItem],
      };
      await onSaveTab(updatedTab);
      if (!isCategoryMappedTo360(tab, tab360Config)) {
        const nextCfg: Portfolio360TabConfig = {
          ...tab360Config,
          mappedCategoryIds: {
            ...(tab360Config.mappedCategoryIds || {}),
            [tab.id]: true,
          },
        };
        setTab360Config(nextCfg);
        if (onSavePage) {
          await onSavePage(buildSampleImagesPayload(nextCfg));
        }
      }
      setPreview360Id(`${tab.id}::${newItem.id}`);
      showToast(`Added 360° scene to '${tab.name}'! Edit or upload your custom 360° photo below.`);
    } catch (err: any) {
      showToast(err.message || "Failed to add 360° item", "error");
    } finally {
      setAdding360CatId(null);
    }
  };

  const getEditable360SceneItem = (tab: GalleryTab, item: GalleryItem): GalleryItem => {
    const key = `${tab.id}::${item.id}`;
    return draft360Items[key] || item;
  };

  const patch360SceneDraft = (tab: GalleryTab, item: GalleryItem, patch: Partial<GalleryItem>) => {
    const key = `${tab.id}::${item.id}`;
    setDraft360Items((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || item),
        ...patch,
      },
    }));
  };

  const handleSaveDirect360Scene = async (tab: GalleryTab, originalItem: GalleryItem) => {
    const key = `${tab.id}::${originalItem.id}`;
    const edited = getEditable360SceneItem(tab, originalItem);
    const pano = (edited.panoramaSrc || edited.afterSrc || "").trim();
    if (!pano || pano.startsWith("/") || edited.panoramaBeforeSrc?.trim().startsWith("/")) {
      showToast("360° scenes require cloud HTTPS image URLs (upload via Cloudinary button).", "error");
      return;
    }
    setSaving360SceneKey(key);
    try {
      const updatedTab: GalleryTab = {
        ...tab,
        items: (tab.items || []).map((it) =>
          it.id === originalItem.id
            ? {
                ...edited,
                viewMode: "360",
                panoramaSrc: pano,
                afterSrc: pano,
                beforeSrc: edited.panoramaBeforeSrc?.trim() || edited.beforeSrc || "",
              }
            : it
        ),
      };
      await onSaveTab(updatedTab);
      setDraft360Items((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      showToast(`Saved 360° scene '${edited.title}'!`);
    } catch (err: any) {
      showToast(err.message || "Failed to save 360° scene", "error");
    } finally {
      setSaving360SceneKey(null);
    }
  };

  const handleDeleteDirect360Scene = async (tab: GalleryTab, item: GalleryItem) => {
    if (!confirm(`Remove 360° scene '${item.title}' from '${tab.name}'?`)) return;
    const key = `${tab.id}::${item.id}`;
    setSaving360SceneKey(key);
    try {
      const updatedTab: GalleryTab = {
        ...tab,
        items: (tab.items || []).filter((it) => it.id !== item.id),
      };
      await onSaveTab(updatedTab);
      setDraft360Items((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      showToast(`Removed 360° scene '${item.title}'.`);
    } catch (err: any) {
      showToast(err.message || "Failed to remove 360° scene", "error");
    } finally {
      setSaving360SceneKey(null);
    }
  };

  const handleImportDefaultRealEstate360 = async (tab: GalleryTab) => {
    setAdding360CatId(tab.id);
    try {
      const existingSrcs = new Set(
        (tab.items || [])
          .filter(is360GalleryItem)
          .map((i) => (i.panoramaSrc || i.afterSrc || "").trim().toLowerCase())
      );
      const toAdd = DEFAULT_REAL_ESTATE_360_ITEMS.filter(
        (def) => !existingSrcs.has((def.panoramaSrc || def.afterSrc || "").trim().toLowerCase())
      );
      const updatedTab: GalleryTab = {
        ...tab,
        items: [...(tab.items || []), ...toAdd],
      };
      await onSaveTab(updatedTab);
      showToast(`Imported ${toAdd.length} Real Estate 360° scenes into '${tab.name}'!`);
    } catch (err: any) {
      showToast(err.message || "Failed to import Real Estate 360° scenes", "error");
    } finally {
      setAdding360CatId(null);
    }
  };

  const mapped360Summary = useMemo(
    () => getMapped360Items(galleryTabs, tab360Config),
    [galleryTabs, tab360Config]
  );

  const activePreview360Scene = useMemo(() => {
    if (mapped360Summary.items.length === 0) return null;
    return (
      mapped360Summary.items.find((i) => i.id === preview360Id) ||
      mapped360Summary.items[0]
    );
  }, [mapped360Summary.items, preview360Id]);

  const handleSaveTabOrder = async () => {
    setSaving(true);
    try {
      const categoryEntries = orderedEntries.filter(
        (entry): entry is Extract<OrderedPortfolioTabEntry, { kind: "category" }> =>
          entry.kind === "category"
      );
      const payload = categoryEntries.map((entry, idx) => ({
        id: entry.tab.id,
        displayOrder: idx,
      }));
      if (onReorderTabs) {
        await onReorderTabs(payload);
      } else {
        for (let i = 0; i < categoryEntries.length; i++) {
          await onSaveTab({ ...categoryEntries[i].tab, displayOrder: i });
        }
      }

      const idx360 = orderedEntries.findIndex((e) => e.kind === "360");
      if (idx360 >= 0 && onSavePage) {
        const nextCfg: Portfolio360TabConfig = {
          ...tab360Config,
          tabOrder: idx360,
        };
        setTab360Config(nextCfg);
        await onSavePage(buildSampleImagesPayload(nextCfg));
      }

      showToast("Portfolio category tab order saved! (1st, 2nd, etc. updated live)");
    } catch (err: any) {
      showToast(err.message || "Failed to save category order", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!tabForm) return;
    if (isCreatingNew) {
      setIsCreatingNew(false);
      const fallback = galleryTabs[0];
      setSelectedTabId(fallback?.id || "");
      setTabForm(
        fallback
          ? {
              ...fallback,
              items: (fallback.items || []).map((item) => ({ ...item })),
            }
          : null
      );
      showToast("Draft category discarded");
      return;
    }
    if (!confirm(`Delete gallery category '${tabForm.name}' and all its comparison photos?`)) {
      return;
    }
    try {
      await onDeleteTab(tabForm.id);
      showToast("Gallery category removed");
      const remaining = galleryTabs.filter((t) => t.id !== tabForm.id);
      if (remaining.length > 0) {
        setSelectedTabId(remaining[0].id);
      } else {
        setSelectedTabId("");
        setTabForm(null);
      }
    } catch (err: any) {
      showToast(err.message || "Failed to delete tab", "error");
    }
  };

  const moveItemInTab = (idx: number, direction: -1 | 1) => {
    if (!tabForm) return;
    const target = idx + direction;
    if (target < 0 || target >= tabForm.items.length) return;
    const updated = [...tabForm.items];
    const [moved] = updated.splice(idx, 1);
    updated.splice(target, 0, moved);
    setTabForm({ ...tabForm, items: updated });
  };

  const moveEntryToIndex = (fromIdx: number, toIdx: number) => {
    if (
      fromIdx < 0 ||
      fromIdx >= orderedEntries.length ||
      toIdx < 0 ||
      toIdx >= orderedEntries.length ||
      fromIdx === toIdx
    ) {
      return;
    }
    const next = [...orderedEntries];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setOrderedEntries(next);
  };

  const moveCategoryInOrder = (idx: number, direction: -1 | 1) => {
    moveEntryToIndex(idx, idx + direction);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-600 text-white flex items-center justify-center text-xl shadow-md shrink-0 aspect-square">
            <i className="fa-solid fa-images"></i>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-gray-900 sm:whitespace-nowrap">
                Portfolio &amp; Sample Images Studio
              </h2>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-700 font-bold whitespace-nowrap shrink-0">
                Route: /sample-images
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5 truncate sm:whitespace-normal">
              Complete control over portfolio hero, summary stats, category tabs &amp; order, card labels, comparisons, CTA, and SEO.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          <Link
            href="/sample-images"
            target="_blank"
            className="px-4 py-2.5 rounded-xl border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center gap-2 transition-all shadow-sm whitespace-nowrap shrink-0"
          >
            <i className="fa-solid fa-arrow-up-right-from-square text-[#331638]"></i>
            <span>View Live Portfolio</span>
          </Link>
          {mode === "tabs" ? (
            <>
              <button
                type="button"
                onClick={() => setMode("tab_order")}
                className="px-4 py-2.5 rounded-xl bg-white text-[#331638] border border-[#E5D4E8] hover:bg-[#FAF5FB] text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all"
                title="Choose which category is 1st, 2nd, 3rd..."
              >
                <i className="fa-solid fa-arrow-up-down"></i> Reorder (1st, 2nd...)
              </button>
              <button
                type="button"
                onClick={handleAddNewTab}
                className="px-4 py-2.5 rounded-xl bg-[#FAF5FB] text-[#331638] border border-[#E5D4E8] hover:bg-[#EBD8F0] text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all"
              >
                <i className="fa-solid fa-plus"></i> Add Category
              </button>
              <button
                type="button"
                onClick={() => handleSave()}
                disabled={saving || !tabForm}
                className="px-5 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
                <span>{saving ? "Saving..." : "Save Gallery Tab"}</span>
              </button>
            </>
          ) : mode === "tab_order" ? (
            <button
              type="button"
              onClick={handleSaveTabOrder}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
              <span>{saving ? "Saving Order..." : "Save Category Order"}</span>
            </button>
          ) : mode === "tab_360" ? (
            <button
              type="button"
              onClick={() => handleSave360Config()}
              disabled={savingPage}
              className="px-5 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <i className={`fa-solid ${savingPage ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
              <span>{savingPage ? "Saving..." : "Save 360° Tab & Mapping"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSavePageSettings}
              disabled={savingPage}
              className="px-5 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <i className={`fa-solid ${savingPage ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
              <span>{savingPage ? "Saving..." : "Save All Page Settings"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setMode("tabs")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
            mode === "tabs"
              ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <i className="fa-solid fa-layer-group"></i>
          <span>1. Categories &amp; Comparisons ({galleryTabs.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMode("page_settings")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
            mode === "page_settings"
              ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <i className="fa-solid fa-sliders"></i>
          <span>2. Hero, Stats, Labels, CTA &amp; SEO</span>
        </button>
        <button
          type="button"
          onClick={() => setMode("tab_order")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
            mode === "tab_order"
              ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <i className={`fa-solid fa-arrow-up-down ${mode === "tab_order" ? "text-[#E9D5FF]" : "text-[#331638]"}`}></i>
          <span>3. Category Tab Order</span>
        </button>
        <button
          type="button"
          onClick={() => setMode("tab_360")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
            mode === "tab_360"
              ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <i className={`fa-solid fa-street-view ${mode === "tab_360" ? "text-[#E9D5FF]" : "text-[#331638]"}`}></i>
          <span>4. 360° Images &amp; Mapping</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
              mode === "tab_360" ? "bg-white/20 text-white" : "bg-[#F3E8F6] text-[#331638]"
            }`}
          >
            {mapped360Summary.mappedTabs.length}/{galleryTabs.length}
          </span>
        </button>
      </div>

      {mode === "tab_360" ? (
        <div className="space-y-6 text-xs">
          {/* 360° Tab Configuration Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <i className="fa-solid fa-street-view text-[#331638]"></i>
                  <span>Separate 360° Images Portfolio Tab</span>
                </h3>
                <p className="text-slate-500 mt-0.5">
                  Configure the dedicated 360° tab on <span className="font-mono">/sample-images</span> powered by the dual synchronized 360° viewer.
                </p>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setMode("tabs")}
                  className="px-3.5 py-2 rounded-xl bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 font-bold flex items-center gap-1.5"
                >
                  <i className="fa-solid fa-arrow-left" />
                  <span>All Categories</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTab360Config((prev) => ({
                      ...prev,
                      enabled: prev.enabled === false,
                    }))
                  }
                  className={`px-4 py-2 rounded-xl font-bold border flex items-center gap-2 transition-all ${
                    tab360Config.enabled !== false
                      ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                      : "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
                  }`}
                >
                  <i
                    className={`fa-solid ${
                      tab360Config.enabled !== false
                        ? "fa-toggle-on text-emerald-600 text-base"
                        : "fa-toggle-off text-amber-600 text-base"
                    }`}
                  />
                  <span>
                    {tab360Config.enabled !== false
                      ? "360° Tab Visible"
                      : "360° Tab Hidden"}
                  </span>
                </button>
                <Link
                  href="/sample-images?tab=360"
                  target="_blank"
                  className="px-3.5 py-2 rounded-xl bg-[#FAF5FB] text-[#331638] border border-[#E5D4E8] hover:bg-[#EBD8F0] font-bold flex items-center gap-1.5"
                >
                  <i className="fa-solid fa-arrow-up-right-from-square" />
                  <span>Open 360° Tab</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  360° Tab Pill Label
                </label>
                <input
                  type="text"
                  value={tab360Config.tabLabel}
                  onChange={(e) =>
                    setTab360Config((prev) => ({ ...prev, tabLabel: e.target.value }))
                  }
                  placeholder="360° Images"
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none focus:border-[#331638]"
                />
              </div>
              <IconPicker
                label="360° Tab Icon"
                value={tab360Config.tabIcon}
                onChange={(val) =>
                  setTab360Config((prev) => ({ ...prev, tabIcon: val }))
                }
                defaultIcon="fa-solid fa-street-view"
              />
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  360° Section Heading
                </label>
                <input
                  type="text"
                  value={tab360Config.heading || ""}
                  onChange={(e) =>
                    setTab360Config((prev) => ({ ...prev, heading: e.target.value }))
                  }
                  placeholder="360° Interactive Panorama & Virtual Staging"
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none focus:border-[#331638]"
                />
              </div>
              <div className="flex items-end">
                <label className="w-full inline-flex items-center gap-2.5 cursor-pointer font-bold text-slate-800 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="checkbox"
                    checked={tab360Config.autoRotate !== false}
                    onChange={(e) =>
                      setTab360Config((prev) => ({
                        ...prev,
                        autoRotate: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-[#331638]"
                  />
                  <span>Auto-Rotate 360° Viewer Gently</span>
                </label>
              </div>
              <div className="md:col-span-2">
                <label className="block font-bold text-slate-800 mb-1.5">
                  360° Section Subtitle
                </label>
                <textarea
                  rows={2}
                  value={tab360Config.subtitle || ""}
                  onChange={(e) =>
                    setTab360Config((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none focus:border-[#331638]"
                />
              </div>
            </div>
          </div>

          {/* Category Mapping Checklist */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <i className="fa-solid fa-diagram-project text-[#331638]"></i>
                  <span>Map Portfolio Categories to 360° Tab</span>
                </h3>
                <p className="text-slate-500 mt-0.5">
                  Choose which categories should appear inside the 360° Images tab and which ones should stay excluded.
                </p>
              </div>
              <span className="font-mono text-[11px] font-bold px-3 py-1 rounded-full bg-[#F3E8F6] text-[#331638]">
                {mapped360Summary.items.length} total 360° scenes active
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {galleryTabs.map((tab) => {
                const mapped = isCategoryMappedTo360(tab, tab360Config);
                const resolvedCount = get360ItemsForTab(tab).length;
                const explicit360Count = (tab.items || []).filter(is360GalleryItem).length;
                const isBusy = adding360CatId === tab.id;

                return (
                  <div
                    key={tab.id}
                    className={`p-4 rounded-2xl border transition-all space-y-3 ${
                      mapped
                        ? "bg-[#FAF5FB] border-[#331638]/40 shadow-xs"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            mapped
                              ? "bg-[#331638] text-white"
                              : "bg-white text-slate-500 border border-slate-200"
                          }`}
                        >
                          <i className={tabIcons[tab.id] || "fa-solid fa-images"} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-extrabold text-sm text-slate-900 truncate">
                            {tab.name}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2">
                            <span>{resolvedCount} 360° scene(s)</span>
                            <span className="text-slate-300">&bull;</span>
                            <span>{tab.items?.length || 0} total items</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleCategory360Mapping(tab)}
                        className={`px-3 py-1.5 rounded-xl font-bold border flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                          mapped
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                            : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
                        }`}
                      >
                        <i
                          className={`fa-solid ${
                            mapped
                              ? "fa-circle-check text-emerald-600"
                              : "fa-circle-xmark text-slate-400"
                          }`}
                        />
                        <span>{mapped ? "In 360° Tab" : "Excluded"}</span>
                      </button>
                    </div>

                    {mapped && (
                      <div className="pt-2 border-t border-[#E5DCE8]/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleQuickAdd360ItemToCategory(tab)}
                            disabled={isBusy}
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DFC7E5] hover:bg-[#331638] hover:text-white text-[#331638] font-bold text-[11px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                          >
                            <i className={`fa-solid ${isBusy ? "fa-spinner fa-spin" : "fa-plus"}`} />
                            <span>Add 360° Image</span>
                          </button>

                          {isRealEstateTab(tab) && explicit360Count < 2 && (
                            <button
                              type="button"
                              onClick={() => handleImportDefaultRealEstate360(tab)}
                              disabled={isBusy}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                            >
                              <i className="fa-solid fa-download" />
                              <span>Save Default 360° Scenes to DB</span>
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setIsCreatingNew(false);
                            setSelectedTabId(tab.id);
                            setTabForm({
                              ...tab,
                              items: (tab.items || []).map((item) => ({ ...item })),
                            });
                            setMode("tabs");
                          }}
                          className="text-[11px] font-bold text-[#331638] hover:underline inline-flex items-center gap-1"
                        >
                          <span>Edit Items</span>
                          <i className="fa-solid fa-arrow-right text-[9px]" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
              <span className="text-slate-500">
                Save to publish the 360° tab visibility, labels, and category mapping to the live Portfolio page.
              </span>
              <button
                type="button"
                onClick={() => handleSave360Config()}
                disabled={savingPage}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#331638] to-[#5B2866] hover:from-[#4A2052] hover:to-[#6B3278] text-white font-bold flex items-center gap-2 shadow-md shadow-[#331638]/20 disabled:opacity-50"
              >
                <i className={`fa-solid ${savingPage ? "fa-spinner fa-spin" : "fa-floppy-disk"}`} />
                <span>{savingPage ? "Saving..." : "Save 360° Tab & Mapping"}</span>
              </button>
            </div>
          </div>

          {/* Direct 360° Scenes Editor (Edit Title, Before/After 360° Cloud Images, or Delete) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <i className="fa-solid fa-pen-to-square text-[#331638]" />
                  <span>Configured 360° Panorama Scenes ({mapped360Summary.items.length})</span>
                </h3>
                <p className="text-slate-500 mt-0.5">
                  Directly edit scene titles, upload Before/After 360° Cloudinary images, preview, or delete any 360° scene shown in the 360° Images category.
                </p>
              </div>
              {galleryTabs[0] && (
                <button
                  type="button"
                  onClick={() => {
                    const targetTab =
                      mapped360Summary.mappedTabs[0] ||
                      galleryTabs.find(isRealEstateTab) ||
                      galleryTabs[0];
                    if (targetTab) handleQuickAdd360ItemToCategory(targetTab);
                  }}
                  disabled={Boolean(adding360CatId)}
                  className="px-4 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white font-bold flex items-center gap-2 shadow-sm disabled:opacity-50 self-start sm:self-auto"
                >
                  <i className={`fa-solid ${adding360CatId ? "fa-spinner fa-spin" : "fa-plus"}`} />
                  <span>Add 360° Scene</span>
                </button>
              )}
            </div>

            {mapped360Summary.mappedTabs.length === 0 || mapped360Summary.items.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center text-slate-500">
                No 360° scenes found in mapped categories yet. Toggle a category ON above and click &ldquo;Add 360° Image&rdquo;.
              </div>
            ) : (
              <div className="space-y-4">
                {mapped360Summary.mappedTabs.flatMap((mTab) =>
                  (mTab.items || [])
                    .filter(is360GalleryItem)
                    .map((origItem) => {
                      const sceneKey = `${mTab.id}::${origItem.id}`;
                      const draft = getEditable360SceneItem(mTab, origItem);
                      const isDirty = Boolean(draft360Items[sceneKey]);
                      const isSavingThis = saving360SceneKey === sceneKey;
                      const afterPreview = (draft.panoramaSrc || draft.afterSrc || "").trim();
                      const beforePreview = (draft.panoramaBeforeSrc || draft.beforeSrc || "").trim();

                      return (
                        <div
                          key={sceneKey}
                          className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                            <div className="flex items-center gap-2 flex-wrap min-w-0 flex-1">
                              <span className="px-2.5 py-1 rounded-full bg-[#F3E8F6] text-[#331638] border border-[#DFC7E5] text-[10px] font-bold shrink-0">
                                {mTab.name}
                              </span>
                              <input
                                type="text"
                                value={draft.title || ""}
                                onChange={(e) =>
                                  patch360SceneDraft(mTab, origItem, { title: e.target.value })
                                }
                                placeholder="360° Scene Title"
                                className="flex-1 min-w-[200px] px-3 py-1.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none focus:border-[#331638]"
                              />
                            </div>
                            <div className="flex items-center gap-2 shrink-0 flex-wrap">
                              <button
                                type="button"
                                onClick={() => setPreview360Id(sceneKey)}
                                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#331638] text-slate-700 hover:text-[#331638] font-bold"
                                title="Load in Live 360° Preview below"
                              >
                                <i className="fa-solid fa-eye mr-1" />
                                Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveDirect360Scene(mTab, origItem)}
                                disabled={isSavingThis}
                                className={`px-3.5 py-1.5 rounded-lg font-bold text-white flex items-center gap-1.5 shadow-xs disabled:opacity-50 ${
                                  isDirty
                                    ? "bg-[#331638] hover:bg-[#4A2052]"
                                    : "bg-slate-700 hover:bg-slate-800"
                                }`}
                              >
                                <i className={`fa-solid ${isSavingThis ? "fa-spinner fa-spin" : "fa-floppy-disk"}`} />
                                <span>{isSavingThis ? "Saving..." : isDirty ? "Save Changes" : "Save"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDirect360Scene(mTab, origItem)}
                                disabled={isSavingThis}
                                className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 font-bold"
                                title="Remove 360° Scene"
                              >
                                <i className="fa-solid fa-trash-can" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-3.5 bg-white rounded-xl border border-[#E5D4E8] space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-extrabold text-[#331638]">
                                  <i className="fa-solid fa-street-view mr-1.5" />
                                  After / Main 360° Cloud Image
                                </span>
                                <ImageUploadButton
                                  folder="panorama360"
                                  label="Upload 360°"
                                  currentValue={afterPreview}
                                  onUploadSuccess={(url) =>
                                    patch360SceneDraft(mTab, origItem, {
                                      panoramaSrc: url,
                                      afterSrc: url,
                                    })
                                  }
                                  onUploadError={(err) => showToast(err, "error")}
                                />
                              </div>
                              {afterPreview && (
                                <div className="w-full aspect-[2/1] rounded-lg overflow-hidden bg-slate-900 border border-slate-200">
                                  <img
                                    src={afterPreview}
                                    alt={draft.title || "360° Panorama"}
                                    crossOrigin="anonymous"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              )}
                              <input
                                type="text"
                                value={afterPreview}
                                onChange={(e) =>
                                  patch360SceneDraft(mTab, origItem, {
                                    panoramaSrc: e.target.value,
                                    afterSrc: e.target.value,
                                  })
                                }
                                placeholder="https://res.cloudinary.com/..."
                                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-[11px] text-slate-800 outline-none focus:border-[#331638]"
                              />
                            </div>

                            <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-extrabold text-slate-800">
                                  <i className="fa-solid fa-camera-rotate mr-1.5 text-slate-500" />
                                  Optional Before 360° Cloud Image
                                </span>
                                <ImageUploadButton
                                  folder="panorama360"
                                  label="Upload Before"
                                  currentValue={beforePreview}
                                  onUploadSuccess={(url) =>
                                    patch360SceneDraft(mTab, origItem, {
                                      panoramaBeforeSrc: url,
                                      beforeSrc: url,
                                    })
                                  }
                                  onUploadError={(err) => showToast(err, "error")}
                                />
                              </div>
                              {beforePreview ? (
                                <div className="w-full aspect-[2/1] rounded-lg overflow-hidden bg-slate-900 border border-slate-200">
                                  <img
                                    src={beforePreview}
                                    alt="Before 360°"
                                    crossOrigin="anonymous"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="w-full aspect-[2/1] rounded-lg bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-slate-400">
                                  No Before 360° image (optional)
                                </div>
                              )}
                              <input
                                type="text"
                                value={beforePreview}
                                onChange={(e) =>
                                  patch360SceneDraft(mTab, origItem, {
                                    panoramaBeforeSrc: e.target.value,
                                    beforeSrc: e.target.value,
                                  })
                                }
                                placeholder="https://res.cloudinary.com/... (optional)"
                                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-[11px] text-slate-800 outline-none focus:border-[#331638]"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            )}
          </div>

          {/* Live Dual 360° Viewer Preview */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <i className="fa-solid fa-eye text-[#331638]" />
                  <span>Live 360° Portfolio Component Preview</span>
                </h3>
                <p className="text-slate-500 mt-0.5">
                  Previews the exact latest Dual Synchronized 360° Viewer with your mapped category images.
                </p>
              </div>
              {mapped360Summary.items.length > 0 && (
                <select
                  value={activePreview360Scene?.id || ""}
                  onChange={(e) => setPreview360Id(e.target.value)}
                  className="px-3.5 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none max-w-xs"
                >
                  {mapped360Summary.items.map((scene) => (
                    <option key={scene.id} value={scene.id}>
                      {scene.categoryName}: {scene.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {activePreview360Scene ? (
              <Panorama360Viewer
                key={activePreview360Scene.id}
                src={activePreview360Scene.panoramaSrc}
                beforeSrc={activePreview360Scene.panoramaBeforeSrc}
                title={activePreview360Scene.title}
                heightClass="h-[300px] sm:h-[380px]"
                autoRotate={tab360Config.autoRotate !== false}
              />
            ) : (
              <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-slate-500 font-semibold">
                Map at least one category with 360° images above to preview the live viewer.
              </div>
            )}
          </div>
        </div>
      ) : mode === "tab_order" ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <i className="fa-solid fa-arrow-up-down text-[#331638]"></i>
                <span>Portfolio Category Tabs Display Order (1st, 2nd, 3rd...)</span>
              </h3>
              <p className="text-slate-500 mt-1">
                Drag rows, pick an exact position (1st, 2nd, 3rd...), or click arrows to control which category tab appears first on the Portfolio page.
              </p>
            </div>
            <span className="font-mono text-[11px] font-bold px-3 py-1 rounded-full bg-[#F3E8F6] text-[#331638] shrink-0 self-start sm:self-auto">
              {orderedEntries.length} tabs in bar
            </span>
          </div>
          <div className="space-y-2.5">
            {orderedEntries.map((entry, idx) => {
              const is360Entry = entry.kind === "360";
              const title = is360Entry ? tab360Config.tabLabel : entry.tab.name;
              const icon = is360Entry
                ? tab360Config.tabIcon || "fa-solid fa-street-view"
                : tabIcons[entry.tab.id] || "fa-solid fa-images";
              const countText = is360Entry
                ? `${mapped360Summary.items.length} 360° scenes`
                : `${entry.tab.items?.length || 0} comparisons`;

              return (
                <div
                  key={entry.id}
                  draggable
                  onDragStart={() => setDraggedOrderIdx(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                  }}
                  onDrop={() => {
                    if (draggedOrderIdx !== null && draggedOrderIdx !== idx) {
                      moveEntryToIndex(draggedOrderIdx, idx);
                    }
                    setDraggedOrderIdx(null);
                  }}
                  onDragEnd={() => setDraggedOrderIdx(null)}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all cursor-grab active:cursor-grabbing ${
                    draggedOrderIdx === idx
                      ? "opacity-50 bg-[#FAF5FB] border-[#331638]"
                      : is360Entry
                        ? "bg-[#FAF5FB] border-[#DFC7E5]"
                        : "bg-slate-50 border-slate-200 hover:border-[#331638]/40"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <i
                      className="fa-solid fa-grip-vertical text-slate-400 shrink-0"
                      title="Drag to reorder"
                    />
                    <span
                      className={`px-2.5 h-7 rounded-lg font-black flex items-center justify-center shrink-0 text-[11px] ${
                        idx === 0
                          ? "bg-[#331638] text-white"
                          : "bg-white text-[#331638] border border-slate-300"
                      }`}
                    >
                      {formatOrdinal(idx + 1)}
                    </span>
                    <i className={`${icon} text-[#331638] shrink-0`}></i>
                    <span className="font-extrabold text-sm text-slate-900 truncate">
                      {title}
                    </span>
                    {idx === 0 && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                        Default 1st
                      </span>
                    )}
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-500 shrink-0">
                      {countText}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto flex-wrap">
                    <select
                      aria-label={`Set position for ${title}`}
                      value={idx}
                      onChange={(e) => moveEntryToIndex(idx, Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-800 font-bold text-[11px] outline-none focus:border-[#331638]"
                      title="Jump to exact position"
                    >
                      {orderedEntries.map((_, posIdx) => (
                        <option key={posIdx} value={posIdx}>
                          {formatOrdinal(posIdx + 1)}
                        </option>
                      ))}
                    </select>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => moveEntryToIndex(idx, 0)}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DFC7E5] hover:bg-[#331638] hover:text-white text-[#331638] font-bold text-[11px] transition-colors"
                        title="Move to 1st position"
                      >
                        Make 1st
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => moveCategoryInOrder(idx, -1)}
                      disabled={idx === 0}
                      className="w-8 h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-35"
                      title="Move Up"
                    >
                      <i className="fa-solid fa-arrow-up"></i>
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCategoryInOrder(idx, 1)}
                      disabled={idx === orderedEntries.length - 1}
                      className="w-8 h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-35"
                      title="Move Down"
                    >
                      <i className="fa-solid fa-arrow-down"></i>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
            <span className="text-slate-500">
              Click Save Category Order to publish the new tab sequence to <span className="font-mono">/sample-images</span>.
            </span>
            <button
              type="button"
              onClick={handleSaveTabOrder}
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#331638] to-[#5B2866] hover:from-[#4A2052] hover:to-[#6B3278] text-white font-bold flex items-center gap-2 shadow-md shadow-[#331638]/20 disabled:opacity-50"
            >
              <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
              <span>{saving ? "Saving Order..." : "Save Category Order"}</span>
            </button>
          </div>
        </div>
      ) : mode === "page_settings" ? (
        <div className="space-y-6 text-xs">
          {/* Hero Banner & Breadcrumb Config */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <i className="fa-solid fa-heading text-[#331638]"></i>
              <span>Portfolio Hero Banner, Icon &amp; Breadcrumb</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Hero Badge Label</label>
                <input
                  type="text"
                  value={heroBadge}
                  onChange={(e) => setHeroBadge(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none focus:border-[#331638]"
                />
              </div>
              <IconPicker
                label="Hero Badge Icon"
                value={heroIcon}
                onChange={setHeroIcon}
                defaultIcon="fa-solid fa-images"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Main Headline (H1)</label>
              <input
                type="text"
                value={heroTitle}
                onChange={(e) => setHeroTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold text-sm border border-slate-300 rounded-xl outline-none focus:border-[#331638]"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Hero Subtitle</label>
              <textarea
                rows={2}
                value={heroSubtitle}
                onChange={(e) => setHeroSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none focus:border-[#331638]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Breadcrumb Home Label</label>
                <input
                  type="text"
                  value={breadcrumbHomeLabel}
                  onChange={(e) => setBreadcrumbHomeLabel(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none focus:border-[#331638]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Breadcrumb Current Page Label</label>
                <input
                  type="text"
                  value={breadcrumbCurrentLabel}
                  onChange={(e) => setBreadcrumbCurrentLabel(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none focus:border-[#331638]"
                />
              </div>
            </div>
          </div>

          {/* Summary Strip (3 Metrics Cards) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <i className="fa-solid fa-chart-simple text-emerald-600"></i>
                <span>Hero Summary Stats Strip (3 Metric Boxes)</span>
              </h3>
              <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={showSummaryStats}
                  onChange={(e) => setShowSummaryStats(e.target.checked)}
                  className="rounded border-slate-300 text-[#331638]"
                />
                <span>Show Summary Strip</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <span className="font-bold text-slate-800 block">Metric #1 (Specialties)</span>
                <input
                  type="text"
                  value={stat1Value}
                  onChange={(e) => setStat1Value(e.target.value)}
                  placeholder={`Auto (${galleryTabs.length || 9}) â€” leave blank for auto`}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-black text-slate-900 outline-none"
                />
                <input
                  type="text"
                  value={stat1Label}
                  onChange={(e) => setStat1Label(e.target.value)}
                  placeholder="Specialties"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-700 outline-none"
                />
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <span className="font-bold text-slate-800 block">Metric #2 (Comparisons)</span>
                <input
                  type="text"
                  value={stat2Value}
                  onChange={(e) => setStat2Value(e.target.value)}
                  placeholder="Auto total â€” leave blank for auto"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-black text-slate-900 outline-none"
                />
                <input
                  type="text"
                  value={stat2Label}
                  onChange={(e) => setStat2Label(e.target.value)}
                  placeholder="Comparisons"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-700 outline-none"
                />
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <span className="font-bold text-slate-800 block">Metric #3 (Turnaround)</span>
                <input
                  type="text"
                  value={stat3Value}
                  onChange={(e) => setStat3Value(e.target.value)}
                  placeholder="12â€“24h"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-black text-slate-900 outline-none"
                />
                <input
                  type="text"
                  value={stat3Label}
                  onChange={(e) => setStat3Label(e.target.value)}
                  placeholder="Turnaround"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-700 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Gallery Bar & Card Labels */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <i className="fa-solid fa-tags text-[#331638]"></i>
              <span>Category Header Bar &amp; Card Labels</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block font-bold text-slate-800 mb-1.5">
                  Default Category Header Instruction Text
                </label>
                <input
                  type="text"
                  value={defaultCategorySubtitle}
                  onChange={(e) => setDefaultCategorySubtitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none focus:border-[#331638]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Category Bar CTA Button Text
                </label>
                <input
                  type="text"
                  value={categoryCtaText}
                  onChange={(e) => setCategoryCtaText(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Category Bar CTA Link
                </label>
                <input
                  type="text"
                  value={categoryCtaLink}
                  onChange={(e) => setCategoryCtaLink(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-mono border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Card Top-Right Helper Text
                </label>
                <input
                  type="text"
                  value={cardCompareLabel}
                  onChange={(e) => setCardCompareLabel(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1.5">Before Image Badge</label>
                  <input
                    type="text"
                    value={beforeBadgeLabel}
                    onChange={(e) => setBeforeBadgeLabel(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1.5">After Image Badge</label>
                  <input
                    type="text"
                    value={afterBadgeLabel}
                    onChange={(e) => setAfterBadgeLabel(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Default Card Action Text
                </label>
                <input
                  type="text"
                  value={defaultCardCtaText}
                  onChange={(e) => setDefaultCardCtaText(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Default Card Action Link
                </label>
                <input
                  type="text"
                  value={defaultCardCtaLink}
                  onChange={(e) => setDefaultCardCtaLink(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-mono border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-bold text-slate-800 mb-1.5">
                  Empty Category State Message
                </label>
                <input
                  type="text"
                  value={emptyStateMessage}
                  onChange={(e) => setEmptyStateMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none"
                />
              </div>
            </div>
          </div>

          {/* Category Tab Icons & Per-Category Subtitles */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <i className="fa-solid fa-icons text-[#331638]"></i>
              <span>Category Tab Icons &amp; Custom Descriptions ({galleryTabs.length})</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {galleryTabs.map((tab) => (
                <div key={tab.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{tab.name}</span>
                    <span className="text-[10px] font-mono text-slate-500">{tab.id}</span>
                  </div>
                  <IconPicker
                    label="Category Icon"
                    value={tabIcons[tab.id] || ""}
                    onChange={(val) =>
                      setTabIcons((prev) => ({ ...prev, [tab.id]: val }))
                    }
                    placeholder="fa-solid fa-images"
                  />
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Custom Category Subtitle (optional)
                    </label>
                    <input
                      type="text"
                      value={tabDescriptions[tab.id] || ""}
                      onChange={(e) =>
                        setTabDescriptions((prev) => ({
                          ...prev,
                          [tab.id]: e.target.value,
                        }))
                      }
                      placeholder="Leave blank to use default category instruction"
                      className="w-full px-3 py-2 bg-white text-slate-800 border border-slate-300 rounded-xl outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <i className="fa-solid fa-bullhorn text-emerald-600"></i>
                <span>Bottom Call-to-Action Card</span>
              </h3>
              <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={showCta}
                  onChange={(e) => setShowCta(e.target.checked)}
                  className="rounded border-slate-300 text-[#331638]"
                />
                <span>Show Bottom CTA Section</span>
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">CTA Badge Text</label>
                <input
                  type="text"
                  value={ctaBadge}
                  onChange={(e) => setCtaBadge(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <IconPicker
                label="CTA Badge Icon"
                value={ctaBadgeIcon}
                onChange={setCtaBadgeIcon}
                defaultIcon="fa-solid fa-wand-magic-sparkles"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">CTA Headline</label>
              <input
                type="text"
                value={ctaTitle}
                onChange={(e) => setCtaTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">CTA Description</label>
              <textarea
                rows={2}
                value={ctaDescription}
                onChange={(e) => setCtaDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Primary Button</label>
                <input
                  type="text"
                  value={ctaBtnText}
                  onChange={(e) => setCtaBtnText(e.target.value)}
                  className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1">Primary Link</label>
                <input
                  type="text"
                  value={ctaBtnLink}
                  onChange={(e) => setCtaBtnLink(e.target.value)}
                  className="w-full px-3 py-2 bg-white text-slate-900 font-mono border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1">Secondary Button</label>
                <input
                  type="text"
                  value={ctaSecondaryText}
                  onChange={(e) => setCtaSecondaryText(e.target.value)}
                  className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1">Secondary Link</label>
                <input
                  type="text"
                  value={ctaSecondaryLink}
                  onChange={(e) => setCtaSecondaryLink(e.target.value)}
                  className="w-full px-3 py-2 bg-white text-slate-900 font-mono border border-slate-300 rounded-xl outline-none"
                />
              </div>
            </div>
          </div>

          {/* SEO & Metadata */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <i className="fa-solid fa-magnifying-glass text-[#331638]"></i>
              <span>SEO Title &amp; Meta Description</span>
            </h3>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">SEO Page Title</label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">SEO Meta Description</label>
              <textarea
                rows={2}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none"
              />
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleSavePageSettings}
                disabled={savingPage}
                className="px-6 py-3 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-md disabled:opacity-50"
              >
                <i className={`fa-solid ${savingPage ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
                <span>{savingPage ? "Saving..." : "Save All Page Settings"}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Tabs Selector (Includes 360° Category Pill in exact live order) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {orderedEntries.map((entry, tIdx) => {
              if (entry.kind === "360") {
                return (
                  <button
                    key={PORTFOLIO_360_TAB_ID}
                    type="button"
                    onClick={() => setMode("tab_360")}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all bg-[#FAF5FB] text-[#331638] hover:bg-[#F3E8F6] border border-[#DFC7E5] shadow-sm"
                    title="Edit 360° Images category, scenes, and category mapping"
                  >
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#EBD8F0] text-[#331638]">
                      #{tIdx + 1}
                    </span>
                    <i className={`${tab360Config.tabIcon || "fa-solid fa-street-view"} text-[#331638]`}></i>
                    <span>{tab360Config.tabLabel}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-white text-[#331638] border border-[#DFC7E5]">
                      {mapped360Summary.items.length}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#331638] text-white">
                      Edit 360°
                    </span>
                  </button>
                );
              }

              const tab = entry.tab;
              const isSelected = !isCreatingNew && tab.id === (tabForm?.id || selectedTabId);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setIsCreatingNew(false);
                    setSelectedTabId(tab.id);
                    setTabForm({
                      ...tab,
                      items: (tab.items || []).map((item) => ({ ...item })),
                    });
                  }}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                    isSelected
                      ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
                      : "bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-200 shadow-sm"
                  }`}
                >
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>
                    #{tIdx + 1}
                  </span>
                  <i className={`${tabIcons[tab.id] || "fa-solid fa-folder-open"} ${isSelected ? "text-[#E9D5FF]" : "text-slate-400"}`}></i>
                  <span>{tab.name}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>
                    {tab.items?.length || 0}
                  </span>
                </button>
              );
            })}
            {isCreatingNew && tabForm && (
              <button
                type="button"
                className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 bg-[#331638] text-white shadow-md shadow-[#331638]/20 ring-2 ring-amber-400/70"
              >
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-[#160819]">
                  NEW
                </span>
                <i className={`${tabIcons[tabForm.id] || "fa-solid fa-folder-plus"} text-[#E9D5FF]`}></i>
                <span>{tabForm.name || "New Gallery Category"}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-white/20 text-white">
                  {tabForm.items?.length || 0}
                </span>
              </button>
            )}
          </div>

          {/* Active Tab Form */}
          {tabForm ? (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              {isCreatingNew && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-extrabold text-amber-900 flex items-center gap-2">
                      <i className="fa-solid fa-circle-info text-amber-600" />
                      <span>New Category Draft (Not Published Yet)</span>
                    </div>
                    <p className="text-amber-800">
                      Set the Category Name, Tab Icon, and upload at least 1 Before &amp; After comparison (or 360° panorama), then click <strong>Save &amp; Publish Category</strong> to make it live on <span className="font-mono">/sample-images</span>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 font-bold shrink-0 self-start sm:self-auto"
                  >
                    Discard Draft
                  </button>
                </div>
              )}

              <div className="border-b border-slate-100 pb-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="flex-1 max-w-md">
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      <i className="fa-solid fa-tag text-[#331638] mr-1.5"></i>
                      Category Tab Display Name
                    </label>
                    <input
                      type="text"
                      value={tabForm.name}
                      onChange={(e) => setTabForm({ ...tabForm, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold text-sm border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                      placeholder="Category Name"
                    />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => toggleCategory360Mapping(tabForm)}
                      className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all shadow-xs ${
                        isCategoryMappedTo360(tabForm, tab360Config)
                          ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                          : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
                      }`}
                      title="Map whether this category should appear in the 360° Portfolio tab"
                    >
                      <i
                        className={`fa-solid ${
                          isCategoryMappedTo360(tabForm, tab360Config)
                            ? "fa-street-view text-emerald-600"
                            : "fa-street-view text-slate-400"
                        }`}
                      />
                      <span>
                        {isCategoryMappedTo360(tabForm, tab360Config)
                          ? "Mapped to 360° Tab"
                          : "Not in 360° Tab"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const newItem: GalleryItem = {
                          id: `item-${Date.now()}`,
                          title: "New Comparison Pair",
                          beforeSrc: "",
                          beforeAlt: "Before",
                          afterSrc: "",
                          afterAlt: "After",
                        };
                        setTabForm({
                          ...tabForm,
                          items: [...(tabForm.items || []), newItem],
                        });
                      }}
                      className="px-4 py-2.5 rounded-xl bg-[#FAF5FB] text-[#331638] border border-[#E5D4E8] hover:bg-[#EBD8F0] text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs"
                    >
                      <i className="fa-solid fa-plus"></i> Add Comparison Pair
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const newItem: GalleryItem = {
                          id: `item-360-${Date.now()}`,
                          title: `${tabForm.name || "Category"} 360° Panorama`,
                          beforeSrc: "",
                          afterSrc: "",
                          beforeAlt: "Before 360°",
                          afterAlt: "After 360°",
                          viewMode: "360",
                          panoramaSrc: "",
                          panoramaBeforeSrc: "",
                        };
                        setTabForm({
                          ...tabForm,
                          items: [...(tabForm.items || []), newItem],
                        });
                      }}
                      className="px-4 py-2.5 rounded-xl bg-[#F3E8F6] text-[#331638] border border-[#DFC7E5] hover:bg-[#E5D4E8] text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs"
                    >
                      <i className="fa-solid fa-street-view"></i> Add 360° Panorama
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="px-3.5 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 rounded-xl transition-all"
                    >
                      <i className="fa-solid fa-trash-can mr-1"></i> {isCreatingNew ? "Discard" : "Delete Tab"}
                    </button>
                  </div>
                </div>

                {/* Inline Icon & Subtitle Controls so new/edited categories need zero separate tab hunting */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2">
                  <IconPicker
                    label="Category Tab Icon"
                    value={tabIcons[tabForm.id] || ""}
                    onChange={(val) => {
                      setTabIcons((prev) => ({ ...prev, [tabForm.id]: val }));
                      setCategoryMetaDirty(true);
                    }}
                    placeholder="fa-solid fa-images"
                  />
                  <div>
                    <label className="block font-bold text-slate-800 mb-1.5">
                      Custom Category Subtitle (optional)
                    </label>
                    <input
                      type="text"
                      value={tabDescriptions[tabForm.id] || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTabDescriptions((prev) => ({ ...prev, [tabForm.id]: val }));
                        setCategoryMetaDirty(true);
                      }}
                      placeholder="Leave blank to use default category instruction"
                      className="w-full px-3.5 py-2.5 bg-white text-slate-800 font-medium border border-slate-300 rounded-xl outline-none focus:border-[#331638]"
                    />
                  </div>
                </div>
              </div>

              {/* Items Grid */}
              <div className="space-y-6">
                {tabForm.items?.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-5 sm:p-6 border border-slate-200 rounded-2xl bg-slate-50/70 hover:border-[#331638]/40 hover:bg-slate-50 transition-all space-y-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 flex-wrap gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-pink-500 text-white flex items-center justify-center text-xs font-bold shadow-xs shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => {
                            const updated = [...tabForm.items];
                            updated[idx].title = e.target.value;
                            setTabForm({ ...tabForm, items: updated });
                          }}
                          className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 w-64 sm:w-72 focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                          placeholder="Comparison Title"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <select
                          value={item.viewMode || "comparison"}
                          onChange={(e) => {
                            const updated = [...tabForm.items];
                            updated[idx] = {
                              ...updated[idx],
                              viewMode: e.target.value as "comparison" | "360",
                            };
                            setTabForm({ ...tabForm, items: updated });
                          }}
                          className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-[11px] font-bold text-[#331638] outline-none"
                          title="Display Mode"
                        >
                          <option value="comparison">Before / After Slider</option>
                          <option value="360">360° Panorama Viewer</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => moveItemInTab(idx, -1)}
                          disabled={idx === 0}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-35"
                          title="Move Up"
                        >
                          <i className="fa-solid fa-arrow-up text-[10px]"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItemInTab(idx, 1)}
                          disabled={idx === tabForm.items.length - 1}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-35"
                          title="Move Down"
                        >
                          <i className="fa-solid fa-arrow-down text-[10px]"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setTabForm({
                              ...tabForm,
                              items: tabForm.items.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1 ml-1 transition-colors"
                        >
                          <i className="fa-solid fa-trash-can"></i> Remove
                        </button>
                      </div>
                    </div>

                    {item.viewMode === "360" ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                        {/* Main 360 Panorama Image */}
                        <div className="p-4 bg-white border border-[#E5D4E8] rounded-2xl space-y-3 shadow-sm">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-[#331638] flex items-center gap-2">
                              <i className="fa-solid fa-street-view"></i> 360° Panorama Image
                            </span>
                            <ImageUploadButton
                              folder="panorama360"
                              label="Upload 360°"
                              currentValue={item.panoramaSrc || item.afterSrc}
                              onUploadSuccess={(url) => {
                                setTabForm((prev) => {
                                  if (!prev) return prev;
                                  const updated = [...prev.items];
                                  const tIdx = updated.findIndex((it, itIdx) =>
                                    item.id ? it.id === item.id : itIdx === idx
                                  );
                                  if (tIdx >= 0) {
                                    updated[tIdx] = {
                                      ...updated[tIdx],
                                      panoramaSrc: url,
                                      afterSrc: updated[tIdx].afterSrc || url,
                                    };
                                  }
                                  return { ...prev, items: updated };
                                });
                              }}
                              onUploadError={(err) => showToast(err, "error")}
                            />
                          </div>
                          <div className="w-full aspect-[2/1] bg-slate-900 border border-slate-300 rounded-xl overflow-hidden flex items-center justify-center shadow-inner">
                            {(item.panoramaSrc || item.afterSrc) ? (
                              <img
                                src={item.panoramaSrc || item.afterSrc}
                                alt={item.title || "360 Panorama"}
                                crossOrigin="anonymous"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-slate-400 font-medium">No 360° Image</span>
                            )}
                          </div>
                          <input
                            type="text"
                            value={item.panoramaSrc || ""}
                            onChange={(e) => {
                              const updated = [...tabForm.items];
                              updated[idx] = { ...updated[idx], panoramaSrc: e.target.value };
                              setTabForm({ ...tabForm, items: updated });
                            }}
                            className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                            placeholder="https://res.cloudinary.com/..."
                          />
                        </div>

                        {/* Optional Before 360 Image */}
                        <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-slate-800 flex items-center gap-2">
                              <i className="fa-solid fa-camera-rotate text-slate-500"></i> Optional Before 360° Image
                            </span>
                            <ImageUploadButton
                              folder="panorama360"
                              label="Upload Before 360°"
                              currentValue={item.panoramaBeforeSrc}
                              onUploadSuccess={(url) => {
                                setTabForm((prev) => {
                                  if (!prev) return prev;
                                  const updated = [...prev.items];
                                  const tIdx = updated.findIndex((it, itIdx) =>
                                    item.id ? it.id === item.id : itIdx === idx
                                  );
                                  if (tIdx >= 0) {
                                    updated[tIdx] = {
                                      ...updated[tIdx],
                                      panoramaBeforeSrc: url,
                                    };
                                  }
                                  return { ...prev, items: updated };
                                });
                              }}
                              onUploadError={(err) => showToast(err, "error")}
                            />
                          </div>
                          <div className="w-full aspect-[2/1] bg-slate-900 border border-slate-300 rounded-xl overflow-hidden flex items-center justify-center shadow-inner">
                            {item.panoramaBeforeSrc ? (
                              <img
                                src={item.panoramaBeforeSrc}
                                alt="Before 360 Panorama"
                                crossOrigin="anonymous"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-slate-400 font-medium">Optional Before 360° Image</span>
                            )}
                          </div>
                          <input
                            type="text"
                            value={item.panoramaBeforeSrc || ""}
                            onChange={(e) => {
                              const updated = [...tabForm.items];
                              updated[idx] = { ...updated[idx], panoramaBeforeSrc: e.target.value };
                              setTabForm({ ...tabForm, items: updated });
                            }}
                            className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                            placeholder="Optional Before 360° URL"
                          />
                        </div>
                      </div>
                    ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                      {/* Before */}
                      <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-800 flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> Before Editing
                          </span>
                          <ImageUploadButton
                            folder="gallery"
                            label="Upload"
                            currentValue={item.beforeSrc}
                            onUploadSuccess={(url) => {
                              const updated = [...tabForm.items];
                              updated[idx].beforeSrc = url;
                              setTabForm({ ...tabForm, items: updated });
                            }}
                          />
                        </div>
                        <div className="w-full aspect-video min-h-[140px] max-h-52 bg-slate-900 border border-slate-300 rounded-xl overflow-hidden flex items-center justify-center p-2 shadow-inner">
                          {item.beforeSrc ? (
                            <img src={item.beforeSrc} alt={item.beforeAlt || "Before"} className="max-h-full max-w-full object-contain" />
                          ) : (
                            <span className="text-slate-400 font-medium">No Image</span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={item.beforeSrc}
                          onChange={(e) => {
                            const updated = [...tabForm.items];
                            updated[idx].beforeSrc = e.target.value;
                            setTabForm({ ...tabForm, items: updated });
                          }}
                          className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                          placeholder="Before Image URL"
                        />
                        <input
                          type="text"
                          value={item.beforeAlt || ""}
                          onChange={(e) => {
                            const updated = [...tabForm.items];
                            updated[idx].beforeAlt = e.target.value;
                            setTabForm({ ...tabForm, items: updated });
                          }}
                          className="w-full px-3 py-2 bg-slate-50 text-slate-800 font-medium border border-slate-200 rounded-xl outline-none"
                          placeholder="Before Image Alt Text"
                        />
                      </div>

                      {/* After */}
                      <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-800 flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> After Editing
                          </span>
                          <ImageUploadButton
                            folder="gallery"
                            label="Upload"
                            currentValue={item.afterSrc}
                            onUploadSuccess={(url) => {
                              const updated = [...tabForm.items];
                              updated[idx].afterSrc = url;
                              setTabForm({ ...tabForm, items: updated });
                            }}
                          />
                        </div>
                        <div className="w-full aspect-video min-h-[140px] max-h-52 bg-slate-900 border border-slate-300 rounded-xl overflow-hidden flex items-center justify-center p-2 shadow-inner">
                          {item.afterSrc ? (
                            <img src={item.afterSrc} alt={item.afterAlt || "After"} className="max-h-full max-w-full object-contain" />
                          ) : (
                            <span className="text-slate-400 font-medium">No Image</span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={item.afterSrc}
                          onChange={(e) => {
                            const updated = [...tabForm.items];
                            updated[idx].afterSrc = e.target.value;
                            setTabForm({ ...tabForm, items: updated });
                          }}
                          className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                          placeholder="After Image URL"
                        />
                        <input
                          type="text"
                          value={item.afterAlt || ""}
                          onChange={(e) => {
                            const updated = [...tabForm.items];
                            updated[idx].afterAlt = e.target.value;
                            setTabForm({ ...tabForm, items: updated });
                          }}
                          className="w-full px-3 py-2 bg-slate-50 text-slate-800 font-medium border border-slate-200 rounded-xl outline-none"
                          placeholder="After Image Alt Text"
                        />
                      </div>
                    </div>
                    )}

                    {/* Optional per-card CTA override */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Card CTA Button Text (optional)
                        </label>
                        <input
                          type="text"
                          value={item.ctaText || ""}
                          onChange={(e) => {
                            const updated = [...tabForm.items];
                            updated[idx].ctaText = e.target.value;
                            setTabForm({ ...tabForm, items: updated });
                          }}
                          placeholder={`Default: "${defaultCardCtaText}"`}
                          className="w-full px-3 py-2 bg-white text-slate-900 font-medium border border-slate-200 rounded-xl outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Card CTA Link (optional)
                        </label>
                        <input
                          type="text"
                          value={item.ctaLink || ""}
                          onChange={(e) => {
                            const updated = [...tabForm.items];
                            updated[idx].ctaLink = e.target.value;
                            setTabForm({ ...tabForm, items: updated });
                          }}
                          placeholder={`Default: "${defaultCardCtaLink}"`}
                          className="w-full px-3 py-2 bg-white text-slate-900 font-mono border border-slate-200 rounded-xl outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom Save Bar */}
              <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <i className="fa-solid fa-circle-info text-[#331638]"></i>
                  <span>Save updates to publish this gallery category live.</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSave()}
                  disabled={saving}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#331638] to-[#5B2866] hover:from-[#4A2052] hover:to-[#6B3278] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-[#331638]/20 transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
                  <span>{saving ? "Saving Changes..." : `Save ${tabForm.name}`}</span>
                </button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
};
