import type { Metadata } from "next";
import { SubServiceDetailContent } from "@/components/smartphoto/SubServiceDetailContent";

export const metadata: Metadata = {
  title: "Real Estate Sky Replacement & Twilight Services | One Nine",
  description:
    "Swap dull grey skies for bright blue skies or dramatic golden hour sunsets. Day to dusk virtual twilight conversions that captivate real estate buyers.",
};

export default function SkyReplacementPage() {
  return (
    <SubServiceDetailContent
      categorySlug="real-estate"
      subServiceSlug="sky-replacement"
      title="Sky Replacement & Twilight Conversion"
      tagline="Day-to-Dusk Sunset Conversions & Radiant Blue Sky Replacements"
      description="Never let cloudy weather ruin a scheduled listing photoshoot. We swap overexposed white or dreary overcast skies with radiant blue sunny skies or moody dusk twilights, adjusting ground lighting, window warmth, and outdoor lamps accordingly."
      beforeSrc="https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492528/onenine/migrated/portfolio/real_estate/sky_replacement/2.jpg"
      afterSrc="https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492544/onenine/migrated/portfolio/real_estate/sky_replacement/2a.jpg"
      features={[
        "Day to dusk virtual twilight conversion",
        "Interior and exterior warm lighting turn-on simulation",
        "Fine tree foliage edge masking with zero halo",
        "Sunset, golden hour, and clear blue sky library options",
        "Water reflection mirroring for lakes and pools",
        "12-hour turnaround"
      ]}
    />
  );
}
