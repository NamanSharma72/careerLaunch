import { Compass } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BrandLoaderProps {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}

export function BrandLoader({
  label = "Calibrating your workspace",
  fullScreen = true,
  className,
}: BrandLoaderProps) {
  return (
    <div
      data-theme="light"
      className={cn(
        "flex items-center justify-center p-6 bg-[#FAFAF5] text-[#173D32]",
        fullScreen ? "min-h-screen w-full" : "min-h-[420px] w-full rounded-2xl",
        className
      )}
    >
      <div className="flex flex-col items-center gap-5 select-none">
        {/* Orbital Compass Emblem */}
        <div className="relative flex items-center justify-center size-24">
          {/* Ambient Sage Halo */}
          <div className="absolute inset-2 rounded-full bg-[#A3D977]/25 blur-xl animate-pulse" />

          {/* Outer Dashed Orbit + Satellite Dot */}
          <div className="absolute inset-0 rounded-full border border-dashed border-[#A3D977] animate-[spin_9s_linear_infinite]">
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 size-2.5 rounded-full bg-[#4E8C2B] ring-2 ring-[#FAFAF5]" />
          </div>

          {/* Inner Counter-Rotating Arc */}
          <div className="absolute inset-2.5 rounded-full border-2 border-[#DCEAD2] border-t-[#173D32] border-r-[#A3D977] animate-[spin_1.4s_cubic-bezier(0.65,0,0.35,1)_infinite]" />

          {/* Center Pine Badge */}
          <div className="relative flex items-center justify-center size-12 rounded-full bg-[#173D32] text-[#A3D977] shadow-lg shadow-[#173D32]/20">
            <Compass className="size-6 animate-[pulse_2.2s_ease-in-out_infinite]" />
          </div>
        </div>

        {/* Brand Wordmark + Animated Telemetry Pill */}
        <div className="flex flex-col items-center gap-2.5">
          <span className="font-heading font-bold text-lg tracking-tight text-[#173D32]">
            Career<span className="text-[#4E8C2B]">Launch</span>
          </span>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-xs font-medium text-[#173D32] shadow-2xs">
            <span className="flex items-end gap-0.5 h-3" aria-hidden="true">
              <span className="w-1 h-1.5 rounded-full bg-[#4E8C2B] animate-[bounce_1s_infinite_0ms]" />
              <span className="w-1 h-2.5 rounded-full bg-[#173D32] animate-[bounce_1s_infinite_150ms]" />
              <span className="w-1 h-2 rounded-full bg-[#4E8C2B] animate-[bounce_1s_infinite_300ms]" />
            </span>
            <span>{label}</span>
          </div>
        </div>

        {/* Sleek Botanical Progress Track */}
        <div className="w-40 h-1 rounded-full bg-[#DCEAD2] overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#173D32] via-[#4E8C2B] to-[#A3D977] animate-[pulse_1.4s_ease-in-out_infinite] translate-x-1/2" />
        </div>
      </div>
    </div>
  );
}

export default BrandLoader;
