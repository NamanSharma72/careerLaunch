import { z } from "zod";
import { callGroqJson, normalizeSkillKey } from "./skillGapAnalyzer";
import type { StoredResumePayload } from "./resumeTextExtractor";

const BulletRewriteSchema = z.object({
  original: z.string(),
  improved: z.string(),
  reason: z.string(),
});

const GroqAtsSchema = z.object({
  summary: z.string().default(""),
  bulletRewrites: z.array(BulletRewriteSchema).default([]),
  roleSpecificTips: z.array(z.string()).default([]),
});

export interface AtsHygieneCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ResumeAtsAnalysisResult {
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
    original: string;
    improved: string;
    reason: string;
  }>;
  roleSpecificTips: string[];
}

interface CachedAtsEntry {
  expiresAt: number;
  result: ResumeAtsAnalysisResult;
}

const ATS_CACHE = new Map<string, CachedAtsEntry>();
const ATS_CACHE_TTL_MS = 15 * 60 * 1000;

function resumeContainsSkill(resumeText: string, normalizedResumeTokens: Set<string>, skill: string): boolean {
  const trimmed = skill.trim();
  if (!trimmed) return false;

  const normalizedKey = normalizeSkillKey(trimmed);
  if (normalizedKey && normalizedResumeTokens.has(normalizedKey)) {
    return true;
  }

  const lowerResume = resumeText.toLowerCase();
  const lowerSkill = trimmed.toLowerCase();
  if (lowerSkill.length <= 2) {
    const escaped = lowerSkill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i").test(lowerResume);
  }
  return lowerResume.includes(lowerSkill);
}

function buildNormalizedTokenSet(text: string): Set<string> {
  const tokens = new Set<string>();
  const words = text.split(/[\s,;|/()[\]{}]+/).filter(Boolean);
  for (const w of words) {
    const key = normalizeSkillKey(w);
    if (key) tokens.add(key);
  }
  for (let i = 0; i < words.length - 1; i++) {
    const bigram = normalizeSkillKey(`${words[i]} ${words[i + 1]}`);
    if (bigram) tokens.add(bigram);
  }
  return tokens;
}

function runHygieneChecks(resumeText: string, wordCount: number): AtsHygieneCheck[] {
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(resumeText);
  const hasProfileLink = /(github\.com|linkedin\.com|https?:\/\/)/i.test(resumeText);

  const metricMatches =
    resumeText.match(/\b\d+(?:\.\d+)?\s*(?:%|ms|s|x|k|m|users|requests|projects|hours|days)\b/gi) || [];

  const lower = resumeText.toLowerCase();
  const hasSections =
    /(experience|internship|projects?)/i.test(lower) &&
    /(education|university|college|b\.?tech|b\.?e|degree)/i.test(lower) &&
    /(skills|technologies|tech stack)/i.test(lower);

  const goodLength = wordCount >= 200 && wordCount <= 900;

  return [
    {
      id: "contact_links",
      label: "Contact & Portfolio Links",
      passed: hasEmail && hasProfileLink,
      detail:
        hasEmail && hasProfileLink
          ? "Email and GitHub/LinkedIn/portfolio URL detected."
          : "Include both a clear email address and clickable GitHub/LinkedIn links.",
    },
    {
      id: "quantified_impact",
      label: "Quantified Impact & Metrics",
      passed: metricMatches.length >= 2,
      detail:
        metricMatches.length >= 2
          ? `Found ${metricMatches.length} quantified metrics (%, latency, scale, etc.).`
          : "Add measurable outcomes (e.g., 'reduced latency by 35%' or 'served 2k+ requests').",
    },
    {
      id: "core_sections",
      label: "Standard ATS Sections",
      passed: hasSections,
      detail: hasSections
        ? "Education, Skills, and Experience/Projects headings are present."
        : "Use standard headings: Education, Skills, Experience, and Projects.",
    },
    {
      id: "length_balance",
      label: "One-Page Word Balance",
      passed: goodLength,
      detail: goodLength
        ? `Good density (${wordCount} words — ideal 1-page range).`
        : wordCount < 200
        ? `Too brief (${wordCount} words). Expand project impact and technical stack details.`
        : `Long resume (${wordCount} words). Trim older bullets to stay crisp and scannable.`,
    },
  ];
}

