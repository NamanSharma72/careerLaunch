import Groq from "groq-sdk";
import { z } from "zod";
import type { OpportunityMatchResult } from "../matching/matchingService";
import type { GroqFitStudentContext, GroqFitOpportunityContext } from "./groqFitAnalyzer";

const JobRequirementsSchema = z.object({
  requiredSkills: z.array(z.string()).default([]),
  preferredSkills: z.array(z.string()).default([]),
});

const SkillGapActionSchema = z.object({
  title: z.string(),
  type: z.enum(["learn", "project", "resume"]).default("learn"),
  timeframe: z.string().default("1 week"),
  targetSkill: z.string().optional(),
  deliverable: z.string().optional(),
  description: z.string(),
});

const GroqNarrativeSchema = z.object({
  roleInterestScore: z.number().min(0).max(30).optional(),
  strengths: z.array(z.string()).default([]),
  gaps: z.array(z.string()).default([]),
  actionPlan: z.array(SkillGapActionSchema).default([]),
  summary: z.string().default(""),
});

export interface SkillGapAnalysisResult extends OpportunityMatchResult {
  poweredBy: "groq" | "deterministic";
  summary: string;
  missingPreferredSkills: string[];
  strengths: string[];
  gaps: string[];
  actionPlan: Array<{
    title: string;
    type: "learn" | "project" | "resume";
    timeframe: string;
    targetSkill?: string;
    deliverable?: string;
    description: string;
  }>;
}

interface CachedJobRequirements {
  expiresAt: number;
  requiredSkills: string[];
  preferredSkills: string[];
  poweredBy: "groq" | "deterministic";
}

interface CachedNarrative {
  expiresAt: number;
  roleInterestScore: number;
  strengths: string[];
  gaps: string[];
  actionPlan: SkillGapAnalysisResult["actionPlan"];
  summary: string;
  poweredBy: "groq" | "deterministic";
}

// Cache extracted job requirements per opportunityId so adding a student skill
// never causes the job's required/preferred skill list to fluctuate.
const JOB_REQUIREMENTS_CACHE = new Map<string, CachedJobRequirements>();
const NARRATIVE_CACHE = new Map<string, CachedNarrative>();
const JOB_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const NARRATIVE_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
let cachedWorkingModel: string | null = null;

const SKILL_ALIASES: Record<string, string> = {
  dsa: "datastructuresalgorithms",
  datastructuresandalgorithms: "datastructuresalgorithms",
  js: "javascript",
  ts: "typescript",
  nodejs: "node",
  node: "node",
  nextjs: "nextjs",
  reactjs: "react",
  postgres: "postgresql",
  csharp: "c#",
  dotnet: "net",
  "c++": "cpp",
  technicalcommunication: "communication",
  englishcommunication: "communication",
  verbalcommunication: "communication",
  writtencommunication: "communication",
  communicaiton: "communication",
  communications: "communication",
  restapi: "restapi",
  restfulapi: "restapi",
  restfulapis: "restapi",
  restapis: "restapi",
  amazonwebservices: "aws",
  googlecloud: "gcp",
  googlecloudplatform: "gcp",
  ml: "machinelearning",
  ai: "artificialintelligence",
  oop: "objectorientedprogramming",
  oops: "objectorientedprogramming",
  mssql: "sqlserver",
  tailwindcss: "tailwind",
};

export function normalizeSkillKey(skill: string): string {
  const base = skill
    .toLowerCase()
    .replace(/[^a-z0-9+#]/g, "")
    .replace(/skills?$/, "");
  return SKILL_ALIASES[base] || base;
}

function hasCandidateSkill(key: string, candidateSkillMap: Map<string, string>): boolean {
  if (!key) return false;
  if (candidateSkillMap.has(key)) return true;
  if (key.length >= 6) {
    for (const candKey of candidateSkillMap.keys()) {
      if (candKey.length >= 6 && (candKey.includes(key) || key.includes(candKey))) {
        return true;
      }
    }
  }
  return false;
}

function getCandidateGroqModels(): string[] {
  const candidates = [
    cachedWorkingModel,
    process.env.GROQ_MODEL,
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
    "qwen/qwen3.8-27b",
  ].filter((m): m is string => Boolean(m && m.trim()));
  return Array.from(new Set(candidates));
}

export async function callGroqJson(systemPrompt: string, userPrompt: string): Promise<string | null> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === "gsk_your_groq_api_key_here") {
    return null;
  }

  const groq = new Groq({ apiKey });
  let completion: any = null;
  let lastErr: unknown = null;

  for (const candidateModel of getCandidateGroqModels()) {
    try {
      completion = await groq.chat.completions.create({
        model: candidateModel,
        temperature: 0.15,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      });
      cachedWorkingModel = candidateModel;
      break;
    } catch (err: any) {
      lastErr = err;
      const msg = err?.message || "";
      if (err?.status === 404 || msg.includes("model_not_found") || msg.includes("does not exist")) {
        continue;
      }
      throw err;
    }
  }

  if (!completion) {
    throw lastErr || new Error("No available Groq model succeeded");
  }

  return completion.choices[0]?.message?.content || null;
}

