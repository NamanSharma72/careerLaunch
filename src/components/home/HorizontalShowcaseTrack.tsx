"use client";

import * as React from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, ExternalLink, GripVertical, ShieldAlert, Check } from "lucide-react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function HorizontalShowcaseTrack() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const progressFillRef = React.useRef<HTMLDivElement>(null);

  // Interactive controls inside pinned gallery panels
  const [simDegree, setSimDegree] = React.useState<"btech" | "ba">("btech");
  const [simHasDocker, setSimHasDocker] = React.useState(false);
  const [curtainPct, setCurtainPct] = React.useState(52);
  const [pipelineStage, setPipelineStage] = React.useState<0 | 1 | 2 | 3>(2);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const track = trackRef.current;
        const container = sectionRef.current;
        if (!track || !container) return;

        const getDistance = () => Math.max(0, track.scrollWidth - window.innerWidth + 64);

        const scrollTween = gsap.to(track, {
          x: () => -getDistance(),
          ease: "none",
          scrollTrigger: {
            trigger: container,
            pin: true,
            scrub: 1,
            end: () => `+=${getDistance()}`,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              if (progressFillRef.current) {
                progressFillRef.current.style.transform = `scaleX(${self.progress})`;
              }
            },
          },
        });

        return () => {
          scrollTween.scrollTrigger?.kill();
          scrollTween.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const matchScore = simDegree === "ba" ? 0 : simHasDocker ? 89 : 79;

  return (
    <section
      id="platform"
      ref={sectionRef}
      className="relative bg-[#F7F7F3] text-[#173D32] py-16 lg:py-0 lg:min-h-screen flex flex-col justify-center border-b border-[#173D32]/12 overflow-hidden"
    >
      {/* Top Pinned Rail Header */}
      <div className="max-w-[1380px] w-full mx-auto px-5 sm:px-8 lg:px-12 pb-6 lg:pb-8 flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#173D32]">
          Inside the CareerLaunch workflow.
        </h2>

        <div className="hidden lg:flex items-center">
          <div className="w-36 h-[3px] bg-[#173D32]/15 rounded-full overflow-hidden">
            <div
              ref={progressFillRef}
              className="h-full w-full origin-left bg-[#173D32]"
              style={{ transform: "scaleX(0)" }}
            />
          </div>
        </div>
      </div>

      {/* Horizontal Track on Desktop / Clean Vertical Stack on Mobile */}
      <div
        ref={trackRef}
        className="flex flex-col lg:flex-row gap-6 lg:gap-8 px-5 sm:px-8 lg:px-12 w-full lg:w-max will-change-transform"
      >
        {/* PANEL 01: Editorial Philosophy */}
        <div className="lg:w-[460px] shrink-0 p-7 sm:p-9 bg-[#071A14] text-[#FAFAF5] rounded-2xl flex flex-col justify-between min-h-[400px] lg:min-h-[460px]">
          <div className="space-y-4">
            <h3 className="font-heading text-3xl sm:text-4xl font-extrabold leading-[1.08] tracking-tight">
              Zero black boxes. Strict eligibility first.
            </h3>
            <p className="text-sm text-[#EAF3E2]/75 leading-relaxed">
              Most portals sort jobs by paid sponsorship. CareerLaunch filters by hard academic rules before scoring, pulls real stack proof from your projects, and coaches every missing requirement.
            </p>
          </div>
          <div className="pt-5 border-t border-white/15 flex items-center justify-end text-xs">
            <Link
              href="/opportunities"
              className="text-[#A3D977] hover:text-white inline-flex items-center gap-1 font-bold"
            >
              Browse Roles <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* PANEL 02: Interactive Matching & Eligibility Gate */}
        <div className="lg:w-[540px] shrink-0 p-7 sm:p-9 bg-white border border-[#173D32]/15 rounded-2xl flex flex-col justify-between min-h-[400px] lg:min-h-[460px]">
          <div className="space-y-4">
            <h3 className="font-heading text-2xl font-extrabold text-[#173D32]">
              Test eligibility &amp; gap boost right here.
            </h3>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSimDegree("btech")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer",
                  simDegree === "btech"
                    ? "bg-[#173D32] text-[#A3D977] border-[#173D32]"
                    : "bg-[#F7F7F3] text-[#173D32] border-[#173D32]/15"
                )}
              >
                Degree: B.Tech CS
              </button>
              <button
                type="button"
                onClick={() => setSimDegree("ba")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer",
                  simDegree === "ba"
                    ? "bg-red-700 text-white border-red-700"
                    : "bg-[#F7F7F3] text-[#173D32] border-[#173D32]/15"
                )}
              >
                Test: BA Literature
              </button>
              <button
                type="button"
                onClick={() => setSimHasDocker((d) => !d)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer",
                  simHasDocker
                    ? "bg-[#A3D977] text-[#071A14] border-[#4E8C2B]"
                    : "bg-white text-[#173D32] border-[#173D32]/25 hover:border-[#4E8C2B]"
                )}
              >
                {simHasDocker ? "✓ Docker Added (+10%)" : "+ Add Docker Skill"}
              </button>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#173D32]/12 space-y-3">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs font-mono text-[#173D32]/60 uppercase">
                  Stripe · Backend Engineer Intern
                </div>
                <div className="font-heading text-lg font-bold text-[#173D32]">
                  {simDegree === "ba" ? "Hard Eligibility Rejected" : simHasDocker ? "Ready to Bag" : "Strong Contender"}
                </div>
              </div>
              <div className="font-heading text-4xl font-extrabold tabular-nums text-[#173D32]">
                {matchScore}%
              </div>
            </div>

            {simDegree === "ba" ? (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                <ShieldAlert className="size-4 shrink-0" />
                Blocked before scoring: B.Tech / Engineering degree criterion not satisfied.
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2 text-[11px] font-mono">
                <div className="p-2 bg-[#F7F7F3] rounded-lg">
                  <div className="text-[#173D32]/60">SKILLS</div>
                  <div className="font-bold text-[#173D32]">{simHasDocker ? "38/40" : "28/40"}</div>
                </div>
                <div className="p-2 bg-[#F7F7F3] rounded-lg">
                  <div className="text-[#173D32]/60">ROLE</div>
                  <div className="font-bold text-[#173D32]">26/30</div>
                </div>
                <div className="p-2 bg-[#F7F7F3] rounded-lg">
                  <div className="text-[#173D32]/60">ACAD</div>
                  <div className="font-bold text-[#173D32]">13/15</div>
                </div>
                <div className="p-2 bg-[#F7F7F3] rounded-lg">
                  <div className="text-[#173D32]/60">MODE</div>
                  <div className="font-bold text-[#173D32]">12/15</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* PANEL 03: Fixed-Baseline Skill Gap + Project Proof */}
        <div className="lg:w-[520px] shrink-0 p-7 sm:p-9 bg-white border border-[#173D32]/15 rounded-2xl flex flex-col justify-between min-h-[400px] lg:min-h-[460px]">
          <div className="space-y-4">
            <h3 className="font-heading text-2xl font-extrabold text-[#173D32]">
              Your built projects automatically count.
            </h3>
            <p className="text-sm text-[#173D32]/75 leading-relaxed">
              Even if you didn&apos;t list every library under skills, CareerLaunch scans technologies across your Projects and Experience cleanly while keeping job requirements locked per listing.
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#173D32]/12 text-xs">
            <div className="divide-y divide-[#173D32]/10 border border-[#173D32]/12 rounded-xl overflow-hidden">
              {[
                { proj: "CareerLaunch", stack: "Next.js · TypeScript · Node.js · Groq SDK" },
                { proj: "Skillway Tracker", stack: "FastAPI · PostgreSQL · Python · Socket.io" },
                { proj: "Pathfinder Maps", stack: "React · TypeScript · HTML5 Canvas" },
              ].map((item) => (
                <div
                  key={item.proj}
                  className="px-4 py-2.5 bg-[#F7F7F3]/75 flex items-center justify-between gap-3"
                >
                  <span className="font-heading font-bold text-[#173D32] flex items-center gap-1.5">
                    <Check className="size-3.5 text-[#4E8C2B]" />
                    {item.proj}
                  </span>
                  <span className="font-mono text-[11px] text-[#173D32]/70 truncate">
                    {item.stack}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-1">
              <Link
                href="/student/skill-gap"
                className="text-xs font-bold text-[#173D32] hover:text-[#4E8C2B] inline-flex items-center gap-1"
              >
                Open Diagnostic Gap Analyzer <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* PANEL 04: Interactive Draggable Split-Curtain ATS Slider */}
        <div className="lg:w-[560px] shrink-0 p-7 sm:p-9 bg-[#173D32] text-[#FAFAF5] rounded-2xl flex flex-col justify-between min-h-[400px] lg:min-h-[460px]">
          <div className="space-y-2">
            <h3 className="font-heading text-2xl font-extrabold text-white">
              Slide to compare Raw CV vs. AI ATS Rewrite.
            </h3>
            <p className="text-xs text-[#EAF3E2]/65">
              Drag the vertical handle across the bullet below.
            </p>
          </div>

          {/* Interactive Split-Curtain Widget */}
          <div className="relative my-5 h-44 rounded-xl border border-white/20 overflow-hidden select-none bg-[#0F2A22]">
            {/* Underlying AFTER layer */}
            <div className="absolute inset-0 p-5 flex flex-col justify-center bg-[#0B221B]">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#A3D977] font-bold mb-1.5">
                AFTER · ATS OPTIMIZED (89 / 100)
              </div>
              <p className="text-sm font-semibold text-white leading-relaxed">
                &ldquo;Engineered a FastAPI &amp; PostgreSQL academic telemetry platform with Socket.io live messaging and Groq Llama 3.3 MCQ generation across 2 user roles.&rdquo;
              </p>
            </div>

            {/* Overlay Clipped BEFORE layer */}
            <div
              className="absolute inset-0 p-5 flex flex-col justify-center bg-[#1D4D3F] border-r-2 border-[#A3D977]"
              style={{ clipPath: `inset(0 ${100 - curtainPct}% 0 0)` }}
            >
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#EDD8A8] font-bold mb-1.5">
                BEFORE · UNOPTIMIZED CV (58 / 100)
              </div>
              <p className="text-sm text-[#EAF3E2]/80 leading-relaxed">
                &ldquo;Made a college web app project using Python backend and SQL database for teachers and students with quizzes.&rdquo;
              </p>
            </div>

            {/* Vertical Drag Handle */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 -translate-x-1/2 flex items-center"
              style={{ left: `${curtainPct}%` }}
            >
              <div className="size-8 rounded-full bg-[#A3D977] text-[#071A14] shadow-lg flex items-center justify-center">
                <GripVertical className="size-4" />
              </div>
            </div>

            <input
              type="range"
              min={8}
              max={92}
              value={curtainPct}
              onChange={(e) => setCurtainPct(Number(e.target.value))}
              aria-label="Compare before and after ATS bullet rewrite"
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
            />
          </div>

          <div className="flex items-center justify-end text-xs border-t border-white/15 pt-4">
            <Link
              href="/student/skill-gap"
              className="text-[#A3D977] hover:text-white inline-flex items-center gap-1 font-bold"
            >
              Check Your Resume <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* PANEL 05: Role Mock Coach & Direct Apply Tracker */}
        <div className="lg:w-[500px] shrink-0 p-7 sm:p-9 bg-white border border-[#173D32]/15 rounded-2xl flex flex-col justify-between min-h-[400px] lg:min-h-[460px]">
          <div className="space-y-4">
            <h3 className="font-heading text-2xl font-extrabold text-[#173D32]">
              Practice the exact interview, then apply cleanly at the source.
            </h3>

            <div className="p-4 rounded-xl bg-[#F7F7F3] border border-[#173D32]/10 space-y-2 text-xs">
              <div className="font-mono text-[10px] font-bold text-[#4E8C2B] uppercase">
                CLICK PIPELINE STATUS
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(["Saved", "Applied", "Interview", "Offer"] as const).map((st, idx) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPipelineStage(idx as 0 | 1 | 2 | 3)}
                    className={cn(
                      "py-2 rounded-lg font-mono text-[11px] font-bold transition-all cursor-pointer",
                      pipelineStage === idx
                        ? "bg-[#173D32] text-[#A3D977]"
                        : "bg-white text-[#173D32]/70 border border-[#173D32]/10 hover:border-[#4E8C2B]"
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[#173D32]/12 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-[11px] text-[#173D32]/70">
              Official Link: boards.greenhouse.io
            </span>
            <Link
              href="/student/interview-prep"
              className="inline-flex items-center gap-1 font-bold text-[#173D32] hover:text-[#4E8C2B]"
            >
              Open Mock Coach <ExternalLink className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
