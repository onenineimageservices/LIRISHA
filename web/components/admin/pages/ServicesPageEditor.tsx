"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContent, ServiceCategory, SubServiceItem } from "@/types/content";
import { ImageUploadButton } from "@/components/admin/ImageUploadButton";
import { IconPicker } from "@/components/admin/IconPicker";
import { Panorama360Viewer } from "@/components/smartphoto/Panorama360Viewer";
import {
  DEFAULT_SERVICE_DETAIL_CONFIG,
  extractServiceDetailConfigs,
  type ServiceDetailConfig,
  type ServiceDetailConfigsSectionData,
} from "@/lib/serviceDetailConfig";

interface ServicesPageEditorProps {
  services: ServiceCategory[];
  servicesPage?: PageContent;
  homePage?: PageContent;
  onSaveService: (service: ServiceCategory) => Promise<void>;
  onDeleteService: (id: string) => Promise<void>;
  onReorderServices?: (items: { id: string; displayOrder: number }[]) => Promise<void>;
  onSavePage?: (updatedPage: PageContent) => Promise<void>;
  showToast: (message: string, type?: "success" | "error") => void;
}

export const ServicesPageEditor: React.FC<ServicesPageEditorProps> = ({
  services,
  servicesPage,
  homePage,
  onSaveService,
  onDeleteService,
  onReorderServices,
  onSavePage,
  showToast,
}) => {
  const [editorMode, setEditorMode] = useState<"service_pages" | "hub_page" | "display_order">("service_pages");
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    services[0]?.id || ""
  );
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [orderedServices, setOrderedServices] = useState<ServiceCategory[]>(services);
  const [expandedOrderServiceId, setExpandedOrderServiceId] = useState<string | null>(null);
  const [dirtySubOrderIds, setDirtySubOrderIds] = useState<Record<string, boolean>>({});
  const [syncHomeOrder, setSyncHomeOrder] = useState(true);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [detailConfigs, setDetailConfigs] = useState<ServiceDetailConfigsSectionData>(() =>
    extractServiceDetailConfigs(servicesPage)
  );
  const [showDetailOverrides, setShowDetailOverrides] = useState<boolean>(true);
  const [expandedSubAdvanced, setExpandedSubAdvanced] = useState<Record<string, boolean>>({});

  const toSlug = (val: string) =>
    val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  // --- HUB PAGE (/services) STATES ---
  const [hubTitle, setHubTitle] = useState(
    servicesPage?.title || "Professional Image Editing Services | One Nine"
  );
  const [hubMetaDesc, setHubMetaDesc] = useState(
    servicesPage?.metaDescription ||
      "Explore full-spectrum image editing solutions delivered by Adobe-certified specialists."
  );
  const [hubBadge, setHubBadge] = useState(
    servicesPage?.hero?.badge || "Professional Image Editing"
  );
  const [hubIcon, setHubIcon] = useState(
    servicesPage?.hero?.icon || "fa-solid fa-wand-magic-sparkles"
  );
  const [hubHeadline, setHubHeadline] = useState(
    servicesPage?.hero?.title || "Image Editing Services"
  );
  const [hubTagline, setHubTagline] = useState(
    servicesPage?.hero?.tagline ||
      "Enterprise-grade photo editing, retouching, clipping, and restoration solutions delivered by Adobe-certified specialists with human-in-the-loop precision."
  );
  const [hubBannerImg, setHubBannerImg] = useState(
    servicesPage?.hero?.image || "/images/banner-bg.webp"
  );

  const hubStatsSec = servicesPage?.sections?.find((s: any) => s.type === "stats");
  const [hubStats, setHubStats] = useState<any[]>(
    hubStatsSec?.items?.length
      ? hubStatsSec.items
      : [
          { value: "7+", label: "Years Experience", icon: "" },
          { value: "5M+", label: "Images Edited", icon: "" },
          { value: "12–24h", label: "Average Turnaround", icon: "" },
          { value: "99.5%", label: "First-Pass QA Accuracy", icon: "" },
        ]
  );

  const hubWorkflowSec = servicesPage?.sections?.find((s: any) => s.type === "workflow");
  const [workflowBadge, setWorkflowBadge] = useState(hubWorkflowSec?.badge || "Simple & Transparent");
  const [workflowHeading, setWorkflowHeading] = useState(hubWorkflowSec?.heading || "How We Work with Our Clients");
  const [workflowSub, setWorkflowSub] = useState(
    hubWorkflowSec?.subheading ||
      "From free trial pilots to ongoing dedicated team setups, our workflow is designed for frictionless communication and reliable delivery."
  );
  const [workflowSteps, setWorkflowSteps] = useState<any[]>(
    hubWorkflowSec?.items?.length
      ? hubWorkflowSec.items
      : [
          { num: "01", title: "1. Send Files & Brief", desc: "Upload your raw images and guidelines via our secure FTP, Dropbox, Drive, or API with your desired specifications." },
          { num: "02", title: "2. Free Trial / Pilot", desc: "We edit a sample batch to calibrate against your lighting, color palette, and styling preferences for approval." },
          { num: "03", title: "3. Scaled Production", desc: "Our Adobe specialists process your bulk orders in structured shifts, supported by automated workflow routing." },
          { num: "04", title: "4. QA & Fast Delivery", desc: "Senior QA controllers review all deliverables before dispatching web-ready and print-ready files within 12-24 hours." },
        ]
  );

  const hubAdvSec = servicesPage?.sections?.find((s: any) => s.type === "advantages");
  const [advHeading, setAdvHeading] = useState(hubAdvSec?.heading || "The One Nine Advantage");
  const [advSub, setAdvSub] = useState(
    hubAdvSec?.subheading ||
      "Enterprise standards engineered to protect your intellectual property, guarantee SLA adherence, and deliver exceptional aesthetic value."
  );
  const [advPillars, setAdvPillars] = useState<any[]>(
    hubAdvSec?.items?.length
      ? hubAdvSec.items
      : [
          { num: "01", title: "Data Security & NDA Protection", link: "/security", icon: "fa-solid fa-shield-halved" },
          { num: "02", title: "2-Tier Quality Control", link: "/quality", icon: "fa-solid fa-circle-check" },
          { num: "03", title: "Transparent Volume Pricing", link: "/pricing", icon: "fa-solid fa-tags" },
          { num: "04", title: "24/7 Global Time-Zone Coverage", link: "/benefits", icon: "fa-solid fa-bolt" },
        ]
  );

  const hubFaqSec = servicesPage?.sections?.find((s: any) => s.type === "faqs");
  const [hubFaqHeading, setHubFaqHeading] = useState(hubFaqSec?.heading || "Frequently Asked Questions");
  const [hubFaqSub, setHubFaqSub] = useState(
    hubFaqSec?.subheading || "Everything you need to know about partnering with our photo editing studio."
  );
  const [hubFaqs, setHubFaqs] = useState<any[]>(
    hubFaqSec?.items?.length
      ? hubFaqSec.items
      : [
          { q: "What is your typical turnaround time for bulk image editing projects?", a: "Our standard turnaround time is 12 to 24 hours for most real estate, clipping path, and portrait batches." },
          { q: "Do you offer a free sample or trial before committing to a contract?", a: "Yes! We provide a 100% free pilot/trial test for up to 5 images with zero obligations." },
          { q: "How do we securely upload and transfer large RAW or PSD files?", a: "We support high-speed secure FTP / SFTP transfers, Dropbox, Google Drive, OneDrive, and WeTransfer protected by 256-bit SSL." },
        ]
  );

  const hubCtaSec = servicesPage?.sections?.find((s: any) => s.type === "cta");
  const [hubCtaBadge, setHubCtaBadge] = useState(hubCtaSec?.badge || "Partner With One Nine");
  const [hubCtaHeading, setHubCtaHeading] = useState(hubCtaSec?.heading || "Ready to Accelerate Your Image Editing Workflow?");
  const [hubCtaText, setHubCtaText] = useState(
    hubCtaSec?.text || "Send us your sample images today for a free test edit and custom volume price quote within 12-24 hours."
  );
  const [hubCtaBtnText, setHubCtaBtnText] = useState(hubCtaSec?.buttonText || "Get a Free Quote & Trial");
  const [hubCtaBtnLink, setHubCtaBtnLink] = useState(hubCtaSec?.buttonLink || "/contact-us");
  const [hubCtaBtnIcon, setHubCtaBtnIcon] = useState(hubCtaSec?.icon || "fa-solid fa-arrow-right");
  const [hubCtaSecText, setHubCtaSecText] = useState(hubCtaSec?.secondaryText || "View Sample Gallery");
  const [hubCtaSecLink, setHubCtaSecLink] = useState(hubCtaSec?.secondaryLink || "/sample-images");

  React.useEffect(() => {
    if (servicesPage) {
      if (servicesPage.title) setHubTitle(servicesPage.title);
      if (servicesPage.metaDescription) setHubMetaDesc(servicesPage.metaDescription);
      if (servicesPage.hero?.badge) setHubBadge(servicesPage.hero.badge);
      if (servicesPage.hero?.icon) setHubIcon(servicesPage.hero.icon);
      if (servicesPage.hero?.title) setHubHeadline(servicesPage.hero.title);
      if (servicesPage.hero?.tagline) setHubTagline(servicesPage.hero.tagline);
      if (servicesPage.hero?.image) setHubBannerImg(servicesPage.hero.image);
      const st = servicesPage.sections?.find((s: any) => s.type === "stats");
      if (st?.items?.length) setHubStats(st.items);
      const wf = servicesPage.sections?.find((s: any) => s.type === "workflow");
      if (wf) {
        if (wf.badge) setWorkflowBadge(wf.badge);
        if (wf.heading) setWorkflowHeading(wf.heading);
        if (wf.subheading) setWorkflowSub(wf.subheading);
        if (wf.items?.length) setWorkflowSteps(wf.items);
      }
      const adv = servicesPage.sections?.find((s: any) => s.type === "advantages");
      if (adv) {
        if (adv.heading) setAdvHeading(adv.heading);
        if (adv.subheading) setAdvSub(adv.subheading);
        if (adv.items?.length) setAdvPillars(adv.items);
      }
      const fq = servicesPage.sections?.find((s: any) => s.type === "faqs");
      if (fq) {
        if (fq.heading) setHubFaqHeading(fq.heading);
        if (fq.subheading) setHubFaqSub(fq.subheading);
        if (fq.items?.length) setHubFaqs(fq.items);
      }
      const ct = servicesPage.sections?.find((s: any) => s.type === "cta");
      if (ct) {
        if (ct.badge) setHubCtaBadge(ct.badge);
        if (ct.heading) setHubCtaHeading(ct.heading);
        if (ct.text) setHubCtaText(ct.text);
        if (ct.buttonText) setHubCtaBtnText(ct.buttonText);
        if (ct.buttonLink) setHubCtaBtnLink(ct.buttonLink);
        if (ct.icon) setHubCtaBtnIcon(ct.icon);
        if (ct.secondaryText) setHubCtaSecText(ct.secondaryText);
        if (ct.secondaryLink) setHubCtaSecLink(ct.secondaryLink);
      }
      setDetailConfigs(extractServiceDetailConfigs(servicesPage));
    }
  }, [servicesPage]);

  const buildHubPagePayload = (overrideDetailConfigs?: ServiceDetailConfigsSectionData): PageContent => {
    const activeDetailConfigs = overrideDetailConfigs || detailConfigs;
    return {
      slug: "services",
      title: hubTitle,
      metaDescription: hubMetaDesc,
      hero: {
        badge: hubBadge,
        icon: hubIcon,
        title: hubHeadline,
        tagline: hubTagline,
        image: hubBannerImg,
      },
      sections: [
        { type: "stats", items: hubStats },
        { type: "workflow", badge: workflowBadge, heading: workflowHeading, subheading: workflowSub, items: workflowSteps },
        { type: "advantages", heading: advHeading, subheading: advSub, items: advPillars },
        { type: "faqs", heading: hubFaqHeading, subheading: hubFaqSub, items: hubFaqs },
        {
          type: "cta",
          badge: hubCtaBadge,
          heading: hubCtaHeading,
          text: hubCtaText,
          buttonText: hubCtaBtnText,
          buttonLink: hubCtaBtnLink,
          icon: hubCtaBtnIcon,
          secondaryText: hubCtaSecText,
          secondaryLink: hubCtaSecLink,
        },
        {
          type: "service_detail_configs",
          defaults: activeDetailConfigs.defaults,
          byService: activeDetailConfigs.byService,
        },
      ],
    };
  };

  const handleSaveHubPage = async () => {
    if (!onSavePage) return;
    setSaving(true);
    try {
      await onSavePage(buildHubPagePayload());
      showToast("/services Hub Page & icons saved to PostgreSQL!");
    } catch (err: any) {
      showToast(err.message || "Failed to save /services Hub Page", "error");
    } finally {
      setSaving(false);
    }
  };

  const activeService =
    services.find((s) => s.id === selectedServiceId) || services[0];

  const [serviceForm, setServiceForm] = useState<ServiceCategory | null>(
    activeService ? { ...activeService } : null
  );

  // Sync form when activeService changes
  React.useEffect(() => {
    if (activeService && !isCreatingNew) {
      setServiceForm({ ...activeService });
      setSlugTouched(true);
    }
  }, [selectedServiceId, services, isCreatingNew]);

  React.useEffect(() => {
    setOrderedServices(services);
    setDirtySubOrderIds({});
  }, [services]);

  const moveServiceInOrder = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderedServices.length) return;
    const next = [...orderedServices];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setOrderedServices(next);
  };

  const moveSubServiceInOrder = (serviceId: string, subIndex: number, direction: -1 | 1) => {
    setOrderedServices((prev) =>
      prev.map((srv) => {
        if (srv.id !== serviceId) return srv;
        const subs = [...(srv.subServices || [])];
        const target = subIndex + direction;
        if (target < 0 || target >= subs.length) return srv;
        const [moved] = subs.splice(subIndex, 1);
        subs.splice(target, 0, moved);
        return { ...srv, subServices: subs };
      })
    );
    setDirtySubOrderIds((prev) => ({ ...prev, [serviceId]: true }));
  };

  const handleSaveOrder = async () => {
    setSaving(true);
    try {
      // 1. Save any services whose sub-services were reordered
      const dirtyIds = Object.keys(dirtySubOrderIds).filter((id) => dirtySubOrderIds[id]);
      for (const srvId of dirtyIds) {
        const srv = orderedServices.find((s) => s.id === srvId);
        if (srv) {
          const orderIdx = orderedServices.findIndex((s) => s.id === srvId);
          await onSaveService({ ...srv, displayOrder: orderIdx });
        }
      }

      // 2. Save global services order
      const payload = orderedServices.map((s, idx) => ({
        id: s.id,
        displayOrder: idx,
      }));
      if (onReorderServices) {
        await onReorderServices(payload);
      } else {
        for (let i = 0; i < orderedServices.length; i++) {
          await onSaveService({ ...orderedServices[i], displayOrder: i });
        }
      }

      // 3. Optionally sync Homepage Services Showcase cards order to match
      if (syncHomeOrder && homePage && onSavePage) {
        const showcaseIdx = homePage.sections?.findIndex(
          (s: any) => s.type === "services_showcase"
        );
        if (showcaseIdx !== undefined && showcaseIdx >= 0 && homePage.sections) {
          const showcaseSec = homePage.sections[showcaseIdx];
          const existingCards: any[] = Array.isArray(showcaseSec.items)
            ? showcaseSec.items
            : [];
          if (existingCards.length > 0) {
            const rankMap = new Map<string, number>();
            orderedServices.forEach((s, idx) => {
              rankMap.set(s.id, idx);
              rankMap.set(s.slug, idx);
              rankMap.set(`/${s.slug}`, idx);
            });
            const sortedCards = [...existingCards].sort((a, b) => {
              const cleanLinkA = (a.link || "").replace(/^\//, "").replace(/\/$/, "");
              const cleanLinkB = (b.link || "").replace(/^\//, "").replace(/\/$/, "");
              const rankA = rankMap.get(String(a.id)) ?? rankMap.get(cleanLinkA) ?? 9999;
              const rankB = rankMap.get(String(b.id)) ?? rankMap.get(cleanLinkB) ?? 9999;
              return rankA - rankB;
            });
            const updatedSections = [...homePage.sections];
            updatedSections[showcaseIdx] = { ...showcaseSec, items: sortedCards };
            await onSavePage({ ...homePage, sections: updatedSections });
          }
        }
      }

      setDirtySubOrderIds({});
      showToast("Services & sub-menu display order saved!");
    } catch (err: any) {
      showToast(err.message || "Failed to save services order", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateNewService = () => {
    const stamp = Date.now();
    const newId = `service-${stamp}`;
    const newService: ServiceCategory = {
      id: newId,
      slug: `new-service-${stamp}`,
      name: "New Service Page",
      tagline: "High-precision image post-production",
      shortDesc: "Short marketing summary...",
      fullDesc: "Detailed breakdown of the editing capabilities...",
      iconClass: "fa-solid fa-wand-magic-sparkles",
      heroImage: "/images/banner-bg.webp",
      beforeSrc: "/images/services/before.webp",
      afterSrc: "/images/services/after.webp",
      beforeAlt: "Before Editing",
      afterAlt: "After Editing",
      turnaroundTime: "12-24 Hours",
      deliverables: ["High-Res JPEG", "Layered PSD"],
      keyBenefits: ["100% Quality Output", "Dedicated Senior Artists"],
      subServices: [],
      displayOrder: services.length,
      isActive: true,
      enable360: false,
      panorama360Src: "",
      panorama360BeforeSrc: "",
      panorama360Placement: "tab",
    };
    setEditorMode("service_pages");
    setIsCreatingNew(true);
    setSlugTouched(false);
    setServiceForm(newService);
    setSelectedServiceId(newId);
  };

  const handleToggleServiceVisibility = async (targetService: ServiceCategory) => {
    const currentlyActive = targetService.isActive !== false;
    const nextActive = !currentlyActive;
    setSaving(true);
    try {
      const updated = { ...targetService, isActive: nextActive };
      await onSaveService(updated);
      if (serviceForm?.id === targetService.id) {
        setServiceForm(updated);
      }
      showToast(
        nextActive
          ? `'${targetService.name}' is now visible in the Services dropdown & website.`
          : `'${targetService.name}' is now hidden from the Services dropdown & website.`
      );
    } catch (err: any) {
      showToast(err.message || "Failed to update visibility", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!serviceForm) return;
    const cleanSlug = toSlug(serviceForm.slug || serviceForm.name) || serviceForm.id;
    const payload: ServiceCategory = {
      ...serviceForm,
      slug: cleanSlug,
      isActive: serviceForm.isActive !== false,
    };
    setSaving(true);
    try {
      await onSaveService(payload);
      if (onSavePage) {
        await onSavePage(buildHubPagePayload());
      }
      setIsCreatingNew(false);
      setSelectedServiceId(payload.id);
      setServiceForm(payload);
      showToast(`Service '${payload.name}' & all small labels saved successfully!`);
    } catch (err: any) {
      showToast(err.message || "Failed to save service", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!serviceForm) return;
    if (!confirm(`Are you sure you want to permanently delete service '${serviceForm.name}'?`)) {
      return;
    }
    try {
      await onDeleteService(serviceForm.id);
      showToast("Service deleted");
      const remaining = services.filter((s) => s.id !== serviceForm.id);
      if (remaining.length > 0) {
        setSelectedServiceId(remaining[0].id);
      }
    } catch (err: any) {
      showToast(err.message || "Failed to delete service", "error");
    }
  };

  const filteredServices = services.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#331638] to-[#5B2866] text-white flex items-center justify-center text-xl shadow-md shrink-0 aspect-square">
            <i className="fa-solid fa-layer-group"></i>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-gray-900 sm:whitespace-nowrap">Services Pages Studio</h2>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-[#F3E8F6] text-[#331638] font-bold whitespace-nowrap shrink-0">
                {services.length} Dedicated Service Pages
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5 truncate sm:whitespace-normal">
              Select and edit any individual service page with hero graphics, before/after comparisons, and sub-services.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          {editorMode === "display_order" ? (
            <>
              <Link
                href="/services"
                target="_blank"
                className="px-4 py-2.5 rounded-xl border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center gap-2 transition-all shadow-sm whitespace-nowrap shrink-0"
              >
                <i className="fa-solid fa-arrow-up-right-from-square text-[#331638]"></i>
                <span>View /services</span>
              </Link>
              <button
                type="button"
                onClick={handleSaveOrder}
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
                <span>{saving ? "Saving Order..." : "Save Menu & Page Order"}</span>
              </button>
            </>
          ) : editorMode === "hub_page" ? (
            <>
              <Link
                href="/services"
                target="_blank"
                className="px-4 py-2.5 rounded-xl border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center gap-2 transition-all shadow-sm whitespace-nowrap shrink-0"
              >
                <i className="fa-solid fa-arrow-up-right-from-square text-[#331638]"></i>
                <span>View /services</span>
              </Link>
              <button
                type="button"
                onClick={handleSaveHubPage}
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
                <span>{saving ? "Saving..." : "Save /services Page"}</span>
              </button>
            </>
          ) : (
            <>
              {serviceForm && (
                <Link
                  href={`/${serviceForm.slug}`}
                  target="_blank"
                  className="px-4 py-2.5 rounded-xl border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center gap-2 transition-all shadow-sm whitespace-nowrap shrink-0"
                >
                  <i className="fa-solid fa-arrow-up-right-from-square text-[#331638]"></i>
                  <span>View /{serviceForm.slug}</span>
                </Link>
              )}
              <button
                type="button"
                onClick={handleCreateNewService}
                className="px-4 py-2.5 rounded-xl bg-[#FAF5FB] text-[#331638] border border-[#E5D4E8] hover:bg-[#EBD8F0] text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap shrink-0"
              >
                <i className="fa-solid fa-plus"></i>
                <span>Add Service Page</span>
              </button>
              <button
                type="button"
                onClick={() => handleSave()}
                disabled={saving || !serviceForm}
                className="px-5 py-2.5 rounded-xl bg-[#331638] hover:bg-[#4A2052] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
                <span>{saving ? "Saving..." : "Save Service"}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mode Switcher: Individual Service Pages vs /services Hub Page */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setEditorMode("service_pages")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
            editorMode === "service_pages"
              ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
              : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <i className={`fa-solid fa-layer-group ${editorMode === "service_pages" ? "text-[#E9D5FF]" : "text-[#331638]"}`}></i>
          <span>1. Individual Service Pages ({services.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setEditorMode("hub_page")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
            editorMode === "hub_page"
              ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
              : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <i className={`fa-solid fa-table-cells-large ${editorMode === "hub_page" ? "text-[#E9D5FF]" : "text-[#331638]"}`}></i>
          <span>2. /services Hub Banner, Workflow, Advantage Icons &amp; FAQs</span>
        </button>
        <button
          type="button"
          onClick={() => setEditorMode("display_order")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
            editorMode === "display_order"
              ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
              : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <i className={`fa-solid fa-arrow-up-down ${editorMode === "display_order" ? "text-[#E9D5FF]" : "text-[#331638]"}`}></i>
          <span>3. Menu, Sub-Menu &amp; Page Order</span>
        </button>
      </div>

      {editorMode === "display_order" ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6 text-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <i className="fa-solid fa-arrow-up-down text-[#331638]"></i>
                <span>Control Service Order in Navbar Menu, Sub-Menu &amp; Inside Pages</span>
              </h3>
              <p className="text-slate-500 mt-1">
                Arrange the order of main services (header dropdown, mobile menu, /services hub) and expand any service to reorder its sub-menu &amp; sub-service cards.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer select-none shrink-0">
              <input
                type="checkbox"
                checked={syncHomeOrder}
                onChange={(e) => setSyncHomeOrder(e.target.checked)}
                className="rounded border-slate-300 text-[#331638] focus:ring-[#331638]"
              />
              <span className="font-bold text-slate-700">Also sync Homepage Showcase card order</span>
            </label>
          </div>

          <div className="space-y-3">
            {orderedServices.map((srv, idx) => {
              const isExpanded = expandedOrderServiceId === srv.id;
              const subs = srv.subServices || [];
              return (
                <div
                  key={srv.id}
                  className="border border-slate-200 rounded-2xl bg-slate-50/70 overflow-hidden transition-all"
                >
                  <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-[#331638] text-white font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="w-9 h-9 rounded-xl bg-[#FAF5FB] text-[#331638] border border-[#E5D4E8] flex items-center justify-center shrink-0">
                        <i className={srv.iconClass || "fa-solid fa-wand-magic-sparkles"}></i>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-sm text-slate-900 truncate">
                            {srv.name}
                          </span>
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            /{srv.slug}
                          </span>
                          {dirtySubOrderIds[srv.id] && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                              Sub-menu modified
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {subs.length} sub-service{subs.length === 1 ? "" : "s"} in sub-menu &amp; service page
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleToggleServiceVisibility(srv)}
                        disabled={saving}
                        className={`px-3 py-2 rounded-xl border font-bold flex items-center gap-1.5 transition-all ${
                          srv.isActive === false
                            ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                        }`}
                        title={
                          srv.isActive === false
                            ? "Hidden from dropdown — click to show"
                            : "Visible in dropdown — click to hide"
                        }
                      >
                        <i className={`fa-solid ${srv.isActive === false ? "fa-eye-slash" : "fa-eye"}`}></i>
                        <span>{srv.isActive === false ? "Hidden" : "Visible"}</span>
                      </button>
                      {subs.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedOrderServiceId(isExpanded ? null : srv.id)
                          }
                          className={`px-3 py-2 rounded-xl border font-bold flex items-center gap-1.5 transition-all ${
                            isExpanded
                              ? "bg-[#331638] text-white border-[#331638]"
                              : "bg-[#FAF5FB] text-[#331638] border-[#E5D4E8] hover:bg-[#EBD8F0]"
                          }`}
                        >
                          <i className="fa-solid fa-sitemap"></i>
                          <span>Sub-Menu Order ({subs.length})</span>
                          <i
                            className={`fa-solid fa-chevron-down text-[10px] transition-transform ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          ></i>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => moveServiceInOrder(idx, -1)}
                        disabled={idx === 0}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-35 transition-all"
                        title="Move Service Up"
                      >
                        <i className="fa-solid fa-arrow-up"></i>
                      </button>
                      <button
                        type="button"
                        onClick={() => moveServiceInOrder(idx, 1)}
                        disabled={idx === orderedServices.length - 1}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-35 transition-all"
                        title="Move Service Down"
                      >
                        <i className="fa-solid fa-arrow-down"></i>
                      </button>
                    </div>
                  </div>

                  {isExpanded && subs.length > 0 && (
                    <div className="p-4 border-t border-slate-200 bg-slate-50/90 space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Sub-Menu &amp; Inside Page Order for {srv.name}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {subs.map((sub, sIdx) => (
                          <div
                            key={sub.id || sIdx}
                            className="flex items-center justify-between gap-2 p-2.5 bg-white border border-slate-200 rounded-xl shadow-2xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-[#FAF5FB] text-[#331638] font-black flex items-center justify-center text-[11px] shrink-0">
                                {sIdx + 1}
                              </span>
                              <i
                                className={`${
                                  sub.iconClass || "fa-solid fa-wand-magic-sparkles"
                                } text-slate-400 text-xs shrink-0`}
                              ></i>
                              <span className="font-bold text-slate-800 truncate">
                                {sub.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => moveSubServiceInOrder(srv.id, sIdx, -1)}
                                disabled={sIdx === 0}
                                className="w-7 h-7 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-35"
                                title="Move Earlier"
                              >
                                <i className="fa-solid fa-arrow-up text-[10px]"></i>
                              </button>
                              <button
                                type="button"
                                onClick={() => moveSubServiceInOrder(srv.id, sIdx, 1)}
                                disabled={sIdx === subs.length - 1}
                                className="w-7 h-7 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-35"
                                title="Move Later"
                              >
                                <i className="fa-solid fa-arrow-down text-[10px]"></i>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
            <span className="text-slate-500">
              Updates apply immediately to the Navbar Services menu, Sub-menu, /services hub, and individual service pages.
            </span>
            <button
              type="button"
              onClick={handleSaveOrder}
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#331638] to-[#5B2866] hover:from-[#4A2052] hover:to-[#6B3278] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#331638]/20 disabled:opacity-50"
            >
              <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
              <span>{saving ? "Saving Order..." : "Save Menu & Page Order"}</span>
            </button>
          </div>
        </div>
      ) : editorMode === "hub_page" ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-8 text-xs">
          {/* Hub Hero */}
          <div className="space-y-4">
            <h3 className="text-base font-black text-slate-900 border-b border-slate-100 pb-2">
              /services Hero Banner &amp; Icon
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Hero Badge</label>
                <input
                  type="text"
                  value={hubBadge}
                  onChange={(e) => setHubBadge(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                />
              </div>
              <IconPicker
                label="Hero Badge Icon"
                value={hubIcon}
                onChange={setHubIcon}
                defaultIcon="fa-solid fa-wand-magic-sparkles"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Hero Title</label>
                <input
                  type="text"
                  value={hubHeadline}
                  onChange={(e) => setHubHeadline(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1">SEO Page Title</label>
                <input
                  type="text"
                  value={hubTitle}
                  onChange={(e) => setHubTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-semibold text-slate-900 outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1">Hero Tagline</label>
              <textarea
                rows={2}
                value={hubTagline}
                onChange={(e) => setHubTagline(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-800 outline-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-800">Banner Background URL</label>
                <ImageUploadButton
                  folder="services"
                  label="Upload Banner"
                  currentValue={hubBannerImg}
                  onUploadSuccess={(url) => setHubBannerImg(url)}
                />
              </div>
              <input
                type="text"
                value={hubBannerImg}
                onChange={(e) => setHubBannerImg(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-mono text-slate-800 outline-none"
              />
            </div>
          </div>

          {/* Stats Bar */}
          <div className="border-t border-slate-100 pt-6 space-y-4">
            <h3 className="text-base font-black text-slate-900">Stats Bar (4 Metrics)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {hubStats.map((st, idx) => (
                <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                  <span className="font-bold text-slate-800">Stat #{idx + 1}</span>
                  <input
                    type="text"
                    value={st.value}
                    onChange={(e) => {
                      const next = [...hubStats];
                      next[idx] = { ...next[idx], value: e.target.value };
                      setHubStats(next);
                    }}
                    placeholder="Value (e.g. 7+)"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-black text-slate-900 outline-none"
                  />
                  <input
                    type="text"
                    value={st.label}
                    onChange={(e) => {
                      const next = [...hubStats];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setHubStats(next);
                    }}
                    placeholder="Label"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-700 outline-none"
                  />
                  <IconPicker
                    label="Optional Stat Icon"
                    value={st.icon || ""}
                    onChange={(val) => {
                      const next = [...hubStats];
                      next[idx] = { ...next[idx], icon: val };
                      setHubStats(next);
                    }}
                    placeholder="Optional e.g. fa-solid fa-star"
                    defaultIcon=""
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 4-Step Workflow */}
          <div className="border-t border-slate-100 pt-6 space-y-4">
            <h3 className="text-base font-black text-slate-900">4-Step Workflow Process</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={workflowBadge}
                onChange={(e) => setWorkflowBadge(e.target.value)}
                placeholder="Eyebrow badge"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
              />
              <input
                type="text"
                value={workflowHeading}
                onChange={(e) => setWorkflowHeading(e.target.value)}
                placeholder="Workflow heading"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
              />
            </div>
            <textarea
              rows={2}
              value={workflowSub}
              onChange={(e) => setWorkflowSub(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-slate-800 outline-none"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {workflowSteps.map((step, idx) => (
                <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={step.num || ""}
                      onChange={(e) => {
                        const next = [...workflowSteps];
                        next[idx] = { ...next[idx], num: e.target.value };
                        setWorkflowSteps(next);
                      }}
                      placeholder="01"
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl font-black text-slate-900 outline-none"
                    />
                    <input
                      type="text"
                      value={step.title || ""}
                      onChange={(e) => {
                        const next = [...workflowSteps];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setWorkflowSteps(next);
                      }}
                      placeholder="Step title"
                      className="col-span-2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={step.desc || ""}
                    onChange={(e) => {
                      const next = [...workflowSteps];
                      next[idx] = { ...next[idx], desc: e.target.value };
                      setWorkflowSteps(next);
                    }}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 4 Advantage Pillars & Icons */}
          <div className="border-t border-slate-100 pt-6 space-y-4">
            <h3 className="text-base font-black text-slate-900">One Nine Advantage Pillars &amp; Icons</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={advHeading}
                onChange={(e) => setAdvHeading(e.target.value)}
                placeholder="Section heading"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
              />
              <input
                type="text"
                value={advSub}
                onChange={(e) => setAdvSub(e.target.value)}
                placeholder="Section subtitle"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-slate-800 outline-none"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {advPillars.map((pil, idx) => (
                <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <span className="font-bold text-slate-800 block">Advantage #{idx + 1}</span>
                  <IconPicker
                    label="Pillar Icon"
                    value={pil.icon || "fa-solid fa-circle-check"}
                    onChange={(val) => {
                      const next = [...advPillars];
                      next[idx] = { ...next[idx], icon: val };
                      setAdvPillars(next);
                    }}
                    defaultIcon="fa-solid fa-circle-check"
                  />
                  <input
                    type="text"
                    value={pil.title || ""}
                    onChange={(e) => {
                      const next = [...advPillars];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setAdvPillars(next);
                    }}
                    placeholder="Title"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                  />
                  <input
                    type="text"
                    value={pil.link || ""}
                    onChange={(e) => {
                      const next = [...advPillars];
                      next[idx] = { ...next[idx], link: e.target.value };
                      setAdvPillars(next);
                    }}
                    placeholder="/security"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-slate-700 outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* FAQs */}
          <div className="border-t border-slate-100 pt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">Service FAQs ({hubFaqs.length})</h3>
              <button
                type="button"
                onClick={() => setHubFaqs([...hubFaqs, { q: "New FAQ Question?", a: "Detailed answer..." }])}
                className="px-3 py-1.5 rounded-xl bg-[#FAF5FB] text-[#331638] font-bold text-xs"
              >
                + Add FAQ
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={hubFaqHeading}
                onChange={(e) => setHubFaqHeading(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
              />
              <input
                type="text"
                value={hubFaqSub}
                onChange={(e) => setHubFaqSub(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-slate-800 outline-none"
              />
            </div>
            <div className="space-y-3">
              {hubFaqs.map((fq, idx) => (
                <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">FAQ #{idx + 1}</span>
                    {hubFaqs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setHubFaqs(hubFaqs.filter((_, i) => i !== idx))}
                        className="text-red-500 text-xs font-bold"
                      >
                        <i className="fa-solid fa-trash-can"></i>
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={fq.q}
                    onChange={(e) => {
                      const next = [...hubFaqs];
                      next[idx] = { ...next[idx], q: e.target.value };
                      setHubFaqs(next);
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
                  />
                  <textarea
                    rows={2}
                    value={fq.a}
                    onChange={(e) => {
                      const next = [...hubFaqs];
                      next[idx] = { ...next[idx], a: e.target.value };
                      setHubFaqs(next);
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="border-t border-slate-100 pt-6 space-y-4">
            <h3 className="text-base font-black text-slate-900">Bottom Services CTA Card</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={hubCtaBadge}
                onChange={(e) => setHubCtaBadge(e.target.value)}
                placeholder="CTA Badge"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
              />
              <IconPicker
                label="CTA Button Icon"
                value={hubCtaBtnIcon}
                onChange={setHubCtaBtnIcon}
                defaultIcon="fa-solid fa-arrow-right"
              />
            </div>
            <input
              type="text"
              value={hubCtaHeading}
              onChange={(e) => setHubCtaHeading(e.target.value)}
              placeholder="CTA Heading"
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
            />
            <textarea
              rows={2}
              value={hubCtaText}
              onChange={(e) => setHubCtaText(e.target.value)}
              placeholder="CTA Subtext"
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-slate-800 outline-none"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={hubCtaBtnText}
                onChange={(e) => setHubCtaBtnText(e.target.value)}
                placeholder="Primary Button Label"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
              />
              <input
                type="text"
                value={hubCtaBtnLink}
                onChange={(e) => setHubCtaBtnLink(e.target.value)}
                placeholder="Primary Button Link"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-slate-800 outline-none"
              />
              <input
                type="text"
                value={hubCtaSecText}
                onChange={(e) => setHubCtaSecText(e.target.value)}
                placeholder="Secondary Button Label"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none"
              />
              <input
                type="text"
                value={hubCtaSecLink}
                onChange={(e) => setHubCtaSecLink(e.target.value)}
                placeholder="Secondary Button Link"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-slate-800 outline-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={handleSaveHubPage}
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#331638] to-[#5B2866] hover:from-[#4A2052] hover:to-[#6B3278] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#331638]/20"
            >
              <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
              <span>{saving ? "Saving..." : "Save /services Hub Page"}</span>
            </button>
          </div>
        </div>
      ) : (
        <>

      {/* Service Page Switcher Pills */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
            <i className="fa-solid fa-list-check text-[#331638]"></i>
            Select Service Page to Edit:
          </span>
          <div className="relative">
            <i className="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-400 text-xs"></i>
            <input
              type="text"
              placeholder="Filter services..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl w-56 bg-white text-slate-900 font-semibold focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 outline-none transition-all shadow-xs"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {filteredServices.map((service) => {
            const isSelected = service.id === (serviceForm?.id || selectedServiceId);
            const globalIdx = services.findIndex((s) => s.id === service.id);
            const isHidden = service.isActive === false;
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => {
                  setIsCreatingNew(false);
                  setSlugTouched(true);
                  setSelectedServiceId(service.id);
                  setServiceForm({ ...service });
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                  isSelected
                    ? "bg-[#331638] text-white shadow-md shadow-[#331638]/20"
                    : isHidden
                    ? "bg-amber-50/70 hover:bg-amber-100/70 text-amber-900 border border-amber-200/80 opacity-85"
                    : "bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200"
                }`}
              >
                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${isSelected ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"}`}>
                  #{globalIdx >= 0 ? globalIdx + 1 : 1}
                </span>
                <i className={`${service.iconClass || "fa-solid fa-wand-magic-sparkles"} ${isSelected ? "text-[#E9D5FF]" : "text-slate-400"} text-xs`}></i>
                <span>{service.name}</span>
                {isHidden && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full inline-flex items-center gap-1 ${isSelected ? "bg-amber-400/20 text-amber-200" : "bg-amber-200/70 text-amber-900"}`}>
                    <i className="fa-solid fa-eye-slash text-[9px]"></i>
                    Hidden
                  </span>
                )}
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${isSelected ? "bg-white/20 text-white" : "bg-slate-200/70 text-slate-600"}`}>
                  /{service.slug}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Service Editor Canvas */}
      {serviceForm ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-8">
          {/* Active Service Banner & Meta Info */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div>
              <div className="flex items-center gap-3">
                <span className="w-12 h-12 rounded-2xl bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xl shadow-xs">
                  <i className={serviceForm.iconClass || "fa-solid fa-wand-magic-sparkles"}></i>
                </span>
                <div>
                  <h3 className="text-xl font-extrabold text-slate-900">{serviceForm.name}</h3>
                  <span className="text-xs text-slate-500 font-mono font-medium">
                    URL Endpoint: /{serviceForm.slug}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  if (isCreatingNew) {
                    setServiceForm({
                      ...serviceForm,
                      isActive: serviceForm.isActive === false,
                    });
                  } else {
                    handleToggleServiceVisibility(serviceForm);
                  }
                }}
                disabled={saving}
                className={`px-3.5 py-1.5 text-xs font-bold border rounded-xl transition-all flex items-center gap-1.5 shadow-xs ${
                  serviceForm.isActive === false
                    ? "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                }`}
                title="Hide or show this service in the header dropdown and public website"
              >
                <i className={`fa-solid ${serviceForm.isActive === false ? "fa-eye-slash" : "fa-eye"}`}></i>
                <span>{serviceForm.isActive === false ? "Hidden from Dropdown (Click to Show)" : "Shown in Dropdown (Click to Hide)"}</span>
              </button>
              <span className="text-xs font-bold px-3 py-1.5 bg-slate-50 text-slate-700 border border-slate-200 rounded-full flex items-center gap-1.5">
                <i className="fa-regular fa-clock text-[#331638]"></i>
                Turnaround: {serviceForm.turnaroundTime || "12-24 Hours"}
              </span>
              <a
                href={
                  serviceForm.id === "wedding" || serviceForm.slug === "wedding-photo-post-processing"
                    ? "/wedding-photo-post-processing"
                    : serviceForm.slug?.startsWith("/")
                    ? serviceForm.slug
                    : `/${serviceForm.slug || serviceForm.id}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 text-xs font-bold text-[#331638] hover:bg-[#FAF5FB] border border-[#E5D4E8] rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
                title="View public live screen of this service"
              >
                <i className="fa-solid fa-arrow-up-right-from-square"></i> View Live Screen
              </a>
              <button
                type="button"
                onClick={handleDelete}
                className="px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 rounded-xl transition-colors flex items-center gap-1.5"
              >
                <i className="fa-solid fa-trash-can"></i> Delete Service
              </button>
            </div>
          </div>

          {/* Section 1: Basic Service Information */}
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs font-bold">1</span>
              <h4 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
                General Page Information
              </h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Service Display Name</label>
                <input
                  type="text"
                  value={serviceForm.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    const nextSlug =
                      isCreatingNew && !slugTouched
                        ? toSlug(nextName) || serviceForm.slug
                        : serviceForm.slug;
                    setServiceForm({ ...serviceForm, name: nextName, slug: nextSlug });
                  }}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                  placeholder="Portrait Photo Retouching"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1.5">URL Route Slug</label>
                <input
                  type="text"
                  value={serviceForm.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setServiceForm({ ...serviceForm, slug: e.target.value });
                  }}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold font-mono border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                  placeholder="portrait"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Turnaround Time</label>
                <input
                  type="text"
                  value={serviceForm.turnaroundTime}
                  onChange={(e) => setServiceForm({ ...serviceForm, turnaroundTime: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                  placeholder="12-24 Hours"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Marketing Tagline</label>
                <input
                  type="text"
                  value={serviceForm.tagline}
                  onChange={(e) => setServiceForm({ ...serviceForm, tagline: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                  placeholder="Scalable, studio-quality portrait retouching..."
                />
              </div>

              <IconPicker
                label="Service Category Icon"
                value={serviceForm.iconClass || "fa-solid fa-wand-magic-sparkles"}
                onChange={(val) => setServiceForm({ ...serviceForm, iconClass: val })}
                defaultIcon="fa-solid fa-wand-magic-sparkles"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Short Preview Description</label>
              <textarea
                rows={2}
                value={serviceForm.shortDesc}
                onChange={(e) => setServiceForm({ ...serviceForm, shortDesc: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none leading-relaxed transition-all"
                placeholder="Brief summary used in catalog cards..."
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1.5">Full Service Description</label>
              <textarea
                rows={4}
                value={serviceForm.fullDesc}
                onChange={(e) => setServiceForm({ ...serviceForm, fullDesc: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none leading-relaxed transition-all"
                placeholder="In-depth explanation of process, software, and outcomes..."
              />
            </div>

            {/* Section 1B: Small Metrics, Format / Quality SLA, Overview Heading & Section Labels */}
            {(() => {
              const serviceKey = serviceForm.id || serviceForm.slug;
              const override = detailConfigs.byService[serviceKey] || {};
              const resolvedCfg: ServiceDetailConfig = {
                ...detailConfigs.defaults,
                ...override,
                extraMetrics: Array.isArray(override.extraMetrics)
                  ? override.extraMetrics
                  : detailConfigs.defaults.extraMetrics,
              };
              const patchServiceDetail = (patch: Partial<ServiceDetailConfig>) => {
                setDetailConfigs((prev) => ({
                  ...prev,
                  byService: {
                    ...prev.byService,
                    [serviceKey]: {
                      ...(prev.byService[serviceKey] || {}),
                      ...patch,
                    },
                  },
                }));
              };
              const resetServiceDetail = () => {
                setDetailConfigs((prev) => {
                  const nextBy = { ...prev.byService };
                  delete nextBy[serviceKey];
                  return { ...prev, byService: nextBy };
                });
                showToast(`Reset ${serviceForm.name} labels to default template.`);
              };

              return (
                <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-[#FAF8FB] border border-[#E2D6E7] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-[#331638] text-white flex items-center justify-center text-xs font-bold shrink-0">
                        <i className="fa-solid fa-sliders" />
                      </span>
                      <div>
                        <h5 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                          Metrics (Turnaround, Format, Quality SLA), Badges &amp; Section Labels
                        </h5>
                        <p className="text-[11px] text-slate-500">
                          Edit every label shown on /{serviceForm.slug} — including Overview heading, Format, Quality SLA, Hero buttons, Slider labels, Deliverables &amp; Bottom CTA.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={resetServiceDetail}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-600"
                      >
                        Reset Defaults
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDetailOverrides((v) => !v)}
                        className="px-3 py-1.5 rounded-lg bg-[#331638] text-white text-[11px] font-bold"
                      >
                        {showDetailOverrides ? "Collapse" : "Expand All Labels"}
                      </button>
                    </div>
                  </div>

                  {/* Highlighted Metrics Row (Turnaround Label + Format + Quality SLA) */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 bg-white rounded-xl border border-slate-200">
                    <div className="space-y-1.5">
                      <label className="block font-bold text-slate-700 text-[11px]">
                        Metric 1 Label (uses Turnaround Time above)
                      </label>
                      <input
                        type="text"
                        value={resolvedCfg.turnaroundLabel}
                        onChange={(e) => patchServiceDetail({ turnaroundLabel: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold text-slate-900 outline-none focus:border-[#331638]"
                        placeholder="Turnaround"
                      />
                      <div className="text-[10px] text-slate-500">
                        Value: <strong>{serviceForm.turnaroundTime || "12-24 Hours"}</strong>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-bold text-slate-700 text-[11px]">
                        Metric 2 Label &amp; Format Value
                      </label>
                      <input
                        type="text"
                        value={resolvedCfg.formatLabel}
                        onChange={(e) => patchServiceDetail({ formatLabel: e.target.value })}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-semibold text-slate-700 outline-none focus:border-[#331638]"
                        placeholder="Format"
                      />
                      <input
                        type="text"
                        value={resolvedCfg.formatValue}
                        onChange={(e) => patchServiceDetail({ formatValue: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 outline-none focus:border-[#331638]"
                        placeholder="PSD / TIFF / JPG"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-bold text-slate-700 text-[11px]">
                        Metric 3 Label &amp; Quality SLA Value
                      </label>
                      <input
                        type="text"
                        value={resolvedCfg.qualityLabel}
                        onChange={(e) => patchServiceDetail({ qualityLabel: e.target.value })}
                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-semibold text-slate-700 outline-none focus:border-[#331638]"
                        placeholder="Quality SLA"
                      />
                      <input
                        type="text"
                        value={resolvedCfg.qualityValue}
                        onChange={(e) => patchServiceDetail({ qualityValue: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-[#331638] outline-none focus:border-[#331638]"
                        placeholder="99.4% Pass"
                      />
                    </div>
                  </div>

                  {showDetailOverrides && (
                    <div className="space-y-4">
                      {/* Optional Extra Metric Cards */}
                      <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-800 text-[11px]">
                            Extra Metric Cards ({resolvedCfg.extraMetrics.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              patchServiceDetail({
                                extraMetrics: [
                                  ...resolvedCfg.extraMetrics,
                                  { label: "Support", value: "24/7 Live" },
                                ],
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-[#331638] text-white text-[11px] font-bold flex items-center gap-1"
                          >
                            <i className="fa-solid fa-plus" /> Add Metric
                          </button>
                        </div>
                        {resolvedCfg.extraMetrics.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {resolvedCfg.extraMetrics.map((em, emIdx) => (
                              <div key={emIdx} className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg border border-slate-200">
                                <input
                                  type="text"
                                  value={em.label}
                                  onChange={(e) => {
                                    const next = [...resolvedCfg.extraMetrics];
                                    next[emIdx] = { ...next[emIdx], label: e.target.value };
                                    patchServiceDetail({ extraMetrics: next });
                                  }}
                                  placeholder="Label"
                                  className="w-1/2 px-2 py-1.5 bg-white border border-slate-300 rounded-md font-semibold text-slate-800 outline-none"
                                />
                                <input
                                  type="text"
                                  value={em.value}
                                  onChange={(e) => {
                                    const next = [...resolvedCfg.extraMetrics];
                                    next[emIdx] = { ...next[emIdx], value: e.target.value };
                                    patchServiceDetail({ extraMetrics: next });
                                  }}
                                  placeholder="Value"
                                  className="w-1/2 px-2 py-1.5 bg-white border border-slate-300 rounded-md font-bold text-[#331638] outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchServiceDetail({
                                      extraMetrics: resolvedCfg.extraMetrics.filter((_, i) => i !== emIdx),
                                    })
                                  }
                                  className="text-red-500 hover:text-red-700 p-1"
                                  title="Remove Metric"
                                >
                                  <i className="fa-solid fa-trash-can" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Overview Copy & Hero Buttons */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 bg-white rounded-xl border border-slate-200">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Hero Eyebrow Badge</label>
                          <input
                            type="text"
                            value={resolvedCfg.heroBadge}
                            onChange={(e) => patchServiceDetail({ heroBadge: e.target.value })}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold text-slate-900 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Overview Section Eyebrow</label>
                          <input
                            type="text"
                            value={resolvedCfg.overviewBadge}
                            onChange={(e) => patchServiceDetail({ overviewBadge: e.target.value })}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold text-slate-900 outline-none"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">Overview Section Heading</label>
                          <input
                            type="text"
                            value={resolvedCfg.overviewHeading}
                            onChange={(e) => patchServiceDetail({ overviewHeading: e.target.value })}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 outline-none"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">Overview Second Paragraph (Studio Extension Note)</label>
                          <textarea
                            rows={2}
                            value={resolvedCfg.secondaryDesc}
                            onChange={(e) => patchServiceDetail({ secondaryDesc: e.target.value })}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-medium text-slate-800 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Hero Primary Button Text &amp; Link</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={resolvedCfg.heroPrimaryCtaText}
                              onChange={(e) => patchServiceDetail({ heroPrimaryCtaText: e.target.value })}
                              className="w-3/5 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-900 outline-none"
                            />
                            <input
                              type="text"
                              value={resolvedCfg.heroPrimaryCtaLink}
                              onChange={(e) => patchServiceDetail({ heroPrimaryCtaLink: e.target.value })}
                              className="w-2/5 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-slate-700 outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Hero Secondary Button Text &amp; Link</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={resolvedCfg.heroSecondaryCtaText}
                              onChange={(e) => patchServiceDetail({ heroSecondaryCtaText: e.target.value })}
                              className="w-3/5 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-900 outline-none"
                            />
                            <input
                              type="text"
                              value={resolvedCfg.heroSecondaryCtaLink}
                              onChange={(e) => patchServiceDetail({ heroSecondaryCtaLink: e.target.value })}
                              className="w-2/5 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-slate-700 outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Overview Primary Button Text &amp; Link</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={resolvedCfg.overviewPrimaryCtaText}
                              onChange={(e) => patchServiceDetail({ overviewPrimaryCtaText: e.target.value })}
                              className="w-3/5 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-900 outline-none"
                            />
                            <input
                              type="text"
                              value={resolvedCfg.overviewPrimaryCtaLink}
                              onChange={(e) => patchServiceDetail({ overviewPrimaryCtaLink: e.target.value })}
                              className="w-2/5 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-slate-700 outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Overview Secondary Button Text &amp; Link</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={resolvedCfg.overviewSecondaryCtaText}
                              onChange={(e) => patchServiceDetail({ overviewSecondaryCtaText: e.target.value })}
                              className="w-3/5 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-900 outline-none"
                            />
                            <input
                              type="text"
                              value={resolvedCfg.overviewSecondaryCtaLink}
                              onChange={(e) => patchServiceDetail({ overviewSecondaryCtaLink: e.target.value })}
                              className="w-2/5 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-slate-700 outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Slider Badges, Sub-Services Header, Deliverables, Custom Spec & Bottom CTA */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 bg-white rounded-xl border border-slate-200">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Before / After Slider Badges</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={resolvedCfg.beforeBadge}
                              onChange={(e) => patchServiceDetail({ beforeBadge: e.target.value })}
                              placeholder="BEFORE"
                              className="w-1/2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 outline-none"
                            />
                            <input
                              type="text"
                              value={resolvedCfg.afterBadge}
                              onChange={(e) => patchServiceDetail({ afterBadge: e.target.value })}
                              placeholder="AFTER"
                              className="w-1/2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Slider Left / Right Footer Hints</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={resolvedCfg.slideLeftHint}
                              onChange={(e) => patchServiceDetail({ slideLeftHint: e.target.value })}
                              className="w-1/2 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-medium text-slate-800 outline-none"
                            />
                            <input
                              type="text"
                              value={resolvedCfg.slideRightHint}
                              onChange={(e) => patchServiceDetail({ slideRightHint: e.target.value })}
                              className="w-1/2 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-medium text-slate-800 outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Sub-Services Eyebrow &amp; Heading ({`{name}`} supported)</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={resolvedCfg.subServicesBadge}
                              onChange={(e) => patchServiceDetail({ subServicesBadge: e.target.value })}
                              className="w-2/5 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-semibold text-slate-800 outline-none"
                            />
                            <input
                              type="text"
                              value={resolvedCfg.subServicesHeading}
                              onChange={(e) => patchServiceDetail({ subServicesHeading: e.target.value })}
                              className="w-3/5 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Sub-Services Card Links (Primary / Quote)</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={resolvedCfg.subCardPrimaryLinkText}
                              onChange={(e) => patchServiceDetail({ subCardPrimaryLinkText: e.target.value })}
                              className="w-1/2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-800 outline-none"
                            />
                            <input
                              type="text"
                              value={resolvedCfg.subCardSecondaryLinkText}
                              onChange={(e) => patchServiceDetail({ subCardSecondaryLinkText: e.target.value })}
                              className="w-1/2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-800 outline-none"
                            />
                          </div>
                        </div>
                        <div className="md:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">Sub-Services Subtitle</label>
                          <input
                            type="text"
                            value={resolvedCfg.subServicesSubtitle}
                            onChange={(e) => patchServiceDetail({ subServicesSubtitle: e.target.value })}
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-800 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Deliverables Section Heading</label>
                          <input
                            type="text"
                            value={resolvedCfg.deliverablesHeading}
                            onChange={(e) => patchServiceDetail({ deliverablesHeading: e.target.value })}
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Custom Spec Card Heading</label>
                          <input
                            type="text"
                            value={resolvedCfg.specCardHeading}
                            onChange={(e) => patchServiceDetail({ specCardHeading: e.target.value })}
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Deliverables Subtitle</label>
                          <textarea
                            rows={2}
                            value={resolvedCfg.deliverablesSubtitle}
                            onChange={(e) => patchServiceDetail({ deliverablesSubtitle: e.target.value })}
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-800 outline-none"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block font-bold text-slate-700">Custom Spec Card Copy &amp; Button</label>
                          <textarea
                            rows={2}
                            value={resolvedCfg.specCardDescription}
                            onChange={(e) => patchServiceDetail({ specCardDescription: e.target.value })}
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-800 outline-none"
                          />
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={resolvedCfg.specCardButtonText}
                              onChange={(e) => patchServiceDetail({ specCardButtonText: e.target.value })}
                              className="w-3/5 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-900 outline-none"
                            />
                            <input
                              type="text"
                              value={resolvedCfg.specCardButtonLink}
                              onChange={(e) => patchServiceDetail({ specCardButtonLink: e.target.value })}
                              className="w-2/5 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-slate-700 outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Bottom CTA Badge &amp; Title ({`{name}`} supported)</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={resolvedCfg.bottomCtaBadge}
                              onChange={(e) => patchServiceDetail({ bottomCtaBadge: e.target.value })}
                              className="w-2/5 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-semibold text-slate-800 outline-none"
                            />
                            <input
                              type="text"
                              value={resolvedCfg.bottomCtaTitle}
                              onChange={(e) => patchServiceDetail({ bottomCtaTitle: e.target.value })}
                              className="w-3/5 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Bottom CTA Primary / Secondary Text</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={resolvedCfg.bottomCtaPrimaryText}
                              onChange={(e) => patchServiceDetail({ bottomCtaPrimaryText: e.target.value })}
                              className="w-1/2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-900 outline-none"
                            />
                            <input
                              type="text"
                              value={resolvedCfg.bottomCtaSecondaryText}
                              onChange={(e) => patchServiceDetail({ bottomCtaSecondaryText: e.target.value })}
                              className="w-1/2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-900 outline-none"
                            />
                          </div>
                        </div>
                        <div className="md:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">Bottom CTA Description</label>
                          <input
                            type="text"
                            value={resolvedCfg.bottomCtaDescription}
                            onChange={(e) => patchServiceDetail({ bottomCtaDescription: e.target.value })}
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-800 outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Section 2: Hero Banner Image */}
          <div className="space-y-4 text-xs border-t border-slate-100 pt-6">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs font-bold">2</span>
              <h4 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
                Hero Banner Graphic
              </h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              <div className="sm:col-span-5 w-full aspect-video min-h-[140px] max-h-56 bg-slate-900 rounded-2xl overflow-hidden border border-slate-300 flex items-center justify-center p-2 shadow-inner">
                {serviceForm.heroImage ? (
                  <img
                    src={serviceForm.heroImage}
                    alt="Hero preview"
                    className="max-h-full max-w-full object-contain rounded-lg"
                  />
                ) : (
                  <span className="text-slate-400 font-medium">No Image Set</span>
                )}
              </div>
              <div className="sm:col-span-7 space-y-3.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5">
                    <i className="fa-regular fa-image text-[#331638]"></i>
                    Hero Image URL
                  </label>
                  <ImageUploadButton
                    folder="services"
                    label="Upload Banner"
                    currentValue={serviceForm.heroImage}
                    onUploadSuccess={(url) => {
                      setServiceForm({ ...serviceForm, heroImage: url });
                      showToast("Hero banner uploaded!");
                    }}
                  />
                </div>
                <input
                  type="text"
                  value={serviceForm.heroImage}
                  onChange={(e) => setServiceForm({ ...serviceForm, heroImage: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                  placeholder="/images/services/banner.webp"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Interactive Showcase (Before / After Stack vs 360° Degree) */}
          <div className="space-y-5 text-xs border-t border-slate-100 pt-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs font-bold shrink-0">3</span>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
                    Interactive Showcase Component ({serviceForm.enable360 ? "360° Degree" : "Before / After Stack"})
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Choose whether /{serviceForm.slug} uses the 2D Before/After stack or the enlarged synchronized Before &amp; After 360° viewer.
                  </p>
                </div>
              </div>

              {/* Primary Mode Switcher: Before / After Stack vs 360° Degree */}
              <div className="inline-flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200 self-start lg:self-auto">
                <button
                  type="button"
                  onClick={() =>
                    setServiceForm({ ...serviceForm, enable360: false })
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                    !serviceForm.enable360
                      ? "bg-[#331638] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <i className="fa-solid fa-sliders text-[11px]" />
                  <span>Before / After Stack</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setServiceForm({
                      ...serviceForm,
                      enable360: true,
                      panorama360Placement: serviceForm.panorama360Placement || "replace",
                    })
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                    serviceForm.enable360
                      ? "bg-[#331638] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <i className="fa-solid fa-street-view text-[11px]" />
                  <span>360° Degree</span>
                </button>
              </div>
            </div>

            {serviceForm.enable360 && (
              <div className="p-5 rounded-2xl bg-[#FAF8FB] border border-[#E5D4E8] space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5D4E8]/80 pb-4">
                  <div>
                    <span className="font-extrabold text-[#331638] text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <i className="fa-solid fa-street-view" />
                      <span>360° Before &amp; After Viewer Configuration</span>
                    </span>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Upload both Before and After 360° images to render the enlarged dual 360° viewer with synchronized common movement &amp; zoom.
                    </p>
                  </div>
                  <div className="shrink-0">
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">Display Behavior</label>
                    <select
                      value={serviceForm.panorama360Placement || "replace"}
                      onChange={(e) =>
                        setServiceForm({ ...serviceForm, panorama360Placement: e.target.value })
                      }
                      className="w-full sm:w-72 px-3 py-2 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl outline-none"
                    >
                      <option value="replace">360° Before/After Only (Expanded Size)</option>
                      <option value="tab">Switchable Tab (360° + 2D Before/After)</option>
                      <option value="below">2D Slider + 360° Section Below</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Before 360° Image */}
                  <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-800 flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Before 360° Image
                      </span>
                      <ImageUploadButton
                        folder="panorama360"
                        label="Upload Before 360°"
                        currentValue={serviceForm.panorama360BeforeSrc}
                        onUploadSuccess={(url) => {
                          setServiceForm((prev) =>
                            prev ? { ...prev, panorama360BeforeSrc: url } : prev
                          );
                          showToast("Before 360° panorama image uploaded!");
                        }}
                        onUploadError={(err) => showToast(err, "error")}
                      />
                    </div>
                    <div className="w-full aspect-[2/1] bg-slate-900 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center">
                      {serviceForm.panorama360BeforeSrc ? (
                        <img
                          src={serviceForm.panorama360BeforeSrc}
                          alt="Before 360 Panorama Preview"
                          crossOrigin="anonymous"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-slate-400 font-medium">No Before 360° Image</span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={serviceForm.panorama360BeforeSrc || ""}
                      onChange={(e) =>
                        setServiceForm({ ...serviceForm, panorama360BeforeSrc: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                      placeholder="https://res.cloudinary.com/.../bedroom1.jpg"
                    />
                  </div>

                  {/* After 360° Image */}
                  <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-800 flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> After 360° Image
                      </span>
                      <ImageUploadButton
                        folder="panorama360"
                        label="Upload After 360°"
                        currentValue={serviceForm.panorama360Src}
                        onUploadSuccess={(url) => {
                          setServiceForm((prev) =>
                            prev ? { ...prev, panorama360Src: url } : prev
                          );
                          showToast("After 360° panorama image uploaded!");
                        }}
                        onUploadError={(err) => showToast(err, "error")}
                      />
                    </div>
                    <div className="w-full aspect-[2/1] bg-slate-900 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center">
                      {serviceForm.panorama360Src ? (
                        <img
                          src={serviceForm.panorama360Src}
                          alt="After 360 Panorama Preview"
                          crossOrigin="anonymous"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-slate-400 font-medium">No After 360° Image</span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={serviceForm.panorama360Src || ""}
                      onChange={(e) =>
                        setServiceForm({ ...serviceForm, panorama360Src: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl outline-none"
                      placeholder="https://res.cloudinary.com/.../bedroom1_final.jpg"
                    />
                  </div>
                </div>

                {/* Live Enlarged Synchronized 360° Preview */}
                {(serviceForm.panorama360Src?.trim() || serviceForm.panorama360BeforeSrc?.trim()) && (
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="font-extrabold text-[#331638] uppercase tracking-wider text-[11px]">
                        Live Synchronized 360° Preview (Increased Size)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Drag or zoom either view to test common movement
                      </span>
                    </div>
                    <Panorama360Viewer
                      key={`${serviceForm.id}-${serviceForm.panorama360Src || ""}-${serviceForm.panorama360BeforeSrc || ""}`}
                      src={serviceForm.panorama360Src?.trim() || serviceForm.panorama360BeforeSrc?.trim() || ""}
                      beforeSrc={
                        serviceForm.panorama360Src?.trim() ? serviceForm.panorama360BeforeSrc : undefined
                      }
                      title={serviceForm.name}
                      heightClass="h-[340px] sm:h-[420px]"
                    />
                  </div>
                )}
              </div>
            )}

            {(!serviceForm.enable360 || (serviceForm.panorama360Placement && serviceForm.panorama360Placement !== "replace")) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Before Image */}
              <div className="p-5 border border-slate-200 rounded-2xl bg-slate-50/70 space-y-3.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-800 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> Before Editing Image (2D Stack)
                  </span>
                  <ImageUploadButton
                    folder="services"
                    label="Upload Before"
                    currentValue={serviceForm.beforeSrc}
                    onUploadSuccess={(url) => {
                      setServiceForm({ ...serviceForm, beforeSrc: url });
                      showToast("Before image uploaded!");
                    }}
                  />
                </div>
                <div className="w-full aspect-video min-h-[140px] max-h-52 bg-slate-900 border border-slate-300 rounded-xl overflow-hidden flex items-center justify-center p-2 shadow-inner">
                  {serviceForm.beforeSrc ? (
                    <img src={serviceForm.beforeSrc} alt="Before" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-slate-400 font-medium">No Before Image</span>
                  )}
                </div>
                <input
                  type="text"
                  value={serviceForm.beforeSrc}
                  onChange={(e) => setServiceForm({ ...serviceForm, beforeSrc: e.target.value })}
                  className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                  placeholder="Before image URL"
                />
                <input
                  type="text"
                  value={serviceForm.beforeAlt || ""}
                  onChange={(e) => setServiceForm({ ...serviceForm, beforeAlt: e.target.value })}
                  className="w-full px-3 py-2 bg-white text-slate-700 font-medium border border-slate-300 rounded-xl focus:border-[#331638] shadow-sm outline-none transition-all"
                  placeholder="Before image alt text"
                />
              </div>

              {/* After Image */}
              <div className="p-5 border border-slate-200 rounded-2xl bg-slate-50/70 space-y-3.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-800 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> After Editing Image (2D Stack)
                  </span>
                  <ImageUploadButton
                    folder="services"
                    label="Upload After"
                    currentValue={serviceForm.afterSrc}
                    onUploadSuccess={(url) => {
                      setServiceForm({ ...serviceForm, afterSrc: url });
                      showToast("After image uploaded!");
                    }}
                  />
                </div>
                <div className="w-full aspect-video min-h-[140px] max-h-52 bg-slate-900 border border-slate-300 rounded-xl overflow-hidden flex items-center justify-center p-2 shadow-inner">
                  {serviceForm.afterSrc ? (
                    <img src={serviceForm.afterSrc} alt="After" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-slate-400 font-medium">No After Image</span>
                  )}
                </div>
                <input
                  type="text"
                  value={serviceForm.afterSrc}
                  onChange={(e) => setServiceForm({ ...serviceForm, afterSrc: e.target.value })}
                  className="w-full px-3 py-2 bg-white text-slate-900 font-semibold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                  placeholder="After image URL"
                />
                <input
                  type="text"
                  value={serviceForm.afterAlt || ""}
                  onChange={(e) => setServiceForm({ ...serviceForm, afterAlt: e.target.value })}
                  className="w-full px-3 py-2 bg-white text-slate-700 font-medium border border-slate-300 rounded-xl focus:border-[#331638] shadow-sm outline-none transition-all"
                  placeholder="After image alt text"
                />
              </div>
            </div>
            )}
          </div>

          {/* Section 4: Sub-Services Included */}
          <div className="space-y-4 text-xs border-t border-slate-100 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs font-bold">4</span>
                  <h4 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
                    Sub-Services & Specialized Tasks ({serviceForm.subServices?.length || 0})
                  </h4>
                </div>
                <p className="text-slate-500 mt-1">
                  Sub-categories offered under this service (e.g. Skin Retouching, Hair Masking, Sky Replacement).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const newSlug = `sub-${Date.now()}`;
                  const newItem: SubServiceItem = {
                    id: newSlug,
                    name: "New Sub-Service",
                    tagline: "Precision sub-service with 12-24h turnaround",
                    description: "Specific task description and editing techniques...",
                    link: `/${serviceForm.slug}/${newSlug}`,
                    features: ["Handcrafted Editing", "12-24h Turnaround"],
                    beforeSrc: serviceForm.beforeSrc || "",
                    afterSrc: serviceForm.afterSrc || "",
                    isActive: true,
                    enable360: false,
                    panorama360Src: "",
                    panorama360BeforeSrc: "",
                  };
                  setServiceForm({
                    ...serviceForm,
                    subServices: [...(serviceForm.subServices || []), newItem],
                  });
                }}
                className="px-4 py-2 rounded-xl bg-[#FAF5FB] text-[#331638] border border-[#E5D4E8] hover:bg-[#EBD8F0] font-bold flex items-center gap-1.5 transition-all self-start"
              >
                <i className="fa-solid fa-plus"></i> Add Sub-Service
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {serviceForm.subServices?.map((sub, idx) => (
                <div
                  key={sub.id || idx}
                  className={`p-5 border rounded-2xl transition-all space-y-3.5 shadow-sm ${
                    sub.isActive === false
                      ? "border-amber-200 bg-amber-50/40"
                      : "border-slate-200 bg-slate-50/70 hover:border-[#331638]/40 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5 gap-2">
                    <span className="font-extrabold text-slate-900 truncate pr-2">#{idx + 1} {sub.name}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...serviceForm.subServices];
                          updated[idx] = {
                            ...updated[idx],
                            isActive: updated[idx].isActive === false,
                          };
                          setServiceForm({ ...serviceForm, subServices: updated });
                        }}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1 ${
                          sub.isActive === false
                            ? "bg-amber-100 text-amber-800 border-amber-300"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                        title="Hide or show this sub-service in dropdown & page"
                      >
                        <i className={`fa-solid ${sub.isActive === false ? "fa-eye-slash" : "fa-eye"}`}></i>
                        <span>{sub.isActive === false ? "Hidden" : "Shown"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const updated = [...serviceForm.subServices];
                          const [moved] = updated.splice(idx, 1);
                          updated.splice(idx - 1, 0, moved);
                          setServiceForm({ ...serviceForm, subServices: updated });
                        }}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-35 transition-colors"
                        title="Move Earlier"
                      >
                        <i className="fa-solid fa-arrow-up text-[10px]"></i>
                      </button>
                      <button
                        type="button"
                        disabled={idx === (serviceForm.subServices?.length || 0) - 1}
                        onClick={() => {
                          const updated = [...serviceForm.subServices];
                          const [moved] = updated.splice(idx, 1);
                          updated.splice(idx + 1, 0, moved);
                          setServiceForm({ ...serviceForm, subServices: updated });
                        }}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-35 transition-colors"
                        title="Move Later"
                      >
                        <i className="fa-solid fa-arrow-down text-[10px]"></i>
                      </button>
                      {sub.link && (
                        <Link
                          href={sub.link.replace(/\.php$/, "")}
                          target="_blank"
                          className="text-xs px-2.5 py-1 bg-[#FAF5FB] text-[#331638] hover:bg-[#EBD8F0] rounded-lg font-bold flex items-center gap-1.5 transition-colors border border-[#E5D4E8]/60"
                          title="Open live sub-service page in new tab"
                        >
                          <i className="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
                          <span>View</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setServiceForm({
                            ...serviceForm,
                            subServices: serviceForm.subServices.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-red-500 hover:text-red-700 font-bold p-1 rounded transition-colors"
                        title="Delete Sub-Service"
                      >
                        <i className="fa-solid fa-trash-can"></i>
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">Name</label>
                    <input
                      type="text"
                      value={sub.name}
                      onChange={(e) => {
                        const updated = [...serviceForm.subServices];
                        const nextName = e.target.value;
                        const wasAutoLink =
                          !updated[idx].link ||
                          updated[idx].link.includes("/sub-");
                        const nextSlug = toSlug(nextName);
                        updated[idx] = {
                          ...updated[idx],
                          name: nextName,
                          ...(wasAutoLink && nextSlug
                            ? {
                                id: nextSlug,
                                link: `/${serviceForm.slug}/${nextSlug}`,
                              }
                            : {}),
                        };
                        setServiceForm({ ...serviceForm, subServices: updated });
                      }}
                      className="w-full px-3 py-2 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">Page Tagline</label>
                    <input
                      type="text"
                      value={sub.tagline || ""}
                      onChange={(e) => {
                        const updated = [...serviceForm.subServices];
                        updated[idx] = { ...updated[idx], tagline: e.target.value };
                        setServiceForm({ ...serviceForm, subServices: updated });
                      }}
                      placeholder="Short hero subtitle for this sub-service page..."
                      className="w-full px-3 py-2 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl focus:border-[#331638] shadow-sm outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">Description</label>
                    <textarea
                      rows={2}
                      value={sub.description}
                      onChange={(e) => {
                        const updated = [...serviceForm.subServices];
                        updated[idx] = { ...updated[idx], description: e.target.value };
                        setServiceForm({ ...serviceForm, subServices: updated });
                      }}
                      className="w-full px-3 py-2 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">Deep Link</label>
                    <input
                      type="text"
                      value={sub.link}
                      onChange={(e) => {
                        const updated = [...serviceForm.subServices];
                        updated[idx] = { ...updated[idx], link: e.target.value };
                        setServiceForm({ ...serviceForm, subServices: updated });
                      }}
                      className="w-full px-3 py-2 bg-white text-slate-900 font-bold font-mono text-xs border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Key Features (Comma-Separated)
                    </label>
                    <input
                      type="text"
                      value={(sub.features || []).join(", ")}
                      onChange={(e) => {
                        const updated = [...serviceForm.subServices];
                        updated[idx] = {
                          ...updated[idx],
                          features: e.target.value
                            .split(",")
                            .map((f) => f.trim())
                            .filter(Boolean),
                        };
                        setServiceForm({ ...serviceForm, subServices: updated });
                      }}
                      placeholder="Feature 1, Feature 2, 12-24h Turnaround"
                      className="w-full px-3 py-2 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl outline-none"
                    />
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-[#E5D4E8] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-800 text-[11px] uppercase tracking-wider">
                        Sub-Service Showcase Mode
                      </span>
                      <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 border border-slate-200">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...serviceForm.subServices];
                            updated[idx] = { ...updated[idx], enable360: false };
                            setServiceForm({ ...serviceForm, subServices: updated });
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all ${
                            !sub.enable360
                              ? "bg-[#331638] text-white shadow-2xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          <i className="fa-solid fa-sliders text-[10px]" />
                          <span>Before / After Stack</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...serviceForm.subServices];
                            updated[idx] = {
                              ...updated[idx],
                              enable360: true,
                              panorama360Placement: updated[idx].panorama360Placement || "replace",
                            };
                            setServiceForm({ ...serviceForm, subServices: updated });
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all ${
                            sub.enable360
                              ? "bg-[#331638] text-white shadow-2xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          <i className="fa-solid fa-street-view text-[10px]" />
                          <span>360° Degree</span>
                        </button>
                      </div>
                    </div>

                    {sub.enable360 && (
                      <div className="space-y-3 pt-1 border-t border-slate-100">
                        <div className="flex items-center justify-between gap-2 flex-wrap pt-2">
                          <span className="text-[11px] font-bold text-[#331638]">
                            360° Before &amp; After Images
                          </span>
                          <select
                            value={sub.panorama360Placement || "replace"}
                            onChange={(e) => {
                              const updated = [...serviceForm.subServices];
                              updated[idx] = {
                                ...updated[idx],
                                panorama360Placement: e.target.value,
                              };
                              setServiceForm({ ...serviceForm, subServices: updated });
                            }}
                            className="px-2.5 py-1 bg-slate-50 text-slate-800 font-bold border border-slate-300 rounded-lg text-[11px] outline-none"
                          >
                            <option value="replace">360° Before/After Only (Expanded)</option>
                            <option value="tab">Switchable Tab (360° + 2D Stack)</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] font-bold text-slate-700">Before 360° Image</label>
                              <ImageUploadButton
                                folder="panorama360"
                                label="Upload Before"
                                currentValue={sub.panorama360BeforeSrc}
                                onUploadSuccess={(url) => {
                                  setServiceForm((prev) => {
                                    if (!prev) return prev;
                                    const updated = [...(prev.subServices || [])];
                                    const targetIdx = updated.findIndex((s, sIdx) =>
                                      sub.id ? s.id === sub.id : sIdx === idx
                                    );
                                    if (targetIdx >= 0) {
                                      updated[targetIdx] = {
                                        ...updated[targetIdx],
                                        panorama360BeforeSrc: url,
                                      };
                                    }
                                    return { ...prev, subServices: updated };
                                  });
                                  showToast("Sub-service before 360° image uploaded!");
                                }}
                                onUploadError={(err) => showToast(err, "error")}
                              />
                            </div>
                            <input
                              type="text"
                              value={sub.panorama360BeforeSrc || ""}
                              onChange={(e) => {
                                const updated = [...serviceForm.subServices];
                                updated[idx] = { ...updated[idx], panorama360BeforeSrc: e.target.value };
                                setServiceForm({ ...serviceForm, subServices: updated });
                              }}
                              placeholder="Before 360° URL"
                              className="w-full px-2.5 py-1.5 bg-white text-slate-800 border border-slate-300 rounded-lg text-[11px] outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] font-bold text-slate-700">After 360° Image</label>
                              <ImageUploadButton
                                folder="panorama360"
                                label="Upload After"
                                currentValue={sub.panorama360Src}
                                onUploadSuccess={(url) => {
                                  setServiceForm((prev) => {
                                    if (!prev) return prev;
                                    const updated = [...(prev.subServices || [])];
                                    const targetIdx = updated.findIndex((s, sIdx) =>
                                      sub.id ? s.id === sub.id : sIdx === idx
                                    );
                                    if (targetIdx >= 0) {
                                      updated[targetIdx] = {
                                        ...updated[targetIdx],
                                        panorama360Src: url,
                                      };
                                    }
                                    return { ...prev, subServices: updated };
                                  });
                                  showToast("Sub-service after 360° image uploaded!");
                                }}
                                onUploadError={(err) => showToast(err, "error")}
                              />
                            </div>
                            <input
                              type="text"
                              value={sub.panorama360Src || ""}
                              onChange={(e) => {
                                const updated = [...serviceForm.subServices];
                                updated[idx] = { ...updated[idx], panorama360Src: e.target.value };
                                setServiceForm({ ...serviceForm, subServices: updated });
                              }}
                              placeholder="After 360° URL"
                              className="w-full px-2.5 py-1.5 bg-white text-slate-800 border border-slate-300 rounded-lg text-[11px] outline-none"
                            />
                          </div>
                        </div>

                        {(sub.panorama360Src?.trim() || sub.panorama360BeforeSrc?.trim()) && (
                          <div className="pt-1">
                            <Panorama360Viewer
                              key={`${sub.id || idx}-${sub.panorama360Src || ""}-${sub.panorama360BeforeSrc || ""}`}
                              src={sub.panorama360Src?.trim() || sub.panorama360BeforeSrc?.trim() || ""}
                              beforeSrc={sub.panorama360Src?.trim() ? sub.panorama360BeforeSrc : undefined}
                              title={sub.name}
                              heightClass="h-[240px] sm:h-[280px]"
                              autoRotate={false}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {(!sub.enable360 || sub.panorama360Placement === "tab") && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between gap-1">
                            <label className="text-[11px] font-bold text-slate-700">Before Image (2D Stack)</label>
                            <ImageUploadButton
                              folder="services"
                              label="Upload"
                              currentValue={sub.beforeSrc}
                              onUploadSuccess={(url) => {
                                const updated = [...serviceForm.subServices];
                                updated[idx] = { ...updated[idx], beforeSrc: url };
                                setServiceForm({ ...serviceForm, subServices: updated });
                                showToast("Sub-service before image uploaded!");
                              }}
                            />
                          </div>
                          <input
                            type="text"
                            value={sub.beforeSrc || ""}
                            onChange={(e) => {
                              const updated = [...serviceForm.subServices];
                              updated[idx] = { ...updated[idx], beforeSrc: e.target.value };
                              setServiceForm({ ...serviceForm, subServices: updated });
                            }}
                            placeholder="Before image URL"
                            className="w-full px-2.5 py-1.5 bg-white text-slate-800 border border-slate-300 rounded-lg text-[11px] outline-none"
                          />
                        </div>
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between gap-1">
                            <label className="text-[11px] font-bold text-slate-700">After Image (2D Stack)</label>
                            <ImageUploadButton
                              folder="services"
                              label="Upload"
                              currentValue={sub.afterSrc}
                              onUploadSuccess={(url) => {
                                const updated = [...serviceForm.subServices];
                                updated[idx] = { ...updated[idx], afterSrc: url };
                                setServiceForm({ ...serviceForm, subServices: updated });
                                showToast("Sub-service after image uploaded!");
                              }}
                            />
                          </div>
                          <input
                            type="text"
                            value={sub.afterSrc || ""}
                            onChange={(e) => {
                              const updated = [...serviceForm.subServices];
                              updated[idx] = { ...updated[idx], afterSrc: e.target.value };
                              setServiceForm({ ...serviceForm, subServices: updated });
                            }}
                            placeholder="After image URL"
                            className="w-full px-2.5 py-1.5 bg-white text-slate-800 border border-slate-300 rounded-lg text-[11px] outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  <IconPicker
                    label="Sub-Service Card Icon"
                    value={sub.iconClass || "fa-solid fa-wand-magic-sparkles"}
                    onChange={(val) => {
                      const updated = [...serviceForm.subServices];
                      updated[idx] = { ...updated[idx], iconClass: val };
                      setServiceForm({ ...serviceForm, subServices: updated });
                    }}
                    defaultIcon="fa-solid fa-wand-magic-sparkles"
                  />

                  {/* Expandable Small Labels, Overview & CTAs for Sub-Service Page */}
                  <div className="pt-2 border-t border-slate-200/80">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSubAdvanced((prev) => ({
                          ...prev,
                          [sub.id || String(idx)]: !prev[sub.id || String(idx)],
                        }))
                      }
                      className="text-[11px] font-bold text-[#331638] hover:underline flex items-center gap-1.5"
                    >
                      <i
                        className={`fa-solid ${
                          expandedSubAdvanced[sub.id || String(idx)]
                            ? "fa-chevron-up"
                            : "fa-chevron-down"
                        } text-[9px]`}
                      />
                      <span>
                        {expandedSubAdvanced[sub.id || String(idx)]
                          ? "Hide Sub-Page Labels & CTAs"
                          : "Edit Sub-Page Labels, Overview Copy & CTAs"}
                      </span>
                    </button>

                    {expandedSubAdvanced[sub.id || String(idx)] && (
                      <div className="mt-3 p-3 bg-white rounded-xl border border-slate-200 space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Hero Badge</label>
                            <input
                              type="text"
                              value={sub.heroBadge || ""}
                              onChange={(e) => {
                                const updated = [...serviceForm.subServices];
                                updated[idx] = { ...updated[idx], heroBadge: e.target.value };
                                setServiceForm({ ...serviceForm, subServices: updated });
                              }}
                              placeholder={serviceForm.name}
                              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Overview Eyebrow</label>
                            <input
                              type="text"
                              value={sub.overviewEyebrow || ""}
                              onChange={(e) => {
                                const updated = [...serviceForm.subServices];
                                updated[idx] = { ...updated[idx], overviewEyebrow: e.target.value };
                                setServiceForm({ ...serviceForm, subServices: updated });
                              }}
                              placeholder="Service Overview"
                              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Overview Heading</label>
                          <input
                            type="text"
                            value={sub.overviewHeading || ""}
                            onChange={(e) => {
                              const updated = [...serviceForm.subServices];
                              updated[idx] = { ...updated[idx], overviewHeading: e.target.value };
                              setServiceForm({ ...serviceForm, subServices: updated });
                            }}
                            placeholder={`High-Quality, Consistent ${sub.name} Solutions`}
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Overview Second Paragraph</label>
                          <textarea
                            rows={2}
                            value={sub.secondaryDesc || ""}
                            onChange={(e) => {
                              const updated = [...serviceForm.subServices];
                              updated[idx] = { ...updated[idx], secondaryDesc: e.target.value };
                              setServiceForm({ ...serviceForm, subServices: updated });
                            }}
                            placeholder="Our specialized editing team delivers handcrafted quality..."
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Features Section Heading</label>
                            <input
                              type="text"
                              value={sub.featuresHeading || ""}
                              onChange={(e) => {
                                const updated = [...serviceForm.subServices];
                                updated[idx] = { ...updated[idx], featuresHeading: e.target.value };
                                setServiceForm({ ...serviceForm, subServices: updated });
                              }}
                              placeholder="Key Deliverables & Capabilities:"
                              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Bottom CTA Title</label>
                            <input
                              type="text"
                              value={sub.ctaTitle || ""}
                              onChange={(e) => {
                                const updated = [...serviceForm.subServices];
                                updated[idx] = { ...updated[idx], ctaTitle: e.target.value };
                                setServiceForm({ ...serviceForm, subServices: updated });
                              }}
                              placeholder={`Ready to Get Started with ${sub.name}?`}
                              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] outline-none"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Primary CTA Button Text</label>
                            <input
                              type="text"
                              value={sub.overviewPrimaryCtaText || ""}
                              onChange={(e) => {
                                const updated = [...serviceForm.subServices];
                                updated[idx] = {
                                  ...updated[idx],
                                  overviewPrimaryCtaText: e.target.value,
                                  heroPrimaryCtaText: e.target.value,
                                };
                                setServiceForm({ ...serviceForm, subServices: updated });
                              }}
                              placeholder="Order Free Sample Edit"
                              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Secondary CTA Button Text</label>
                            <input
                              type="text"
                              value={sub.overviewSecondaryCtaText || ""}
                              onChange={(e) => {
                                const updated = [...serviceForm.subServices];
                                updated[idx] = {
                                  ...updated[idx],
                                  overviewSecondaryCtaText: e.target.value,
                                  heroSecondaryCtaText: e.target.value,
                                };
                                setServiceForm({ ...serviceForm, subServices: updated });
                              }}
                              placeholder="Sample Gallery"
                              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 5: Deliverables & Key Benefits */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-slate-100 pt-6 text-xs">
            {/* Deliverables */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs font-bold">5</span>
                <label className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
                  Deliverables (Comma-Separated)
                </label>
              </div>
              <textarea
                rows={3}
                value={serviceForm.deliverables?.join(", ") || ""}
                onChange={(e) =>
                  setServiceForm({
                    ...serviceForm,
                    deliverables: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                placeholder="High-Res JPEG, Layered PSD, TIFF, Transparent PNG"
              />
              <div className="flex flex-wrap gap-1.5">
                {serviceForm.deliverables?.map((d, i) => (
                  <span key={i} className="px-2.5 py-1 bg-[#FAF5FB] text-[#331638] border border-[#E5D4E8] rounded-lg font-bold text-[11px]">
                    {d}
                  </span>
                ))}
              </div>
            </div>

            {/* Key Benefits */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#F3E8F6] text-[#331638] flex items-center justify-center text-xs font-bold">6</span>
                <label className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
                  Key Benefits (Comma-Separated)
                </label>
              </div>
              <textarea
                rows={3}
                value={serviceForm.keyBenefits?.join(", ") || ""}
                onChange={(e) =>
                  setServiceForm({
                    ...serviceForm,
                    keyBenefits: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-medium border border-slate-300 rounded-xl focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 shadow-sm outline-none transition-all"
                placeholder="100% Quality Output, 12h Express Delivery, Unlimited Revisions"
              />
              <div className="flex flex-wrap gap-1.5">
                {serviceForm.keyBenefits?.map((b, i) => (
                  <span key={i} className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg font-bold text-[11px]">
                    {b}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Save Bar */}
          <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <i className="fa-solid fa-circle-info text-[#331638]"></i>
              <span>Saving updates /{serviceForm.slug} in the database live.</span>
            </div>
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#331638] to-[#5B2866] hover:from-[#4A2052] hover:to-[#6B3278] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-[#331638]/20 transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <i className={`fa-solid ${saving ? "fa-spinner fa-spin" : "fa-floppy-disk"}`}></i>
              <span>{saving ? "Saving Changes..." : `Save ${serviceForm.name}`}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center text-slate-400">
          <p>No service selected. Click Add Service Page above.</p>
        </div>
      )}
        </>
      )}
    </div>
  );
};
