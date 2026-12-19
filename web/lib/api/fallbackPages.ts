import type {
  GalleryTab,
  PageContent,
  ServiceCategory,
  SiteSettingsMap,
} from "@/types/content";
import { COMPANY_FACTS } from "@/constants/companyFacts";
import { FALLBACK_SERVICES } from "./fallbackServices";

export const FALLBACK_SETTINGS: SiteSettingsMap = {
  site_name: { value: COMPANY_FACTS.brandName },
  site_tagline: { value: "Outsource Image Editing Services" },
  site_logo: { value: "/images/onenine-logo-dark.png" },
  site_footer_logo: { value: "/images/logo-white.png" },
  site_favicon: { value: "/favicon.png?v=2" },
  contact_phone: { value: COMPANY_FACTS.contact.phone },
  contact_email: { value: COMPANY_FACTS.contact.email },
  contact_whatsapp: { value: COMPANY_FACTS.contact.whatsappNumber },
  footer_locations_json: {
    value: JSON.stringify([COMPANY_FACTS.contact.headquarters]),
  },
};

export const FALLBACK_GALLERY_TABS: GalleryTab[] = [
  {
    id: "tab-real-estate",
    name: "Real Estate",
    displayOrder: 0,
    items: [
      {
        id: "re-1",
        title: "HDR Exposure Blending",
        afterAlt: "HDR Exterior After Blending",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492467/onenine/migrated/portfolio/real_estate/hdr_blending/07-Front_Facade_1.jpg",
        beforeAlt: "HDR Exterior Before Retouching",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492434/onenine/migrated/portfolio/real_estate/hdr_blending/07-Front_Facade.jpg",
      },
      {
        id: "re-2",
        title: "Interior Window Pull & HDR",
        afterAlt: "Interior After Window Pull",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492485/onenine/migrated/portfolio/real_estate/hdr_blending/56_Hanson_St_Internals-12a.jpg",
        beforeAlt: "Interior Before Window Pull",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492475/onenine/migrated/portfolio/real_estate/hdr_blending/56_Hanson_St_Internals-12.jpg",
      },
      {
        id: "re-3",
        title: "Day to Dusk (Virtual Twilight)",
        afterAlt: "Evening Virtual Twilight Transformation",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492338/onenine/migrated/portfolio/real_estate/day_to_dusk/Real_Estate11_1.jpg",
        beforeAlt: "Daytime House Before Twilight",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492334/onenine/migrated/portfolio/real_estate/day_to_dusk/Real_Estate11.jpg",
      },
      {
        id: "re-4",
        title: "Digital Declutter & Furniture Removal",
        afterAlt: "Clean Decluttered Room After",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492357/onenine/migrated/portfolio/real_estate/digital_declutter/26_-_526_E_Santa_Clara_Ave_1.jpg",
        beforeAlt: "Room with Clutter Before",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492348/onenine/migrated/portfolio/real_estate/digital_declutter/26_-_526_E_Santa_Clara_Ave.jpg",
      },
      {
        id: "re-5",
        title: "Aerial Drone Retouching",
        afterAlt: "Crisp Aerial Photo After Enhancements",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492330/onenine/migrated/portfolio/real_estate/aerial_editing/Victoria_Delta-138_Ed.jpg",
        beforeAlt: "Aerial Photo Before Haze Removal",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492318/onenine/migrated/portfolio/real_estate/aerial_editing/Victoria_Delta-138.jpg",
      },
      {
        id: "re-6",
        title: "Sky Replacement",
        afterAlt: "Vibrant Blue Sky After Replacement",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492544/onenine/migrated/portfolio/real_estate/sky_replacement/2a.jpg",
        beforeAlt: "Overcast Sky Before Replacement",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492528/onenine/migrated/portfolio/real_estate/sky_replacement/2.jpg",
      },
      {
        id: "re-7",
        title: "Virtual Staging",
        afterAlt: "Furnished Modern Room After Staging",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492637/onenine/migrated/portfolio/real_estate/virtual_staging/028A1339_final.jpg",
        beforeAlt: "Vacant Room Before Staging",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492616/onenine/migrated/portfolio/real_estate/virtual_staging/028A1339.jpg",
      },
      {
        id: "re-8",
        title: "Virtual Renovation",
        afterAlt: "Modern Architectural Renovation After",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492581/onenine/migrated/portfolio/real_estate/virtual_renovation/08_FInal.jpg",
        beforeAlt: "Outdated Interior Before Renovation",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492560/onenine/migrated/portfolio/real_estate/virtual_renovation/08.jpg",
      },
      {
        id: "re-10",
        title: "2D Floor Plan Conversion",
        afterAlt: "Clean 2D Floor Plan Schematic",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492406/onenine/migrated/portfolio/real_estate/floor_plans/2d1a.jpg",
        beforeAlt: "Rough Blueprint Before Drafting",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492401/onenine/migrated/portfolio/real_estate/floor_plans/2d1.jpg",
      },
      {
        id: "re-11",
        title: "3D Floor Plan Rendering",
        afterAlt: "Textured 3D Floor Plan Isometric",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492425/onenine/migrated/portfolio/real_estate/floor_plans/3DPlan_After1a.jpg",
        beforeAlt: "Floor Layout Before 3D Rendering",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492410/onenine/migrated/portfolio/real_estate/floor_plans/3DPlan_After1.jpg",
      },
      {
        id: "re-9",
        title: "360 Panorama Enhancement",
        afterAlt: "Stitched & Balanced 360 Panorama",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492249/onenine/migrated/portfolio/real_estate/360_enhancement/R0011258_20220813120525_panoa.jpg",
        viewMode: "360",
        beforeAlt: "Raw 360 Panorama Capture",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492224/onenine/migrated/portfolio/real_estate/360_enhancement/R0011258_20220813120525.jpg",
        panoramaSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492249/onenine/migrated/portfolio/real_estate/360_enhancement/R0011258_20220813120525_panoa.jpg",
        panoramaBeforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492224/onenine/migrated/portfolio/real_estate/360_enhancement/R0011258_20220813120525.jpg",
      },
      {
        id: "re-360-bedroom1",
        title: "360° Virtual Staging — Modern Bedroom",
        afterAlt: "360° Virtual Staging — Modern Bedroom After",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492290/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1_final.jpg",
        viewMode: "360",
        beforeAlt: "360° Virtual Staging — Modern Bedroom Before",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492283/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1.jpg",
        panoramaSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492290/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1_final.jpg",
        panoramaBeforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492283/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1.jpg",
      },
      {
        id: "re-360-masterbedroom",
        title: "360° Virtual Staging — Master Suite",
        afterAlt: "360° Virtual Staging — Master Suite After",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498167/onenine/migrated/portfolio/real_estate/360_virtual_staging/masterbedroom_final.jpg",
        viewMode: "360",
        beforeAlt: "360° Virtual Staging — Master Suite Before",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498160/onenine/migrated/portfolio/real_estate/360_virtual_staging/masterbedroom.jpg",
        panoramaSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498167/onenine/migrated/portfolio/real_estate/360_virtual_staging/masterbedroom_final.jpg",
        panoramaBeforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797498160/onenine/migrated/portfolio/real_estate/360_virtual_staging/masterbedroom.jpg",
      },
      {
        id: "re-360-kitchen-living",
        title: "360° Virtual Staging — Kitchen & Living Room",
        afterAlt: "360° Virtual Staging — Kitchen & Living Room After",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492304/onenine/migrated/portfolio/real_estate/360_virtual_staging/kitchen.livingroompano_final.jpg",
        viewMode: "360",
        beforeAlt: "360° Virtual Staging — Kitchen & Living Room Before",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492296/onenine/migrated/portfolio/real_estate/360_virtual_staging/kitchen.livingroompano.jpg",
        panoramaSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492304/onenine/migrated/portfolio/real_estate/360_virtual_staging/kitchen.livingroompano_final.jpg",
        panoramaBeforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492296/onenine/migrated/portfolio/real_estate/360_virtual_staging/kitchen.livingroompano.jpg",
      },
    ],
  },
  {
    id: "tab-clipping",
    name: "Image Clipping & Masking",
    displayOrder: 1,
    items: [
      {
        id: "clip-1",
        title: "Background Removal Services (Pure White)",
        afterAlt: "Isolated Product on Pure White Background",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492011/onenine/migrated/portfolio/clipping/1_2.jpg",
        beforeAlt: "Product on Busy Studio Background",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492008/onenine/migrated/portfolio/clipping/1_1.jpg",
      },
      {
        id: "clip-2",
        title: "Commercial Footwear Cutout",
        afterAlt: "Shoe Cutout on Clean White with Natural Shadow",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492025/onenine/migrated/portfolio/clipping/2_3.jpg",
        beforeAlt: "Shoe Photo Before Cutout",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492020/onenine/migrated/portfolio/clipping/2_1.jpg",
      },
      {
        id: "clip-3",
        title: "Vector Pen Tool Clipping Path",
        afterAlt: "Hand-Drawn Vector Path Sub-Pixel Cutout",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492120/onenine/migrated/portfolio/clipping/DETAIL_-_PREMIUM_-_1_Clipped.jpg",
        beforeAlt: "High Complexity Edge Before Path",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492092/onenine/migrated/portfolio/clipping/DETAIL_-_PREMIUM_-_1.jpg",
      },
    ],
  },
  {
    id: "tab-portrait",
    name: "Portrait Editing Services",
    displayOrder: 2,
    items: [
      {
        id: "port-1",
        title: "Natural Skin Smoothing & Blemish Removal",
        afterAlt: "Pore-Preserved Skin Frequency Separation",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492141/onenine/migrated/portfolio/portrait_editing/1a.jpg",
        beforeAlt: "Raw Portrait Before Retouching",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492124/onenine/migrated/portfolio/portrait_editing/1.jpg",
      },
      {
        id: "port-2",
        title: "High-End Beauty & Magazine Retouching",
        afterAlt: "Refined Editorial Beauty Retouch",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492153/onenine/migrated/portfolio/portrait_editing/DSC02703_1.jpg",
        beforeAlt: "Close-up Beauty Portrait Before",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492147/onenine/migrated/portfolio/portrait_editing/DSC02703.jpg",
      },
    ],
  },
  {
    id: "tab-wedding",
    name: "Wedding Photo Post Processing",
    displayOrder: 3,
    items: [
      {
        id: "wed-1",
        title: "Hero Bride & Groom Beauty Retouching",
        afterAlt: "Warm Romantic Wedding Color Grade & Skin Smoothing",
        afterSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492180/onenine/migrated/portfolio/portrait_editing/DSC_5619_1.jpg",
        beforeAlt: "Wedding Portrait Before Color Correction",
        beforeSrc:
          "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492174/onenine/migrated/portfolio/portrait_editing/DSC_5619.jpg",
      },
    ],
  },
];

