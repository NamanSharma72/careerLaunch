"use client";

import * as React from "react";
import Link from "next/link";
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Building2,
  MapPin,
  Clock,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Award,
  Compass,
  Target,
  RefreshCw,
  SlidersHorizontal,
  Trophy,
  Zap,
  TrendingUp,
  FileText,
  Copy,
  Check,
  X,
  ChevronRight,
  CheckCircle,
  MessageSquare,
  Search,
  ChevronLeft,
} from "lucide-react";
import { PillButton } from "@/components/ui/pill-button";
import { Tooltip } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface EligibilityCriterionCheck {
  criterion: string;
  requirement: string;
  studentValue: string;
  isMet: boolean;
  notes?: string;
}

interface AiBagabilityAnalysis {
  opportunityId: string;
  bagabilityScore: number;
  bagabilityTier: "READY_TO_BAG" | "STRONG_CONTENDER" | "COMPETITIVE_REACH";
  whyYouCanBagThis: string;
  superpowerSkills: string[];
  missingSkillGaps: string[];
  fastTrackAction: string;
  interviewPrepFocus: string[];
  tailoredCoverPitch: string;
}

interface OpportunityMatchResult {
  opportunityId: string;
  title: string;
  employer: string;
  location: string;
  workplaceType: string | null;
  employmentType: string | null;
  applicationUrl: string;
  deadline: string | null;
  verifiedAt: string | null;
  isEligible: boolean;
  overallScore: number;
  matchBand: "STRONG_MATCH" | "MODERATE_MATCH" | "GROWTH_MATCH" | "INELIGIBLE";
  hardEligibility: {
    isFullyEligible: boolean;
    checks: EligibilityCriterionCheck[];
    ineligibilityReasons: string[];
  };
  breakdown: {
    skillsScore: number;
    roleInterestScore: number;
    academicFitScore: number;
    preferencesScore: number;
  };
  skillAnalysis: {
    matchedRequiredSkills: string[];
    missingRequiredSkills: string[];
    matchedPreferredSkills?: string[];
    skillsScore?: number;
  };
  reasons: string[];
  aiAnalysis?: AiBagabilityAnalysis;
}

interface FeedSummary {
  readyToBagCount: number;
  strongContenderCount: number;
  competitiveReachCount: number;
}