function dedupeSkills(skills: string[]): string[] {
  const map = new Map<string, string>();
  for (const s of skills) {
    const trimmed = s.trim();
    const key = normalizeSkillKey(trimmed);
    if (key && !map.has(key)) {
      map.set(key, trimmed);
    }
  }
  return Array.from(map.values());
}

/**
 * Extracts and caches the canonical required & preferred skills for a job posting
 * once per opportunityId so subsequent skill additions compare against a fixed baseline.
 */
export async function getFixedJobRequirements(
  opp: GroqFitOpportunityContext,
  baseResult: OpportunityMatchResult | null | undefined,
  cleanDesc: string
): Promise<{ requiredSkills: string[]; preferredSkills: string[]; poweredBy: "groq" | "deterministic" }> {
  const cached = JOB_REQUIREMENTS_CACHE.get(opp.id);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }

  const fallbackRequired = dedupeSkills([
    ...(opp.skills || []),
    ...(baseResult?.skillAnalysis?.matchedRequiredSkills || []),
    ...(baseResult?.skillAnalysis?.missingRequiredSkills || []),
  ]);

  try {
    const systemPrompt = `Extract the concrete technical and professional skills required for this job posting.
Return ONLY valid JSON matching:
{
  "requiredSkills": string[],
  "preferredSkills": string[]
}
Rules:
- Keep skill names concise and canonical (e.g., "React", "TypeScript", "SQL Server", "Data Structures & Algorithms", ".NET", "Docker").
- Put core mandatory skills in requiredSkills (4-10 items) and nice-to-have/bonus skills in preferredSkills (0-6 items).
- Do not repeat the same skill in both arrays.`;

    const userPrompt = `JOB POSTING:
- Title: ${opp.title}
- Company: ${opp.employer}
- Tagged Skills: ${(opp.skills || []).join(", ") || "None"}
- Description: ${cleanDesc || "No detailed description provided."}`;

    const content = await callGroqJson(systemPrompt, userPrompt);
    if (content) {
      const parsed = JobRequirementsSchema.parse(JSON.parse(content));
      const requiredSkills = dedupeSkills(
        parsed.requiredSkills.length > 0 ? parsed.requiredSkills : fallbackRequired
      );
      const reqKeys = new Set(requiredSkills.map(normalizeSkillKey));
      const preferredSkills = dedupeSkills(parsed.preferredSkills).filter(
        (s) => !reqKeys.has(normalizeSkillKey(s))
      );

      const entry: CachedJobRequirements = {
        expiresAt: Date.now() + JOB_CACHE_TTL_MS,
        requiredSkills,
        preferredSkills,
        poweredBy: "groq",
      };
      JOB_REQUIREMENTS_CACHE.set(opp.id, entry);
      return entry;
    }
  } catch (err) {
    console.warn("[skillGapAnalyzer] Job requirements extraction failed, using deterministic fallback:", err);
  }

  const fallbackEntry: CachedJobRequirements = {
    expiresAt: Date.now() + JOB_CACHE_TTL_MS,
    requiredSkills: fallbackRequired,
    preferredSkills: [],
    poweredBy: "deterministic",
  };
  JOB_REQUIREMENTS_CACHE.set(opp.id, fallbackEntry);
  return fallbackEntry;
}

