export interface SubServiceItem {
  id: string;
  name: string;
  description: string;
  link: string;
  iconClass?: string;
  features?: string[];
  tagline?: string;
  beforeSrc?: string;
  afterSrc?: string;
  isActive?: boolean;
  enable360?: boolean;
  panorama360Src?: string;
  panorama360BeforeSrc?: string;
  panorama360Placement?: "tab" | "replace" | string;
  heroBadge?: string;
  heroPrimaryCtaText?: string;
  heroPrimaryCtaLink?: string;
  heroSecondaryCtaText?: string;
  heroSecondaryCtaLink?: string;
  overviewEyebrow?: string;
  overviewHeading?: string;
  secondaryDesc?: string;
  featuresHeading?: string;
  overviewPrimaryCtaText?: string;
  overviewPrimaryCtaLink?: string;
  overviewSecondaryCtaText?: string;
  overviewSecondaryCtaLink?: string;
  beforeBadge?: string;
  afterBadge?: string;
  slideLeftHint?: string;
  slideRightHint?: string;
  siblingsHeading?: string;
  siblingsSubtitle?: string;
  siblingsLinkText?: string;
  ctaBadge?: string;
  ctaTitle?: string;
  ctaDescription?: string;
  ctaButtonText?: string;
  ctaButtonLink?: string;
  ctaSecondaryText?: string;
  ctaSecondaryLink?: string;
}

export interface ServiceCategory {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  shortDesc: string;
  fullDesc: string;
  iconClass: string;
  heroImage: string;
  beforeSrc: string;
  afterSrc: string;
  beforeAlt: string;
  afterAlt: string;
  subServices: SubServiceItem[];
  turnaroundTime: string;
  deliverables: string[];
  keyBenefits: string[];
  displayOrder?: number;
  isActive?: boolean;
  enable360?: boolean;
  panorama360Src?: string;
  panorama360BeforeSrc?: string;
  panorama360Placement?: "tab" | "below" | "replace" | string;
}

export interface ResourceArticle {
  id: string;
  slug: string;
  category: "Articles" | "Case Studies" | "Blog" | "Guides" | string;
  title: string;
  excerpt: string;
  content?: string;
  date: string;
  author: string;
  readTime: string;
  image: string;
  link: string;
  tags: string[];
  metrics?: { label: string; value: string }[];
  clientDetails?: {
    client: string;
    industry: string;
    location: string;
    challenge: string;
    solution: string;
    results: string[];
  };
}

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
  location: string;
  avatar: string;
  rating: number;
  projectType: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  beforeSrc: string;
  beforeAlt: string;
  afterSrc: string;
  afterAlt: string;
  ctaText?: string;
  ctaLink?: string;
  viewMode?: "comparison" | "360";
  panoramaSrc?: string;
  panoramaBeforeSrc?: string;
}

export interface GalleryTab {
  id: string;
  name: string;
  items: GalleryItem[];
  displayOrder?: number;
}

export interface Portfolio360TabConfig {
  enabled: boolean;
  tabLabel: string;
  tabIcon: string;
  heading?: string;
  subtitle?: string;
  autoRotate?: boolean;
  tabOrder?: number;
  mappedCategoryIds: Record<string, boolean>;
}

export interface PageHero {
  title?: string;
  tagline?: string;
  image?: string;
  ctaText?: string;
  ctaLink?: string;
  badge?: string;
  [key: string]: any;
}

export interface PageSection {
  type: string;
  title?: string;
  content?: string;
  items?: any[];
  [key: string]: any;
}

export interface PageContent {
  slug: string;
  title: string;
  metaDescription?: string;
  hero?: PageHero;
  sections?: PageSection[];
  updatedAt?: string;
}

export interface SiteSettingItem {
  value: string;
  metadata?: {
    label?: string;
    description?: string;
    [key: string]: any;
  };
  updatedAt?: string;
}

export type SiteSettingsMap = Record<string, SiteSettingItem>;

export interface AuditLogItem {
  id: number;
  entityType: string;
  entityId: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "BULK_UPDATE" | "UPLOAD" | string;
  summary: string;
  bdata: any;
  adata: any;
  changedByUserId: number | null;
  changedByEmail: string;
  changedByName: string;
  changedByRole: string;
  ipAddress: string;
  forwardedFor: string;
  userAgent: string;
  requestMethod: string;
  requestPath: string;
  createdAt: string;
}

export interface AuditLogListResponse {
  items: AuditLogItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
