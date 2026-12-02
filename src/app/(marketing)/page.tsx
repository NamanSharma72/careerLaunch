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
    <div className="flex flex-col w-full overflow-x-hidden pt-28 sm:pt-32 pb-16">
      {/* -------------------------------------------------------------------- */}
      {/* 1. HERO + INTERACTIVE WORKSPACE SIMULATOR                            */}
      {/* -------------------------------------------------------------------- */}
      <section className="relative px-4 sm:px-6 pb-16">
        <div
          className="absolute top-0 right-[10%] w-[460px] h-[460px] rounded-full blur-[140px] pointer-events-none -z-10"
          style={{
            background:
              "radial-gradient(circle, rgba(33,158,188,0.28) 0%, rgba(251,133,0,0.12) 60%, transparent 85%)",
          }}
          aria-hidden="true"
        />

        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-sky/25 bg-white/[0.04] text-xs text-sky-100 font-medium">
              <span className="size-2 rounded-full bg-amber" />
              <span>Verified Tech Roles · Skill Gap · ATS · Interview Prep</span>
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-[1.08]">
              Know where you stand. <br />
              Fix what&apos;s missing. <br />
              <span className="text-amber">Land the offer.</span>
            </h1>

            <p className="text-base text-muted-foreground leading-relaxed max-w-lg">
              CareerLaunch goes beyond job listings—analyze your skill gaps for any role, score your PDF/DOCX resume for ATS fit, and practice role-specific AI mock interviews before you apply.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link href="/register">
                <PillButton variant="primary" size="lg" className="shadow-lg shadow-primary/20">
                  Start Free Workspace
                </PillButton>
              </Link>
              <Link href="/opportunities">
                <PillButton
                  variant="secondary"
                  size="lg"
                  icon={<Search className="size-4 text-sky" />}
                >
                  Explore 200+ Roles
                </PillButton>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/[0.1] max-w-md">
              <div>
                <div className="font-heading text-xl sm:text-2xl font-extrabold text-foreground">
                  200+
                </div>
                <div className="text-[11px] text-muted-foreground">Live India Tech Roles</div>
              </div>
              <div className="border-l border-white/[0.1] pl-4">
                <div className="font-heading text-xl sm:text-2xl font-extrabold text-amber">
                  4-in-1
                </div>
                <div className="text-[11px] text-muted-foreground">AI Readiness Suite</div>
              </div>
              <div className="border-l border-white/[0.1] pl-4">
                <div className="font-heading text-xl sm:text-2xl font-extrabold text-sky">
                  Direct
                </div>
                <div className="text-[11px] text-muted-foreground">Official ATS Links</div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Simulator */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-sky/25 bg-white/[0.045] backdrop-blur-xl shadow-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/[0.08] bg-navy-950/40 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-orange/80" />
                  <span className="size-2.5 rounded-full bg-amber/80" />
                  <span className="size-2.5 rounded-full bg-teal/80" />
                  <span className="text-[11px] font-medium text-muted-foreground ml-1.5">
                    Workspace Preview
                  </span>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-full bg-navy-950/60 border border-white/[0.08]">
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
                            ? "bg-amber text-navy shadow-xs"
                            : "text-sky-100/75 hover:text-foreground"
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
                        <div className="text-[11px] uppercase tracking-wider text-teal font-semibold">
                          Role Compatibility Breakdown
                        </div>
                        <h3 className="font-heading text-lg font-bold text-foreground mt-0.5">
                          Software Engineer, Backend · Stripe
                        </h3>
                      </div>
                      <div className="px-3 py-1.5 rounded-2xl bg-teal/15 border border-teal/35 text-right shrink-0">
                        <div className="font-heading text-lg font-extrabold text-teal leading-none">
                          78%
                        </div>
                        <div className="text-[10px] text-sky-100/80">Ready</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-2xl bg-navy-950/50 border border-white/[0.08] space-y-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-teal">
                          Matched Skills
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {["TypeScript", "Node.js", "PostgreSQL"].map((s) => (
                            <span
                              key={s}
                              className="px-2 py-0.5 rounded-md bg-teal/15 text-sky-50 text-[11px] font-medium"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-navy-950/50 border border-amber/25 space-y-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber">
                          Missing Skills
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {["Docker", "Redis", "Idempotency"].map((s) => (
                            <span
                              key={s}
                              className="px-2 py-0.5 rounded-md bg-amber/15 text-amber text-[11px] font-medium"
                            >
                              + {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-navy-950/50 border border-white/[0.08] flex items-center justify-between gap-3">
                      <div className="text-xs text-muted-foreground">
                        <strong className="text-foreground">Next Step:</strong> Containerize your Node.js API with Docker &amp; Redis.
                      </div>
                      <Link
                        href="/student/skill-gap"
                        className="text-xs font-semibold text-amber hover:underline shrink-0"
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
                        <div className="text-[11px] uppercase tracking-wider text-amber font-semibold">
                          PDF / DOCX ATS Scanner
                        </div>
                        <h3 className="font-heading text-lg font-bold text-foreground mt-0.5">
                          Resume_2026_Final.pdf · 412 words
                        </h3>
                      </div>
                      <div className="px-3 py-1.5 rounded-2xl bg-amber/15 border border-amber/35 text-right shrink-0">
                        <div className="font-heading text-lg font-extrabold text-amber leading-none">
                          84/100
                        </div>
                        <div className="text-[10px] text-sky-100/80">ATS Fit</div>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-navy-950/50 border border-white/[0.08] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-sky">
                          AI Bullet Rewrite
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAfterBullet((v) => !v)}
                          className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-amber cursor-pointer transition-colors"
                        >
                          {showAfterBullet ? "Show Original" : "Show ATS Rewrite"}
                        </button>
                      </div>
                      <p
                        className={cn(
                          "text-xs leading-relaxed",
                          showAfterBullet
                            ? "text-foreground font-medium"
                            : "text-muted-foreground line-through"
                        )}
                      >
                        {showAfterBullet
                          ? "Engineered a full-stack Next.js & PostgreSQL platform serving 500+ requests/day with Redis caching, cutting p95 API latency by 38%."
                          : "Built a full-stack web application using Next.js and database for a college project."}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-teal">
                        <CheckCircle2 className="size-3.5" /> Links &amp; Metrics Verified
                      </span>
                      <Link
                        href="/student/skill-gap"
                        className="font-semibold text-amber hover:underline"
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
                        <div className="text-[11px] uppercase tracking-wider text-sky font-semibold">
                          Role-Specific Mock Interview
                        </div>
                        <h3 className="font-heading text-lg font-bold text-foreground mt-0.5">
                          Technical Deep-Dive · Question 2 of 6
                        </h3>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-teal/15 border border-teal/35 text-teal text-xs font-bold shrink-0">
                        8.6 / 10
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-navy-950/50 border border-white/[0.08] space-y-2">
                      <p className="text-xs sm:text-sm font-semibold text-foreground">
                        &ldquo;How would you ensure a payment webhook handler stays idempotent under network retries?&rdquo;
                      </p>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        <strong className="text-sky">AI Feedback:</strong> Strong explanation of unique idempotency keys in PostgreSQL. Add TTL cleanup and dead-letter queues to hit 10/10.
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        Technical · Project Deep-Dive · Behavioral
                      </span>
                      <Link
                        href="/student/interview-prep"
                        className="font-semibold text-amber hover:underline"
                      >
                        Practice Now &rarr;
                      </Link>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="size-3.5 text-amber" />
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
      <section id="platform" className="px-4 sm:px-6 py-14">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs uppercase tracking-widest text-amber font-semibold">
                Why CareerLaunch
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                Built for the entire journey, <span className="text-amber">not just search.</span>
              </h2>
            </div>
            <p className="text-sm text-muted-foreground max-w-md">
              Every tool shares your profile and target job—so insights flow cleanly from discovery to interview day.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Card 1: Skill Gap */}
            <div className="p-7 rounded-3xl border border-sky/20 bg-white/[0.04] hover:bg-white/[0.06] transition-colors flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal">
                  <Target className="size-4" />
                  <span>Diagnostic Skill Gap Analysis</span>
                </div>
                <h3 className="font-heading text-xl font-bold text-foreground">
                  See the exact gap before you hit apply.
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Compare your skills, projects, and academic eligibility against any listing—and get a structured Learn, Project, and Resume action plan.
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
                <span className="text-xs text-muted-foreground">Learn → Build → Highlight</span>
                <Link
                  href="/student/skill-gap"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber hover:underline"
                >
                  Open Skill Gap <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>

            {/* Card 2: ATS Resume Check */}
            <div className="p-7 rounded-3xl border border-amber/25 bg-white/[0.04] hover:bg-white/[0.06] transition-colors flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber">
                  <FileText className="size-4" />
                  <span>ATS Resume Check</span>
                </div>
                <h3 className="font-heading text-xl font-bold text-foreground">
                  Beat the ATS filter, not guess it.
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Parse your uploaded PDF or DOCX resume for keyword coverage, metrics, formatting hygiene, and one-click AI bullet rewrites.
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
                <span className="text-xs text-muted-foreground">PDF &amp; DOCX Supported</span>
                <Link
                  href="/student/skill-gap"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber hover:underline"
                >
                  Run ATS Check <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>

            {/* Card 3: Mock Interview Prep */}
            <div className="p-7 rounded-3xl border border-sky/20 bg-white/[0.04] hover:bg-white/[0.06] transition-colors flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky">
                  <MessageSquare className="size-4" />
                  <span>AI Mock Interview Prep</span>
                </div>
                <h3 className="font-heading text-xl font-bold text-foreground">
                  Practice the exact interview you&apos;ll face.
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Get role-tailored technical, project deep-dive, and behavioral questions—submit your answer and get an instant score and improved outline.
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
                <span className="text-xs text-muted-foreground">Technical · Project · Behavioral</span>
                <Link
                  href="/student/interview-prep"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky hover:underline"
                >
                  Open Interview Prep <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>

            {/* Card 4: Direct Official Sources */}
            <div className="p-7 rounded-3xl border border-sky/20 bg-white/[0.04] hover:bg-white/[0.06] transition-colors flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal">
                  <Building2 className="size-4" />
                  <span>Direct Official Sources</span>
                </div>
                <h3 className="font-heading text-xl font-bold text-foreground">
                  Verified listings straight from engineering teams.
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Synced from official Greenhouse company boards (Stripe, MongoDB, Okta, Rubrik, Datadog) and Adzuna India—with direct apply links.
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
                <span className="text-xs text-muted-foreground">Zero middleman forms</span>
                <Link
                  href="/opportunities"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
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
      <section id="how-it-works" className="px-4 sm:px-6 py-14">
        <div className="max-w-6xl mx-auto p-7 sm:p-9 rounded-3xl border border-sky/20 bg-white/[0.035] space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <span className="text-xs uppercase tracking-widest text-amber font-semibold">
                The Workflow
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                Four steps from <span className="text-amber">profile to offer.</span>
              </h2>
            </div>
            <Link href="/register" className="text-xs font-semibold text-sky hover:underline shrink-0">
              Start Step 01 Free &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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
                className="p-5 rounded-2xl bg-navy-950/45 border border-white/[0.08] space-y-2.5"
              >
                <span className="inline-flex items-center justify-center size-7 rounded-full bg-amber/15 border border-amber/40 text-amber font-heading text-xs font-extrabold">
                  {step.num}
                </span>
                <h3 className="font-heading text-base font-bold text-foreground">{step.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* 4. FAQ (ALIGNED 12-COL SPLIT)                                        */}
      {/* -------------------------------------------------------------------- */}
      <section className="px-4 sm:px-6 py-14">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-2">
            <span className="text-xs uppercase tracking-widest text-amber font-semibold">
              Questions
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Clear answers, <span className="text-amber">no fluff.</span>
            </h2>
            <p className="text-sm text-muted-foreground">
              Everything you need to know about how matching, ATS checks, and direct applications work.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-white/[0.1] border-y border-white/[0.1]">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="font-heading text-base font-semibold text-foreground">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={cn(
                        "size-5 text-amber shrink-0 transition-transform duration-200",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-muted-foreground leading-relaxed pr-8">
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
      <section className="px-4 sm:px-6 pt-10 pb-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs uppercase tracking-widest text-amber font-semibold">
              Ready When You Are
            </span>
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight leading-tight">
              Stop guessing what employers want. <span className="text-amber">See it clearly.</span>
            </h2>
            <p className="text-base text-muted-foreground max-w-lg">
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
          </div>

          <div className="lg:col-span-6 flex justify-end">
            <SignupTeaserForm className="w-full max-w-lg lg:mx-0" />
          </div>
        </div>
      </section>
    </div>
  );
}
