"use client";

import * as React from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight } from "lucide-react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface SpecRow {
  num: string;
  title: string;
  tag: string;
  summary: string;
  metric: string;
  href: string;
  previewBadge: string;
  previewLines: string[];
}

const SPEC_ROWS: SpecRow[] = [
  {
    num: "01",
    title: "Verified Direct Employer Sources",
    tag: "Greenhouse · Adzuna India",
    summary:
      "Auto-ingested openings from Stripe, Rubrik, MongoDB, Okta, Datadog, and India tech boards—swept regularly for expired roles and linked straight to official ATS portals.",
    metric: "246+ Active Listings",
    href: "/opportunities",
    previewBadge: "INGESTION PIPELINE",
    previewLines: [
      "• Official Greenhouse company boards",
      "• Adzuna India regional geo-feed",
      "• Automated deadline & dupe sweeper",
    ],
  },
  {
    num: "02",
    title: "Deterministic Hard Gate & 4D Match",
    tag: "Eligibility · 0–100 Scoring",
    summary:
      "Checks Degree aliases, Graduation Cohort, and CGPA thresholds first—then computes Skills (40), Role Alignment (30), Academics (15), and Preferences (15).",
    metric: "Zero Black-Box Guesswork",
    href: "/student/recommended",
    previewBadge: "SCORING BREAKDOWN",
    previewLines: [
      "• Bidirectional Degree normalization (BTech/BE/MCA)",
      "• Infers target roles from project stacks",
      "• Demotes off-domain non-tech roles automatically",
    ],
  },
  {
    num: "03",
    title: "Skill Gap Diagnosis & PDF/DOCX ATS",
    tag: "Resume Parse · AI Rewrites",
    summary:
      "Upload your CV once to inspect keyword coverage against fixed role criteria, credit your real project tech stacks, and generate quantified Before/After bullets.",
    metric: "1–2 Week Sprints",
    href: "/student/skill-gap",
    previewBadge: "RESUME & GAP ENGINE",
    previewLines: [
      "• pdf-parse & mammoth DOCX extraction",
      "• Canonical role requirement caching",
      "• 1-click skill sync to student profile",
    ],
  },
  {
    num: "04",
    title: "GitHub & LeetCode Live Profile Sync",
    tag: "Verified Coding Signals",
    summary:
      "Import repositories, language signals, contest ratings, and DSA milestones cleanly into your unified student profile alongside onboarding resume extraction.",
    metric: "Single-Query Profile",
    href: "/student/profile",
    previewBadge: "DEVELOPER SIGNALS",
    previewLines: [
      "• Atomic multi-step profile onboarding",
      "• Non-destructive CV field merging",
      "• Multi-tenant user isolation guaranteed",
    ],
  },
  {
    num: "05",
    title: "Role Mock Interviews & App Tracker",
    tag: "Groq Rubric · Saved → Offer",
    summary:
      "Answer role-tailored technical, project deep-dive, and behavioral questions for instant /10 rubric coaching, then track every direct application to offer.",
    metric: "Technical + Behavioral",
    href: "/student/interview-prep",
    previewBadge: "INTERVIEW COACH",
    previewLines: [
      "• Tailored to job + your exact projects",
      "• Strengths, gaps & polished answer outline",
      "• End-to-end Saved -> Offer pipeline",
    ],
  },
];

