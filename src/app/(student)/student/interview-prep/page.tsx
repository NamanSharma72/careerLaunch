"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  MessageSquare,
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Building2,
  MapPin,
  Briefcase,
  Bookmark,
  ExternalLink,
  X,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Target,
  Send,
  Award,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PillButton } from "@/components/ui/pill-button";
import { cn } from "@/lib/utils";

interface SelectableJob {
  id: string;
  title: string;
  org: string;
  location?: string;
  matchScore?: number;
  sourceTab: "recommended" | "saved" | "explore";
}

type QuestionCategory = "technical" | "project_deep_dive" | "behavioral";

interface InterviewQuestionItem {
  id: string;
  category: QuestionCategory;
  difficulty: "easy" | "medium" | "hard";
  question: string;
  whyAsked: string;
  talkingPoints: string[];
  sampleOutline: string;
}

interface InterviewPrepKit {
  opportunityId: string;
  title: string;
  employer: string;
  poweredBy: "groq" | "deterministic";
  focusTopics: string[];
  questions: InterviewQuestionItem[];
}

interface InterviewAnswerEvaluation {
  score: number;
  strengths: string[];
  improvements: string[];
  improvedAnswer: string;
  poweredBy: "groq" | "deterministic";
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-800 font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedAnswer({ text }: { text: string }) {
  const lines = text.split(/\r?\n/).map((l) => l.trimEnd());
  return (
    <div className="space-y-1.5 text-xs text-foreground/90 leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        const bulletMatch = line.match(/^[*•-]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-3">
              <span className="size-1.5 rounded-full bg-teal-600 shrink-0 mt-1.5" />
              <span>{renderInlineMarkdown(bulletMatch[1])}</span>
            </div>
          );
        }

