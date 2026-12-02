"use client";

import * as React from "react";
import Link from "next/link";
import {
  Compass,
  Sparkles,
  Send,
  BookMarked,
  Award,
  Building2,
  MapPin,
  Clock,
  ArrowRight,
  ExternalLink,
  MessageSquare,
  Target,
  FileText,
  CheckCircle2,
  AlertCircle,
  UserCheck,
} from "lucide-react";
import { PillButton } from "@/components/ui/pill-button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface DashboardMetrics {
  activeApplicationsCount: number;
  totalApplicationsCount: number;
  interviewingCount: number;
  offerCount: number;
  totalSkillsCount: number;
  topSkillNames: string[];
  recommendedCount: number;
  savedCount: number;
}

interface ReadinessItem {
  id: string;
  label: string;
  done: boolean;
  href: string;
}

interface ProfileSummary {
  firstName: string;
  subtitle: string;
  resumeFileName: string | null;
  readinessItems: ReadinessItem[];
  readinessPercent: number;
}

interface TopRecommendation {
  opportunityId: string;
  title: string;
  employer: string;
  location: string;
  workplaceType?: string | null;
  overallScore: number;
  deadline?: string | null;
  applicationUrl?: string;
}

interface SavedPreviewItem {
  id: string;
  opportunityId: string;
  title: string;
  org: string;
  deadline?: string | null;
}

