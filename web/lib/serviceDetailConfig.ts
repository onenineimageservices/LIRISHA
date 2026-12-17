import type { PageContent } from "@/types/content";

export interface ServiceMetricCard {
  label: string;
  value: string;
}

export interface ServiceDetailConfig {
  heroBadge: string;
  heroPrimaryCtaText: string;
  heroPrimaryCtaLink: string;
  heroSecondaryCtaText: string;
  heroSecondaryCtaLink: string;
  overviewBadge: string;
  overviewHeading: string;
  secondaryDesc: string;
  turnaroundLabel: string;
  formatLabel: string;
  formatValue: string;
  qualityLabel: string;
  qualityValue: string;
  extraMetrics: ServiceMetricCard[];
  overviewPrimaryCtaText: string;
  overviewPrimaryCtaLink: string;
  overviewSecondaryCtaText: string;
  overviewSecondaryCtaLink: string;
  beforeBadge: string;
  afterBadge: string;
  slideLeftHint: string;
  slideRightHint: string;
  subServicesBadge: string;
  subServicesHeading: string;
  subServicesSubtitle: string;
  subCardPrimaryLinkText: string;
  subCardSecondaryLinkText: string;
  deliverablesHeading: string;
  deliverablesSubtitle: string;
  specCardHeading: string;
  specCardDescription: string;
  specCardButtonText: string;
  specCardButtonLink: string;
  bottomCtaBadge: string;
  bottomCtaTitle: string;
  bottomCtaDescription: string;
  bottomCtaPrimaryText: string;
  bottomCtaPrimaryLink: string;
  bottomCtaSecondaryText: string;
  bottomCtaSecondaryLink: string;
}

export interface ServiceDetailConfigsSectionData {
  defaults: ServiceDetailConfig;
  byService: Record<string, Partial<ServiceDetailConfig>>;
}

export const DEFAULT_SERVICE_DETAIL_CONFIG: ServiceDetailConfig = {
  heroBadge: "Professional Image Editing",
  heroPrimaryCtaText: "Request Free Pilot Trial",
  heroPrimaryCtaLink: "/contact-us",
  heroSecondaryCtaText: "Sample Gallery",
  heroSecondaryCtaLink: "/sample-images",
  overviewBadge: "Overview & Value",
  overviewHeading: "Scale Your Production Without Compromising on Quality",
  secondaryDesc:
    "One Nine acts as a seamless extension of your in-house creative team. Our dedicated Adobe-certified specialists execute pixel-level adjustments while maintaining rigorous turnaround SLAs.",
  turnaroundLabel: "Turnaround",
  formatLabel: "Format",
  formatValue: "PSD / TIFF / JPG",
  qualityLabel: "Quality SLA",
  qualityValue: "99.4% Pass",
  extraMetrics: [],
  overviewPrimaryCtaText: "Request Free Pilot Trial",
  overviewPrimaryCtaLink: "/contact-us",
  overviewSecondaryCtaText: "View Sample Images",
  overviewSecondaryCtaLink: "/sample-images",
  beforeBadge: "BEFORE",
  afterBadge: "AFTER",
  slideLeftHint: "◀ Slide Left: BEFORE",
  slideRightHint: "Slide Right: AFTER ▶",
  subServicesBadge: "Specialized Sub-Services",
  subServicesHeading: "Included {name} Solutions",
  subServicesSubtitle:
    "Customized post-production options designed to meet your specific commercial requirements.",
  subCardPrimaryLinkText: "View Details",
  subCardSecondaryLinkText: "Get Quote",
  deliverablesHeading: "Deliverables & Technical Standards",
  deliverablesSubtitle:
    "All files are processed using genuine Adobe Creative Cloud licenses, color-calibrated IPS displays, and strict color-space management (sRGB, Adobe RGB 1998, or CMYK).",
  specCardHeading: "Need a Custom Specification?",
  specCardDescription:
    "We routinely build customized batch actions, specific naming conventions, and layer structures tailored to our clients' automated publishing pipelines.",
  specCardButtonText: "Discuss Custom Workflow",
  specCardButtonLink: "/contact-us",
  bottomCtaBadge: "Dedicated Studio Team",
  bottomCtaTitle: "Ready to Outsource {name}?",
  bottomCtaDescription:
    "Get started with a free sample test edit and dedicated account manager support within 12 hours.",
  bottomCtaPrimaryText: "Get Free Quote & Sample",
  bottomCtaPrimaryLink: "/contact-us",
  bottomCtaSecondaryText: "View Sample Gallery",
  bottomCtaSecondaryLink: "/sample-images",
};

export function extractServiceDetailConfigs(
  servicesPage?: PageContent | null
): ServiceDetailConfigsSectionData {
  const sec = servicesPage?.sections?.find(
    (s: any) => s.type === "service_detail_configs"
  );
  const savedDefaults =
    sec?.defaults && typeof sec.defaults === "object" ? sec.defaults : {};
  const byService =
    sec?.byService && typeof sec.byService === "object" ? sec.byService : {};

  return {
    defaults: {
      ...DEFAULT_SERVICE_DETAIL_CONFIG,
      ...savedDefaults,
      extraMetrics: Array.isArray(savedDefaults.extraMetrics)
        ? savedDefaults.extraMetrics
        : DEFAULT_SERVICE_DETAIL_CONFIG.extraMetrics,
    },
    byService,
  };
}

export function resolveServiceDetailConfig(
  servicesPage: PageContent | null | undefined,
  serviceId?: string,
  serviceSlug?: string
): ServiceDetailConfig {
  const { defaults, byService } = extractServiceDetailConfigs(servicesPage);
  const override =
    (serviceId && byService[serviceId]) ||
    (serviceSlug && byService[serviceSlug]) ||
    {};

  const cleanOverride: Partial<ServiceDetailConfig> = {};
  for (const [k, v] of Object.entries(override)) {
    if (v !== undefined && v !== null && v !== "") {
      (cleanOverride as any)[k] = v;
    }
  }

  return {
    ...defaults,
    ...cleanOverride,
    extraMetrics: Array.isArray(override.extraMetrics)
      ? override.extraMetrics
      : defaults.extraMetrics,
  };
}

export function interpolateServiceName(template: string, serviceName: string): string {
  return (template || "").replace(/\{name\}/gi, serviceName);
}
