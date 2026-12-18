import * as React from "react";
import { GsapSmoothScrollRoot } from "@/components/home/GsapSmoothScrollRoot";
import { HeroCanvasStage } from "@/components/home/HeroCanvasStage";
import { ProductCinemaReel } from "@/components/home/ProductCinemaReel";
import { HorizontalShowcaseTrack } from "@/components/home/HorizontalShowcaseTrack";
import { VelocitySpecSection } from "@/components/home/VelocitySpecSection";
import { ClosingHorizon } from "@/components/home/ClosingHorizon";

export default function MarketingHomePage() {
  return (
    <GsapSmoothScrollRoot>
      <div
        data-theme="light"
        className="flex flex-col w-full overflow-x-clip bg-[#F7F7F3] text-[#173D32]"
      >
        <HeroCanvasStage />
        <ProductCinemaReel />
        <HorizontalShowcaseTrack />
        <VelocitySpecSection />
        <ClosingHorizon />
      </div>
    </GsapSmoothScrollRoot>
  );
}
