"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Search,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Target,
  MessageSquare,
  FileText,
  ChevronDown,
  Building2,
} from "lucide-react";
import { PillButton } from "@/components/ui/pill-button";
import { SignupTeaserForm } from "@/components/signup-teaser-form";
import { cn } from "@/lib/utils";

type HeroTab = "skill_gap" | "ats" | "interview";

const HERO_TABS: Array<{
  id: HeroTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "skill_gap", label: "Skill Gap", icon: Target },
  { id: "ats", label: "ATS Resume", icon: FileText },
  { id: "interview", label: "Interview Prep", icon: MessageSquare },
];

const FAQS = [
  {
    q: "Is CareerLaunch just another job board?",
    a: "No. Discovering roles is only step one. CareerLaunch pairs live listings from Greenhouse and Adzuna India with role-specific Skill Gap Analysis, PDF/DOCX ATS Resume Scoring with AI bullet rewrites, and AI Mock Interview Prep.",
  },
  {
    q: "Do I apply inside CareerLaunch or on the company's site?",
    a: "You always apply directly on the official employer portal or ATS. We never lock listings behind fake middleman forms or alter an employer's eligibility criteria.",
  },
  {
    q: "How does the ATS Resume Check work?",
    a: "Upload your PDF or DOCX resume once in My Profile (or right inside Skill Gap Analysis). We extract the text, check keyword coverage against any role, verify formatting hygiene, and generate tailored Before/After bullet rewrites.",
  },
  {
    q: "How is the Skill Gap & Match Score calculated?",
    a: "We check hard eligibility (degree, branch, graduation year) first, then compare your skills, projects, and experience against the job's required and preferred skills to build a concrete action plan.",
  },
];