function buildDeterministicNarrative(
  opp: GroqFitOpportunityContext,
  baseResult: OpportunityMatchResult,
  matchedSkills: string[],
  missingRequiredSkills: string[],
  overallScore: number
): Omit<CachedNarrative, "expiresAt"> {
  const strengths: string[] = [];
  if (matchedSkills.length > 0) {
    strengths.push(
      `You already demonstrate ${matchedSkills.slice(0, 4).join(", ")} relevant to ${opp.title}.`
    );
  }
  if (baseResult.hardEligibility?.isFullyEligible) {
    strengths.push("You satisfy the stated academic and eligibility criteria for this role.");
  }
  if (baseResult.reasons?.length > 0) {
    strengths.push(baseResult.reasons[0]);
  }

  const gaps: string[] = [];
  if (!baseResult.isEligible && baseResult.hardEligibility?.ineligibilityReasons?.length) {
    gaps.push(...baseResult.hardEligibility.ineligibilityReasons);
  }
  if (missingRequiredSkills.length > 0) {
    gaps.push(`Missing core skills: ${missingRequiredSkills.slice(0, 5).join(", ")}.`);
  }
  if (matchedSkills.length === 0) {
    gaps.push("No direct skill overlap detected yet — update your profile skills or build a targeted project.");
  }

  const actionPlan: SkillGapAnalysisResult["actionPlan"] = [];
  if (missingRequiredSkills.length > 0) {
    actionPlan.push({
      title: `Bridge core skills: ${missingRequiredSkills.slice(0, 3).join(", ")}`,
      type: "learn",
      timeframe: "1 week",
      targetSkill: missingRequiredSkills.slice(0, 3).join(", "),
      deliverable: `Working code samples or notes covering ${missingRequiredSkills.slice(0, 3).join(", ")}.`,
      description: `Focus on practical fundamentals of ${missingRequiredSkills.slice(0, 3).join(", ")} as applied in ${opp.title} workflows.`,
    });
    actionPlan.push({
      title: `Extend an existing project for ${opp.title}`,
      type: "project",
      timeframe: "1 weekend",
      targetSkill: missingRequiredSkills.slice(0, 2).join(", "),
      deliverable: "Updated GitHub repo + README showing measurable output.",
      description: `Upgrade one of your current projects by integrating ${missingRequiredSkills.slice(0, 2).join(" & ")} alongside ${matchedSkills.slice(0, 2).join(", ") || "your existing stack"}.`,
    });
  }
  actionPlan.push({
    title: "Tailor resume bullets to role keywords",
    type: "resume",
    timeframe: "1-2 days",
    targetSkill: "ATS & Role Alignment",
    deliverable: "2-3 updated resume bullets with metrics matching this job description.",
    description: `Rewrite your top project/internship bullets to highlight concrete metrics and tools aligned with ${opp.title} at ${opp.employer}.`,
  });

  return {
    roleInterestScore: baseResult.breakdown?.roleInterestScore ?? 15,
    strengths,
    gaps,
    actionPlan,
    summary:
      baseResult.isEligible === false
        ? `Hard eligibility criteria are not met for ${opp.title}, though you can still review the skill gaps below.`
        : `Your current profile matches ${overallScore}% of ${opp.title} at ${opp.employer}.`,
    poweredBy: "deterministic",
  };
}

/**
 * Produces a deterministic, consistent Skill Gap Analysis:
 * 1. Job requirements (requiredSkills, preferredSkills) are extracted & cached once per opportunityId.
 * 2. Matched vs. missing skills and scores are computed deterministically from student.skills.
 * 3. Groq generates qualitative strengths, gaps, and an action plan without mutating the skill lists.
 */