function buildDeterministicRewrites(
  missingKeywords: string[],
  jobTitle: string
): ResumeAtsAnalysisResult["bulletRewrites"] {
  const topMissing = missingKeywords.slice(0, 3);
  const rewrites: ResumeAtsAnalysisResult["bulletRewrites"] = [];

  if (topMissing.length > 0) {
    rewrites.push({
      original: "Built a web application using modern technologies for my college project.",
      improved: `Engineered a full-stack application using ${topMissing.slice(0, 2).join(" and ")}, reducing API response latency by 30% across 500+ test requests.`,
      reason: `Replaces generic phrasing with concrete action verbs, a measurable outcome, and missing keywords (${topMissing.slice(0, 2).join(", ")}).`,
    });
  }

  rewrites.push({
    original: "Worked with team members to test and deploy backend features.",
    improved: `Collaborated in an agile team to build, test, and ship production features for ${jobTitle}-aligned workflows with automated checks and clean documentation.`,
    reason: "Highlights ownership, delivery speed, and engineering rigor expected by ATS and recruiters.",
  });

  return rewrites;
}

/**
 * Analyzes an uploaded resume against a target opportunity for ATS keyword match,
 * formatting hygiene, and AI-tailored bullet rewrites.
 */
export async function analyzeResumeAts(params: {
  userId: string;
  opportunity: {
    id: string;
    title: string;
    org: string;
    description: string;
    requiredSkills: string[];
    preferredSkills: string[];
  };
  resumeMeta: StoredResumePayload;
  resumeText: string;
  wordCount: number;
  extractor: "pdf" | "docx" | "text";
}): Promise<ResumeAtsAnalysisResult> {
  const { userId, opportunity, resumeMeta, resumeText, wordCount, extractor } = params;
  const cacheKey = `${userId}:${opportunity.id}:${resumeMeta.uploadedAt || resumeMeta.fileName}`;
  const cached = ATS_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }

  const normalizedTokens = buildNormalizedTokenSet(resumeText);
  const matchedKeywords: string[] = [];
  const missingRequiredKeywords: string[] = [];
  const missingPreferredKeywords: string[] = [];

  for (const skill of opportunity.requiredSkills) {
    if (resumeContainsSkill(resumeText, normalizedTokens, skill)) {
      matchedKeywords.push(skill);
    } else {
      missingRequiredKeywords.push(skill);
    }
  }

  for (const skill of opportunity.preferredSkills) {
    if (resumeContainsSkill(resumeText, normalizedTokens, skill)) {
      if (!matchedKeywords.some((m) => normalizeSkillKey(m) === normalizeSkillKey(skill))) {
        matchedKeywords.push(skill);
      }
    } else {
      missingPreferredKeywords.push(skill);
    }
  }

  const reqTotal = opportunity.requiredSkills.length;
  const prefTotal = opportunity.preferredSkills.length;
  const reqMatched = reqTotal - missingRequiredKeywords.length;
  const prefMatched = prefTotal - missingPreferredKeywords.length;

  const weightedTotal = reqTotal * 2 + prefTotal;
  const weightedMatched = reqMatched * 2 + prefMatched;
  const keywordMatchRate = weightedTotal > 0 ? Math.round((weightedMatched / weightedTotal) * 100) : 70;

  const hygieneChecks = runHygieneChecks(resumeText, wordCount);
  const passedHygiene = hygieneChecks.filter((c) => c.passed).length;
  const hygieneScore = Math.round((passedHygiene / hygieneChecks.length) * 30);
  const atsScore = Math.min(100, Math.max(0, Math.round(keywordMatchRate * 0.7 + hygieneScore)));

  let poweredBy: "groq" | "deterministic" = "deterministic";
  let summary =
    keywordMatchRate >= 75
      ? `Your resume covers ${keywordMatchRate}% of the weighted keywords for ${opportunity.title} at ${opportunity.org}. Focus on tightening quantified bullet points.`
      : `Your resume currently matches ${keywordMatchRate}% of the weighted keywords for ${opportunity.title} at ${opportunity.org}. Adding missing required skills into project/experience bullets will improve ATS ranking.`;
  let bulletRewrites = buildDeterministicRewrites(
    [...missingRequiredKeywords, ...missingPreferredKeywords],
    opportunity.title
  );
  let roleSpecificTips = [
    missingRequiredKeywords.length > 0
      ? `Weave ${missingRequiredKeywords.slice(0, 4).join(", ")} naturally into your Projects or Experience bullets where you have hands-on work.`
      : "All core required keywords are present—prioritize putting your strongest matching project near the top.",
    "Lead every bullet with a strong action verb (Built, Optimized, Designed, Automated) and end with a measurable result.",
    "Ensure your resume uses plain single-column text formatting so ATS parsers read all headings cleanly.",
  ];

  try {
    const systemPrompt = `You are a senior technical recruiter and ATS optimization coach.
Compare the candidate's resume text against the target job and return ONLY valid JSON:
{
  "summary": string (2 concise sentences assessing ATS fit and biggest opportunity),
  "bulletRewrites": [
    {
      "original": string (quote or closely paraphrase an actual weak/generic line from the resume),
      "improved": string (stronger ATS-optimized rewrite with action verb, measurable impact, and relevant missing keywords ONLY if truthful to the context),
      "reason": string (1 short sentence explaining why this improves ATS & recruiter impact)
    }
  ] (2 to 3 items),
  "roleSpecificTips": string[] (3 to 4 concrete, role-specific resume edits)
}`;

    const userPrompt = `TARGET ROLE: ${opportunity.title} at ${opportunity.org}
REQUIRED SKILLS: ${opportunity.requiredSkills.join(", ") || "None listed"}
PREFERRED SKILLS: ${opportunity.preferredSkills.join(", ") || "None listed"}
MISSING REQUIRED KEYWORDS: ${missingRequiredKeywords.join(", ") || "None"}
MISSING PREFERRED KEYWORDS: ${missingPreferredKeywords.join(", ") || "None"}

JOB DESCRIPTION EXCERPT:
${opportunity.description.slice(0, 1400)}

CANDIDATE RESUME TEXT (${wordCount} words):
${resumeText.slice(0, 3500)}`;

    const raw = await callGroqJson(systemPrompt, userPrompt);
    if (raw) {
      const parsed = GroqAtsSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        poweredBy = "groq";
        if (parsed.data.summary.trim()) summary = parsed.data.summary.trim();
        if (parsed.data.bulletRewrites.length > 0) bulletRewrites = parsed.data.bulletRewrites.slice(0, 3);
        if (parsed.data.roleSpecificTips.length > 0) roleSpecificTips = parsed.data.roleSpecificTips.slice(0, 4);
      }
    }
  } catch (err: unknown) {
    console.warn("[ResumeAtsAnalyzer] Groq fallback used:", err instanceof Error ? err.message : err);
  }

  const result: ResumeAtsAnalysisResult = {
    atsScore,
    poweredBy,
    resumeMeta: {
      fileName: resumeMeta.fileName,
      uploadedAt: resumeMeta.uploadedAt,
      wordCount,
      extractor,
    },
    keywordMatchRate,
    matchedKeywords,
    missingRequiredKeywords,
    missingPreferredKeywords,
    hygieneChecks,
    summary,
    bulletRewrites,
    roleSpecificTips,
  };

  ATS_CACHE.set(cacheKey, {
    expiresAt: Date.now() + ATS_CACHE_TTL_MS,
    result,
  });

  return result;
}