export default function RecommendedOpportunitiesPage() {
  const [items, setItems] = React.useState<OpportunityMatchResult[]>([]);
  const [summary, setSummary] = React.useState<FeedSummary>({
    readyToBagCount: 0,
    strongContenderCount: 0,
    competitiveReachCount: 0,
  });
  const [targetRoles, setTargetRoles] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selectedBagFilter, setSelectedBagFilter] = React.useState<
    "ALL" | "READY_TO_BAG" | "STRONG_CONTENDER" | "TARGET_ROLES"
  >("ALL");
  const [filterWorkplace, setFilterWorkplace] = React.useState<string>("ALL");
  const [sortBy, setSortBy] = React.useState<"bagability" | "score" | "deadline">("bagability");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [currentPage, setCurrentPage] = React.useState(1);
  const ITEMS_PER_PAGE = 10;
  const [feedbackNotice, setFeedbackNotice] = React.useState<string | null>(null);

  const fetchRecommendations = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/student/recommended?limit=24");
      const data = await res.json();
      if (res.ok && data.success) {
        setItems(data.items || []);
        setTargetRoles(data.studentTargetRoles || []);
        if (data.summary) {
          setSummary(data.summary);
        }
      }
    } catch (err) {
      console.error("Failed to load recommended feed:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  const handleFeedback = async (opportunityId: string, feedbackType: string) => {
    try {
      await fetch("/api/student/recommended/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId, feedbackType }),
      });
      setItems((prev) => prev.filter((i) => i.opportunityId !== opportunityId));
      setFeedbackNotice(
        feedbackType === "NOT_RELEVANT"
          ? "Opportunity hidden from your recommendations."
          : "Feedback recorded."
      );
      setTimeout(() => setFeedbackNotice(null), 3000);
    } catch (err) {
      console.error("Failed recording feedback:", err);
    }
  };

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items
      .filter((item) => {
        // Bag filter
        if (selectedBagFilter === "READY_TO_BAG") {
          if (item.aiAnalysis?.bagabilityTier !== "READY_TO_BAG") return false;
        } else if (selectedBagFilter === "STRONG_CONTENDER") {
          if (
            item.aiAnalysis?.bagabilityTier !== "READY_TO_BAG" &&
            item.aiAnalysis?.bagabilityTier !== "STRONG_CONTENDER"
          ) {
            return false;
          }
        } else if (selectedBagFilter === "TARGET_ROLES") {
          if (item.breakdown.roleInterestScore < 20) return false;
        }

        // Workplace filter
        if (
          filterWorkplace !== "ALL" &&
          (item.workplaceType || "").toUpperCase() !== filterWorkplace.toUpperCase()
        ) {
          return false;
        }

        if (q) {
          const title = (item.title || "").toLowerCase();
          const employer = (item.employer || "").toLowerCase();
          const skills = [
            ...(item.aiAnalysis?.superpowerSkills || []),
            ...(item.skillAnalysis?.matchedRequiredSkills || []),
          ]
            .join(" ")
            .toLowerCase();
          if (!title.includes(q) && !employer.includes(q) && !skills.includes(q)) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "bagability") {
          const aBag = a.aiAnalysis?.bagabilityScore ?? a.overallScore;
          const bBag = b.aiAnalysis?.bagabilityScore ?? b.overallScore;
          if (bBag !== aBag) return bBag - aBag;
          return b.overallScore - a.overallScore;
        }
        if (sortBy === "score") {
          return b.overallScore - a.overallScore;
        }
        if (sortBy === "deadline") {
          if (a.deadline && b.deadline) {
            return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
          }
        }
        return 0;
      });
  }, [items, selectedBagFilter, filterWorkplace, sortBy, searchQuery]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedBagFilter, filterWorkplace, sortBy, searchQuery]);

  const displayCounts = React.useMemo(() => {
    let ready = 0;
    let strong = 0;
    for (const item of items) {
      const tier = item.aiAnalysis?.bagabilityTier;
      if (tier === "READY_TO_BAG") ready++;
      else if (tier === "STRONG_CONTENDER") strong++;
    }
    return { ready, strong, total: items.length };
  }, [items]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = React.useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredItems, safePage]);

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(totalPages, page)));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <div className="space-y-4 border-b border-[#DCEAD2] pb-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#173D32] tracking-tight">
              Recommended For You
            </h1>
            <p className="text-xs sm:text-sm text-[#173D32]/70 max-w-2xl leading-relaxed">
              Roles matched against your skills, academic eligibility, and career interests.
            </p>
          </div>
          <PillButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={fetchRecommendations}
            disabled={loading}
            icon={<RefreshCw className={cn("size-3.5", loading && "animate-spin")} />}
            className="text-xs self-start md:self-auto"
          >
            Refresh Matches
          </PillButton>
        </div>

        {targetRoles.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-[#173D32]/65 font-semibold flex items-center gap-1">
              <Target className="size-3.5 text-[#4E8C2B]" />
              Target Roles:
            </span>
            {targetRoles.map((role, idx) => (
              <span
                key={idx}
                className="px-2.5 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-xs font-semibold text-[#173D32]"
              >
                {role}
              </span>
            ))}
          </div>
        )}

        {feedbackNotice && (
          <div className="p-3 bg-[#EAF3E2] border border-[#C8DDB8] rounded-xl text-xs text-[#173D32] flex items-center justify-between">
            <span>{feedbackNotice}</span>
            <button
              type="button"
              onClick={() => setFeedbackNotice(null)}
              className="text-xs text-[#173D32]/70 hover:text-[#173D32] cursor-pointer font-semibold"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Match Tier Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Ready to Bag */}
        <button
          type="button"
          onClick={() => setSelectedBagFilter("READY_TO_BAG")}
          className={cn(
            "text-left p-5 rounded-2xl border transition-all duration-150 cursor-pointer shadow-xs",
            selectedBagFilter === "READY_TO_BAG"
              ? "bg-[#EAF3E2]/70 border-[#4E8C2B] ring-2 ring-[#A3D977]/35"
              : "bg-white hover:border-[#A3D977] border-[#DCEAD2]"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#173D32]/65 uppercase tracking-wider flex items-center gap-1.5">
              <Trophy className="size-4 text-[#4E8C2B]" />
              Ready to Bag
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#173D32] text-[#A3D977] text-[10px] font-bold">
              Top Fit
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-heading font-extrabold text-[#173D32]">
              {displayCounts.ready}
            </span>
            <span className="text-xs text-[#173D32]/65">80%+ skill match</span>
          </div>
        </button>

        {/* Strong Contender */}
        <button
          type="button"
          onClick={() => setSelectedBagFilter("STRONG_CONTENDER")}
          className={cn(
            "text-left p-5 rounded-2xl border transition-all duration-150 cursor-pointer shadow-xs",
            selectedBagFilter === "STRONG_CONTENDER"
              ? "bg-[#EAF3E2]/70 border-[#4E8C2B] ring-2 ring-[#A3D977]/35"
              : "bg-white hover:border-[#A3D977] border-[#DCEAD2]"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#173D32]/65 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="size-4 text-[#4E8C2B]" />
              Strong Contenders
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[#173D32] text-[10px] font-semibold">
              Near Ready
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-heading font-extrabold text-[#173D32]">
              {displayCounts.strong}
            </span>
            <span className="text-xs text-[#173D32]/65">minor gap only</span>
          </div>
        </button>

        {/* Curated Shortlist */}
        <button
          type="button"
          onClick={() => setSelectedBagFilter("ALL")}
          className={cn(
            "text-left p-5 rounded-2xl border transition-all duration-150 cursor-pointer shadow-xs",
            selectedBagFilter === "ALL"
              ? "bg-[#EAF3E2]/70 border-[#4E8C2B] ring-2 ring-[#A3D977]/35"
              : "bg-white hover:border-[#A3D977] border-[#DCEAD2]"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#173D32]/65 uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp className="size-4 text-[#4E8C2B]" />
              Curated Shortlist
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] text-[#173D32]/70 text-[10px] font-semibold">
              Top Matches
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-heading font-extrabold text-[#173D32]">
              {displayCounts.total}
            </span>
            <span className="text-xs text-[#173D32]/65">best matched roles</span>
          </div>
        </button>
      </div>

      {/* Search & Sort Controls */}
      <div className="p-3.5 rounded-2xl bg-white border border-[#DCEAD2] shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[#173D32]/45" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by role, company, or skill..."
            className="pl-9 h-9 bg-[#FAFAF5] border-[#DCEAD2] text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
            <SelectTrigger className="w-44 h-9 rounded-full border-[#DCEAD2] bg-[#FAFAF5] text-xs font-semibold text-[#173D32]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" sideOffset={6} className="rounded-2xl border-[#DCEAD2] bg-white shadow-lg">
              <SelectItem value="bagability">Best Match</SelectItem>
              <SelectItem value="score">Overall Score</SelectItem>
              <SelectItem value="deadline">Earliest Deadline</SelectItem>
            </SelectContent>
          </Select>

          <span className="text-xs text-[#173D32]/65 font-medium px-1">
            Showing {filteredItems.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(safePage * ITEMS_PER_PAGE, filteredItems.length)} of {filteredItems.length}
          </span>
        </div>
      </div>

      {/* Opportunities Feed */}
      {loading ? (
        <div className="p-16 text-center text-[#173D32]/70 bg-white rounded-3xl border border-[#DCEAD2] flex flex-col items-center gap-3">
          <RefreshCw className="size-5 animate-spin text-[#4E8C2B]" />
          <span className="text-xs font-medium">Finding your best-matched opportunities...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-12 text-center text-[#173D32]/70 bg-white rounded-3xl border border-[#DCEAD2] space-y-3">
          <p className="font-semibold text-[#173D32] text-base">No opportunities matching this filter.</p>
          <p className="text-xs max-w-md mx-auto">
            Try switching to &quot;Total Eligible&quot; or update your skills and profile details to expand your matching pool.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <PillButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedBagFilter("ALL");
                setSearchQuery("");
              }}
            >
              View All Recommendations
            </PillButton>
            <Link href="/student/profile">
              <PillButton variant="primary" size="sm">
                Update Profile
              </PillButton>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {paginatedItems.map((item) => {
              const bag = item.aiAnalysis;
              const isReadyToBag = bag?.bagabilityTier === "READY_TO_BAG";
              const isStrongContender = bag?.bagabilityTier === "STRONG_CONTENDER";
              const cityOnly = (item.location || "").split(",")[0].trim() || item.location;
              const matchedSkills = bag?.superpowerSkills || item.skillAnalysis?.matchedRequiredSkills || [];
              const missingSkills = bag?.missingSkillGaps || [];

              return (
                <div
                  key={item.opportunityId}
                  className="p-5 sm:p-6 rounded-3xl bg-white border border-[#DCEAD2] hover:border-[#A3D977] transition-all flex flex-col gap-4 shadow-xs"
                >
                  {/* Header: Tier Pill + Meta + Title */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {isReadyToBag ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#173D32] text-[#A3D977] text-[11px] font-bold">
                          <Trophy className="size-3" />
                          Ready to Bag
                        </span>
                      ) : isStrongContender ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[#173D32] text-[11px] font-bold">
                          <Zap className="size-3 text-[#4E8C2B]" />
                          Strong Contender
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] text-[#173D32]/75 text-[11px] font-semibold">
                          <TrendingUp className="size-3 text-[#4E8C2B]" />
                          Eligible Match
                        </span>
                      )}

                      <div className="flex items-center gap-1.5">
                        {item.workplaceType && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] text-[10px] font-semibold uppercase tracking-wider text-[#173D32]/75">
                            {item.workplaceType}
                          </span>
                        )}
                        <Tooltip content="Not interested (hide recommendation)">
                          <button
                            type="button"
                            onClick={() => handleFeedback(item.opportunityId, "NOT_RELEVANT")}
                            aria-label="Hide recommendation"
                            className="size-6 rounded-full border border-[#DCEAD2] bg-[#FAFAF5] text-[#173D32]/55 hover:text-[#173D32] hover:bg-[#EAF3E2] flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <X className="size-3" />
                          </button>
                        </Tooltip>
                      </div>
                    </div>

                    <Link href={`/opportunities/${item.opportunityId}`} className="group block">
                      <h3 className="font-heading text-base sm:text-lg font-bold text-[#173D32] group-hover:text-[#4E8C2B] transition-colors line-clamp-2">
                        {item.title}
                      </h3>
                    </Link>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#173D32]/70">
                      <span className="font-semibold text-[#173D32] flex items-center gap-1">
                        <Building2 className="size-3.5 text-[#4E8C2B]" />
                        {item.employer}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1" title={item.location}>
                        <MapPin className="size-3.5" />
                        {cityOnly}
                      </span>
                    </div>
                  </div>

                  {/* Matched & Growth Skills */}
                  {(matchedSkills.length > 0 || missingSkills.length > 0) && (
                    <div className="space-y-2">
                      {matchedSkills.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {matchedSkills.slice(0, 4).map((s, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[#173D32] text-[11px] font-medium inline-flex items-center gap-1"
                            >
                              <CheckCircle className="size-3 text-[#4E8C2B]" />
                              {s}
                            </span>
                          ))}
                          {matchedSkills.length > 4 && (
                            <span className="text-[11px] font-medium text-[#173D32]/60">
                              +{matchedSkills.length - 4} more
                            </span>
                          )}
                        </div>
                      )}

                      {missingSkills.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#173D32]/55">
                            Gap:
                          </span>
                          {missingSkills.slice(0, 3).map((s, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] text-[#173D32]/75 text-[11px] font-medium"
                            >
                              + {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#DCEAD2] mt-auto text-xs">
                    <div className="flex items-center gap-2 text-[#173D32]/65">
                      {item.deadline && (
                        <span className="flex items-center gap-1 text-[11px]">
                          <Clock className="size-3" />
                          {new Date(item.deadline).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/student/interview-prep?opportunityId=${encodeURIComponent(item.opportunityId)}`}>
                        <Button variant="outline" size="sm" className="h-8 text-xs rounded-full cursor-pointer flex items-center gap-1 border-[#DCEAD2] bg-[#FAFAF5] text-[#173D32] hover:bg-[#EAF3E2]">
                          <MessageSquare className="size-3 text-[#4E8C2B]" />
                          <span>Prep</span>
                        </Button>
                      </Link>

                      <Link href={`/opportunities/${item.opportunityId}`}>
                        <Button variant="outline" size="sm" className="h-8 text-xs rounded-full cursor-pointer border-[#DCEAD2] text-[#173D32] hover:bg-[#FAFAF5]">
                          Details
                        </Button>
                      </Link>

                      <a
                        href={item.applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <PillButton
                          variant={isReadyToBag ? "primary" : "secondary"}
                          size="sm"
                          className="text-xs h-8"
                          icon={<ExternalLink className="size-3" />}
                        >
                          Apply
                        </PillButton>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Bar */}
          {totalPages > 1 && (
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-[#173D32]/65 font-medium">
                Page {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => goToPage(safePage - 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DCEAD2] bg-white hover:bg-[#EAF3E2] text-xs font-semibold text-[#173D32] disabled:opacity-40 cursor-pointer disabled:cursor-default transition-colors"
                >
                  <ChevronLeft className="size-3.5" />
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                  .map((page, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showEllipsis = prev && page - prev > 1;
                    return (
                      <React.Fragment key={page}>
                        {showEllipsis && (
                          <span className="px-1.5 text-xs text-[#173D32]/50">...</span>
                        )}
                        <button
                          type="button"
                          onClick={() => goToPage(page)}
                          className={cn(
                            "size-8 rounded-full text-xs font-bold transition-colors cursor-pointer",
                            page === safePage
                              ? "bg-[#173D32] text-white"
                              : "bg-white border border-[#DCEAD2] text-[#173D32] hover:bg-[#EAF3E2]"
                          )}
                        >
                          {page}
                        </button>
                      </React.Fragment>
                    );
                  })}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => goToPage(safePage + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DCEAD2] bg-white hover:bg-[#EAF3E2] text-xs font-semibold text-[#173D32] disabled:opacity-40 cursor-pointer disabled:cursor-default transition-colors"
                >
                  Next
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