export default function StudentDashboardPage() {
  const [metrics, setMetrics] = React.useState<DashboardMetrics>({
    activeApplicationsCount: 0,
    totalApplicationsCount: 0,
    interviewingCount: 0,
    offerCount: 0,
    totalSkillsCount: 0,
    topSkillNames: [],
    recommendedCount: 0,
    savedCount: 0,
  });
  const [profileSummary, setProfileSummary] = React.useState<ProfileSummary>({
    firstName: "",
    subtitle: "",
    resumeFileName: null,
    readinessItems: [],
    readinessPercent: 0,
  });
  const [topMatches, setTopMatches] = React.useState<TopRecommendation[]>([]);
  const [recentApplications, setRecentApplications] = React.useState<any[]>([]);
  const [savedPreview, setSavedPreview] = React.useState<SavedPreviewItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    async function loadDashboardData() {
      try {
        const [appsRes, profileRes, recRes, savedRes] = await Promise.allSettled([
          fetch("/api/student/applications", { cache: "no-store" }).then((r) => r.json()),
          fetch("/api/profile/student", { cache: "no-store" }).then((r) => r.json()),
          fetch("/api/student/recommended?limit=10", { cache: "no-store" }).then((r) => r.json()),
          fetch("/api/student/saved", { cache: "no-store" }).then((r) => r.json()),
        ]);

        if (!mounted) return;

        const apps =
          appsRes.status === "fulfilled" && appsRes.value.success
            ? appsRes.value.applications || []
            : [];

        const profile =
          profileRes.status === "fulfilled" && profileRes.value.success
            ? profileRes.value.profile || null
            : null;

        const profileSkills: any[] = profile?.skills || [];
        const topSkillNames = profileSkills
          .map((s: any) => (typeof s === "string" ? s : s?.name))
          .filter((n: unknown): n is string => typeof n === "string" && n.trim().length > 0)
          .slice(0, 3);

        const recItems =
          recRes.status === "fulfilled" && recRes.value.success
            ? recRes.value.items || recRes.value.matches || []
            : [];
        const recTotal =
          recRes.status === "fulfilled" && recRes.value.success
            ? recRes.value.totalCount ?? recItems.length
            : 0;

        const saved =
          savedRes.status === "fulfilled" && savedRes.value.success
            ? savedRes.value.saved || []
            : [];

        const activeApps = apps.filter((a: any) => {
          const s = (a.status || "").toUpperCase();
          return s !== "WITHDRAWN" && s !== "REJECTED";
        });
        const interviewingCount = apps.filter((a: any) =>
          /INTERVIEW|SHORTLIST/i.test(a.status || "")
        ).length;
        const offerCount = apps.filter((a: any) =>
          /OFFER|SELECTED|ACCEPTED/i.test(a.status || "")
        ).length;

        const fullName = typeof profile?.name === "string" ? profile.name.trim() : "";
        const firstName = fullName ? fullName.split(/\s+/)[0] : "";
        const subtitleParts = [
          profile?.degree,
          profile?.branch,
          profile?.graduationYear ? `Class of ${profile.graduationYear}` : "",
        ].filter(Boolean);

        const hasSkills = profileSkills.length > 0;
        const hasResume = Boolean(profile?.resume?.fileName);
        const hasProjects = Array.isArray(profile?.projects) && profile.projects.length > 0;
        const hasTargetRoles =
          (Array.isArray(profile?.targetRoles) && profile.targetRoles.length > 0) ||
          (Array.isArray(profile?.careerInterests) && profile.careerInterests.length > 0);

        const readinessItems: ReadinessItem[] = [
          { id: "skills", label: "Skills Added", done: hasSkills, href: "/student/profile" },
          { id: "resume", label: "Resume Uploaded", done: hasResume, href: "/student/profile" },
          { id: "projects", label: "Projects Added", done: hasProjects, href: "/student/profile" },
          { id: "roles", label: "Target Roles Set", done: hasTargetRoles, href: "/student/profile" },
        ];
        const doneCount = readinessItems.filter((item) => item.done).length;
        const readinessPercent = Math.round((doneCount / readinessItems.length) * 100);

        setProfileSummary({
          firstName,
          subtitle: subtitleParts.join(" · "),
          resumeFileName: profile?.resume?.fileName || null,
          readinessItems,
          readinessPercent,
        });

        setMetrics({
          activeApplicationsCount: activeApps.length,
          totalApplicationsCount: apps.length,
          interviewingCount,
          offerCount,
          totalSkillsCount: profileSkills.length,
          topSkillNames,
          recommendedCount: recTotal,
          savedCount: saved.length,
        });

        setTopMatches(recItems.slice(0, 3));
        setRecentApplications(apps.slice(0, 3));
        setSavedPreview(
          saved.slice(0, 3).map((item: any) => ({
            id: String(item.id || item.opportunityId || Math.random()),
            opportunityId: String(item.opportunityId || item.opportunity?.id || item.id),
            title: item.opportunity?.title || item.title || "Saved Opportunity",
            org: item.opportunity?.org || item.opportunity?.employer || item.org || "Company",
            deadline: item.opportunity?.deadline || item.deadline || null,
          }))
        );
      } catch (err) {
        console.error("Failed loading student dashboard data:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadDashboardData();
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-12 w-80 bg-slate-200/80 rounded-xl" />
        <div className="h-28 bg-slate-100 border border-border rounded-3xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-slate-100 border border-border rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 bg-slate-100 border border-border rounded-3xl" />
          <div className="h-72 bg-slate-100 border border-border rounded-3xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-10">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-800 text-xs font-semibold">
              <Sparkles className="size-3.5 text-teal-700" />
              <span>Student Workspace</span>
            </div>
            {profileSummary.subtitle && (
              <span className="text-xs font-medium text-muted-foreground">
                {profileSummary.subtitle}
              </span>
            )}
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {profileSummary.firstName
              ? `Welcome back, ${profileSummary.firstName}`
              : "Student Career Dashboard"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Your career readiness, top role matches, and application pipeline at a glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/student/skill-gap">
            <PillButton variant="secondary" size="sm" className="text-xs flex items-center gap-1.5">
              <Target className="size-3.5 text-teal-700" />
              <span>Skill Gap &amp; ATS</span>
            </PillButton>
          </Link>
          <Link href="/opportunities">
            <PillButton variant="primary" size="sm" className="text-xs flex items-center gap-1.5 shadow-sm">
              <Compass className="size-3.5" />
              <span>Explore Opportunities</span>
            </PillButton>
          </Link>
        </div>
      </div>

      {/* Profile & Resume Readiness Card */}
      <div className="p-5 sm:p-6 rounded-3xl bg-card border border-border shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
              <UserCheck className="size-5 text-teal-700" />
            </div>
            <div>
              <h2 className="font-heading text-sm sm:text-base font-bold text-foreground">
                Profile &amp; Resume Readiness
              </h2>
              <p className="text-xs text-muted-foreground">
                {profileSummary.resumeFileName
                  ? `Active resume: ${profileSummary.resumeFileName}`
                  : "Upload your resume & complete your profile for sharper AI matches and ATS checks."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-heading text-lg font-extrabold text-teal-800">
              {profileSummary.readinessPercent}%
            </span>
            <Link
              href="/student/profile"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Update Profile &rarr;
            </Link>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-500"
            style={{ width: `${profileSummary.readinessPercent}%` }}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {profileSummary.readinessItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors",
                item.done
                  ? "bg-teal-50 border-teal-200 text-teal-900"
                  : "bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100"
              )}
            >
              {item.done ? (
                <CheckCircle2 className="size-3.5 text-teal-700" />
              ) : (
                <AlertCircle className="size-3.5 text-amber-600" />
              )}
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Real Metric Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Profile Skills Card */}
        <div className="p-5 rounded-2xl bg-card border border-border hover:border-sky-500/40 transition-all shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Profile Skills
            </span>
            <div className="size-8 rounded-lg bg-sky-500/15 text-sky-700 flex items-center justify-center">
              <Award className="size-4" />
            </div>
          </div>
          <div className="mt-4 space-y-1">
            <div className="font-heading text-2xl font-bold text-foreground">
              {metrics.totalSkillsCount}
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              {metrics.topSkillNames.length > 0
                ? metrics.topSkillNames.join(", ")
                : "Add skills in your profile"}
            </p>
            <div className="text-xs pt-0.5">
              <Link href="/student/profile" className="text-primary font-semibold hover:underline">
                Manage skills &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Recommended Matches Card */}
        <div className="p-5 rounded-2xl bg-card border border-border hover:border-teal-500/40 transition-all shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Eligible Matches
            </span>
            <div className="size-8 rounded-lg bg-teal-500/15 text-teal-700 flex items-center justify-center">
              <Sparkles className="size-4" />
            </div>
          </div>
          <div className="mt-4 space-y-1">
            <div className="font-heading text-2xl font-bold text-foreground">
              {metrics.recommendedCount}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Ranked by skills &amp; cohort fit
            </p>
            <div className="text-xs pt-0.5">
              <Link href="/student/recommended" className="text-teal-700 font-semibold hover:underline">
                View recommendations &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Applications Card */}
        <div className="p-5 rounded-2xl bg-card border border-border hover:border-purple-500/40 transition-all shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Tracked Applications
            </span>
            <div className="size-8 rounded-lg bg-purple-500/15 text-purple-700 flex items-center justify-center">
              <Send className="size-4" />
            </div>
          </div>
          <div className="mt-4 space-y-1">
            <div className="font-heading text-2xl font-bold text-foreground">
              {metrics.activeApplicationsCount}
              <span className="text-xs font-normal text-muted-foreground ml-1.5">
                active ({metrics.totalApplicationsCount} total)
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {metrics.interviewingCount} interviewing · {metrics.offerCount} offers
            </p>
            <div className="text-xs pt-0.5">
              <Link href="/student/applications" className="text-purple-700 font-semibold hover:underline">
                Open tracker &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Saved Opportunities Card */}
        <div className="p-5 rounded-2xl bg-card border border-border hover:border-amber-500/40 transition-all shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Saved Opportunities
            </span>
            <div className="size-8 rounded-lg bg-amber-500/15 text-amber-700 flex items-center justify-center">
              <BookMarked className="size-4" />
            </div>
          </div>
          <div className="mt-4 space-y-1">
            <div className="font-heading text-2xl font-bold text-foreground">
              {metrics.savedCount}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Bookmarked roles to review
            </p>
            <div className="text-xs pt-0.5">
              <Link href="/student/saved" className="text-amber-700 font-semibold hover:underline">
                View saved &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Core Tools Quick Launchpad */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: "Skill Gap Analysis",
            desc: "See missing skills & get a prep plan.",
            href: "/student/skill-gap",
            icon: Target,
            color: "text-teal-700 bg-teal-50 border-teal-200",
          },
          {
            title: "ATS Resume Check",
            desc: "Score resume keywords & rewrite bullets.",
            href: "/student/skill-gap",
            icon: FileText,
            color: "text-sky-700 bg-sky-50 border-sky-200",
          },
          {
            title: "Mock Interview Prep",
            desc: "Practice role-specific questions with AI.",
            href: "/student/interview-prep",
            icon: MessageSquare,
            color: "text-indigo-700 bg-indigo-50 border-indigo-200",
          },
          {
            title: "Explore Opportunities",
            desc: "Filter live tech internships & jobs.",
            href: "/opportunities",
            icon: Compass,
            color: "text-amber-700 bg-amber-50 border-amber-200",
          },
        ].map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.title}
              href={tool.href}
              className="group p-4 rounded-2xl bg-card border border-border hover:border-teal-500/50 transition-all shadow-xs flex items-start gap-3"
            >
              <div className={cn("size-9 rounded-xl border flex items-center justify-center shrink-0", tool.color)}>
                <Icon className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground group-hover:text-primary transition-colors flex items-center gap-1">
                  <span>{tool.title}</span>
                  <ArrowRight className="size-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                  {tool.desc}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Main Grid: Top Recommended Matches (2 cols) & Pipeline + Saved (1 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Recommended Opportunities */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <h3 className="font-heading text-sm font-bold text-foreground uppercase tracking-wider">
              Top Recommended for You
            </h3>
            <Link href="/student/recommended" className="text-xs font-semibold text-primary hover:underline flex items-center gap-1">
              View all ({metrics.recommendedCount})
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {topMatches.length === 0 ? (
            <div className="p-8 rounded-3xl bg-card border border-border text-center space-y-3 shadow-xs">
              <Sparkles className="size-8 text-muted-foreground/60 mx-auto" />
              <h4 className="font-heading font-bold text-foreground text-sm">
                No recommendations matched yet
              </h4>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Add skills to your profile or browse Explore Opportunities to discover roles tailored to your degree and cohort.
              </p>
              <div className="pt-1 flex justify-center gap-2.5">
                <Link href="/student/profile">
                  <PillButton variant="secondary" size="sm">Update Profile</PillButton>
                </Link>
                <Link href="/opportunities">
                  <PillButton variant="primary" size="sm">Explore Opportunities</PillButton>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {topMatches.map((item) => {
                const score = Math.round(item.overallScore || 0);
                return (
                  <div
                    key={item.opportunityId}
                    className="p-5 rounded-2xl bg-card border border-border hover:border-teal-600/40 transition-all shadow-xs flex flex-col gap-3.5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                            <Building2 className="size-3.5 text-primary" />
                            {item.employer}
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3" />
                            {item.location}
                          </span>
                          {item.deadline && (
                            <>
                              <span>•</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="size-3" />
                                Due {new Date(item.deadline).toLocaleDateString()}
                              </span>
                            </>
                          )}
                        </div>
                        <Link
                          href={`/opportunities/${item.opportunityId}`}
                          className="block font-heading text-base font-bold text-foreground hover:text-primary transition-colors truncate"
                        >
                          {item.title}
                        </Link>
                      </div>

                      <Badge
                        className={cn(
                          "shrink-0 text-[11px] font-bold px-2.5 py-1",
                          score >= 75
                            ? "bg-teal-100 text-teal-900 border border-teal-300"
                            : score >= 55
                            ? "bg-sky-100 text-sky-900 border border-sky-300"
                            : "bg-amber-100 text-amber-900 border border-amber-300"
                        )}
                      >
                        {score}% Match
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                      <Link
                        href={`/student/skill-gap?opportunityId=${encodeURIComponent(item.opportunityId)}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 hover:bg-teal-100 text-xs font-semibold transition-colors"
                      >
                        <Target className="size-3.5" />
                        Skill Gap &amp; ATS
                      </Link>
                      <Link
                        href={`/student/interview-prep?opportunityId=${encodeURIComponent(item.opportunityId)}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 hover:bg-sky-100 text-xs font-semibold transition-colors"
                      >
                        <MessageSquare className="size-3.5" />
                        Interview Prep
                      </Link>
                      <Link
                        href={`/opportunities/${item.opportunityId}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-background hover:bg-slate-50 text-xs font-semibold text-foreground transition-colors ml-auto"
                      >
                        Details
                        <ExternalLink className="size-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Pipeline + Recent Applications + Saved Preview */}
        <div className="space-y-6">
          {/* Recent Applications */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <h3 className="font-heading text-sm font-bold text-foreground uppercase tracking-wider">
                Application Pipeline
              </h3>
              <Link href="/student/applications" className="text-xs font-semibold text-primary hover:underline">
                View all
              </Link>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "Saved", count: metrics.savedCount },
                { label: "Active", count: metrics.activeApplicationsCount },
                { label: "Interview", count: metrics.interviewingCount },
                { label: "Offers", count: metrics.offerCount },
              ].map((stage) => (
                <div
                  key={stage.label}
                  className="p-2.5 rounded-xl bg-card border border-border text-center"
                >
                  <div className="font-heading text-base font-extrabold text-foreground">
                    {stage.count}
                  </div>
                  <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {stage.label}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              {recentApplications.map((app) => (
                <Link
                  key={app.id}
                  href="/student/applications"
                  className="block p-3.5 rounded-2xl bg-card border border-border hover:border-primary/40 transition-all shadow-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold uppercase text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                      {app.status || "Submitted"}
                    </span>
                    <span className="text-muted-foreground">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-foreground line-clamp-1">
                    {app.opportunity?.title || "Tracked Opportunity"}
                  </h4>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Building2 className="size-3 text-primary shrink-0" />
                    <span className="truncate">
                      {app.opportunity?.employer || app.opportunity?.org || "Authoritative Source"}
                    </span>
                  </div>
                </Link>
              ))}

              {recentApplications.length === 0 && (
                <div className="p-5 rounded-2xl bg-card border border-dashed border-border text-center space-y-1.5 shadow-xs">
                  <Send className="size-5 text-muted-foreground/60 mx-auto" />
                  <p className="text-xs text-muted-foreground">
                    No applications tracked yet.
                  </p>
                  <Link href="/student/recommended" className="text-xs text-primary hover:underline block font-semibold">
                    Browse recommended jobs &rarr;
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Saved Opportunities Preview */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <h3 className="font-heading text-sm font-bold text-foreground uppercase tracking-wider">
                Saved Roles
              </h3>
              <Link href="/student/saved" className="text-xs font-semibold text-primary hover:underline">
                View all ({metrics.savedCount})
              </Link>
            </div>

            {savedPreview.length > 0 ? (
              <div className="space-y-2.5">
                {savedPreview.map((item) => (
                  <Link
                    key={item.id}
                    href={`/opportunities/${item.opportunityId}`}
                    className="block p-3.5 rounded-2xl bg-card border border-border hover:border-amber-400/60 transition-all shadow-xs space-y-1"
                  >
                    <h4 className="text-xs font-bold text-foreground line-clamp-1">
                      {item.title}
                    </h4>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="truncate">{item.org}</span>
                      {item.deadline && (
                        <span className="shrink-0 ml-2">
                          Due {new Date(item.deadline).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-card border border-dashed border-border text-center space-y-1.5 shadow-xs">
                <BookMarked className="size-5 text-muted-foreground/60 mx-auto" />
                <p className="text-xs text-muted-foreground">
                  Bookmark roles while exploring to track them here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