export async function analyzeSkillGapWithGroq(
  baseResult: OpportunityMatchResult,
  student: GroqFitStudentContext,
  opp: GroqFitOpportunityContext
): Promise<SkillGapAnalysisResult> {
  const cleanDesc = (opp.description || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4500);

  // 1. Get fixed job requirements (cached per opportunityId)
  const jobReqs = await getFixedJobRequirements(opp, baseResult, cleanDesc);

  // 2. Build normalized candidate skill lookup (profile skills + project technologies)
  const candidateSkillMap = new Map<string, string>();
  for (const s of student.skills) {
    const trimmed = s.trim();
    const key = normalizeSkillKey(trimmed);
    if (key && !candidateSkillMap.has(key)) {
      candidateSkillMap.set(key, trimmed);
    }
  }
  for (const p of student.projects || []) {
    for (const tech of p.technologies || []) {
      const trimmed = tech.trim();
      const key = normalizeSkillKey(trimmed);
      if (key && !candidateSkillMap.has(key)) {
        candidateSkillMap.set(key, trimmed);
      }
    }
  }

  // 3. Deterministic set comparison against the fixed job requirements
  const matchedMap = new Map<string, string>();
  const missingRequiredSkills: string[] = [];
  const missingPreferredSkills: string[] = [];

  for (const reqSkill of jobReqs.requiredSkills) {
    const key = normalizeSkillKey(reqSkill);
    if (hasCandidateSkill(key, candidateSkillMap)) {
      matchedMap.set(key, reqSkill);
    } else if (key) {
      missingRequiredSkills.push(reqSkill);
    }
  }

  for (const prefSkill of jobReqs.preferredSkills) {
    const key = normalizeSkillKey(prefSkill);
    if (hasCandidateSkill(key, candidateSkillMap)) {
      if (!matchedMap.has(key)) matchedMap.set(key, prefSkill);
    } else if (key) {
      missingPreferredSkills.push(prefSkill);
    }
  }

  const matchedSkills = Array.from(matchedMap.values());

  // 4. Deterministic sub-scores (Academic & Preferences stay locked to baseResult)
  const totalReq = jobReqs.requiredSkills.length;
  const matchedReqCount = totalReq - missingRequiredSkills.length;
  const totalPref = jobReqs.preferredSkills.length;
  const matchedPrefCount = totalPref - missingPreferredSkills.length;

  let skillsScore = baseResult.breakdown?.skillsScore ?? 0;
  if (totalReq > 0) {
    const reqRatio = matchedReqCount / totalReq;
    const prefBonus = totalPref > 0 ? Math.round((matchedPrefCount / totalPref) * 6) : 0;
    skillsScore = Math.min(40, Math.round(reqRatio * 34) + prefBonus);
  }

  const academicFitScore = baseResult.breakdown?.academicFitScore ?? 0;
  const preferencesScore = baseResult.breakdown?.preferencesScore ?? 0;

  // 5. Qualitative coaching narrative (cached per user + opportunityId + matched count + resume)
  const resumeStamp = student.resumeUpdatedAt || (student.resumeText ? `len${student.resumeText.length}` : "none");
  const narrativeKey = `v2::${student.userId}::${opp.id}::${matchedSkills.length}::${resumeStamp}`;
  let narrative = NARRATIVE_CACHE.get(narrativeKey);

  if (!narrative || narrative.expiresAt <= Date.now()) {
    const initialRoleScore = baseResult.breakdown?.roleInterestScore ?? 15;
    const initialOverall = baseResult.isEligible
      ? Math.min(100, Math.max(10, skillsScore + initialRoleScore + academicFitScore + preferencesScore))
      : baseResult.overallScore;

    let built = buildDeterministicNarrative(
      opp,
      baseResult,
      matchedSkills,
      missingRequiredSkills,
      initialOverall
    );

    const resumeExcerpt = student.resumeText
      ? student.resumeText.replace(/\s+/g, " ").trim().slice(0, 3500)
      : "";

    const projectDetails =
      student.projects.length > 0
        ? student.projects
            .slice(0, 5)
            .map((p) => {
              const desc = (p.description || "").replace(/\s+/g, " ").trim().slice(0, 300);
              return `${p.title} [${p.technologies.join(", ") || "No tags"}]${desc ? `: ${desc}` : ""}`;
            })
            .join(" | ")
        : "None listed";

    const experienceDetails =
      student.experience.length > 0
        ? student.experience
            .slice(0, 4)
            .map((e) => {
              const desc = (e.description || "").replace(/\s+/g, " ").trim().slice(0, 300);
              return `${e.title} at ${e.company}${desc ? `: ${desc}` : ""}`;
            })
            .join(" | ")
        : "None listed";

    try {
      const systemPrompt = `You are a sharp, practical senior technical career coach advising a university student/new-grad applying to this exact job.
Use the candidate's resume, project details, internship experience, and deterministic skill comparison to produce genuinely useful, specific, non-generic feedback.

Return ONLY valid JSON matching:
{
  "roleInterestScore": number (0-30, alignment of candidate's target roles/projects/experience/resume with this job),
  "strengths": string[] (exactly 3 items),
  "gaps": string[] (3-4 items),
  "actionPlan": [
    {
      "title": string (short, concrete action title),
      "type": "learn" | "project" | "resume",
      "timeframe": string (realistic sprint: "1-2 days", "1 weekend", "1 week", or "2 weeks" — NEVER 6+ weeks),
      "targetSkill": string (which missing skill(s) or resume/role gap this closes),
      "deliverable": string (1 short sentence describing concrete "done" output),
      "description": string (2-3 actionable sentences referencing the candidate's existing stack, projects, or resume bullets)
    }
  ] (4 items),
  "summary": string (2-3 concise sentences summarizing real readiness and top priority)
}

STRICT QUALITY RULES:
1. "strengths": Every item MUST follow "Short Headline — Specific proof from resume/projects/internships/academics mapped to a specific responsibility of this role." Never write generic praise.
2. "gaps": NEVER write bare 2-4 word skill names like "Python programming" or "AWS cloud services". Every item MUST follow "[Core] Skill/Area — Why this role needs it + exact 2-3 sub-topics to focus on" (use [Core] for missing required skills and [Bonus] for preferred skills). If the candidate's resume mentions related or partial experience, note how to bridge from it.
3. "actionPlan":
   - Bridge from what the candidate ALREADY knows/built (e.g., extend one of their existing projects/resume items rather than starting from scratch).
   - Include at least one "resume" step with a concrete example bullet or keyword rewrite tailored to their real internship/project and this job's wording.`;

      const userPrompt = `CANDIDATE PROFILE & RESUME:
- Degree/Branch: ${student.degree || "Unspecified"} / ${student.branch || "Unspecified"} (Grad ${student.graduationYear || "Unspecified"}, CGPA ${student.cgpa ?? "Unspecified"})
- Target Roles: ${student.targetRoles.length > 0 ? student.targetRoles.join(", ") : "None listed"}
- All Profile Skills: ${student.skills.length > 0 ? student.skills.join(", ") : "None listed"}
- Projects: ${projectDetails}
- Experience: ${experienceDetails}
- Resume Text Excerpt: ${resumeExcerpt || "No resume uploaded"}

DETERMINISTIC SCORES & COMPARISON FOR ${opp.title} AT ${opp.employer}:
- Scores: Skills ${skillsScore}/40, Academic ${academicFitScore}/15, Preferences ${preferencesScore}/15, Eligible: ${baseResult.isEligible}
- Matched Skills: ${matchedSkills.join(", ") || "None"}
- Missing Core Skills: ${missingRequiredSkills.join(", ") || "None"}
- Missing Preferred Skills: ${missingPreferredSkills.join(", ") || "None"}
- Job Description: ${cleanDesc || "No detailed description provided."}`;

      const content = await callGroqJson(systemPrompt, userPrompt);
      if (content) {
        const parsed = GroqNarrativeSchema.parse(JSON.parse(content));
        built = {
          roleInterestScore:
            typeof parsed.roleInterestScore === "number"
              ? Math.round(parsed.roleInterestScore)
              : initialRoleScore,
          strengths: parsed.strengths.length > 0 ? parsed.strengths : built.strengths,
          gaps: parsed.gaps.length > 0 ? parsed.gaps : built.gaps,
          actionPlan: parsed.actionPlan.length > 0 ? parsed.actionPlan : built.actionPlan,
          summary: parsed.summary || built.summary,
          poweredBy: "groq",
        };
      }
    } catch (err) {
      console.warn("[skillGapAnalyzer] Narrative generation failed, using deterministic fallback:", err);
    }

    narrative = {
      expiresAt: Date.now() + NARRATIVE_CACHE_TTL_MS,
      ...built,
    };
    NARRATIVE_CACHE.set(narrativeKey, narrative);
  }

  const roleInterestScore = narrative.roleInterestScore;
  const overallScore = baseResult.isEligible
    ? Math.min(100, Math.max(10, skillsScore + roleInterestScore + academicFitScore + preferencesScore))
    : baseResult.overallScore;

  const matchBand: OpportunityMatchResult["matchBand"] = !baseResult.isEligible
    ? "INELIGIBLE"
    : overallScore >= 75
    ? "STRONG_MATCH"
    : overallScore >= 50
    ? "MODERATE_MATCH"
    : "GROWTH_MATCH";

  return {
    ...baseResult,
    overallScore,
    matchBand,
    breakdown: {
      skillsScore,
      roleInterestScore,
      academicFitScore,
      preferencesScore,
    },
    skillAnalysis: {
      matchedRequiredSkills: matchedSkills,
      missingRequiredSkills,
      matchedPreferredSkills: [],
      skillsScore,
    },
    missingPreferredSkills,
    strengths: narrative.strengths,
    gaps: narrative.gaps,
    actionPlan: narrative.actionPlan,
    summary: narrative.summary,
    reasons: narrative.strengths.length > 0 ? narrative.strengths : baseResult.reasons,
    poweredBy: jobReqs.poweredBy === "groq" || narrative.poweredBy === "groq" ? "groq" : "deterministic",
  };
}
