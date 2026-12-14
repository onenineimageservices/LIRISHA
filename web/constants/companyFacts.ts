/**
 * Official Company Fact Sheet for One Nine Image Services.
 *
 * Single source of truth for company metrics, turnaround SLAs,
 * free sample policy, and verified contact channels across the site.
 */
export const COMPANY_FACTS = {
  brandName: "One Nine Image Services",
  brandAltName: "One Nine Image Editing Services",
  shortBrandName: "One Nine",
  siteUrl: "https://www.onenineimageservices.com",

  contact: {
    email: "info@onenineimageservices.com",
    phone: "+91 7719191992",
    whatsappNumber: "+91 7719191992",
    supportHours: "24 Hours / 7 Days a Week Support",
    headquarters: {
      id: "loc-india",
      title: "INDIA",
      address:
        "No 9, 1st Floor, KVN Complex, NRI Layout Main Road, Ramamurthy Nagar, Bangalore - 560016",
      countryCode: "IN",
      phone: "+91 7719191992",
    },
  },

  metrics: {
    experienceYears: "7+",
    experienceLabel: "Years Experience",
    teamSize: "50+",
    teamLabel: "50+ Adobe Certified Artists",
    retouchersLabel: "Dedicated Retouchers",
    certifiedArtistsTitle: "50+ Certified Artists",
    imageVolume: "5M+",
    imageVolumeLabel: "Frames Delivered",
    imagesEditedLabel: "Images Edited",
    qaAccuracy: "99.5%",
    qaLabel: "First-Pass QA",
  },

  turnaround: {
    standard: "12–24 hours",
    standardCompact: "12–24h",
    rush: "6–12 hours",
    rushBadge: "12–24h Rush Turnaround",
  },

  samplePolicy: {
    freeImageCount: 5,
    ctaLabel: "Claim 5 Free Edits",
    badgeValue: "5 Free",
    badgeLabel: "Sample Edits",
    shortLabel: "5 Free Sample Edits",
    summary:
      "Send up to 5 sample images for a 100% free trial edit with zero obligation, delivered within 12–24 hours.",
  },
} as const;
