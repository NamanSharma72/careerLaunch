import * as React from "react";
import Link from "next/link";
import { Compass, CheckCircle2 } from "lucide-react";
import { GlowIllustration } from "@/components/glow-illustration";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div data-theme="light" className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F7F7F3] text-foreground selection:bg-[#A3D977] selection:text-[#071A14]">
      {/* Left Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-8 lg:px-12 lg:py-8 overflow-y-auto bg-[#F7F7F3]">
        {/* Top Header Logo */}
        <div className="flex items-center justify-between pb-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 group focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-lg p-1"
          >
            <div className="flex items-center justify-center size-9 rounded-full bg-[#173D32] text-[#A3D977] font-bold shadow-xs">
              <Compass className="size-5 transition-transform duration-300 group-hover:rotate-45" />
            </div>
            <span className="font-heading font-bold text-lg tracking-tight text-[#173D32]">
              Career<span className="text-[#3B7324]">Launch</span>
            </span>
          </Link>

          <Link
            href="/"
            className="text-xs text-[#173D32] hover:text-[#3B7324] transition-colors font-semibold"
          >
            ← Back to Homepage
          </Link>
        </div>

        {/* Center Auth Form */}
        <div className="w-full max-w-md mx-auto my-auto p-6 sm:p-7 rounded-3xl bg-white border border-[#E2E4DC] shadow-[0_12px_40px_-14px_rgba(7,26,20,0.08)]">{children}</div>

        {/* Bottom Microcopy */}
        <div className="pt-4 text-center text-xs text-muted-foreground">
          CareerLaunch Ecosystem © 2026 • Secure Institutional Auth
        </div>
      </div>

      {/* Right Obsidian Pine Showcase Panel (Pinned 100vh on lg screens) */}
      <div className="hidden lg:flex lg:col-span-5 lg:sticky lg:top-0 lg:h-screen bg-[#071A14] bg-pine-grid border-l border-[#1D4D3F] p-8 xl:p-10 flex-col justify-between relative overflow-hidden select-none text-[#FAFAF5]">
        {/* Soft ambient wash */}
        <div
          className="absolute -top-24 -right-24 w-96 h-96 bg-[#A3D977]/20 rounded-full blur-[120px] pointer-events-none"
          aria-hidden="true"
        />

        {/* Top Value Statement */}
        <div className="relative z-10 space-y-4">
          <h2 className="font-heading text-3xl font-bold tracking-tight text-white leading-tight">
            Bridging Academic Potential &amp; <span className="text-[#A3D977]">Workforce Excellence</span>
          </h2>
          <p className="text-sm text-[#EAF3E2]/75 leading-relaxed">
            Replace static credentials with explainable skill graphs, ATS resume checks, and role-specific interview prep.
          </p>
        </div>

        {/* Center Illustration */}
        <div className="relative z-10 py-3 my-auto flex items-center justify-center">
          <div className="p-4 xl:p-5 rounded-3xl bg-white border border-white/15 shadow-2xl shadow-black/30">
            <GlowIllustration
              src="/illustrations/hero-brain.svg"
              alt="Career readiness neural intelligence"
              className="w-full max-w-[210px] xl:max-w-[250px] mx-auto"
              glowColor="teal"
            />
          </div>
        </div>

        {/* Bottom Value Pillars */}
        <div className="relative z-10 space-y-2.5 pt-4 border-t border-white/15">
          <div className="flex items-center gap-2.5 text-xs text-[#EAF3E2]/90 font-medium">
            <CheckCircle2 className="size-4 text-[#A3D977] shrink-0" />
            <span>Verified tech roles with direct employer apply links</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-[#EAF3E2]/90 font-medium">
            <CheckCircle2 className="size-4 text-[#A3D977] shrink-0" />
            <span>PDF/DOCX ATS Resume Scoring &amp; AI Bullet Rewrites</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-[#EAF3E2]/90 font-medium">
            <CheckCircle2 className="size-4 text-[#A3D977] shrink-0" />
            <span>Zero guesswork explainable matching algorithms</span>
          </div>
        </div>
      </div>
    </div>
  );
}
