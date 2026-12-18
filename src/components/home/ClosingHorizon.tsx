"use client";

import * as React from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Plus, Minus, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { SignupTeaserForm } from "@/components/signup-teaser-form";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const FAQS = [
  {
    q: "Is CareerLaunch just another job board?",
    a: "No. Discovering verified jobs from Greenhouse and Adzuna India is just step one. Every role links straight into deterministic 4-dimension matching, hard eligibility verification, PDF/DOCX ATS scoring with AI bullet rewrites, and mock interview coaching.",
  },
  {
    q: "Do I apply inside CareerLaunch or on the employer's official site?",
    a: "You always apply directly on the official employer ATS (like boards.greenhouse.io). We never put fake middleman forms or paid gates between students and verified engineering openings.",
  },
  {
    q: "Why did my friend see different scores or roles than me?",
    a: "Recommendations are strictly tenant-isolated and computed dynamically per profile: your Degree normalization, Graduation Year, CGPA cutoff, uploaded project tech stacks, and target career roles determine what stays eligible and how roles rank.",
  },
  {
    q: "How does the PDF / DOCX ATS Scanner improve my resume?",
    a: "We extract clean raw text from your uploaded PDF or DOCX, score keyword alignment and formatting hygiene for that specific opening, and generate Groq-assisted Before/After bullet upgrades highlighting measurable engineering impact.",
  },
];

export function ClosingHorizon() {
  const horizonRef = React.useRef<HTMLElement>(null);
  const horizonOrbRef = React.useRef<HTMLDivElement>(null);
  const [openIdx, setOpenIdx] = React.useState<number | null>(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (horizonOrbRef.current && horizonRef.current) {
          gsap.fromTo(
            horizonOrbRef.current,
            { y: 90, scale: 0.9 },
            {
              y: -70,
              scale: 1.08,
              ease: "none",
              scrollTrigger: {
                trigger: horizonRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: 1,
              },
            }
          );
        }
      });

      return () => mm.revert();
    },
    { scope: horizonRef }
  );

  return (
    <div className="w-full">
      {/* ARCHITECTURAL HAIRLINE FAQ */}
      <section className="bg-[#F7F7F3] text-[#173D32] px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4 space-y-2">
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-[#173D32]">
              Common questions.
            </h2>
            <p className="text-sm text-[#173D32]/70 leading-relaxed">
              Transparent answers on matching criteria, resume extraction, direct links, and multi-tenant privacy.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#173D32]/15 border-t border-b border-[#173D32]/15">
            {FAQS.map((item, idx) => {
              const open = openIdx === idx;
              return (
                <div key={item.q} className="py-5 sm:py-6">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(open ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-mono text-xs text-[#4E8C2B] font-bold">
                        0{idx + 1}
                      </span>
                      <span className="font-heading text-base sm:text-lg font-bold text-[#173D32]">
                        {item.q}
                      </span>
                    </span>
                    <span className="size-8 rounded-full border border-[#173D32]/20 flex items-center justify-center shrink-0 text-[#173D32]">
                      {open ? <Minus className="size-4" /> : <Plus className="size-4" />}
                    </span>
                  </button>

                  {open && (
                    <p className="mt-3.5 pl-8 sm:pl-9 pr-4 text-sm text-[#173D32]/75 leading-relaxed">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* MONUMENTAL FULL-BLEED OBSIDIAN PINE HORIZON CTA */}
      <section
        id="launch"
        ref={horizonRef}
        className="relative bg-[#071A14] text-[#FAFAF5] px-5 sm:px-8 lg:px-12 py-16 sm:py-28 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-pine-grid opacity-35"
        />

        {/* GSAP Parallax Horizon Bloom */}
        <div
          ref={horizonOrbRef}
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-[10%] w-[520px] h-[520px] rounded-full blur-[150px] opacity-30 will-change-transform"
          style={{
            background: "radial-gradient(circle, #A3D977 0%, rgba(31,90,74,0.3) 55%, transparent 80%)",
          }}
        />

        <div className="relative z-10 max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-heading font-extrabold tracking-[-0.03em] text-[clamp(2.4rem,5vw,4.2rem)] leading-[1.03] text-white">
              Stop guessing what roles require.{" "}
              <span className="text-[#A3D977]">Apply with proof.</span>
            </h2>

            <p className="text-base text-[#EAF3E2]/78 leading-relaxed max-w-lg">
              Create your workspace in under a minute, upload your PDF/DOCX resume once, and run live ATS checks, skill-gap sprints, and role interviews right away.
            </p>

            <div className="flex flex-wrap gap-3.5 pt-1">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#A3D977] text-[#071A14] font-heading text-sm font-extrabold hover:bg-[#B8E692] transition-colors"
              >
                Create Free Account <ArrowUpRight className="size-4" />
              </Link>
              <Link
                href="/opportunities"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-white/25 bg-white/[0.04] text-white font-heading text-sm font-semibold hover:bg-white/[0.12] transition-colors"
              >
                Explore 246+ Roles
              </Link>
            </div>

            <div className="pt-4 border-t border-white/15 space-y-2.5 text-xs text-[#EAF3E2]/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-[#A3D977] shrink-0" />
                <span>Free student &amp; early-career engineering workspace</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-[#A3D977] shrink-0" />
                <span>Direct links straight to official company portals</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-end">
            <div data-theme="light" className="w-full max-w-lg lg:mx-0">
              <SignupTeaserForm className="w-full" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