export default function MarketingHomePage() {
  const [heroTab, setHeroTab] = React.useState<HeroTab>("skill_gap");
  const [showAfterBullet, setShowAfterBullet] = React.useState(true);
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  return (
    <div
      data-theme="light"
      className="flex flex-col w-full overflow-x-hidden pt-24 sm:pt-28 pb-10 bg-[#FAFAF5] text-[#173D32]"
    >
      {/* -------------------------------------------------------------------- */}
      {/* 1. HERO + INTERACTIVE WORKSPACE SIMULATOR                            */}
      {/* -------------------------------------------------------------------- */}
      <section className="relative px-4 sm:px-6 pb-10">
        {/* Soft airy ambient wash */}
        <div
          className="absolute -top-10 right-[8%] w-[480px] h-[480px] rounded-full blur-[140px] pointer-events-none -z-0"
          style={{
            background:
              "radial-gradient(circle, rgba(163,217,119,0.28) 0%, rgba(234,243,226,0.5) 60%, transparent 85%)",
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6">
            <h1 className="font-heading text-4xl sm:text-5xl font-extrabold tracking-tight text-[#173D32] leading-[1.08]">
              Know where you stand. <br />
              Fix what&apos;s missing. <br />
              <span className="text-[#4E8C2B]">Land the offer.</span>
            </h1>

            <p className="text-base text-[#173D32]/75 leading-relaxed max-w-lg">
              CareerLaunch goes beyond job listings—analyze your skill gaps for any role, score your PDF/DOCX resume for ATS fit, and practice role-specific AI mock interviews before you apply.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link href="/register">
                <PillButton variant="primary" size="lg" className="shadow-md shadow-[#173D32]/15">
                  Start Free Workspace
                </PillButton>
              </Link>
              <Link href="/opportunities">
                <PillButton
                  variant="secondary"
                  size="lg"
                  icon={<Search className="size-4 text-[#173D32]" />}
                >
                  Explore 200+ Roles
                </PillButton>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[#DCEAD2] max-w-md">
              <div>
                <div className="font-heading text-xl sm:text-2xl font-extrabold text-[#173D32]">
                  200+
                </div>
                <div className="text-[11px] text-[#173D32]/70">Live India Tech Roles</div>
              </div>
              <div className="border-l border-[#DCEAD2] pl-4">
                <div className="font-heading text-xl sm:text-2xl font-extrabold text-[#4E8C2B]">
                  4-in-1
                </div>
                <div className="text-[11px] text-[#173D32]/70">AI Readiness Suite</div>
              </div>
              <div className="border-l border-[#DCEAD2] pl-4">
                <div className="font-heading text-xl sm:text-2xl font-extrabold text-[#173D32]">
                  Direct
                </div>
                <div className="text-[11px] text-[#173D32]/70">Official ATS Links</div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Simulator */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-[#DCEAD2] bg-white shadow-[0_20px_50px_-15px_rgba(23,61,50,0.12)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#DCEAD2] bg-[#EAF3E2]/70 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-[#173D32]/30" />
                  <span className="size-2.5 rounded-full bg-[#A3D977]" />
                  <span className="size-2.5 rounded-full bg-[#173D32]" />
                  <span className="text-[11px] font-medium text-[#173D32]/70 ml-1.5">
                    Workspace Preview
                  </span>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-full bg-white border border-[#DCEAD2]">
                  {HERO_TABS.map((t) => {
                    const Icon = t.icon;
                    const active = heroTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setHeroTab(t.id)}
                        className={cn(
                          "px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap",
                          active
                            ? "bg-[#173D32] text-[#FFFFFF] shadow-2xs"
                            : "text-[#173D32]/70 hover:text-[#173D32]"
                        )}
                      >
                        <Icon className="size-3" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-6 space-y-4 min-h-[290px] flex flex-col justify-between">
                {heroTab === "skill_gap" && (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-[#4E8C2B] font-bold">
                          Role Compatibility Breakdown
                        </div>
                        <h3 className="font-heading text-lg font-bold text-[#173D32] mt-0.5">
                          Software Engineer, Backend · Stripe
                        </h3>
                      </div>
                      <div className="px-3 py-1.5 rounded-2xl bg-[#EAF3E2] border border-[#C8DDB8] text-right shrink-0">
                        <div className="font-heading text-lg font-extrabold text-[#173D32] leading-none">
                          78%
                        </div>
                        <div className="text-[10px] text-[#173D32]/75 font-medium">Ready</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-2xl bg-[#EAF3E2]/70 border border-[#D4E4C7] space-y-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#173D32]">
                          Matched Skills
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {["TypeScript", "Node.js", "PostgreSQL"].map((s) => (
                            <span
                              key={s}
                              className="px-2 py-0.5 rounded-md bg-white border border-[#C8DDB8] text-[#173D32] text-[11px] font-medium"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] space-y-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#4E8C2B]">
                          Missing Skills
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {["Docker", "Redis", "Idempotency"].map((s) => (
                            <span
                              key={s}
                              className="px-2 py-0.5 rounded-md bg-white border border-[#DCEAD2] text-[#173D32] text-[11px] font-medium"
                            >
                              + {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] flex items-center justify-between gap-3">
                      <div className="text-xs text-[#173D32]/80">
                        <strong className="text-[#173D32]">Next Step:</strong> Containerize your Node.js API with Docker &amp; Redis.
                      </div>
                      <Link
                        href="/student/skill-gap"
                        className="text-xs font-semibold text-[#173D32] hover:underline shrink-0"
                      >
                        Try it &rarr;
                      </Link>
                    </div>
                  </div>
                )}

                {heroTab === "ats" && (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-[#4E8C2B] font-bold">
                          PDF / DOCX ATS Scanner
                        </div>
                        <h3 className="font-heading text-lg font-bold text-[#173D32] mt-0.5">
                          Resume_2026_Final.pdf · 412 words
                        </h3>
                      </div>
                      <div className="px-3 py-1.5 rounded-2xl bg-[#EAF3E2] border border-[#C8DDB8] text-right shrink-0">
                        <div className="font-heading text-lg font-extrabold text-[#173D32] leading-none">
                          84/100
                        </div>
                        <div className="text-[10px] text-[#173D32]/75 font-medium">ATS Fit</div>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#173D32]">
                          AI Bullet Rewrite
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAfterBullet((v) => !v)}
                          className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] hover:bg-[#D9ECCB] text-[#173D32] cursor-pointer transition-colors"
                        >
                          {showAfterBullet ? "Show Original" : "Show ATS Rewrite"}
                        </button>
                      </div>
                      <p
                        className={cn(
                          "text-xs leading-relaxed",
                          showAfterBullet
                            ? "text-[#173D32] font-medium"
                            : "text-[#173D32]/50 line-through"
                        )}
                      >
                        {showAfterBullet
                          ? "Engineered a full-stack Next.js & PostgreSQL platform serving 500+ requests/day with Redis caching, cutting p95 API latency by 38%."
                          : "Built a full-stack web application using Next.js and database for a college project."}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#173D32] font-medium">
                        <CheckCircle2 className="size-3.5 text-[#4E8C2B]" /> Links &amp; Metrics Verified
                      </span>
                      <Link
                        href="/student/skill-gap"
                        className="font-semibold text-[#173D32] hover:underline"
                      >
                        Scan Your Resume &rarr;
                      </Link>
                    </div>
                  </div>
                )}

                {heroTab === "interview" && (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-[#4E8C2B] font-bold">
                          Role-Specific Mock Interview
                        </div>
                        <h3 className="font-heading text-lg font-bold text-[#173D32] mt-0.5">
                          Technical Deep-Dive · Question 2 of 6
                        </h3>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[#173D32] text-xs font-bold shrink-0">
                        8.6 / 10
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] space-y-2">
                      <p className="text-xs sm:text-sm font-semibold text-[#173D32]">
                        &ldquo;How would you ensure a payment webhook handler stays idempotent under network retries?&rdquo;
                      </p>
                      <p className="text-[11px] text-[#173D32]/75 leading-relaxed">
                        <strong className="text-[#173D32]">AI Feedback:</strong> Strong explanation of unique idempotency keys in PostgreSQL. Add TTL cleanup and dead-letter queues to hit 10/10.
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#173D32]/65">
                        Technical · Project Deep-Dive · Behavioral
                      </span>
                      <Link
                        href="/student/interview-prep"
                        className="font-semibold text-[#173D32] hover:underline"
                      >
                        Practice Now &rarr;
                      </Link>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-[#DCEAD2]/70 flex items-center justify-between text-[11px] text-[#173D32]/60">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="size-3.5 text-[#4E8C2B]" />
                    Zero fabricated requirements · Powered by Groq &amp; live ATS feeds
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 2. PLATFORM CAPABILITIES (CLEAN 2x2 EQUAL-HEIGHT GRID)               */}
      {/* -------------------------------------------------------------------- */}
      <section id="platform" className="px-4 sm:px-6 py-8 sm:py-10">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs uppercase tracking-widest text-[#4E8C2B] font-bold">
                Why CareerLaunch
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#173D32] tracking-tight">
                Built for the entire journey, <span className="text-[#4E8C2B]">not just search.</span>
              </h2>
            </div>
            <p className="text-sm text-[#173D32]/70 max-w-md">
              Every tool shares your profile and target job—so insights flow cleanly from discovery to interview day.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Card 1: Skill Gap */}
            <div className="p-7 rounded-3xl border border-[#DCEAD2] bg-white hover:border-[#A3D977] shadow-[0_8px_30px_-14px_rgba(23,61,50,0.08)] transition-all flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4E8C2B]">
                  <Target className="size-4" />
                  <span>Diagnostic Skill Gap Analysis</span>
                </div>
                <h3 className="font-heading text-xl font-bold text-[#173D32]">
                  See the exact gap before you hit apply.
                </h3>
                <p className="text-sm text-[#173D32]/70 leading-relaxed">
                  Compare your skills, projects, and academic eligibility against any listing—and get a structured Learn, Project, and Resume action plan.
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-[#EAF3E2]">
                <span className="text-xs text-[#173D32]/60">Learn → Build → Highlight</span>
                <Link
                  href="/student/skill-gap"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#173D32] hover:underline"
                >
                  Open Skill Gap <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>

            {/* Card 2: ATS Resume Check */}
            <div className="p-7 rounded-3xl border border-[#DCEAD2] bg-white hover:border-[#A3D977] shadow-[0_8px_30px_-14px_rgba(23,61,50,0.08)] transition-all flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4E8C2B]">
                  <FileText className="size-4" />
                  <span>ATS Resume Check</span>
                </div>
                <h3 className="font-heading text-xl font-bold text-[#173D32]">
                  Beat the ATS filter, not guess it.
                </h3>
                <p className="text-sm text-[#173D32]/70 leading-relaxed">
                  Parse your uploaded PDF or DOCX resume for keyword coverage, metrics, formatting hygiene, and one-click AI bullet rewrites.
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-[#EAF3E2]">
                <span className="text-xs text-[#173D32]/60">PDF &amp; DOCX Supported</span>
                <Link
                  href="/student/skill-gap"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#173D32] hover:underline"
                >
                  Run ATS Check <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>

            {/* Card 3: Mock Interview Prep */}
            <div className="p-7 rounded-3xl border border-[#DCEAD2] bg-white hover:border-[#A3D977] shadow-[0_8px_30px_-14px_rgba(23,61,50,0.08)] transition-all flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4E8C2B]">
                  <MessageSquare className="size-4" />
                  <span>AI Mock Interview Prep</span>
                </div>
                <h3 className="font-heading text-xl font-bold text-[#173D32]">
                  Practice the exact interview you&apos;ll face.
                </h3>
                <p className="text-sm text-[#173D32]/70 leading-relaxed">
                  Get role-tailored technical, project deep-dive, and behavioral questions—submit your answer and get an instant score and improved outline.
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-[#EAF3E2]">
                <span className="text-xs text-[#173D32]/60">Technical · Project · Behavioral</span>
                <Link
                  href="/student/interview-prep"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#173D32] hover:underline"
                >
                  Open Interview Prep <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>

            {/* Card 4: Direct Official Sources */}
            <div className="p-7 rounded-3xl border border-[#DCEAD2] bg-white hover:border-[#A3D977] shadow-[0_8px_30px_-14px_rgba(23,61,50,0.08)] transition-all flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4E8C2B]">
                  <Building2 className="size-4" />
                  <span>Direct Official Sources</span>
                </div>
                <h3 className="font-heading text-xl font-bold text-[#173D32]">
                  Verified listings straight from engineering teams.
                </h3>
                <p className="text-sm text-[#173D32]/70 leading-relaxed">
                  Synced from official Greenhouse company boards (Stripe, MongoDB, Okta, Rubrik, Datadog) and Adzuna India—with direct apply links.
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-[#EAF3E2]">
                <span className="text-xs text-[#173D32]/60">Zero middleman forms</span>
                <Link
                  href="/opportunities"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#173D32] hover:underline"
                >
                  Explore Roles <ExternalLink className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 3. FOUR-STEP WORKFLOW                                                */}
      {/* -------------------------------------------------------------------- */}
      <section id="how-it-works" className="px-4 sm:px-6 py-8 sm:py-10">
        <div className="max-w-6xl mx-auto p-7 sm:p-9 rounded-3xl border border-[#DCEAD2] bg-white shadow-[0_12px_36px_-14px_rgba(23,61,50,0.08)] space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <span className="text-xs uppercase tracking-widest text-[#4E8C2B] font-bold">
                The Workflow
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#173D32] tracking-tight">
                Four steps from <span className="text-[#4E8C2B]">profile to offer.</span>
              </h2>
            </div>
            <Link href="/register" className="text-xs font-semibold text-[#173D32] hover:underline shrink-0">
              Start Step 01 Free &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                num: "01",
                title: "Build Profile & Resume",
                desc: "Add your skills, projects, and upload your PDF or DOCX resume once.",
              },
              {
                num: "02",
                title: "Discover Best Matches",
                desc: "Filter live tech roles ranked by eligibility and skill fit.",
              },
              {
                num: "03",
                title: "Close Gaps & Tune ATS",
                desc: "Inspect missing skills and apply AI-rewritten resume bullets.",
              },
              {
                num: "04",
                title: "Mock Prep & Apply",
                desc: "Practice role-specific questions, then apply directly on the source.",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="p-5 rounded-2xl bg-[#EAF3E2]/70 border border-[#D4E4C7] space-y-2.5"
              >
                <span className="inline-flex items-center justify-center size-7 rounded-full bg-[#A3D977] text-[#173D32] font-heading text-xs font-extrabold">
                  {step.num}
                </span>
                <h3 className="font-heading text-base font-bold text-[#173D32]">{step.title}</h3>
                <p className="text-xs text-[#173D32]/75 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 4. FAQ (ALIGNED 12-COL SPLIT)                                        */}
      {/* -------------------------------------------------------------------- */}
      <section className="px-4 sm:px-6 py-8 sm:py-10">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-2">
            <span className="text-xs uppercase tracking-widest text-[#4E8C2B] font-bold">
              Questions
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#173D32] tracking-tight">
              Clear answers, <span className="text-[#4E8C2B]">no fluff.</span>
            </h2>
            <p className="text-sm text-[#173D32]/70">
              Everything you need to know about how matching, ATS checks, and direct applications work.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#DCEAD2] border border-[#DCEAD2] bg-white rounded-3xl px-6 shadow-[0_8px_30px_-14px_rgba(23,61,50,0.06)]">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="font-heading text-base font-semibold text-[#173D32]">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={cn(
                        "size-5 text-[#173D32] shrink-0 transition-transform duration-200",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-[#173D32]/75 leading-relaxed pr-8">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 5. CLOSING CTA + ACCOUNT TEASER                                      */}
      {/* -------------------------------------------------------------------- */}
      <section className="px-4 sm:px-6 pt-8 pb-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs uppercase tracking-widest text-[#4E8C2B] font-bold">
              Ready When You Are
            </span>
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#173D32] tracking-tight leading-tight">
              Stop guessing what employers want. <span className="text-[#4E8C2B]">See it clearly.</span>
            </h2>
            <p className="text-base text-[#173D32]/75 max-w-lg">
              Create your free workspace to run Skill Gap Analysis, check your resume&apos;s ATS fit, and practice mock interviews for live roles.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/register">
                <PillButton variant="primary" size="lg">
                  Create Free Account
                </PillButton>
              </Link>
              <Link href="/opportunities">
                <PillButton variant="secondary" size="lg">
                  Browse Live Roles
                </PillButton>
              </Link>
            </div>
            <div className="pt-3 space-y-2 text-xs text-[#173D32]/75">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-[#4E8C2B] shrink-0" />
                <span>100% free workspace for students and early-career engineers</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-[#4E8C2B] shrink-0" />
                <span>Direct apply links to official Greenhouse &amp; Adzuna listings</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-[#4E8C2B] shrink-0" />
                <span>Instant PDF/DOCX ATS scoring &amp; role-specific interview prep</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-end">
            <SignupTeaserForm className="w-full max-w-lg lg:mx-0" />
          </div>
        </div>
      </section>
    </div>
  );
}
