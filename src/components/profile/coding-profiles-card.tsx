"use client";

import * as React from "react";
import {
  GitBranch,
  Code2,
  RefreshCw,
  ExternalLink,
  Star,
  GitFork,
  Flame,
  Calendar,
  Trophy,
  Users,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Link2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { PillButton } from "@/components/ui/pill-button";
import { cn } from "@/lib/utils";
import type {
  GitHubProfileStats,
  LeetCodeProfileStats,
} from "@/app/api/student/coding-profiles/route";

export interface CodingProfilesCardProps {
  githubUrl?: string;
  leetcodeUrl?: string;
  onUrlsSaved?: (next: { githubUrl: string; leetcodeUrl: string }) => void;
}

interface CachedCodingSync {
  github: GitHubProfileStats | null;
  leetcode: LeetCodeProfileStats | null;
  githubError: string | null;
  leetcodeError: string | null;
  syncedAt: string | null;
}

const clientSyncCache = new Map<string, CachedCodingSync>();

export function CodingProfilesCard({
  githubUrl,
  leetcodeUrl,
  onUrlsSaved,
}: CodingProfilesCardProps) {
  const cacheKey = `${githubUrl || ""}|${leetcodeUrl || ""}`;
  const initialCached = cacheKey !== "|" ? clientSyncCache.get(cacheKey) : undefined;

  const [ghInput, setGhInput] = React.useState(githubUrl || "");
  const [lcInput, setLcInput] = React.useState(leetcodeUrl || "");
  const [syncing, setSyncing] = React.useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = React.useState(Boolean(initialCached));
  const [syncedAt, setSyncedAt] = React.useState<string | null>(initialCached?.syncedAt ?? null);
  const [github, setGithub] = React.useState<GitHubProfileStats | null>(initialCached?.github ?? null);
  const [leetcode, setLeetcode] = React.useState<LeetCodeProfileStats | null>(initialCached?.leetcode ?? null);
  const [githubError, setGithubError] = React.useState<string | null>(initialCached?.githubError ?? null);
  const [leetcodeError, setLeetcodeError] = React.useState<string | null>(initialCached?.leetcodeError ?? null);
  const [showConnectForm, setShowConnectForm] = React.useState(
    !githubUrl && !leetcodeUrl
  );

  React.useEffect(() => {
    setGhInput(githubUrl || "");
  }, [githubUrl]);

  React.useEffect(() => {
    setLcInput(leetcodeUrl || "");
  }, [leetcodeUrl]);

  const fetchSync = React.useCallback(async (forceRefresh = false) => {
    if (!githubUrl && !leetcodeUrl) {
      setHasLoadedOnce(true);
      return;
    }

    if (!forceRefresh) {
      const cached = clientSyncCache.get(cacheKey);
      if (cached) {
        setGithub(cached.github);
        setLeetcode(cached.leetcode);
        setGithubError(cached.githubError);
        setLeetcodeError(cached.leetcodeError);
        setSyncedAt(cached.syncedAt);
        setHasLoadedOnce(true);
        return;
      }
    }

    setSyncing(true);
    setGithubError(null);
    setLeetcodeError(null);
    try {
      const params = new URLSearchParams();
      if (githubUrl) params.set("github", githubUrl);
      if (leetcodeUrl) params.set("leetcode", leetcodeUrl);
      if (forceRefresh) params.set("refresh", "1");
      const res = await fetch(`/api/student/coding-profiles?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        const nextState: CachedCodingSync = {
          github: data.github || null,
          leetcode: data.leetcode || null,
          githubError: data.githubError || null,
          leetcodeError: data.leetcodeError || null,
          syncedAt: data.syncedAt || new Date().toISOString(),
        };
        clientSyncCache.set(cacheKey, nextState);
        setGithub(nextState.github);
        setLeetcode(nextState.leetcode);
        setGithubError(nextState.githubError);
        setLeetcodeError(nextState.leetcodeError);
        setSyncedAt(nextState.syncedAt);
      }
    } catch {
      setGithubError("Unable to sync coding profiles right now.");
    } finally {
      setSyncing(false);
      setHasLoadedOnce(true);
    }
  }, [cacheKey, githubUrl, leetcodeUrl]);

  React.useEffect(() => {
    fetchSync();
  }, [fetchSync]);

  const handleSaveAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncing(true);
    setGithubError(null);
    setLeetcodeError(null);
    try {
      const res = await fetch("/api/student/coding-profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          githubUrl: ghInput.trim(),
          leetcodeUrl: lcInput.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const nextState: CachedCodingSync = {
          github: data.github || null,
          leetcode: data.leetcode || null,
          githubError: data.githubError || null,
          leetcodeError: data.leetcodeError || null,
          syncedAt: data.syncedAt || new Date().toISOString(),
        };
        const nextKey = `${data.githubUrl || ""}|${data.leetcodeUrl || ""}`;
        clientSyncCache.set(nextKey, nextState);
        setGithub(nextState.github);
        setLeetcode(nextState.leetcode);
        setGithubError(nextState.githubError);
        setLeetcodeError(nextState.leetcodeError);
        setSyncedAt(nextState.syncedAt);
        if (onUrlsSaved) {
          onUrlsSaved({
            githubUrl: data.githubUrl || "",
            leetcodeUrl: data.leetcodeUrl || "",
          });
        }
        if ((data.github || data.leetcode) && !data.githubError && !data.leetcodeError) {
          setShowConnectForm(false);
        }
      }
    } catch {
      setGithubError("Network error while saving coding handles.");
    } finally {
      setSyncing(false);
      setHasLoadedOnce(true);
    }
  };

  const lcTotal = leetcode?.solved.total || 0;
  const lcEasyPct = lcTotal > 0 ? Math.round(((leetcode?.solved.easy || 0) / lcTotal) * 100) : 0;
  const lcMedPct = lcTotal > 0 ? Math.round(((leetcode?.solved.medium || 0) / lcTotal) * 100) : 0;
  const lcHardPct = lcTotal > 0 ? Math.round(((leetcode?.solved.hard || 0) / lcTotal) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="p-5 sm:p-6 rounded-[24px] border border-[#DCEAD2] bg-white shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[11px] font-semibold text-[#173D32]">
                <span className={cn("size-1.5 rounded-full", syncedAt ? "bg-[#4E8C2B]" : "bg-[#173D32]/40")} />
                {syncedAt
                  ? `Synced ${new Date(syncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : "Live Profile Sync"}
              </span>
            </div>
            <h3 className="font-heading text-lg font-bold text-[#173D32]">
              GitHub &amp; LeetCode Progress
            </h3>
            <p className="text-xs text-[#173D32]/65">
              Connect your handles to sync repositories, stars, languages, and LeetCode problem-solving telemetry directly into your profile.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <PillButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowConnectForm((v) => !v)}
              icon={<Link2 className="size-3.5" />}
            >
              {showConnectForm ? "Hide Handles" : "Configure Handles"}
            </PillButton>
            {(githubUrl || leetcodeUrl) && (
              <PillButton
                type="button"
                variant="primary"
                size="sm"
                disabled={syncing}
                onClick={() => fetchSync(true)}
                icon={<RefreshCw className={cn("size-3.5", syncing && "animate-spin")} />}
              >
                {syncing ? "Syncing..." : "Refresh Sync"}
              </PillButton>
            )}
          </div>
        </div>

        {/* Connect / Edit Handles Form */}
        {showConnectForm && (
          <form
            onSubmit={handleSaveAndSync}
            className="pt-4 border-t border-[#DCEAD2] grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-5 space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#173D32]/70 flex items-center gap-1.5">
                <GitBranch className="size-3.5 text-[#4E8C2B]" />
                GitHub Username or URL
              </label>
              <Input
                value={ghInput}
                onChange={(e) => setGhInput(e.target.value)}
                placeholder="e.g. octocat or https://github.com/octocat"
                className="bg-[#FAFAF5] border-[#DCEAD2] focus:bg-white"
              />
            </div>

            <div className="md:col-span-5 space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#173D32]/70 flex items-center gap-1.5">
                <Code2 className="size-3.5 text-[#4E8C2B]" />
                LeetCode Username or URL
              </label>
              <Input
                value={lcInput}
                onChange={(e) => setLcInput(e.target.value)}
                placeholder="e.g. neal_wu or https://leetcode.com/u/neal_wu"
                className="bg-[#FAFAF5] border-[#DCEAD2] focus:bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <PillButton
                type="submit"
                variant="primary"
                size="sm"
                disabled={syncing}
                className="w-full justify-center h-10"
              >
                {syncing ? "Syncing..." : "Save & Sync"}
              </PillButton>
            </div>
          </form>
        )}
      </div>

      {/* Side-by-side GitHub & LeetCode Progress Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* GITHUB PROGRESS CARD */}
        <div className="p-6 rounded-[24px] border border-[#DCEAD2] bg-white shadow-xs flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {github?.avatarUrl ? (
                <img
                  src={github.avatarUrl}
                  alt={github.username}
                  className="size-12 rounded-2xl border border-[#DCEAD2] object-cover shrink-0"
                />
              ) : (
                <div className="size-12 rounded-2xl bg-[#EAF3E2] border border-[#C8DDB8] text-[#173D32] flex items-center justify-center shrink-0">
                  <GitBranch className="size-6" />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-heading font-bold text-base text-[#173D32] truncate">
                    {github ? github.name || `@${github.username}` : "GitHub Profile"}
                  </h4>
                  {github && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[10px] font-semibold text-[#173D32]">
                      <CheckCircle2 className="size-3 text-[#4E8C2B]" />
                      Connected
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#173D32]/65 truncate">
                  {github ? `@${github.username}` : "Sync repositories, stars & language breakdown"}
                </p>
              </div>
            </div>

            {github && (
              <a
                href={github.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] hover:bg-[#EAF3E2] text-xs font-semibold text-[#173D32] shrink-0 transition-colors"
              >
                Open <ExternalLink className="size-3" />
              </a>
            )}
          </div>

          {githubError && (
            <div className="p-3 rounded-xl bg-[#FAFAF5] border border-[#DCEAD2] text-xs text-[#173D32] flex items-center gap-2">
              <AlertCircle className="size-4 text-[#4E8C2B] shrink-0" />
              <span>{githubError}</span>
            </div>
          )}

          {!github && !githubError && (
            <div className="p-6 rounded-2xl bg-[#FAFAF5] border border-dashed border-[#DCEAD2] text-center space-y-2">
              <GitBranch className="size-7 text-[#173D32]/40 mx-auto" />
              <p className="text-xs font-semibold text-[#173D32]">
                {syncing && !hasLoadedOnce ? "Syncing GitHub activity..." : "No GitHub handle connected yet"}
              </p>
              <p className="text-[11px] text-[#173D32]/60">
                Enter your GitHub username above to display your public repos, stars, and top languages.
              </p>
            </div>
          )}

          {github && (
            <>
              {/* GitHub Metrics Row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] text-center">
                  <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#173D32]/60">
                    <BookOpen className="size-3 text-[#4E8C2B]" /> Repos
                  </div>
                  <div className="font-heading text-xl font-bold text-[#173D32] mt-1">
                    {github.publicRepos}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] text-center">
                  <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#173D32]/60">
                    <Star className="size-3 text-[#4E8C2B]" /> Stars
                  </div>
                  <div className="font-heading text-xl font-bold text-[#173D32] mt-1">
                    {github.totalStars}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] text-center">
                  <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#173D32]/60">
                    <Users className="size-3 text-[#4E8C2B]" /> Followers
                  </div>
                  <div className="font-heading text-xl font-bold text-[#173D32] mt-1">
                    {github.followers}
                  </div>
                </div>
              </div>

              {/* GitHub Contribution Heatmap */}
              {github.contributions && github.contributions.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#173D32]">
                      Contribution Heatmap
                    </span>
                    <span className="text-[11px] font-semibold text-[#173D32]/70">
                      {github.totalContributions.toLocaleString()} contributions in the last year
                    </span>
                  </div>

                  <div className="overflow-x-auto pb-1">
                    <div className="grid grid-flow-col grid-rows-7 gap-1 w-max">
                      {github.contributions.map((day) => {
                        const levelClass =
                          day.level >= 4
                            ? "bg-[#173D32]"
                            : day.level === 3
                            ? "bg-[#4E8C2B]"
                            : day.level === 2
                            ? "bg-[#A3D977]"
                            : day.level === 1
                            ? "bg-[#DCEAD2]"
                            : "bg-white border border-[#DCEAD2]/70";
                        return (
                          <div
                            key={day.date}
                            title={`${day.date} (level ${day.level})`}
                            className={cn("size-2.5 rounded-[3px]", levelClass)}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-[#173D32]/55">
                    <span>Last 20 weeks</span>
                    <div className="flex items-center gap-1">
                      <span>Less</span>
                      <span className="size-2.5 rounded-[3px] bg-white border border-[#DCEAD2]/70" />
                      <span className="size-2.5 rounded-[3px] bg-[#DCEAD2]" />
                      <span className="size-2.5 rounded-[3px] bg-[#A3D977]" />
                      <span className="size-2.5 rounded-[3px] bg-[#4E8C2B]" />
                      <span className="size-2.5 rounded-[3px] bg-[#173D32]" />
                      <span>More</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Top Languages */}
              {github.topLanguages.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-[#173D32]/60 mr-1">
                    Top Stack:
                  </span>
                  {github.topLanguages.map((lang) => (
                    <span
                      key={lang}
                      className="px-2.5 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[11px] font-semibold text-[#173D32]"
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              )}

              {/* Recent Repositories */}
              {github.recentRepos.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#173D32]/60">
                    Recent Repositories
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {github.recentRepos.map((repo) => (
                      <a
                        key={repo.name}
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group p-3 rounded-xl bg-[#FAFAF5] border border-[#DCEAD2] hover:border-[#A3D977] hover:bg-[#EAF3E2]/40 transition-all flex flex-col justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#173D32] group-hover:text-[#4E8C2B] truncate flex items-center justify-between gap-1">
                            <span className="truncate">{repo.name}</span>
                            <ExternalLink className="size-3 shrink-0 opacity-60" />
                          </div>
                          {repo.description && (
                            <p className="text-[11px] text-[#173D32]/65 line-clamp-1 mt-0.5">
                              {repo.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-[#173D32]/65">
                          <span>{repo.language || "Code"}</span>
                          <span className="inline-flex items-center gap-2">
                            <span className="inline-flex items-center gap-0.5">
                              <Star className="size-3 text-[#4E8C2B]" />
                              {repo.stars}
                            </span>
                            <span className="inline-flex items-center gap-0.5">
                              <GitFork className="size-3" />
                              {repo.forks}
                            </span>
                          </span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* LEETCODE PROGRESS CARD */}
        <div className="p-6 rounded-[24px] border border-[#DCEAD2] bg-white shadow-xs flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {leetcode?.avatarUrl ? (
                <img
                  src={leetcode.avatarUrl}
                  alt={leetcode.username}
                  className="size-12 rounded-2xl border border-[#DCEAD2] object-cover shrink-0"
                />
              ) : (
                <div className="size-12 rounded-2xl bg-[#EAF3E2] border border-[#C8DDB8] text-[#173D32] flex items-center justify-center shrink-0">
                  <Code2 className="size-6" />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-heading font-bold text-base text-[#173D32] truncate">
                    {leetcode ? leetcode.realName || `@${leetcode.username}` : "LeetCode Profile"}
                  </h4>
                  {leetcode && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAF3E2] border border-[#C8DDB8] text-[10px] font-semibold text-[#173D32]">
                      <CheckCircle2 className="size-3 text-[#4E8C2B]" />
                      Synced
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#173D32]/65 truncate">
                  {leetcode ? `@${leetcode.username}` : "Track solved problems, streak & global rank"}
                </p>
              </div>
            </div>

            {leetcode && (
              <a
                href={leetcode.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FAFAF5] border border-[#DCEAD2] hover:bg-[#EAF3E2] text-xs font-semibold text-[#173D32] shrink-0 transition-colors"
              >
                Open <ExternalLink className="size-3" />
              </a>
            )}
          </div>

          {leetcodeError && (
            <div className="p-3 rounded-xl bg-[#FAFAF5] border border-[#DCEAD2] text-xs text-[#173D32] flex items-center gap-2">
              <AlertCircle className="size-4 text-[#4E8C2B] shrink-0" />
              <span>{leetcodeError}</span>
            </div>
          )}

          {!leetcode && !leetcodeError && (
            <div className="p-6 rounded-2xl bg-[#FAFAF5] border border-dashed border-[#DCEAD2] text-center space-y-2">
              <Code2 className="size-7 text-[#173D32]/40 mx-auto" />
              <p className="text-xs font-semibold text-[#173D32]">
                {syncing && !hasLoadedOnce ? "Syncing LeetCode progress..." : "No LeetCode handle connected yet"}
              </p>
              <p className="text-[11px] text-[#173D32]/60">
                Enter your LeetCode username above to sync Easy, Medium, Hard counts, streak, and ranking.
              </p>
            </div>
          )}

          {leetcode && (
            <>
              {/* LeetCode Top Metrics Row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] text-center">
                  <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#173D32]/60">
                    <Trophy className="size-3 text-[#4E8C2B]" /> Solved
                  </div>
                  <div className="font-heading text-xl font-bold text-[#173D32] mt-1">
                    {leetcode.solved.total}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] text-center">
                  <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#173D32]/60">
                    <Flame className="size-3 text-[#4E8C2B]" /> Streak
                  </div>
                  <div className="font-heading text-xl font-bold text-[#173D32] mt-1">
                    {leetcode.streak}d
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] text-center">
                  <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#173D32]/60">
                    <Calendar className="size-3 text-[#4E8C2B]" /> Active
                  </div>
                  <div className="font-heading text-xl font-bold text-[#173D32] mt-1">
                    {leetcode.totalActiveDays}d
                  </div>
                </div>
              </div>

              {/* Difficulty Breakdown */}
              <div className="p-4 rounded-2xl bg-[#FAFAF5] border border-[#DCEAD2] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#173D32]">Difficulty Breakdown</span>
                  {leetcode.ranking && (
                    <span className="text-[11px] font-semibold text-[#173D32]/70">
                      Rank #{leetcode.ranking.toLocaleString()}
                    </span>
                  )}
                </div>

                {[
                  {
                    label: "Easy",
                    count: leetcode.solved.easy,
                    pct: lcEasyPct,
                    barClass: "bg-[#A3D977]",
                  },
                  {
                    label: "Medium",
                    count: leetcode.solved.medium,
                    pct: lcMedPct,
                    barClass: "bg-[#4E8C2B]",
                  },
                  {
                    label: "Hard",
                    count: leetcode.solved.hard,
                    pct: lcHardPct,
                    barClass: "bg-[#173D32]",
                  },
                ].map((tier) => (
                  <div key={tier.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#173D32]">{tier.label}</span>
                      <span className="text-[#173D32]/70 font-medium">
                        {tier.count} solved ({tier.pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#DCEAD2] overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all duration-500", tier.barClass)}
                        style={{ width: `${tier.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default CodingProfilesCard;