        const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pt-0.5">
              <span className="font-bold text-teal-800 shrink-0">{numMatch[1]}</span>
              <span>{renderInlineMarkdown(numMatch[2])}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

function InterviewPrepContent() {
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
  const [loadingPrep, setLoadingPrep] = React.useState(false);
  const [prepError, setPrepError] = React.useState<string | null>(null);
  const [prepKit, setPrepKit] = React.useState<InterviewPrepKit | null>(null);

  const [categoryFilter, setCategoryFilter] = React.useState<"all" | QuestionCategory>("all");
  const [revealedHints, setRevealedHints] = React.useState<Record<string, boolean>>({});
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [evaluatingId, setEvaluatingId] = React.useState<string | null>(null);
  const [evaluations, setEvaluations] = React.useState<Record<string, InterviewAnswerEvaluation>>({});
  const [evalErrors, setEvalErrors] = React.useState<Record<string, string>>({});
  const autoSelectedRef = React.useRef(false);

  const loadPrepKit = React.useCallback(
    async (opportunityId: string) => {
      if (!opportunityId) return;
      setSelectedJobId(opportunityId);
      setLoadingPrep(true);
      setPrepError(null);
      setRevealedHints({});
      setEvaluations({});
      setEvalErrors({});

      try {
        const res = await fetch(
          `/api/student/interview-prep?opportunityId=${encodeURIComponent(opportunityId)}`,
          { cache: "no-store" }
        );
        if (res.status === 401) {
          router.push(`/login?redirect=${encodeURIComponent(`/student/interview-prep?opportunityId=${opportunityId}`)}`);
          return;
        }
        const data = await res.json();
        if (!res.ok || !data.success) {
          setPrepError(data?.error || "Failed to generate interview prep kit.");
          setPrepKit(null);
          return;
        }
        setPrepKit(data.prepKit);
      } catch {
        setPrepError("Network error while loading interview prep. Please try again.");
      } finally {
        setLoadingPrep(false);
      }
    },
    [router]
  );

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
            sourceTab: "explore" as const,
          }));
          setExploreJobs(items);
          if (items[0]?.id) firstExpId = items[0].id;
        }

        if (!preselectedId && !autoSelectedRef.current) {
          const defaultId = firstRecId || firstSavedId || firstExpId;
          if (defaultId) {
            autoSelectedRef.current = true;
            loadPrepKit(defaultId);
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
  }, [preselectedId, loadPrepKit]);

  React.useEffect(() => {
    if (preselectedId) {
      autoSelectedRef.current = true;
      loadPrepKit(preselectedId);
    }
  }, [preselectedId, loadPrepKit]);

  const handleSelectRole = (jobId: string) => {
    setPickerOpen(false);
    router.replace(`/student/interview-prep?opportunityId=${encodeURIComponent(jobId)}`);
    loadPrepKit(jobId);
  };

  const handleEvaluateAnswer = async (q: InterviewQuestionItem) => {
    const userAnswer = (answers[q.id] || "").trim();
    if (userAnswer.length < 10) {
      setEvalErrors((prev) => ({
        ...prev,
        [q.id]: "Please write at least a couple of sentences (10+ characters) before evaluating.",
      }));
      return;
    }

    setEvaluatingId(q.id);
    setEvalErrors((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });

    try {
      const res = await fetch("/api/student/interview-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId: selectedJobId,
          question: q.question,
          category: q.category,
          userAnswer,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setEvalErrors((prev) => ({
          ...prev,
          [q.id]: data?.error || "Could not evaluate your answer.",
        }));
        return;
      }
      setEvaluations((prev) => ({ ...prev, [q.id]: data.evaluation }));
    } catch {
      setEvalErrors((prev) => ({
        ...prev,
        [q.id]: "Network error while evaluating your answer. Please try again.",
      }));
    } finally {
      setEvaluatingId(null);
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

  const filteredQuestions = React.useMemo(() => {
    if (!prepKit) return [];
    if (categoryFilter === "all") return prepKit.questions;
    return prepKit.questions.filter((q) => q.category === categoryFilter);
  }, [prepKit, categoryFilter]);

  const categoryLabel = (cat: QuestionCategory) => {
    if (cat === "technical") return "Technical";
    if (cat === "project_deep_dive") return "Project Deep-Dive";
    return "Behavioral";
  };

  const difficultyBadgeClass = (diff: InterviewQuestionItem["difficulty"]) => {
    if (diff === "hard") return "bg-danger/10 text-danger border-danger/25";
    if (diff === "easy") return "bg-[#EAF3E2] text-[#173D32] border-[#C8DDB8]";
    return "bg-[#FAFAF5] text-[#173D32] border-[#DCEAD2]";
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#173D32]">
            Role-Specific Interview Prep
          </h1>
          <p className="text-xs sm:text-sm text-[#173D32]/75 max-w-2xl">
            Practice likely technical, project deep-dive, and behavioral questions tailored to a specific job and get instant AI feedback on your answers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PillButton
            variant="primary"
            size="sm"
            onClick={() => setPickerOpen(true)}
            icon={<ArrowLeftRight className="size-3.5" />}
          >
            {prepKit ? "Change Role" : "Select Target Role"}
          </PillButton>
          {selectedJobId && (
            <Link href={`/student/skill-gap?opportunityId=${encodeURIComponent(selectedJobId)}`}>
              <PillButton variant="secondary" size="sm">
                <Target className="size-3.5 mr-1.5 text-[#4E8C2B]" />
                Skill Gap Analysis
              </PillButton>
            </Link>
          )}
        </div>
      </div>

      {/* Main Content */}
      {loadingPrep || (jobsLoading && !prepKit && !prepError) ? (
        <div className="bg-white border border-[#DCEAD2] rounded-3xl p-8 space-y-6 shadow-xs">
          <div className="flex items-center gap-3 text-sm font-medium text-[#173D32]/75">
            <RefreshCw className="size-5 animate-spin text-[#4E8C2B]" />
            <span>Generating role-specific interview questions from your profile &amp; job description...</span>
          </div>
          <div className="animate-pulse space-y-4">
            <div className="h-28 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2]" />
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-44 rounded-3xl bg-[#FAFAF5] border border-[#DCEAD2]" />
            ))}
          </div>
        </div>
      ) : prepError ? (
        <div className="bg-white border border-[#DCEAD2] rounded-3xl p-10 text-center space-y-4 shadow-xs">
          <AlertCircle className="size-10 text-danger mx-auto" />
          <h3 className="font-heading font-bold text-lg text-[#173D32]">
            Interview Prep Unavailable
          </h3>
          <p className="text-xs text-[#173D32]/75 max-w-md mx-auto">{prepError}</p>
          <div className="flex justify-center gap-3">
            {selectedJobId && (
              <PillButton variant="primary" size="sm" onClick={() => loadPrepKit(selectedJobId)}>
                Retry
              </PillButton>
            )}
            <PillButton variant="secondary" size="sm" onClick={() => setPickerOpen(true)}>
              Choose Another Role
            </PillButton>
          </div>
        </div>
      ) : !prepKit ? (
        <div className="bg-white border border-[#DCEAD2] rounded-3xl p-12 text-center space-y-4 shadow-xs">
          <div className="size-14 rounded-2xl bg-[#EAF3E2] border border-[#C8DDB8] flex items-center justify-center mx-auto">
            <MessageSquare className="size-7 text-[#4E8C2B]" />
          </div>
          <h3 className="font-heading font-bold text-lg text-[#173D32]">
            Select a Role to Start Practicing
          </h3>
          <p className="text-xs sm:text-sm text-[#173D32]/75 max-w-md mx-auto">
            Choose any opportunity from your Recommended, Saved, or Explore lists to generate tailored interview questions.
          </p>
          <div>
            <PillButton variant="primary" size="sm" onClick={() => setPickerOpen(true)}>
              Select Target Role
            </PillButton>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Role Summary & Focus Topics */}
          <div className="bg-white border border-[#DCEAD2] rounded-3xl p-6 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] text-[11px] font-semibold text-[#173D32]">
                    {prepKit.employer}
                  </span>
                  {prepKit.poweredBy === "groq" && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#EAF3E2] text-[#173D32] border border-[#C8DDB8] text-[10px] font-semibold">
                      <Sparkles className="size-3 mr-1 text-[#4E8C2B]" />
                      Groq AI Tailored
                    </span>
                  )}
                  <Link
                    href={`/opportunities/${prepKit.opportunityId}`}
                    className="text-[11px] font-semibold text-[#4E8C2B] hover:text-[#173D32] hover:underline inline-flex items-center gap-1"
                  >
                    View Job Details
                    <ExternalLink className="size-3" />
                  </Link>
                </div>
                <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#173D32]">
                  {prepKit.title}
                </h2>
              </div>

              <div className="text-xs text-[#173D32]/70 font-semibold px-3 py-1 rounded-full bg-[#FAFAF5] border border-[#DCEAD2]">
                {prepKit.questions.length} tailored questions
              </div>
            </div>

            {prepKit.focusTopics.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-[#DCEAD2]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#173D32]/70">
                  Key Topics to Revise
                </span>
                <div className="flex flex-wrap gap-2">
                  {prepKit.focusTopics.map((topic, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-xs font-medium text-[#173D32]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: `All (${prepKit.questions.length})` },
                {
                  id: "technical",
                  label: `Technical (${prepKit.questions.filter((q) => q.category === "technical").length})`,
                },
                {
                  id: "project_deep_dive",
                  label: `Project Deep-Dive (${prepKit.questions.filter((q) => q.category === "project_deep_dive").length})`,
                },
                {
                  id: "behavioral",
                  label: `Behavioral (${prepKit.questions.filter((q) => q.category === "behavioral").length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={cn(
                  "px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer",
                  categoryFilter === tab.id
                    ? "bg-[#173D32] text-white shadow-xs"
                    : "bg-white border border-[#DCEAD2] text-[#173D32]/75 hover:text-[#173D32] hover:bg-[#EAF3E2]/60"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Question Cards */}
          <div className="space-y-5">
            {filteredQuestions.map((q, idx) => {
              const hintsOpen = Boolean(revealedHints[q.id]);
              const evalResult = evaluations[q.id];
              const evalError = evalErrors[q.id];
              const isEvaluating = evaluatingId === q.id;

              return (
                <div
                  key={q.id}
                  className="bg-white border border-[#DCEAD2] rounded-3xl p-6 space-y-4 shadow-xs"
                >
                  {/* Question Header */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#173D32]/65">
                          Q{idx + 1}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] text-[10px] font-semibold text-[#173D32]">
                          {categoryLabel(q.category)}
                        </span>
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full border text-[10px] font-semibold capitalize",
                            difficultyBadgeClass(q.difficulty)
                          )}
                        >
                          {q.difficulty}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setRevealedHints((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4E8C2B] hover:text-[#173D32] hover:underline cursor-pointer"
                      >
                        <Lightbulb className="size-3.5" />
                        <span>{hintsOpen ? "Hide Hints & Outline" : "Show Hints & Outline"}</span>
                        {hintsOpen ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                      </button>
                    </div>

                    <h3 className="font-heading text-base sm:text-lg font-bold text-[#173D32] leading-snug">
                      {q.question}
                    </h3>
                    <p className="text-xs text-[#173D32]/75">
                      <strong className="text-[#173D32]">What they&apos;re testing:</strong> {q.whyAsked}
                    </p>
                  </div>

                  {/* Collapsible Hints & Sample Outline */}
                  {hintsOpen && (
                    <div className="p-4 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] space-y-3 text-xs">
                      {q.talkingPoints.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="font-bold text-[#173D32] uppercase tracking-wider text-[10px]">
                            Talking Points
                          </span>
                          <ul className="space-y-1 text-[#173D32]/75">
                            {q.talkingPoints.map((tp, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <CheckCircle2 className="size-3.5 text-[#4E8C2B] shrink-0 mt-0.5" />
                                <span>{tp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div className="space-y-1 pt-2 border-t border-[#DCEAD2]">
                        <span className="font-bold text-[#173D32] uppercase tracking-wider text-[10px]">
                          Strong Answer Outline
                        </span>
                        <p className="text-[#173D32]/75 leading-relaxed">{q.sampleOutline}</p>
                      </div>
                    </div>
                  )}

                  {/* Practice Answer Input */}
                  <div className="space-y-2.5 pt-2 border-t border-[#DCEAD2]">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[#173D32]/70 block">
                      Practice Your Answer
                    </label>
                    <textarea
                      value={answers[q.id] || ""}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder="Draft your answer here as you would say it in the interview..."
                      rows={3}
                      className="w-full p-3.5 rounded-2xl border border-[#DCEAD2] bg-[#FAFAF5] text-xs sm:text-sm text-[#173D32] placeholder:text-[#173D32]/45 focus:outline-none focus:ring-2 focus:ring-[#A3D977] focus:border-[#4E8C2B] resize-y"
                    />
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] text-[#173D32]/65">
                        {(answers[q.id] || "").trim().split(/\s+/).filter(Boolean).length} words
                      </span>
                      <PillButton
                        variant="primary"
                        size="sm"
                        disabled={isEvaluating}
                        onClick={() => handleEvaluateAnswer(q)}
                        icon={
                          isEvaluating ? (
                            <RefreshCw className="size-3.5 animate-spin" />
                          ) : (
                            <Send className="size-3.5" />
                          )
                        }
                      >
                        {isEvaluating ? "Evaluating..." : "Get AI Feedback"}
                      </PillButton>
                    </div>

                    {evalError && (
                      <div className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger">
                        {evalError}
                      </div>
                    )}

                    {/* AI Feedback Result */}
                    {evalResult && (
                      <div className="p-5 rounded-2xl bg-[#EAF3E2]/70 border border-[#C8DDB8] space-y-4 mt-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#173D32]">
                            <Award className="size-4 text-[#4E8C2B]" />
                            <span>AI Answer Feedback</span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#173D32] text-white text-xs font-bold">
                            Score: {evalResult.score} / 10
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="space-y-1.5">
                            <span className="font-bold text-[#173D32] uppercase tracking-wider text-[10px]">
                              What Worked Well
                            </span>
                            <ul className="space-y-1 text-[#173D32]/85">
                              {evalResult.strengths.map((s, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <CheckCircle2 className="size-3.5 text-[#4E8C2B] shrink-0 mt-0.5" />
                                  <span>{s}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="space-y-1.5">
                            <span className="font-bold text-[#173D32] uppercase tracking-wider text-[10px]">
                              How to Improve
                            </span>
                            <ul className="space-y-1 text-[#173D32]/85">
                              {evalResult.improvements.map((imp, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <AlertTriangle className="size-3.5 text-[#173D32] shrink-0 mt-0.5" />
                                  <span>{imp}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#C8DDB8] space-y-1.5">
                          <span className="font-bold text-[#173D32] uppercase tracking-wider text-[10px] block">
                            Polished Answer Example
                          </span>
                          <FormattedAnswer text={evalResult.improvedAnswer} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Change Role Modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-[#DCEAD2] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-[#DCEAD2] flex items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-lg font-bold text-[#173D32]">
                  Select Target Role for Interview Prep
                </h2>
                <p className="text-xs text-[#173D32]/70">
                  Choose any opportunity from Recommended, Saved, or Explore.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close modal"
                className="size-8 rounded-full flex items-center justify-center text-[#173D32]/65 hover:text-[#173D32] hover:bg-[#EAF3E2] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-4 border-b border-[#DCEAD2] space-y-3 bg-[#FAFAF5]">
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#EAF3E2]/70 border border-[#DCEAD2] text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab("recommended")}
                  className={cn(
                    "py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                    activeTab === "recommended"
                      ? "bg-[#173D32] text-white shadow-xs"
                      : "text-[#173D32]/75 hover:text-[#173D32]"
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
                      ? "bg-[#173D32] text-white shadow-xs"
                      : "text-[#173D32]/75 hover:text-[#173D32]"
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
                      ? "bg-[#173D32] text-white shadow-xs"
                      : "text-[#173D32]/75 hover:text-[#173D32]"
                  )}
                >
                  <Briefcase className="size-3.5" />
                  <span>Explore ({exploreJobs.length})</span>
                </button>
              </div>

              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[#173D32]/50" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by job title, company, or location..."
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#DCEAD2] bg-white text-xs text-[#173D32] placeholder:text-[#173D32]/45 focus:outline-none focus:ring-2 focus:ring-[#A3D977]"
                />
              </div>
            </div>

            <div className="p-4 space-y-2 overflow-y-auto flex-1">
              {jobsLoading ? (
                <div className="space-y-2.5 animate-pulse">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-16 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2]" />
                  ))}
                </div>
              ) : filteredJobs.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] text-xs text-[#173D32]/70">
                  No matching roles found. Try another tab or search term.
                </div>
              ) : (
                filteredJobs.map((job) => (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => handleSelectRole(job.id)}
                    className={cn(
                      "w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3",
                      selectedJobId === job.id
                        ? "border-[#4E8C2B] bg-[#EAF3E2]/70 ring-1 ring-[#A3D977]"
                        : "border-[#DCEAD2] bg-white hover:border-[#A3D977] hover:bg-[#FAFAF5]"
                    )}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-[#173D32] truncate">
                        {job.title}
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-[#173D32]/70">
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
                    <ArrowRight className="size-4 text-[#4E8C2B] shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function InterviewPrepPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <div className="h-9 w-64 bg-[#EAF3E2] rounded-xl" />
          <div className="h-32 bg-[#FAFAF5] border border-[#DCEAD2] rounded-3xl" />
          <div className="h-44 bg-[#FAFAF5] border border-[#DCEAD2] rounded-3xl" />
        </div>
      }
    >
      <InterviewPrepContent />
    </React.Suspense>
  );
}
