import type { Metadata } from "next";
import { SubServiceDetailContent } from "@/components/smartphoto/SubServiceDetailContent";

export const metadata: Metadata = {
  title: "Real Estate HDR Blending Corrections | One Nine",
  description:
    "Manual multi-exposure HDR blending for interior real estate photography. Window pull exposure masking, flambient blending, and natural lighting harmony.",
};

export default function RealEstateHdrBlendingPage() {
  return (
    <SubServiceDetailContent
      categorySlug="real-estate"
      subServiceSlug="hdr-blending-corrections"
      title="HDR Blending Corrections"
      tagline="Multi-Bracket Exposure Fusion with Window Pull Clarity"
      description="Fuse 3, 5, or 7 bracketed exposures into one naturally balanced image. We blend ambient lighting with flash shots (flambient) and mask outdoor window views perfectly, eliminating harsh flash reflections and dark ceiling shadows."
      beforeSrc="https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492434/onenine/migrated/portfolio/real_estate/hdr_blending/07-Front_Facade.jpg"
      afterSrc="https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492467/onenine/migrated/portfolio/real_estate/hdr_blending/07-Front_Facade_1.jpg"
      features={[
        "Window-pull exposure masking for crisp outdoor views",
        "Color cast neutralization from mixed tungsten & daylight bulbs",
        "Flash reflection removal on wood floors & glass tables",
        "Ceiling shadow brightening and shadow recovery",
        "Vertical line straightening and distortion fix",
        "Overnight batch turnaround"
      ]}
    />
  );
}