export const FALLBACK_PAGES: Record<string, PageContent> = {
  home: {
    slug: "home",
    title: "Outsource Photo Editing Services Company | One Nine",
    metaDescription:
      "One Nine Image Services provides real estate HDR blending, 360 virtual staging, clipping path, portrait retouching, and e-commerce product editing with 12-24 hr turnaround.",
    hero: {
      slides: [
        {
          id: 1,
          image: "/images/homepage/banner-1.webp",
          category: "Image Editing",
          title: "Professional Image Editing Services",
          description:
            "One Nine is a trusted outsource image editing service with 50+ dedicated Adobe-certified artists, serving clients globally. Fast 12-24 hour delivery and 99.5% first-pass QA accuracy.",
          link: "/real-estate",
          alt: "Professional Image Editing Services",
        },
        {
          id: 2,
          image: "/images/homepage/banner-2.webp",
          category: "Portrait Editing",
          title: "Portrait Photo Editing Services",
          description:
            "Scalable and professional portrait photo editing services that ensure brand consistency across executive and studio profiles.",
          link: "/portrait",
          alt: "Portrait Photo Editing Services",
        },
        {
          id: 3,
          image: "/images/homepage/banner-3.webp",
          category: "Ecommerce Photo Editing",
          title: "Ecommerce Photo Editing Services",
          description:
            "Fast, cost-effective E-Commerce Photo Editing Services specializing in product photo retouching for Amazon, Shopify, and global marketplaces.",
          link: "/ecommerce",
          alt: "Ecommerce Photo Editing Services",
        },
      ],
    },
    sections: [
      {
        type: "services_showcase",
        headingLine1: "Our Professional",
        headingLine2: "Image Editing Services",
        items: [
          {
            id: "real-estate",
            title: "Real Estate Image Editing",
            link: "/real-estate",
            image:
              "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492467/onenine/migrated/portfolio/real_estate/hdr_blending/07-Front_Facade_1.jpg",
            alt: "Real Estate Image Editing Services",
            tagline: "High-impact MLS HDR bracket blending, twilight & virtual staging",
            iconClass: "fa-solid fa-house-chimney",
          },
          {
            id: "ecommerce",
            title: "E-Commerce Image Editing",
            link: "/ecommerce",
            image:
              "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492683/onenine/migrated/images/homepage/ecommerce-image-editing.webp",
            alt: "E-Commerce Image Editing Services",
            tagline: "Pure white #FFFFFF backgrounds, shadows & catalog optimization",
            iconClass: "fa-solid fa-cart-shopping",
          },
          {
            id: "image-clipping",
            title: "Image Clipping Services",
            link: "/image-clipping",
            image:
              "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492011/onenine/migrated/portfolio/clipping/1_2.jpg",
            alt: "Image Clipping Services",
            tagline: "Handcrafted Photoshop pen tool clipping paths & background removal",
            iconClass: "fa-solid fa-scissors",
          },
          {
            id: "portrait",
            title: "Portrait Editing Services",
            link: "/portrait",
            image:
              "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492141/onenine/migrated/portfolio/portrait_editing/1a.jpg",
            alt: "Portrait Editing Services",
            tagline: "Magazine-grade skin retouching that preserves authentic pore texture",
            iconClass: "fa-solid fa-user-check",
          },
          {
            id: "wedding",
            title: "Wedding Photo Post Processing",
            link: "/wedding-photo-post-processing",
            image:
              "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492180/onenine/migrated/portfolio/portrait_editing/DSC_5619_1.jpg",
            alt: "Wedding Photo Post Processing",
            tagline: "High-volume RAW culling, custom Lightroom presets & hero retouching",
            iconClass: "fa-solid fa-camera-retro",
          },
        ],
      },
    ],
  },
  "sample-images": {
    slug: "sample-images",
    title: "Sample Images & Portfolio Gallery | One Nine",
    metaDescription:
      "Sample images for real estate HDR, 360 virtual staging, image clipping, portrait retouching, and wedding imaging services from One Nine.",
    hero: {
      badge: "Retouching Portfolio & Deliverables",
      icon: "fa-solid fa-images",
      title: "Sample Image Gallery",
      tagline:
        "Explore side-by-side interactive before-and-after comparisons across our professional post-production specialties.",
    },
    sections: [],
  },
  services: {
    slug: "services",
    title: "Professional Image Editing Services | One Nine",
    metaDescription:
      "Explore full-spectrum image editing solutions delivered by Adobe-certified specialists.",
    hero: {
      badge: "Professional Image Editing",
      icon: "fa-solid fa-wand-magic-sparkles",
      title: "Image Editing Services",
      tagline:
        "Enterprise-grade photo editing, retouching, clipping, and restoration solutions delivered by Adobe-certified specialists.",
    },
    sections: [],
  },
  "about-us": {
    slug: "about-us",
    title: "About One Nine Image Editing Services | Dedicated Post-Production Studio",
    metaDescription:
      "Discover how One Nine Image Editing Services combines senior retouching artists, calibrated color workflows, and 12-24 hour global turnaround.",
    hero: {
      badge: "ONE NINE IMAGE EDITING SERVICES",
      badgeIcon: "fa-solid fa-layer-group",
      title: "Built for Visual Teams That Never Miss a Launch",
      tagline:
        "One Nine Image Editing Services is your dedicated off-site post-production partner—turning raw captures into publication-ready imagery in 12 to 24 hours.",
      image: "/images/about/about-banner-540x671.webp",
      ctaText: "Start 5 Free Trial Edits",
      ctaLink: "/contact-us",
    },
    sections: [],
  },
  "contact-us": {
    slug: "contact-us",
    title: "Contact One Nine",
    metaDescription:
      "Get in touch with One Nine for professional image editing requests, free sample edits, and custom quote inquiries.",
    hero: {
      title: "Contact Us",
      tagline: "Send up to 5 free sample photos for a tailored post-production test edit.",
    },
    sections: [],
  },
};

export function getStaticFallbackPage(slug: string): PageContent | null {
  return FALLBACK_PAGES[slug] || null;
}

export function getStaticFallbackServiceBySlug(
  identifier: string
): ServiceCategory | null {
  const clean = (identifier || "").trim().toLowerCase();
  if (!clean) return null;
  return (
    FALLBACK_SERVICES.find(
      (s) => s.slug.toLowerCase() === clean || s.id.toLowerCase() === clean
    ) || null
  );
}
