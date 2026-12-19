import type { Metadata } from "next";
import { SubServiceDetailContent } from "@/components/smartphoto/SubServiceDetailContent";

export const metadata: Metadata = {
  title: "Real Estate Photo Corrections & Decluttering | One Nine",
  description:
    "Erase distracting personal clutter, cars, cords, garbage cans, and furniture from real estate photos for a clean, spacious presentation.",
};

export default function RealEstatePhotoCorrectionsPage() {
  return (
    <SubServiceDetailContent
      categorySlug="real-estate"
      subServiceSlug="photo-corrections"
      title="Real Estate Photo Corrections & Decluttering"
      tagline="Digital Staging, Item Removal & Architectural Perspective Corrections"
      description="Erase unsightly items that distract potential buyers. We remove refrigerator magnets, pet beds, power cords, driveway cars, trash bins, and wall patches, reconstructing background textures cleanly."
      beforeSrc="https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492348/onenine/migrated/portfolio/real_estate/digital_declutter/26_-_526_E_Santa_Clara_Ave.jpg"
      afterSrc="https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492357/onenine/migrated/portfolio/real_estate/digital_declutter/26_-_526_E_Santa_Clara_Ave_1.jpg"
      features={[
        "Personal clutter & family photo removal",
        "Driveway vehicle & trash bin erasure",
        "TV screen replacement with scenic imagery",
        "Fireplace fire & flame addition",
        "Wall crack and drywall repair simulation",
        "12-hour turnaround"
      ]}
    />
  );
}
