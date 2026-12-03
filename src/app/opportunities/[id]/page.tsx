"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Briefcase,
  MapPin,
  Clock,
  Calendar,
  Building2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ShieldCheck,
  Bookmark,
  Share2,
  X,
  FileText,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Send,
  Flag,
} from "lucide-react";
import { PillButton } from "@/components/ui/pill-button";
import { Badge } from "@/components/ui/badge";
import { Opportunity } from "@/lib/db";
import { cn } from "@/lib/utils";

function OpportunityDetailContent() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [opp, setOpp] = React.useState<Opportunity | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [bookmarked, setBookmarked] = React.useState(false);
  const [descExpanded, setDescExpanded] = React.useState(false);
  const [aiSummary, setAiSummary] = React.useState<{
    tldr: string;
    responsibilities: string[];
    mustHave: string[];
    niceToKnow: string[];
    poweredBy: "groq" | "deterministic";
  } | null>(null);
  const [summaryLoading, setSummaryLoading] = React.useState(false);
  const [summaryError, setSummaryError] = React.useState<string | null>(null);
  const [showSummary, setShowSummary] = React.useState(false);

  // External Application Follow-up Prompt
  const [promptOpen, setPromptOpen] = React.useState(false);
  const [promptSaved, setPromptSaved] = React.useState(false);
  const [trackingNotes, setTrackingNotes] = React.useState("");

  React.useEffect(() => {
    let mounted = true;
    const loadOpportunity = async () => {
      try {
        const oppRes = await fetch(`/api/opportunities/${id}`, { cache: "no-store" });

        if (oppRes.status === 401) {
          router.push(`/login?redirect=${encodeURIComponent(`/opportunities/${id}`)}`);
          return;
        }

        const data = await oppRes.json();
        if (mounted) {
          if (oppRes.ok && data.success) {
            setOpp(data.opportunity);
          } else {
            setError(data.error || "Opportunity not found.");
          }
          setLoading(false);
        }
      } catch {
        if (mounted) {
          setError("Network error occurred.");
          setLoading(false);
        }
      }
    };

    loadOpportunity();
    return () => {
      mounted = false;
    };
  }, [id, router]);

  const toggleBookmark = async () => {
    try {
      const res = await fetch(`/api/opportunities/${id}/bookmark`, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success) {
        setBookmarked(data.bookmarked);
      }
    } catch {
      // ignore
    }
  };

  const handleToggleAiSummary = async () => {
    if (aiSummary) {
      setShowSummary((prev) => !prev);
      return;
    }

    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const res = await fetch(`/api/opportunities/${id}/summary`, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success && data.summary) {
        setAiSummary(data.summary);
        setShowSummary(true);
      } else {
        setSummaryError(data?.error || "Could not summarize this role right now.");
      }
    } catch {
      setSummaryError("Network error while generating summary.");
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleApplyExternal = () => {
    if (!opp) return;
    const targetUrl = opp.sourceUrl || "https://example.com";
    window.open(targetUrl, "_blank", "noopener,noreferrer");
    setPromptOpen(true);
  };

  const [promptSubmitting, setPromptSubmitting] = React.useState(false);
  const [promptError, setPromptError] = React.useState<string | null>(null);
  const [promptMessage, setPromptMessage] = React.useState<string>("Recorded on your Application Tracker!");

  const recordSelfReportedStatus = async (status: "applied" | "saved" | "remind") => {
    if (status === "remind") {
      setPromptOpen(false);
      setPromptError(null);
      return;
    }

    setPromptSubmitting(true);
    setPromptError(null);

    try {
      if (status === "saved") {
        if (!bookmarked) {
          const res = await fetch(`/api/opportunities/${id}/bookmark`, { method: "POST" });
          const data = await res.json();
          if (!res.ok || !data.success) {
            setPromptError(data.error || "Could not save this opportunity.");
            return;
          }
          setBookmarked(Boolean(data.bookmarked));
        }
        setPromptMessage("Saved to your Saved Opportunities!");
        setPromptSaved(true);
        setTimeout(() => {
          setPromptOpen(false);
          setPromptSaved(false);
        }, 1400);
        return;
      }

      const res = await fetch(`/api/student/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId: id,
          coverNote: trackingNotes.trim() || null,
        }),
      });
      const data = await res.json();

      if (res.status === 409) {
        setPromptMessage("Already tracked in your Application Tracker!");
        setPromptSaved(true);
        setTimeout(() => {
          setPromptOpen(false);
          setPromptSaved(false);
        }, 1600);
        return;
      }

      if (!res.ok || !data.success) {
        setPromptError(data.error || "Could not record application. Please sign in as a student.");
        return;
      }

      setPromptMessage("Added to your Application Tracker!");
      setPromptSaved(true);
      setTimeout(() => {
        setPromptOpen(false);
        setPromptSaved(false);
        setTrackingNotes("");
      }, 1500);
    } catch {
      setPromptError("Network error while updating tracker.");
    } finally {
      setPromptSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 pb-8">
        <div className="flex items-center gap-2.5 text-sm text-[#173D32]/70">
          <div className="size-4 border-2 border-[#4E8C2B] border-t-transparent rounded-full animate-spin" />
          <span>Loading opportunity details...</span>
        </div>
        <div className="animate-pulse space-y-6">
          <div className="h-40 w-full bg-white border border-[#DCEAD2] rounded-3xl" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-72 bg-white border border-[#DCEAD2] rounded-3xl" />
            <div className="lg:col-span-4 h-72 bg-white border border-[#DCEAD2] rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !opp) {
    return (
      <div className="py-12 flex items-center justify-center">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-[#DCEAD2] text-center space-y-4 shadow-xs">
          <AlertCircle className="size-10 text-[#4E8C2B] mx-auto" />
          <h2 className="text-xl font-heading font-bold text-[#173D32]">Listing Unavailable</h2>
          <p className="text-sm text-[#173D32]/70">{error || "Opportunity not found."}</p>
          <Link href="/opportunities" className="inline-block">
            <PillButton variant="secondary" size="md">
              &larr; Back to Opportunities
            </PillButton>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
        {/* Top Navigation & Save Row */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#DCEAD2] hover:bg-[#EAF3E2] text-xs font-semibold text-[#173D32] transition-colors"
          >
            <ArrowLeft className="size-3.5 text-[#4E8C2B]" />
            <span>Back to Opportunities</span>
          </Link>

          <button
            type="button"
            onClick={toggleBookmark}
            className={cn(
              "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer",
              bookmarked
                ? "bg-[#173D32] border-[#173D32] text-[#A3D977]"
                : "bg-white border-[#DCEAD2] text-[#173D32] hover:bg-[#EAF3E2]"
            )}
            title="Bookmark Opportunity"
          >
            <Bookmark className="size-3.5" fill={bookmarked ? "currentColor" : "none"} />
            <span>{bookmarked ? "Saved" : "Save Role"}</span>
          </button>
        </div>

        {/* Main Opportunity Header Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#DCEAD2] shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <div className="size-12 sm:size-14 rounded-2xl bg-[#EAF3E2] border border-[#C8DDB8] text-[#173D32] font-heading font-bold text-lg flex items-center justify-center shrink-0">
                {(opp.org || "CO").slice(0, 2).toUpperCase()}
              </div>

              <div className="space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[#173D32] uppercase text-[10px] tracking-wider font-bold">
                    {opp.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] text-[#173D32]/75 uppercase text-[10px] tracking-wider font-semibold">
                    {opp.workMode}
                  </span>
                </div>

                <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#173D32] tracking-tight leading-snug">
                  {opp.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#173D32]/70">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#173D32]">
                    <Building2 className="size-3.5 text-[#4E8C2B]" />
                    {opp.org}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5 text-[#4E8C2B]" />
                    {opp.location || "Not specified"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5 text-[#4E8C2B]" />
                    Deadline:{" "}
                    {opp.deadline
                      ? new Date(opp.deadline).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "Rolling"}
                  </span>
                  {opp.stipendSalary && !/competitive/i.test(opp.stipendSalary) && (
                    <span className="font-semibold text-[#4E8C2B]">
                      {opp.stipendSalary}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#DCEAD2]">
              <PillButton
                variant="primary"
                size="lg"
                className="w-full sm:w-auto flex items-center justify-center gap-2"
                onClick={handleApplyExternal}
              >
                <span>Apply on Original Site</span>
                <ExternalLink className="size-4" />
              </PillButton>
              <button
                type="button"
                onClick={() => setPromptOpen(true)}
                className="text-xs font-semibold text-[#4E8C2B] hover:text-[#173D32] hover:underline cursor-pointer text-center lg:text-right"
              >
                Already applied? Log to Tracker &rarr;
              </button>
            </div>
          </div>
        </div>

        {/* Grid Layout: Details & Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Requirements & Description */}
          <div className="lg:col-span-8 space-y-6">
            {/* Structured Requirements Panel */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white border border-[#DCEAD2] shadow-xs space-y-6">
              <h2 className="font-heading text-lg font-bold text-[#173D32] border-b border-[#DCEAD2] pb-3">
                Role Requirements &amp; Eligibility
              </h2>

              {/* Technical Skills */}
              <div className="space-y-2.5">
                <span className="text-[11px] font-bold text-[#173D32]/65 uppercase tracking-wider block">
                  Required Skills &amp; Competencies
                </span>
                {opp.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {opp.skills.map((skill, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-3 py-1 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-xs font-semibold text-[#173D32]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#173D32]/60">No specific skill tags listed.</p>
                )}
              </div>

              {/* Hard Academic Eligibility */}
              <div className="space-y-3 pt-4 border-t border-[#DCEAD2]">
                <span className="text-[11px] font-bold text-[#173D32]/65 uppercase tracking-wider block">
                  Eligibility &amp; Qualifications
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2]">
                    <span className="text-[#173D32]/60 block text-[11px] font-medium">Degrees</span>
                    <span className="font-semibold text-[#173D32] mt-0.5 block">
                      {opp.eligibility.degrees.length > 0 ? opp.eligibility.degrees.join(", ") : "Not specified"}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2]">
                    <span className="text-[#173D32]/60 block text-[11px] font-medium">Experience Level</span>
                    <span className="font-semibold text-[#173D32] mt-0.5 block">
                      {opp.eligibility.experienceLevel || "Not specified"}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2]">
                    <span className="text-[#173D32]/60 block text-[11px] font-medium">Minimum CGPA</span>
                    <span className="font-semibold text-[#173D32] mt-0.5 block">
                      {opp.eligibility.minCgpa ? `${opp.eligibility.minCgpa} / 10.0` : "Not specified"}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2]">
                    <span className="text-[#173D32]/60 block text-[11px] font-medium">Eligible Graduation Batches</span>
                    <span className="font-semibold text-[#173D32] mt-0.5 block">
                      {opp.eligibility.graduationYears.length > 0 ? opp.eligibility.graduationYears.join(", ") : "Not specified"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Original Verbatim Description + AI Summary */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white border border-[#DCEAD2] shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCEAD2] pb-3">
                <div>
                  <h3 className="font-heading text-lg font-bold text-[#173D32]">Role Description</h3>
                  <p className="text-xs text-[#173D32]/60">From the official {opp.org} listing.</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={summaryLoading}
                    onClick={handleToggleAiSummary}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60",
                      showSummary
                        ? "bg-[#173D32] border-[#173D32] text-[#A3D977]"
                        : "bg-[#EAF3E2] border-[#C8DDB8] text-[#173D32] hover:bg-[#DCEAD2]"
                    )}
                  >
                    <Sparkles className={cn("size-3.5", summaryLoading && "animate-spin")} />
                    <span>
                      {summaryLoading
                        ? "Summarizing..."
                        : showSummary
                        ? "Hide AI Summary"
                        : "AI Summary"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDescExpanded(!descExpanded)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] hover:bg-[#EAF3E2] text-xs font-semibold text-[#173D32] cursor-pointer transition-colors"
                  >
                    <span>{descExpanded ? "Show Less" : "Show Full"}</span>
                    {descExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                  </button>
                </div>
              </div>

              {summaryError && (
                <div className="p-3 rounded-xl bg-[#FAFAF5] border border-[#DCEAD2] text-xs text-[#173D32] flex items-center gap-2">
                  <AlertCircle className="size-4 text-[#4E8C2B] shrink-0" />
                  <span>{summaryError}</span>
                </div>
              )}

              {showSummary && aiSummary && (
                <div className="p-5 rounded-2xl bg-[#FAFAF5] border border-[#C8DDB8] space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4E8C2B]">
                      <Sparkles className="size-3.5" />
                      AI Role Summary
                    </span>
                    <span className="text-[10px] font-semibold text-[#173D32]/55">
                      {aiSummary.poweredBy === "groq" ? "AI Generated" : "Instant Highlights"}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-[#173D32] leading-relaxed">
                    {aiSummary.tldr}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {aiSummary.responsibilities.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#173D32]/70">
                          What You&apos;ll Do
                        </div>
                        <ul className="space-y-1.5 text-xs text-[#173D32]/80">
                          {aiSummary.responsibilities.map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="size-1.5 rounded-full bg-[#4E8C2B] mt-1.5 shrink-0" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {aiSummary.mustHave.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#173D32]/70">
                          Key Requirements
                        </div>
                        <ul className="space-y-1.5 text-xs text-[#173D32]/80">
                          {aiSummary.mustHave.map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="size-1.5 rounded-full bg-[#173D32] mt-1.5 shrink-0" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {aiSummary.niceToKnow.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-[#DCEAD2]">
                      {aiSummary.niceToKnow.map((note, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-0.5 rounded-full bg-white border border-[#DCEAD2] text-[11px] font-medium text-[#173D32]/80"
                        >
                          {note}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div
                className={cn(
                  "text-sm text-[#173D32]/80 leading-relaxed whitespace-pre-wrap font-sans",
                  !descExpanded && "line-clamp-6"
                )}
              >
                {opp.description}
              </div>
            </div>
          </div>

          {/* Right Column: Fit Tools & Source Details */}
          <div className="lg:col-span-4 space-y-6">
            {/* Skill Gap & Interview Prep CTA Card */}
            <div className="p-6 rounded-3xl bg-white border border-[#DCEAD2] shadow-xs space-y-4">
              <div className="space-y-1.5">
                <span className="text-[11px] uppercase font-bold text-[#4E8C2B] tracking-wider">
                  Prepare &amp; Match
                </span>
                <h3 className="font-heading text-lg font-bold text-[#173D32]">
                  Analyze Your Readiness
                </h3>
                <p className="text-xs text-[#173D32]/70 leading-relaxed">
                  Compare your skills and resume against this role, or practice role-specific interview questions.
                </p>
              </div>
              <div className="space-y-2.5">
                <Link href={`/student/skill-gap?opportunityId=${encodeURIComponent(id)}`} className="block">
                  <PillButton variant="primary" size="md" className="w-full justify-center font-semibold">
                    Analyze Skill Gap &rarr;
                  </PillButton>
                </Link>
                <Link href={`/student/interview-prep?opportunityId=${encodeURIComponent(id)}`} className="block">
                  <PillButton variant="secondary" size="md" className="w-full justify-center font-semibold">
                    Prep for Interview &rarr;
                  </PillButton>
                </Link>
              </div>
            </div>

            {/* Source Attribution Panel */}
            <div className="p-6 rounded-3xl bg-white border border-[#DCEAD2] shadow-xs space-y-4">
              <h3 className="font-heading text-sm font-bold text-[#173D32] uppercase tracking-wider border-b border-[#DCEAD2] pb-2.5">
                Listing Details
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#173D32]/60">Organization</span>
                  <span className="font-semibold text-[#173D32] text-right">{opp.org}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#173D32]/60">Work Mode</span>
                  <span className="font-semibold text-[#173D32] capitalize">{opp.workMode}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#173D32]/60">Original Post</span>
                  <a
                    href={opp.sourceUrl || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#4E8C2B] hover:text-[#173D32] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Open Link</span>
                    <ExternalLink className="size-3" />
                  </a>
                </div>
              </div>

              <div className="pt-3 border-t border-[#DCEAD2] flex items-center justify-between text-[11px] text-[#173D32]/60">
                <span>Updated {new Date(opp.lastVerifiedDate).toLocaleDateString()}</span>
                <a
                  href="mailto:support@careerlaunch.com?subject=Report%20Listing%20Issue"
                  className="inline-flex items-center gap-1 text-[#173D32]/70 hover:text-[#173D32] underline"
                >
                  <Flag className="size-3" />
                  Report issue
                </a>
              </div>
            </div>
          </div>
        </div>

      {/* ============================================================== */}
      {/* "DID YOU APPLY?" FRIENDLY EXTERNAL TRACKING PROMPT (Chunk 6)  */}
      {/* ============================================================== */}
      {promptOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#173D32]/40 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setPromptOpen(false)}
        >
          <div
            className="bg-white rounded-3xl border border-[#DCEAD2] max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-5 text-[#173D32]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#DCEAD2] pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-[#EAF3E2] border border-[#C8DDB8] flex items-center justify-center">
                  <Send className="size-4 text-[#4E8C2B]" />
                </div>
                <h3 className="font-heading text-base font-bold text-[#173D32]">
                  Track Your Application
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPromptOpen(false)}
                aria-label="Close modal"
                className="size-8 rounded-full flex items-center justify-center text-[#173D32]/60 hover:text-[#173D32] hover:bg-[#FAFAF5] cursor-pointer transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="text-xs text-[#173D32]/75 leading-relaxed">
              We just opened <strong className="text-[#173D32]">{opp.org}</strong> in a new tab. Did you submit your application on their site?
            </p>

            <textarea
              placeholder="Add optional notes (e.g. customized resume, referral contact, submission ID)..."
              value={trackingNotes}
              onChange={(e) => setTrackingNotes(e.target.value)}
              className="w-full text-xs p-3.5 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] text-[#173D32] placeholder:text-[#173D32]/45 focus:outline-hidden focus:bg-white focus:border-[#A3D977] focus:ring-2 focus:ring-[#A3D977]/30 resize-none h-24 transition-all"
            />

            {promptError && (
              <div className="p-3 rounded-xl bg-[#FAFAF5] border border-[#DCEAD2] text-[#173D32] text-xs flex items-center gap-2">
                <AlertCircle className="size-4 text-[#4E8C2B] shrink-0" />
                <span>{promptError}</span>
              </div>
            )}

            {promptSaved ? (
              <div className="p-3.5 rounded-2xl bg-[#EAF3E2] border border-[#C8DDB8] text-[#173D32] text-xs text-center font-semibold space-y-1.5">
                <div className="flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="size-4 text-[#4E8C2B]" />
                  <span>{promptMessage}</span>
                </div>
                <Link
                  href="/student/applications"
                  className="inline-block text-[11px] font-bold text-[#4E8C2B] hover:underline"
                >
                  Open Application Tracker &rarr;
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 pt-1">
                <PillButton
                  variant="primary"
                  size="md"
                  disabled={promptSubmitting}
                  className="w-full justify-center"
                  onClick={() => recordSelfReportedStatus("applied")}
                >
                  {promptSubmitting ? "Saving..." : "Yes, Mark as Applied"}
                </PillButton>
                <div className="grid grid-cols-2 gap-2.5">
                  <PillButton
                    variant="secondary"
                    size="sm"
                    disabled={promptSubmitting}
                    className="w-full justify-center text-xs"
                    onClick={() => recordSelfReportedStatus("saved")}
                  >
                    Not yet, keep Saved
                  </PillButton>
                  <PillButton
                    variant="secondary"
                    size="sm"
                    disabled={promptSubmitting}
                    className="w-full justify-center text-xs"
                    onClick={() => recordSelfReportedStatus("remind")}
                  >
                    Remind me later
                  </PillButton>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OpportunityDetailPage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-[#173D32]/70">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#4E8C2B] border-t-transparent" />
          <p className="text-sm">Loading opportunity details...</p>
        </div>
      }
    >
      <OpportunityDetailContent />
    </React.Suspense>
  );
}