export function VelocitySpecSection() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const trackARef = React.useRef<HTMLDivElement>(null);
  const trackBRef = React.useRef<HTMLDivElement>(null);
  const previewRef = React.useRef<HTMLDivElement>(null);

  const [hoveredRow, setHoveredRow] = React.useState<SpecRow | null>(null);
  const quickXRef = React.useRef<((v: number) => void) | null>(null);
  const quickYRef = React.useRef<((v: number) => void) | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Velocity-skewed scroll marquee tracks
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (trackARef.current && trackBRef.current) {
          const clampSkew = gsap.utils.clamp(-8, 8);
          const proxy = { skew: 0 };

          gsap.to(trackARef.current, {
            xPercent: -24,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          });

          gsap.fromTo(
            trackBRef.current,
            { xPercent: -28 },
            {
              xPercent: 0,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.6,
                onUpdate: (self) => {
                  const s = clampSkew(self.getVelocity() / -240);
                  if (Math.abs(s) > Math.abs(proxy.skew)) {
                    proxy.skew = s;
                    gsap.to(proxy, {
                      skew: 0,
                      duration: 0.75,
                      ease: "power3",
                      overwrite: true,
                      onUpdate: () => {
                        gsap.set([trackARef.current, trackBRef.current], {
                          skewX: proxy.skew,
                        });
                      },
                    });
                  }
                },
              },
            }
          );
        }

        // Row staggered architectural reveal
        gsap.from(".spec-row-item", {
          y: 28,
          opacity: 0,
          duration: 0.75,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".spec-table",
            start: "top 82%",
            once: true,
          },
        });
      });

      // Desktop cursor-following floating vignette via gsap.quickTo
      if (previewRef.current) {
        quickXRef.current = gsap.quickTo(previewRef.current, "x", {
          duration: 0.35,
          ease: "power3.out",
        });
        quickYRef.current = gsap.quickTo(previewRef.current, "y", {
          duration: 0.35,
          ease: "power3.out",
        });
      }

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const handleRowPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    quickXRef.current?.(e.clientX + 24);
    quickYRef.current?.(e.clientY - 70);
  };

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative bg-[#F7F7F3] text-[#173D32] py-16 sm:py-28 overflow-hidden border-b border-[#173D32]/12"
    >
      {/* GSAP Scroll-Velocity Skewed Kinetic Typography */}
      <div className="space-y-2 pb-14 sm:pb-20 select-none overflow-hidden border-b border-[#173D32]/10">
        <div
          ref={trackARef}
          className="flex whitespace-nowrap font-heading font-extrabold uppercase tracking-[-0.03em] text-[clamp(2.2rem,5.5vw,4.6rem)] leading-none text-[#173D32] will-change-transform"
        >
          <span>
            RUBRIK &middot; STRIPE &middot; MONGODB &middot; OKTA &middot; INMOBI &middot; GITLAB &middot; DATADOG &middot; TWILIO &middot;&nbsp;
          </span>
          <span>
            RUBRIK &middot; STRIPE &middot; MONGODB &middot; OKTA &middot; INMOBI &middot; GITLAB &middot; DATADOG &middot; TWILIO &middot;&nbsp;
          </span>
        </div>
        <div
          ref={trackBRef}
          className="flex whitespace-nowrap font-heading font-extrabold uppercase tracking-[-0.03em] text-[clamp(2.2rem,5.5vw,4.6rem)] leading-none text-[#4E8C2B]/80 will-change-transform"
        >
          <span>
            ELIGIBILITY VERIFIED &middot; ATS PDF SCANNER &middot; SKILL GAP SPRINT &middot; MOCK COACH &middot;&nbsp;
          </span>
          <span>
            ELIGIBILITY VERIFIED &middot; ATS PDF SCANNER &middot; SKILL GAP SPRINT &middot; MOCK COACH &middot;&nbsp;
          </span>
        </div>
      </div>

      {/* Editorial 5-Row Architectural Index */}
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12 pt-14 sm:pt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10">
          <div className="space-y-1.5">
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#173D32]">
              Every subsystem in your stack.
            </h2>
          </div>
          <p className="text-sm text-[#173D32]/70 max-w-md">
            Hover any subsystem row to inspect what runs behind the scenes, or jump straight into the live workspace tool.
          </p>
        </div>

        <div
          onPointerMove={handleRowPointerMove}
          onPointerLeave={() => setHoveredRow(null)}
          className="spec-table divide-y divide-[#173D32]/15 border-t border-b border-[#173D32]/15"
        >
          {SPEC_ROWS.map((row) => (
            <Link
              key={row.num}
              href={row.href}
              onPointerEnter={(e) => {
                if (previewRef.current) {
                  gsap.set(previewRef.current, {
                    x: e.clientX + 24,
                    y: e.clientY - 70,
                  });
                }
                setHoveredRow(row);
              }}
              className="spec-row-item group py-7 sm:py-9 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start hover:bg-[#EAF3E2]/45 px-2 sm:px-4 transition-colors"
            >
              <div className="lg:col-span-4 flex items-baseline gap-4">
                <span className="font-mono text-xs font-bold text-[#4E8C2B]">{row.num}</span>
                <div>
                  <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#173D32] group-hover:translate-x-1 transition-transform">
                    {row.title}
                  </h3>
                  <div className="font-mono text-[11px] text-[#173D32]/55 mt-1">{row.tag}</div>
                </div>
              </div>

              <p className="lg:col-span-5 text-sm text-[#173D32]/75 leading-relaxed">
                {row.summary}
              </p>

              <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-4">
                <span className="font-mono text-xs font-bold text-[#173D32] px-3 py-1 rounded-full bg-[#EAF3E2] border border-[#C8DDB8]">
                  {row.metric}
                </span>
                <span className="size-9 rounded-full border border-[#173D32]/20 flex items-center justify-center group-hover:bg-[#173D32] group-hover:text-[#A3D977] group-hover:border-[#173D32] transition-all shrink-0">
                  <ArrowUpRight className="size-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Desktop Fixed Cursor-Following Live Spec Floating Window */}
      <div
        ref={previewRef}
        aria-hidden="true"
        className="hidden lg:block fixed top-0 left-0 z-50 pointer-events-none w-72 rounded-2xl bg-[#071A14]/95 backdrop-blur-md text-[#FAFAF5] border border-[#A3D977]/35 p-4 shadow-2xl transition-opacity duration-200 will-change-transform"
        style={{
          opacity: hoveredRow ? 1 : 0,
        }}
      >
        {hoveredRow && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-white/15 pb-2">
              <span className="font-mono text-[10px] font-bold tracking-widest text-[#A3D977]">
                {hoveredRow.previewBadge}
              </span>
              <span className="font-mono text-[10px] text-white/50">{hoveredRow.num}</span>
            </div>
            <div className="space-y-1.5 text-xs text-[#EAF3E2]/85">
              {hoveredRow.previewLines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
