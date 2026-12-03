"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Target,
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Plus,
  ArrowRight,
  RefreshCw,
  BookOpen,
  Code2,
  FileText,
  Clock,
  Building2,
  MapPin,
  Briefcase,
  Bookmark,
  ExternalLink,
  X,
  ArrowLeftRight,
  MessageSquare,
  Upload,
  Copy,
  Check,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PillButton } from "@/components/ui/pill-button";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface SelectableJob {
  id: string;
  title: string;
  org: string;
  location?: string;
  workMode?: string;
  category?: string;
  matchScore?: number;
  sourceTab: "recommended" | "saved" | "explore";
}

interface SkillGapActionItem {
  title: string;
  type: "learn" | "project" | "resume";
  timeframe: string;
  targetSkill?: string;
  deliverable?: string;
  description: string;
}

interface SkillGapAnalysis {
  overallScore: number;
  matchBand: "STRONG_MATCH" | "MODERATE_MATCH" | "GROWTH_MATCH" | "INELIGIBLE";
  isEligible: boolean;
  poweredBy: "groq" | "deterministic";
  summary: string;
  hardEligibility?: {
    isFullyEligible: boolean;
    ineligibilityReasons?: string[];
  };
  breakdown?: {
    skillsScore: number;
    roleInterestScore: number;
    academicFitScore: number;
    preferencesScore: number;
  };
  skillAnalysis?: {
    matchedRequiredSkills: string[];
    missingRequiredSkills: string[];
    matchedPreferredSkills: string[];
    skillsScore: number;
  };
  missingPreferredSkills: string[];
  strengths: string[];
  gaps: string[];
  actionPlan: SkillGapActionItem[];
}

interface AnalyzedOpportunity {
  id: string;
  title: string;
  org: string;
  location?: string;
  workMode?: string;
  category?: string;
  sourceUrl?: string;
}

interface AtsHygieneCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

interface ResumeAtsAnalysis {
  atsScore: number;
  poweredBy: "groq" | "deterministic";
  resumeMeta: {
    fileName: string;
    uploadedAt?: string;
    wordCount: number;
    extractor: "pdf" | "docx" | "text";
  };
  keywordMatchRate: number;
  matchedKeywords: string[];
  missingRequiredKeywords: string[];
  missingPreferredKeywords: string[];
  hygieneChecks: AtsHygieneCheck[];
  summary: string;
  bulletRewrites: Array<{
    section?: string;
    original: string;
    improved: string;
    reason: string;
  }>;
  keywordPlacements?: Array<{
    keyword: string;
    action: "add_to_existing" | "learn_first";
    suggestion: string;
  }>;
  roleSpecificTips: string[];
}

function SkillGapContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const preselectedId = searchParams.get("opportunityId") || "";

  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"recommended" | "saved" | "explore">("recommended");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [jobsLoading, setJobsLoading] = React.useState(true);
  const [recommendedJobs, setRecommendedJobs] = React.useState<SelectableJob[]>([]);
  const [savedJobs, setSavedJobs] = React.useState<SelectableJob[]>([]);
  const [exploreJobs, setExploreJobs] = React.useState<SelectableJob[]>([]);

  const [selectedJobId, setSelectedJobId] = React.useState<string>(preselectedId);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [analysisError, setAnalysisError] = React.useState<string | null>(null);
  const [analyzedOpp, setAnalyzedOpp] = React.useState<AnalyzedOpportunity | null>(null);
  const [analysis, setAnalysis] = React.useState<SkillGapAnalysis | null>(null);
  const [addingSkill, setAddingSkill] = React.useState<string | null>(null);
  const [pendingSkillToAdd, setPendingSkillToAdd] = React.useState<string | null>(null);
  const [completedPlanSteps, setCompletedPlanSteps] = React.useState<Record<number, boolean>>({});

  React.useEffect(() => {
    if (!selectedJobId || typeof window === "undefined") {
      setCompletedPlanSteps({});
      return;
    }
    try {
      const raw = localStorage.getItem(`cl_skillgap_plan_${selectedJobId}`);
      setCompletedPlanSteps(raw ? JSON.parse(raw) : {});
    } catch {
      setCompletedPlanSteps({});
    }
  }, [selectedJobId]);

  const togglePlanStep = (idx: number) => {
    setCompletedPlanSteps((prev) => {
      const next = { ...prev, [idx]: !prev[idx] };
      if (selectedJobId && typeof window !== "undefined") {
        try {
          localStorage.setItem(`cl_skillgap_plan_${selectedJobId}`, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
      }
      return next;
    });
  };
  const [skillFeedback, setSkillFeedback] = React.useState<string | null>(null);
  const [workspaceTab, setWorkspaceTab] = React.useState<"skill_gap" | "resume_ats">("skill_gap");
  const [atsLoading, setAtsLoading] = React.useState(false);
  const [atsError, setAtsError] = React.useState<string | null>(null);
  const [atsHasResume, setAtsHasResume] = React.useState<boolean | null>(null);
  const [atsResult, setAtsResult] = React.useState<ResumeAtsAnalysis | null>(null);
  const [atsOppId, setAtsOppId] = React.useState<string>("");
  const [uploadingResume, setUploadingResume] = React.useState(false);
  const [copiedBulletIdx, setCopiedBulletIdx] = React.useState<number | null>(null);
  const resumeUploadInputRef = React.useRef<HTMLInputElement | null>(null);
  const autoSelectedRef = React.useRef(false);

  const runAtsCheck = React.useCallback(async (opportunityId: string) => {
    if (!opportunityId) return;
    setAtsLoading(true);
    setAtsError(null);

    try {
      const res = await fetch(
        `/api/student/resume-ats?opportunityId=${encodeURIComponent(opportunityId)}`,
        { cache: "no-store" }
      );
      if (res.status === 401) {
        router.push(`/login?redirect=${encodeURIComponent(`/student/skill-gap?opportunityId=${opportunityId}`)}`);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAtsError(data?.error || "Failed to run ATS resume check.");
        setAtsResult(null);
        return;
      }
      setAtsOppId(opportunityId);
      setAtsHasResume(Boolean(data.hasResume));
      setAtsResult(data.ats || null);
    } catch {
      setAtsError("Network error while checking resume ATS fit.");
    } finally {
      setAtsLoading(false);
    }
  }, [router]);

  const handleQuickResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setAtsError("Resume file must be 5 MB or smaller.");
      return;
    }
    setUploadingResume(true);
    setAtsError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });
      const res = await fetch("/api/profile/student", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume: {
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type || "application/pdf",
            uploadedAt: new Date().toISOString(),
            dataUrl,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAtsError(data?.error || "Failed to save resume to your profile.");
        return;
      }
      setAtsHasResume(true);
      if (selectedJobId) {
        await runAtsCheck(selectedJobId);
      }
    } catch {
      setAtsError("Could not upload resume. Please try again.");
    } finally {
      setUploadingResume(false);
    }
  };

  const handleCopyBullet = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBulletIdx(idx);
      setTimeout(() => setCopiedBulletIdx((curr) => (curr === idx ? null : curr)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const runAnalysis = React.useCallback(
    async (opportunityId: string) => {
      if (!opportunityId) return;
      setSelectedJobId(opportunityId);
      setAnalyzing(true);
      setAnalysisError(null);
      setSkillFeedback(null);

      try {
        const res = await fetch(
          `/api/student/skill-gap?opportunityId=${encodeURIComponent(opportunityId)}`,
          { cache: "no-store" }
        );
        if (res.status === 401) {
          router.push(`/login?redirect=${encodeURIComponent(`/student/skill-gap?opportunityId=${opportunityId}`)}`);
          return;
        }
        const data = await res.json();
        if (!res.ok || !data.success) {
          setAnalysisError(data?.error || "Failed to run skill gap analysis.");
          setAnalysis(null);
          setAnalyzedOpp(null);
          return;
        }
        setAnalyzedOpp(data.opportunity);
        setAnalysis(data.analysis);
        if (atsOppId && atsOppId !== opportunityId) {
          setAtsResult(null);
          setAtsError(null);
          setAtsHasResume(null);
        }
        if (workspaceTab === "resume_ats") {
          runAtsCheck(opportunityId);
        }
      } catch {
        setAnalysisError("Network error while analyzing skill gap. Please try again.");
      } finally {
        setAnalyzing(false);
      }
    },
    [router]
  );

  // Load selectable jobs across Recommended, Saved, and Explore
  React.useEffect(() => {
    let mounted = true;
    const loadJobs = async () => {
      setJobsLoading(true);
      try {
        const [recRes, savedRes, expRes] = await Promise.all([
          fetch("/api/student/recommended?limit=30", { cache: "no-store" }).catch(() => null),
          fetch("/api/student/saved", { cache: "no-store" }).catch(() => null),
          fetch("/api/opportunities?page=1&limit=40", { cache: "no-store" }).catch(() => null),
        ]);

        if (!mounted) return;

        let firstRecId = "";
        let firstSavedId = "";
        let firstExpId = "";

        if (recRes && recRes.ok) {
          const d = await recRes.json();
          const items: SelectableJob[] = (d.items || d.opportunities || []).map((item: any) => ({
            id: item.opportunityId || item.id,
            title: item.title || "Opportunity",
            org: item.company || item.org || item.employer || "Company",
            location: item.location,
            workMode: item.workplaceType || item.workMode,
            category: item.category,
            matchScore: typeof item.matchScore === "number" ? item.matchScore : undefined,
            sourceTab: "recommended" as const,
          }));
          setRecommendedJobs(items);
          if (items[0]?.id) firstRecId = items[0].id;
        }

        if (savedRes && savedRes.ok) {
          const d = await savedRes.json();
          const items: SelectableJob[] = (d.saved || [])
            .map((entry: any) => entry.opportunity)
            .filter(Boolean)
            .map((opp: any) => ({
              id: opp.id,
              title: opp.title,
              org: opp.org || opp.employer || "Company",
              location: opp.location,
              workMode: opp.workMode,
              category: opp.category,
              sourceTab: "saved" as const,
            }));
          setSavedJobs(items);
          if (items[0]?.id) firstSavedId = items[0].id;
        }

        if (expRes && expRes.ok) {
          const d = await expRes.json();
          const items: SelectableJob[] = (d.opportunities || []).map((opp: any) => ({
            id: opp.id,
            title: opp.title,
            org: opp.org || opp.employer || "Company",
            location: opp.location,
            workMode: opp.workMode,
            category: opp.category,
            sourceTab: "explore" as const,
          }));
          setExploreJobs(items);
          if (items[0]?.id) firstExpId = items[0].id;
        }

        // Auto-select top recommended (or saved/explore) role if no opportunityId in URL
        if (!preselectedId && !autoSelectedRef.current) {
          const defaultId = firstRecId || firstSavedId || firstExpId;
          if (defaultId) {
            autoSelectedRef.current = true;
            runAnalysis(defaultId);
          }
        }
      } finally {
        if (mounted) setJobsLoading(false);
      }
    };

    loadJobs();
    return () => {
      mounted = false;
    };
  }, [preselectedId, runAnalysis]);

  // Auto-run if ?opportunityId=... is passed
  React.useEffect(() => {
    if (preselectedId) {
      autoSelectedRef.current = true;
      runAnalysis(preselectedId);
    }
  }, [preselectedId, runAnalysis]);

  const handleSelectRoleFromModal = (jobId: string) => {
    setPickerOpen(false);
    router.replace(`/student/skill-gap?opportunityId=${encodeURIComponent(jobId)}`);
    runAnalysis(jobId);
  };

  const handleAddSkillToProfile = async (
    skillName: string,
    category: "technical" | "non-technical"
  ) => {
    if (!selectedJobId || addingSkill) return;
    setPendingSkillToAdd(null);
    setAddingSkill(skillName);
    setSkillFeedback(null);

    try {
      const res = await fetch("/api/student/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: skillName,
          proficiency: "intermediate",
          category,
          confirmed: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const label = category === "non-technical" ? "Non-Technical" : "Technical";
        setSkillFeedback(`Added "${skillName}" to your ${label} skills. Re-calculating skill gap...`);
        await runAnalysis(selectedJobId);
      } else {
        setSkillFeedback(data?.error || `Could not add "${skillName}".`);
      }
    } catch {
      setSkillFeedback("Network error while updating your profile skills.");
    } finally {
      setAddingSkill(null);
    }
  };

  const tabJobs =
    activeTab === "recommended"
      ? recommendedJobs
      : activeTab === "saved"
      ? savedJobs
      : exploreJobs;

  const filteredJobs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tabJobs;
    return tabJobs.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.org.toLowerCase().includes(q) ||
        (j.location || "").toLowerCase().includes(q)
    );
  }, [tabJobs, searchQuery]);

  const matchedSkills = Array.from(
    new Set([
      ...(analysis?.skillAnalysis?.matchedRequiredSkills || []),
      ...(analysis?.skillAnalysis?.matchedPreferredSkills || []),
    ])
  );
  const missingRequired = analysis?.skillAnalysis?.missingRequiredSkills || [];
  const missingPreferred = analysis?.missingPreferredSkills || [];

  const bandLabelMap: Record<string, string> = {
    STRONG_MATCH: "Strong Fit",
    MODERATE_MATCH: "Moderate Fit",
    GROWTH_MATCH: "Growth Opportunity",
    INELIGIBLE: "Hard Criteria Not Met",
  };

  const getActionIcon = (type: SkillGapActionItem["type"]) => {
    if (type === "project") return <Code2 className="size-4 text-[#4E8C2B]" />;
    if (type === "resume") return <FileText className="size-4 text-[#173D32]" />;
    return <BookOpen className="size-4 text-[#4E8C2B]" />;
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Skill Gap Analysis
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
            See exactly where you fit for a role, which skills you are missing, and a concrete plan to close the gap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PillButton
            variant="primary"
            size="sm"
            onClick={() => setPickerOpen(true)}
            icon={<ArrowLeftRight className="size-3.5" />}
          >
            {analyzedOpp ? "Change Role" : "Select Target Role"}
          </PillButton>
          {selectedJobId && (
            <Link href={`/student/interview-prep?opportunityId=${encodeURIComponent(selectedJobId)}`}>
              <PillButton variant="secondary" size="sm">
                <MessageSquare className="size-3.5 mr-1.5 text-teal-700" />
                Interview Prep
              </PillButton>
            </Link>
          )}
          <Link href="/opportunities">
            <PillButton variant="secondary" size="sm">
              Browse Opportunities
              <ArrowRight className="size-3.5 ml-1.5" />
            </PillButton>
          </Link>
        </div>
      </div>

      {/* Full-Width Deep Skill Gap Analysis Workspace */}
      {analyzing || (jobsLoading && !analyzedOpp && !analysisError) ? (
        <div className="bg-card border border-border rounded-3xl p-8 space-y-6">
          <div className="flex items-center gap-3 text-sm font-medium text-muted-foreground">
            <RefreshCw className="size-5 animate-spin text-primary" />
            <span>Analyzing your skills, projects, and experience against this role...</span>
          </div>
          <div className="animate-pulse space-y-5">
            <div className="h-28 rounded-2xl bg-slate-100 border border-border" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="h-44 rounded-2xl bg-slate-100 border border-border" />
              <div className="h-44 rounded-2xl bg-slate-100 border border-border" />
              <div className="h-44 rounded-2xl bg-slate-100 border border-border" />
            </div>
            <div className="h-48 rounded-2xl bg-slate-100 border border-border" />
          </div>
        </div>
      ) : analysisError ? (
        <div className="bg-card border border-danger/30 rounded-3xl p-10 text-center space-y-4">
          <AlertCircle className="size-10 text-danger mx-auto" />
          <h3 className="font-heading font-bold text-lg text-foreground">
            Analysis Unavailable
          </h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {analysisError}
          </p>
          <div className="flex justify-center gap-3">
            {selectedJobId && (
              <PillButton variant="primary" size="sm" onClick={() => runAnalysis(selectedJobId)}>
                Retry Analysis
              </PillButton>
            )}
            <PillButton variant="secondary" size="sm" onClick={() => setPickerOpen(true)}>
              Choose Another Role
            </PillButton>
          </div>
        </div>
      ) : !analysis || !analyzedOpp ? (
        <div className="bg-card border border-border rounded-3xl p-12 text-center space-y-4 shadow-xs">
          <div className="size-14 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center mx-auto">
            <Target className="size-7 text-teal-700" />
          </div>
          <h3 className="font-heading font-bold text-lg text-foreground">
            Choose an Opportunity to Analyze
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Pick any role from your Recommended, Saved, or Explore lists to get a full breakdown of matched skills, missing requirements, and a tailored prep plan.
          </p>
          <div>
            <PillButton variant="primary" size="sm" onClick={() => setPickerOpen(true)}>
              Select Target Role
            </PillButton>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Hidden quick resume upload input for ATS tab */}
          <input
            ref={resumeUploadInputRef}
            type="file"
            accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={handleQuickResumeUpload}
          />

          {/* Workspace Tabs: Skill Gap & Plan | ATS Resume Check */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#DCEAD2] rounded-2xl p-2 shadow-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWorkspaceTab("skill_gap")}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2",
                  workspaceTab === "skill_gap"
                    ? "bg-[#173D32] text-white shadow-xs"
                    : "text-[#173D32]/70 hover:text-[#173D32] hover:bg-[#EAF3E2]"
                )}
              >
                <Target className="size-3.5" />
                <span>Skill Gap &amp; Plan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setWorkspaceTab("resume_ats");
                  if (analyzedOpp?.id && (atsOppId !== analyzedOpp.id || (!atsResult && !atsLoading && atsHasResume !== false))) {
                    runAtsCheck(analyzedOpp.id);
                  }
                }}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2",
                  workspaceTab === "resume_ats"
                    ? "bg-[#173D32] text-white shadow-xs"
                    : "text-[#173D32]/70 hover:text-[#173D32] hover:bg-[#EAF3E2]"
                )}
              >
                <FileText className="size-3.5" />
                <span>ATS Resume Check</span>
              </button>
            </div>
            <span className="text-[11px] text-[#173D32]/70 font-medium px-2">
              Target: <strong className="text-[#173D32]">{analyzedOpp.title}</strong> · {analyzedOpp.org}
            </span>
          </div>

          {workspaceTab === "resume_ats" ? (
            <div className="space-y-6">
              {atsLoading ? (
                <div className="bg-white border border-[#DCEAD2] rounded-3xl p-8 space-y-5 shadow-xs">
                  <div className="flex items-center gap-3 text-sm font-medium text-[#173D32]/80">
                    <RefreshCw className="size-5 animate-spin text-[#4E8C2B]" />
                    <span>Parsing your resume &amp; checking ATS keyword fit for {analyzedOpp.title}...</span>
                  </div>
                  <div className="animate-pulse space-y-4">
                    <div className="h-28 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2]" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="h-40 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2]" />
                      <div className="h-40 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2]" />
                    </div>
                  </div>
                </div>
              ) : atsError ? (
                <div className="bg-white border border-[#DCEAD2] rounded-3xl p-10 text-center space-y-4 shadow-xs">
                  <AlertCircle className="size-10 text-danger mx-auto" />
                  <h3 className="font-heading font-bold text-lg text-[#173D32]">
                    ATS Resume Check Unavailable
                  </h3>
                  <p className="text-xs text-[#173D32]/75 max-w-md mx-auto">
                    {atsError}
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <PillButton
                      variant="primary"
                      size="sm"
                      onClick={() => runAtsCheck(analyzedOpp.id)}
                    >
                      Retry Check
                    </PillButton>
                    <PillButton
                      variant="secondary"
                      size="sm"
                      disabled={uploadingResume}
                      onClick={() => resumeUploadInputRef.current?.click()}
                      icon={<Upload className="size-3.5" />}
                    >
                      {uploadingResume ? "Uploading..." : "Upload Different Resume"}
                    </PillButton>
                  </div>
                </div>
              ) : atsHasResume === false ? (
                <div className="bg-white border border-[#DCEAD2] rounded-3xl p-10 sm:p-12 text-center space-y-4 shadow-xs">
                  <div className="size-14 rounded-2xl bg-[#EAF3E2] border border-[#C8DDB8] flex items-center justify-center mx-auto">
                    <FileText className="size-7 text-[#4E8C2B]" />
                  </div>
                  <h3 className="font-heading font-bold text-lg text-[#173D32]">
                    Upload Your Resume to Run ATS Check
                  </h3>
                  <p className="text-xs sm:text-sm text-[#173D32]/75 max-w-md mx-auto leading-relaxed">
                    Upload your PDF or DOCX resume (up to 5 MB) to see your ATS keyword match, formatting hygiene, and AI-tailored bullet rewrites for <strong>{analyzedOpp.title}</strong>.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-1">
                    <PillButton
                      variant="primary"
                      size="sm"
                      disabled={uploadingResume}
                      onClick={() => resumeUploadInputRef.current?.click()}
                      icon={<Upload className="size-3.5" />}
                    >
                      {uploadingResume ? "Uploading..." : "Upload Resume (PDF / DOCX)"}
                    </PillButton>
                    <Link href="/student/profile">
                      <PillButton variant="secondary" size="sm">
                        Manage in My Profile
                      </PillButton>
                    </Link>
                  </div>
                </div>
              ) : atsResult ? (
                <>
                  {/* ATS Score & Resume Metadata Card */}
                  <div className="bg-white border border-[#DCEAD2] rounded-3xl p-6 sm:p-7 space-y-5 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] text-[11px] font-semibold text-[#173D32]">
                            {atsResult.resumeMeta.fileName}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] text-[10px] font-medium text-[#173D32]/70">
                            {atsResult.resumeMeta.wordCount} words · {atsResult.resumeMeta.extractor.toUpperCase()}
                          </span>
                          {atsResult.poweredBy === "groq" && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#EAF3E2] text-[#173D32] border border-[#C8DDB8] text-[10px] font-semibold">
                              <Sparkles className="size-3 mr-1 text-[#4E8C2B]" />
                              Groq AI Tailoring
                            </span>
                          )}
                        </div>
                        <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#173D32]">
                          ATS Resume Fit — {analyzedOpp.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#173D32]/75 leading-relaxed">
                          {atsResult.summary}
                        </p>
                      </div>

                      <div className="shrink-0 flex flex-col items-center sm:items-end gap-1.5 bg-[#FAFAF5] border border-[#DCEAD2] rounded-2xl px-4 py-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#173D32]/65">
                          ATS Score
                        </span>
                        <div className="text-3xl font-heading font-extrabold text-[#173D32] leading-none">
                          {atsResult.atsScore}%
                        </div>
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[11px] font-semibold border mt-0.5",
                            atsResult.atsScore >= 75
                              ? "bg-[#EAF3E2] text-[#173D32] border-[#C8DDB8]"
                              : atsResult.atsScore >= 55
                              ? "bg-white text-[#173D32] border-[#DCEAD2]"
                              : "bg-danger/10 text-danger border-danger/25"
                          )}
                        >
                          {atsResult.atsScore >= 75
                            ? "Strong ATS Fit"
                            : atsResult.atsScore >= 55
                            ? "Moderate ATS Fit"
                            : "Needs Optimization"}
                        </span>
                        <span className="text-[10px] text-[#173D32]/65 font-medium">
                          Keywords {atsResult.keywordMatchRate}% · Hygiene{" "}
                          {atsResult.hygieneChecks.filter((c) => c.passed).length}/
                          {atsResult.hygieneChecks.length}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#DCEAD2]">
                      <PillButton
                        variant="secondary"
                        size="sm"
                        disabled={uploadingResume}
                        onClick={() => resumeUploadInputRef.current?.click()}
                        icon={<Upload className="size-3.5" />}
                      >
                        {uploadingResume ? "Uploading..." : "Upload Updated Resume"}
                      </PillButton>
                      <PillButton
                        variant="secondary"
                        size="sm"
                        onClick={() => runAtsCheck(analyzedOpp.id)}
                        icon={<RefreshCw className="size-3.5" />}
                      >
                        Re-run Check
                      </PillButton>
                    </div>
                  </div>

                  {/* Hygiene Checks & Keyword Gap */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* ATS Hygiene Checklist */}
                    <div className="bg-white border border-[#DCEAD2] rounded-3xl p-6 space-y-4 shadow-xs">
                      <h3 className="font-heading font-bold text-base text-[#173D32] flex items-center gap-2">
                        <CheckCircle2 className="size-4 text-[#4E8C2B]" />
                        ATS Structure &amp; Hygiene
                      </h3>
                      <div className="space-y-2.5">
                        {atsResult.hygieneChecks.map((check) => (
                          <div
                            key={check.id}
                            className={cn(
                              "p-3.5 rounded-2xl border flex items-start gap-2.5",
                              check.passed
                                ? "bg-[#FAFAF5] border-[#DCEAD2]"
                                : "bg-white border-[#C8DDB8]"
                            )}
                          >
                            {check.passed ? (
                              <CheckCircle2 className="size-4 text-[#4E8C2B] shrink-0 mt-0.5" />
                            ) : (
                              <AlertTriangle className="size-4 text-[#173D32] shrink-0 mt-0.5" />
                            )}
                            <div className="space-y-0.5">
                              <div className="text-xs font-bold text-[#173D32]">{check.label}</div>
                              <p className="text-[11px] text-[#173D32]/75 leading-relaxed">{check.detail}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Keyword Coverage */}
                    <div className="bg-white border border-[#DCEAD2] rounded-3xl p-6 space-y-4 shadow-xs">
                      <h3 className="font-heading font-bold text-base text-[#173D32] flex items-center gap-2">
                        <Code2 className="size-4 text-[#4E8C2B]" />
                        Resume Keyword Coverage
                      </h3>

                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-[#4E8C2B]">
                            Found in Your Resume ({atsResult.matchedKeywords.length})
                          </div>
                          {atsResult.matchedKeywords.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {atsResult.matchedKeywords.map((kw) => (
                                <span
                                  key={kw}
                                  className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#EAF3E2] text-[#173D32] border border-[#C8DDB8] text-[11px] font-medium"
                                >
                                  {kw}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[#173D32]/65">No direct role skill keywords detected yet.</p>
                          )}
                        </div>

                        {atsResult.missingRequiredKeywords.length > 0 && (
                          <div className="space-y-1.5 pt-2.5 border-t border-[#DCEAD2]">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-[#173D32]">
                              Missing Required Keywords ({atsResult.missingRequiredKeywords.length})
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {atsResult.missingRequiredKeywords.map((kw) => (
                                <span
                                  key={kw}
                                  className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#FAFAF5] text-[#173D32] border border-[#DCEAD2] text-[11px] font-medium"
                                >
                                  {kw}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {atsResult.missingPreferredKeywords.length > 0 && (
                          <div className="space-y-1.5 pt-2.5 border-t border-[#DCEAD2]">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-[#173D32]/70">
                              Missing Preferred Keywords ({atsResult.missingPreferredKeywords.length})
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {atsResult.missingPreferredKeywords.map((kw) => (
                                <span
                                  key={kw}
                                  className="inline-flex items-center px-2.5 py-1 rounded-full bg-white text-[#173D32]/75 border border-[#DCEAD2] text-[11px] font-medium"
                                >
                                  {kw}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* AI Tailored Bullet Rewrites */}
                  {atsResult.bulletRewrites.length > 0 && (
                    <div className="bg-white border border-[#DCEAD2] rounded-3xl p-6 space-y-4 shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-heading font-bold text-base text-[#173D32] flex items-center gap-2">
                          <Sparkles className="size-4 text-[#4E8C2B]" />
                          Tailored Bullet Rewrites for {analyzedOpp.title}
                        </h3>
                        <span className="text-[11px] text-[#173D32]/65 font-medium">
                          Copy &amp; paste into your resume
                        </span>
                      </div>
                      <div className="space-y-3">
                        {atsResult.bulletRewrites.map((item, idx) => (
                          <div
                            key={idx}
                            className="p-4 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] space-y-2.5"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#173D32]/60">
                                  Current / Generic
                                </span>
                                {item.section && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[10px] font-semibold text-[#173D32]">
                                    {item.section}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#173D32]/65 line-through decoration-[#173D32]/40">
                                {item.original}
                              </p>
                            </div>
                            <div className="p-3.5 rounded-xl bg-white border border-[#C8DDB8] space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#4E8C2B]">
                                  Suggested ATS-Optimized Bullet
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyBullet(item.improved, idx)}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4E8C2B] hover:text-[#173D32] cursor-pointer"
                                >
                                  {copiedBulletIdx === idx ? (
                                    <>
                                      <Check className="size-3.5" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="size-3.5" />
                                      Copy
                                    </>
                                  )}
                                </button>
                              </div>
                              <p className="text-xs font-medium text-[#173D32] leading-relaxed">
                                {item.improved}
                              </p>
                            </div>
                            <p className="text-[11px] text-[#173D32]/75">
                              <strong className="text-[#173D32]">Why it works:</strong> {item.reason}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Honest Keyword Placement Guide */}
                  {atsResult.keywordPlacements && atsResult.keywordPlacements.length > 0 && (
                    <div className="bg-white border border-[#DCEAD2] rounded-3xl p-6 space-y-3 shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-heading font-bold text-base text-[#173D32] flex items-center gap-2">
                          <Target className="size-4 text-[#4E8C2B]" />
                          Where to Place Missing Keywords
                        </h3>
                        <span className="text-[11px] text-[#173D32]/65 font-medium">
                          Only add keywords you can defend in an interview
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {atsResult.keywordPlacements.map((kp, i) => (
                          <div
                            key={i}
                            className="p-3.5 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#173D32]">{kp.keyword}</span>
                              <span
                                className={cn(
                                  "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border",
                                  kp.action === "add_to_existing"
                                    ? "bg-[#EAF3E2] text-[#173D32] border-[#C8DDB8]"
                                    : "bg-white text-[#173D32]/75 border-[#DCEAD2]"
                                )}
                              >
                                {kp.action === "add_to_existing" ? "Add to Resume" : "Build Proof First"}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#173D32]/75 leading-relaxed">
                              {kp.suggestion}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Role-Specific Resume Tips */}
                  {atsResult.roleSpecificTips.length > 0 && (
                    <div className="bg-white border border-[#DCEAD2] rounded-3xl p-6 space-y-3 shadow-xs">
                      <h3 className="font-heading font-bold text-base text-[#173D32] flex items-center gap-2">
                        <BookOpen className="size-4 text-[#4E8C2B]" />
                        Role-Specific Resume Edits
                      </h3>
                      <ul className="space-y-2.5">
                        {atsResult.roleSpecificTips.map((tip, i) => (
                          <li key={i} className="text-xs text-[#173D32]/80 leading-relaxed flex items-start gap-2.5">
                            <span className="size-1.5 rounded-full bg-[#4E8C2B] shrink-0 mt-1.5" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          ) : (
            <>
          {skillFeedback && (
            <div className="p-3.5 rounded-2xl bg-teal-50 border border-teal-200 text-xs font-medium text-teal-900 flex items-center gap-2">
              <CheckCircle2 className="size-4 text-teal-700 shrink-0" />
              <span>{skillFeedback}</span>
            </div>
          )}

          {/* Overview Score Card */}
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-7 space-y-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-[11px] font-semibold">
                    {analyzedOpp.org}
                  </Badge>
                  {analysis.poweredBy === "groq" && (
                    <Badge className="bg-teal-50 text-teal-800 border border-teal-200 text-[10px]">
                      <Sparkles className="size-3 mr-1" />
                      Groq AI Deep Analysis
                    </Badge>
                  )}
                  <Link
                    href={`/opportunities/${analyzedOpp.id}`}
                    className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-1"
                  >
                    View Full Job Details
                    <ExternalLink className="size-3" />
                  </Link>
                </div>
                <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-foreground">
                  {analyzedOpp.title}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {analysis.summary}
                </p>
              </div>

              <div className="shrink-0 flex sm:flex-col items-center sm:items-end gap-3 sm:gap-1.5 bg-[#FAFAF5] border border-[#DCEAD2] rounded-2xl px-4 py-3">
                <div className="text-3xl font-heading font-extrabold text-[#173D32]">
                  {analysis.overallScore}%
                </div>
                <Badge
                  className={cn(
                    "text-[11px] font-semibold",
                    analysis.isEligible === false
                      ? "bg-[#FAFAF5] text-[#173D32] border-[#DCEAD2]"
                      : analysis.overallScore >= 75
                      ? "bg-[#173D32] text-[#A3D977] border-[#173D32]"
                      : "bg-[#EAF3E2] text-[#173D32] border-[#C8DDB8]"
                  )}
                >
                  {bandLabelMap[analysis.matchBand] || "Compatible"}
                </Badge>
              </div>
            </div>

            {/* Hard Eligibility Banner */}
            {analysis.hardEligibility?.isFullyEligible === false ? (
              <div className="p-4 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] text-xs text-[#173D32] space-y-1.5">
                <div className="flex items-center gap-2 font-bold">
                  <AlertCircle className="size-4 text-[#173D32] shrink-0" />
                  <span>Hard Eligibility Criteria Not Met</span>
                </div>
                {analysis.hardEligibility.ineligibilityReasons?.length ? (
                  <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-[#173D32]/75">
                    {analysis.hardEligibility.ineligibilityReasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-[#EAF3E2] border border-[#C8DDB8] text-xs text-[#173D32] flex items-center gap-2 font-medium">
                <CheckCircle2 className="size-4 text-[#4E8C2B] shrink-0" />
                <span>All stated mandatory academic &amp; eligibility criteria are satisfied.</span>
              </div>
            )}

            {/* 4-Dimension Breakdown */}
            {analysis.breakdown && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {[
                  { label: "Skills Fit", value: analysis.breakdown.skillsScore, max: 40 },
                  { label: "Role Alignment", value: analysis.breakdown.roleInterestScore, max: 30 },
                  { label: "Academic Fit", value: analysis.breakdown.academicFitScore, max: 15 },
                  { label: "Preferences", value: analysis.breakdown.preferencesScore, max: 15 },
                ].map((dim) => {
                  const pct = Math.min(100, Math.max(0, Math.round((dim.value / dim.max) * 100)));
                  return (
                    <div key={dim.label} className="p-3.5 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] space-y-2">
                      <div className="text-[11px] text-[#173D32]/65 font-semibold">{dim.label}</div>
                      <div className="text-lg font-heading font-bold text-[#173D32]">
                        {dim.value}
                        <span className="text-xs font-normal text-[#173D32]/55"> / {dim.max}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#DCEAD2] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#4E8C2B] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3-Column Skill Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Matched Skills */}
            <div className="bg-white border border-[#DCEAD2] rounded-3xl p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#173D32] flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-[#4E8C2B]" />
                  Matched Skills
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-xs font-bold text-[#173D32]">
                  {matchedSkills.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {matchedSkills.length > 0 ? (
                  matchedSkills.map((s, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[#173D32] text-xs font-medium"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-[#173D32]/60">
                    No direct skill matches found yet.
                  </p>
                )}
              </div>
            </div>

            {/* Missing Required Skills */}
            <div className="bg-white border border-[#DCEAD2] rounded-3xl p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#173D32] flex items-center gap-1.5">
                  <AlertTriangle className="size-4 text-[#4E8C2B]" />
                  Missing Core Skills
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] text-xs font-bold text-[#173D32]">
                  {missingRequired.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {missingRequired.length > 0 ? (
                  missingRequired.map((s, idx) => (
                    <Tooltip key={idx} content="Already know this skill? Click to add it to your profile">
                      <button
                        type="button"
                        disabled={addingSkill === s}
                        onClick={() => setPendingSkillToAdd(s)}
                        aria-label={`Add ${s} to your profile`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAFAF5] hover:bg-[#EAF3E2] border border-[#DCEAD2] hover:border-[#A3D977] text-[#173D32] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <span>{s}</span>
                        {addingSkill === s ? (
                          <RefreshCw className="size-3 animate-spin text-[#4E8C2B]" />
                        ) : (
                          <Plus className="size-3 text-[#4E8C2B]" />
                        )}
                      </button>
                    </Tooltip>
                  ))
                ) : (
                  <p className="text-xs text-[#173D32]/60">
                    Great — no core required skill gaps detected!
                  </p>
                )}
              </div>
              {missingRequired.length > 0 && (
                <p className="text-[11px] text-[#173D32]/60">
                  Tip: Click <strong>+</strong> on any skill you already know to add it to your profile and re-score.
                </p>
              )}
            </div>

            {/* Missing Preferred / Bonus Skills */}
            <div className="bg-white border border-[#DCEAD2] rounded-3xl p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#173D32] flex items-center gap-1.5">
                  <Sparkles className="size-4 text-[#4E8C2B]" />
                  Bonus Differentiators
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] text-xs font-bold text-[#173D32]">
                  {missingPreferred.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {missingPreferred.length > 0 ? (
                  missingPreferred.map((s, idx) => (
                    <Tooltip key={idx} content="Already know this skill? Click to add it to your profile">
                      <button
                        type="button"
                        disabled={addingSkill === s}
                        onClick={() => setPendingSkillToAdd(s)}
                        aria-label={`Add ${s} to your profile`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAFAF5] hover:bg-[#EAF3E2] border border-[#DCEAD2] hover:border-[#A3D977] text-[#173D32] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <span>{s}</span>
                        {addingSkill === s ? (
                          <RefreshCw className="size-3 animate-spin text-[#4E8C2B]" />
                        ) : (
                          <Plus className="size-3 text-[#4E8C2B]" />
                        )}
                      </button>
                    </Tooltip>
                  ))
                ) : (
                  <p className="text-xs text-[#173D32]/60">
                    No extra preferred gaps identified.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Where You Fit vs Where You Fall Short */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-[#DCEAD2] rounded-3xl p-6 space-y-3 shadow-xs">
              <h3 className="font-heading text-sm font-bold text-[#173D32] flex items-center gap-2">
                <CheckCircle2 className="size-4 text-[#4E8C2B]" />
                Where You Fit Well
              </h3>
              <ul className="space-y-2.5 text-xs text-[#173D32]/80 leading-relaxed">
                {(analysis.strengths || []).map((item, idx) => {
                  const sepIdx = item.indexOf(" — ");
                  const hasLead = sepIdx > 0 && sepIdx < 60;
                  const lead = hasLead ? item.slice(0, sepIdx) : "";
                  const body = hasLead ? item.slice(sepIdx + 3) : item;
                  return (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="size-1.5 rounded-full bg-[#4E8C2B] mt-1.5 shrink-0" />
                      <span>
                        {hasLead && (
                          <strong className="text-[#173D32] font-semibold">{lead}: </strong>
                        )}
                        {body}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="bg-white border border-[#DCEAD2] rounded-3xl p-6 space-y-3 shadow-xs">
              <h3 className="font-heading text-sm font-bold text-[#173D32] flex items-center gap-2">
                <AlertTriangle className="size-4 text-[#173D32]" />
                Where You Can Improve
              </h3>
              <ul className="space-y-2.5 text-xs text-[#173D32]/80 leading-relaxed">
                {(analysis.gaps || []).map((item, idx) => {
                  const tagMatch = item.match(/^\[(Core|Bonus)\]\s*/i);
                  const priorityTag = tagMatch ? tagMatch[1] : null;
                  const cleanItem = tagMatch ? item.slice(tagMatch[0].length) : item;
                  const sepIdx = cleanItem.indexOf(" — ");
                  const hasLead = sepIdx > 0 && sepIdx < 60;
                  const lead = hasLead ? cleanItem.slice(0, sepIdx) : "";
                  const body = hasLead ? cleanItem.slice(sepIdx + 3) : cleanItem;
                  return (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="size-1.5 rounded-full bg-[#173D32]/60 mt-1.5 shrink-0" />
                      <span>
                        {priorityTag && (
                          <span
                            className={cn(
                              "inline-block mr-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide align-middle",
                              priorityTag.toLowerCase() === "core"
                                ? "bg-[#EAF3E2] text-[#173D32] border border-[#C8DDB8]"
                                : "bg-[#FAFAF5] text-[#173D32]/75 border border-[#DCEAD2]"
                            )}
                          >
                            {priorityTag}
                          </span>
                        )}
                        {hasLead && (
                          <strong className="text-[#173D32] font-semibold">{lead}: </strong>
                        )}
                        {body}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Interactive Gap-Closing Action Plan */}
          {analysis.actionPlan?.length > 0 && (() => {
            const doneCount = analysis.actionPlan.filter((_, i) => completedPlanSteps[i]).length;
            return (
              <div className="bg-white border border-[#DCEAD2] rounded-3xl p-6 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCEAD2] pb-3">
                  <div>
                    <h3 className="font-heading text-base font-bold text-[#173D32]">
                      Action Plan to Close the Gap
                    </h3>
                    <p className="text-[11px] text-[#173D32]/60">
                      Click any step to mark it complete for {analyzedOpp.org}.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[11px] font-bold text-[#173D32]">
                      {doneCount} / {analysis.actionPlan.length} completed
                    </span>
                    <Link
                      href={`/student/interview-prep?opportunityId=${encodeURIComponent(analyzedOpp.id)}`}
                      className="text-xs font-semibold text-[#4E8C2B] hover:text-[#173D32] hover:underline"
                    >
                      Practice Interview &rarr;
                    </Link>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analysis.actionPlan.map((step, idx) => {
                    const isDone = Boolean(completedPlanSteps[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => togglePlanStep(idx)}
                        className={cn(
                          "text-left p-4 rounded-2xl border space-y-2 transition-all cursor-pointer",
                          isDone
                            ? "bg-[#EAF3E2]/65 border-[#A3D977]"
                            : "bg-[#FAFAF5] border-[#DCEAD2] hover:border-[#A3D977]"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173D32]">
                            {isDone ? (
                              <CheckCircle2 className="size-4 text-[#4E8C2B]" />
                            ) : (
                              getActionIcon(step.type)
                            )}
                            <span className="capitalize">{step.type}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#173D32]/65 font-medium">
                            <Clock className="size-3" />
                            {step.timeframe}
                          </span>
                        </div>
                        <h4
                          className={cn(
                            "text-xs font-bold text-[#173D32]",
                            isDone && "line-through opacity-70"
                          )}
                        >
                          {step.title}
                        </h4>
                        <p className="text-xs text-[#173D32]/75 leading-relaxed">
                          {step.description}
                        </p>
                        {(step.targetSkill || step.deliverable) && (
                          <div className="pt-2 border-t border-[#DCEAD2]/70 space-y-1">
                            {step.targetSkill && (
                              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#DCEAD2] text-[10px] font-semibold text-[#173D32]">
                                Closes: {step.targetSkill}
                              </div>
                            )}
                            {step.deliverable && (
                              <p className="text-[11px] text-[#173D32]/70">
                                <strong className="text-[#173D32]">Outcome:</strong> {step.deliverable}
                              </p>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
            </>
          )}
        </div>
      )}

      {/* Change Role Modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-card border border-border rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-border flex items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  Select Target Role
                </h2>
                <p className="text-xs text-muted-foreground">
                  Pick any opportunity from Recommended, Saved, or Explore to analyze your skill gap.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close modal"
                className="size-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-slate-100 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Tabs & Search */}
            <div className="p-4 border-b border-border space-y-3 bg-slate-50/60">
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-200/60 border border-border text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab("recommended")}
                  className={cn(
                    "py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                    activeTab === "recommended"
                      ? "bg-white text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Sparkles className="size-3.5" />
                  <span>Recommended ({recommendedJobs.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("saved")}
                  className={cn(
                    "py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                    activeTab === "saved"
                      ? "bg-white text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Bookmark className="size-3.5" />
                  <span>Saved ({savedJobs.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("explore")}
                  className={cn(
                    "py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                    activeTab === "explore"
                      ? "bg-white text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Briefcase className="size-3.5" />
                  <span>Explore ({exploreJobs.length})</span>
                </button>
              </div>

              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by job title, company, or location..."
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-border bg-white text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
                />
              </div>
            </div>

            {/* Modal List */}
            <div className="p-4 space-y-2 overflow-y-auto flex-1">
              {jobsLoading ? (
                <div className="space-y-2.5 animate-pulse">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-16 rounded-2xl bg-slate-100 border border-border" />
                  ))}
                </div>
              ) : filteredJobs.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-slate-50 border border-border text-xs text-muted-foreground space-y-1.5">
                  <p className="font-semibold text-foreground">No matching roles found</p>
                  <p>Try another tab or clear your search filter.</p>
                </div>
              ) : (
                filteredJobs.map((job) => {
                  const isSelected = selectedJobId === job.id;
                  return (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => handleSelectRoleFromModal(job.id)}
                      className={cn(
                        "w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3",
                        isSelected
                          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                          : "border-border bg-background hover:border-teal-600/40 hover:bg-slate-50"
                      )}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground truncate">
                          {job.title}
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1 truncate">
                            <Building2 className="size-3 shrink-0" />
                            {job.org}
                          </span>
                          {job.location && (
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="size-3 shrink-0" />
                              {job.location}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {typeof job.matchScore === "number" && (
                          <Badge variant="outline" className="text-[10px] bg-teal-50 text-teal-800 border-teal-200">
                            {job.matchScore}%
                          </Badge>
                        )}
                        <ArrowRight className="size-4 text-muted-foreground" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
      {/* CHOOSE SKILL CATEGORY MODAL */}
      {pendingSkillToAdd && (
        <div
          className="fixed inset-0 z-50 bg-[#173D32]/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPendingSkillToAdd(null)}
        >
          <div
            className="w-full max-w-md bg-white border border-[#DCEAD2] rounded-3xl shadow-2xl p-6 space-y-4 text-[#173D32]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#DCEAD2] pb-3">
              <div>
                <h3 className="font-heading text-base font-bold text-[#173D32]">
                  Add &ldquo;{pendingSkillToAdd}&rdquo; to Profile
                </h3>
                <p className="text-xs text-[#173D32]/65 mt-0.5">
                  Choose which skills section this belongs to:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingSkillToAdd(null)}
                className="size-8 rounded-full flex items-center justify-center text-[#173D32]/60 hover:bg-[#FAFAF5] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {(() => {
              const looksNonTech =
                /communication|english|leadership|teamwork|management|writing|presentation|problem[- ]solving|collaboration|negotiation|public speaking|interpersonal|soft skill/i.test(
                  pendingSkillToAdd
                );
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleAddSkillToProfile(pendingSkillToAdd, "technical")}
                    className={cn(
                      "p-4 rounded-2xl border text-left space-y-1 transition-all cursor-pointer",
                      !looksNonTech
                        ? "bg-[#EAF3E2] border-[#A3D977] ring-1 ring-[#A3D977]/40"
                        : "bg-[#FAFAF5] border-[#DCEAD2] hover:bg-[#EAF3E2]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[#173D32]">Technical</span>
                      {!looksNonTech && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#173D32] text-[#A3D977]">
                          Suggested
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#173D32]/65">
                      Languages, frameworks, databases &amp; tools
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddSkillToProfile(pendingSkillToAdd, "non-technical")}
                    className={cn(
                      "p-4 rounded-2xl border text-left space-y-1 transition-all cursor-pointer",
                      looksNonTech
                        ? "bg-[#EAF3E2] border-[#A3D977] ring-1 ring-[#A3D977]/40"
                        : "bg-[#FAFAF5] border-[#DCEAD2] hover:bg-[#EAF3E2]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[#173D32]">Non-Technical</span>
                      {looksNonTech && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#173D32] text-[#A3D977]">
                          Suggested
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#173D32]/65">
                      Communication, leadership &amp; soft skills
                    </p>
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SkillGapAnalysisPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <div className="h-9 w-64 bg-slate-200/80 rounded-xl" />
          <div className="h-44 bg-slate-100 border border-border rounded-3xl" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-44 bg-slate-100 border border-border rounded-3xl" />
            <div className="h-44 bg-slate-100 border border-border rounded-3xl" />
            <div className="h-44 bg-slate-100 border border-border rounded-3xl" />
          </div>
        </div>
      }
    >
      <SkillGapContent />
    </React.Suspense>
  );
}
