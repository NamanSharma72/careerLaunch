import Groq from "groq-sdk";
import { z } from "zod";
import type { GroqFitStudentContext, GroqFitOpportunityContext } from "./groqFitAnalyzer";

const InterviewQuestionSchema = z.object({
  id: z.string(),
  category: z.enum(["technical", "project_deep_dive", "behavioral"]),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  question: z.string(),
  whyAsked: z.string(),
  talkingPoints: z.array(z.string()).default([]),
  sampleOutline: z.string(),
});

const CategoryBatchSchema = z.object({
  focusTopics: z.array(z.string()).default([]),
  questions: z.array(InterviewQuestionSchema).default([]),
});

const GroqAnswerEvaluationSchema = z.object({
  score: z.number().min(1).max(10),
  strengths: z.array(z.string()).default([]),
  improvements: z.array(z.string()).default([]),
  improvedAnswer: z.string(),
});

export type InterviewQuestionCategory = "technical" | "project_deep_dive" | "behavioral";

export interface InterviewQuestionItem {
  id: string;
  category: InterviewQuestionCategory;
  difficulty: "easy" | "medium" | "hard";
  question: string;
  whyAsked: string;
  talkingPoints: string[];
  sampleOutline: string;
}

export interface InterviewPrepKit {
  opportunityId: string;
  title: string;
  employer: string;
  poweredBy: "groq" | "deterministic";
  focusTopics: string[];
  questions: InterviewQuestionItem[];
}

export interface InterviewAnswerEvaluation {
  score: number;
  strengths: string[];
  improvements: string[];
  improvedAnswer: string;
  poweredBy: "groq" | "deterministic";
}

const PREP_CACHE = new Map<string, { expiresAt: number; kit: InterviewPrepKit }>();
const PREP_CACHE_TTL_MS = 20 * 60 * 1000;
let cachedWorkingModel: string | null = null;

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

async function callGroqJson(systemPrompt: string, userPrompt: string): Promise<string | null> {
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
        temperature: 0.25,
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

function buildDeterministicPrepKit(
  student: GroqFitStudentContext,
  opp: GroqFitOpportunityContext
): InterviewPrepKit {
  const skills = (opp.skills && opp.skills.length > 0 ? opp.skills : student.skills).slice(0, 5);
  const topProject = student.projects[0]?.title || "your flagship project";
  const focusTopics = skills.length > 0
    ? [...skills, "System & Problem Solving"]
    : [opp.title, "Problem Solving", "Project Architecture", "Behavioral & Team Collaboration"];

  const technicalPrompts = [
    `How would you design and debug a core workflow for ${opp.title} at ${opp.employer}${skills[0] ? ` using ${skills[0]}` : ""}?`,
    `Walk through a challenging bug or performance bottleneck you solved recently${skills[1] ? ` with ${skills[1]}` : ""}.`,
    `How do you handle error handling, input validation, and edge cases in production code for ${opp.title}?`,
    `Explain how you would optimize slow API responses or database queries in a high-traffic feature.`,
    `How do you structure automated tests (unit, integration) for a critical module in ${opp.employer}'s stack?`,
    `Compare two competing data structures, APIs, or architectural approaches relevant to ${skills[0] || opp.title}.`,
    `How would you ensure security, authentication, and data isolation in a multi-user application?`,
    `Describe how caching works and when it can introduce subtle stale-data bugs.`,
    `How do you approach debugging an issue that only reproduces intermittently in production?`,
    `What trade-offs do you consider between code simplicity, maintainability, and raw performance?`,
  ];

  const projectPrompts = [
    `Tell me about ${topProject}. What was the hardest technical decision you made and why?`,
    `If you had to rebuild ${topProject} from scratch today, what would you change architecturally?`,
    `How did you handle data modeling and state management in ${topProject}?`,
    `What was the biggest failure or unexpected edge case you encountered while building your projects?`,
    `How did you measure or verify that your project actually worked reliably under real inputs?`,
    `Explain a trade-off you made between speed of delivery and code quality in one of your projects.`,
    `How would you scale ${topProject} to handle 100x more concurrent users or records?`,
    `Which part of your codebase are you most proud of, and how did you design it for reusability?`,
    `How did you integrate external APIs, AI models, or third-party services safely in your project?`,
    `Walk me through how you collaborated, reviewed code, or tracked milestones on a major project.`,
  ];

  const behavioralPrompts = [
    `Why are you interested in ${opp.employer} and specifically the ${opp.title} role?`,
    "Describe a time you had to learn an unfamiliar technology quickly under a tight deadline.",
    "Tell me about a time you received critical feedback on your work and how you responded.",
    "Describe a disagreement or differing technical opinion with a teammate and how you resolved it.",
    "Tell me about a situation where requirements changed mid-way through a project. How did you adapt?",
    "Describe a time you took ownership of a problem outside your assigned tasks.",
    "Tell me about a mistake or missed deadline, what caused it, and what you changed afterward.",
    "How do you prioritize multiple competing deadlines across coursework, projects, and applications?",
    "Describe a time you helped unblock a teammate or explained a complex concept simply.",
    `Where do you want to grow most during your first 90 days as a ${opp.title} at ${opp.employer}?`,
  ];

  const questions: InterviewQuestionItem[] = [
    ...technicalPrompts.map((question, i) => ({
      id: `q_tech_${i + 1}`,
      category: "technical" as const,
      difficulty: (i % 3 === 0 ? "hard" : i % 2 === 0 ? "medium" : "easy") as "easy" | "medium" | "hard",
      question,
      whyAsked: "Tests practical engineering judgment, problem-solving, and depth in the role's stack.",
      talkingPoints: [
        "Clarify assumptions and constraints before diving into details",
        "Discuss concrete trade-offs, edge cases, and failure modes",
        "Mention how you would test and verify correctness",
      ],
      sampleOutline:
        "1. Clarify requirements. 2. Propose clean design/solution. 3. Walk through edge cases & trade-offs. 4. Summarize verification.",
    })),
    ...projectPrompts.map((question, i) => ({
      id: `q_proj_${i + 1}`,
      category: "project_deep_dive" as const,
      difficulty: (i % 3 === 0 ? "hard" : "medium") as "easy" | "medium" | "hard",
      question,
      whyAsked: "Checks ownership, architectural reasoning, and depth of understanding of your own work.",
      talkingPoints: [
        `Reference concrete details from ${topProject}`,
        "Compare your chosen approach against an alternative you rejected",
        "Share measurable outcomes or lessons learned",
      ],
      sampleOutline:
        "Context & goal -> Options considered -> Decision & trade-offs -> Outcome & what you'd improve next.",
    })),
    ...behavioralPrompts.map((question, i) => ({
      id: `q_beh_${i + 1}`,
      category: "behavioral" as const,
      difficulty: (i % 2 === 0 ? "easy" : "medium") as "easy" | "medium" | "hard",
      question,
      whyAsked: "Evaluates communication, ownership, adaptability, and culture fit.",
      talkingPoints: [
        "Keep the story specific using Situation, Task, Action, Result (STAR)",
        "Focus on what YOU personally did and decided",
        "End with a clear takeaway or measurable result",
      ],
      sampleOutline: "Situation -> Task -> Specific Action you took -> Measurable Result & reflection.",
    })),
  ];

  return {
    opportunityId: opp.id,
    title: opp.title,
    employer: opp.employer,
    poweredBy: "deterministic",
    focusTopics,
    questions,
  };
}

async function generateCategoryBatch(
  category: InterviewQuestionCategory,
  count: number,
  student: GroqFitStudentContext,
  opp: GroqFitOpportunityContext,
  cleanDesc: string
): Promise<{ focusTopics: string[]; questions: InterviewQuestionItem[] }> {
  const categoryInstructions =
    category === "technical"
      ? `Generate ${count} distinct "technical" questions covering the role's core stack, system design/debugging, data structures/algorithms or domain concepts, and production best practices.`
      : category === "project_deep_dive"
      ? `Generate ${count} distinct "project_deep_dive" questions probing architecture, trade-offs, scaling, debugging, and design choices in the candidate's real projects (or realistic portfolio work if none listed).`
      : `Generate ${count} distinct "behavioral" questions covering ownership, teamwork, conflict resolution, learning agility, feedback, prioritization, and motivation for ${opp.employer}.`;

  const systemPrompt = `You are a senior technical interviewer and career coach.
${categoryInstructions}

Return ONLY valid JSON matching:
{
  "focusTopics": string[] (2-3 concise revision topics for this category),
  "questions": [
    {
      "id": string (unique e.g. "${category}_1"...),
      "category": "${category}",
      "difficulty": "easy" | "medium" | "hard",
      "question": string,
      "whyAsked": string (1 concise sentence),
      "talkingPoints": string[] (2-3 concrete hints),
      "sampleOutline": string (concise structured answer outline)
    }
  ]
}
Rules:
- Return EXACTLY ${count} questions, all with "category": "${category}".
- Keep each question distinct (no duplicates).
- Reference only projects, skills, or experience actually present in CANDIDATE PROFILE.`;

  const userPrompt = `CANDIDATE PROFILE:
- Degree/Branch: ${student.degree || "Unspecified"} / ${student.branch || "Unspecified"} (Grad ${student.graduationYear || "Unspecified"})
- Skills: ${student.skills.length > 0 ? student.skills.join(", ") : "None listed"}
- Projects: ${student.projects.length > 0 ? student.projects.slice(0, 4).map((p) => `${p.title} (${p.technologies.join(", ")})`).join("; ") : "None"}
- Experience: ${student.experience.length > 0 ? student.experience.slice(0, 3).map((e) => `${e.title} at ${e.company}`).join("; ") : "None"}

JOB POSTING:
- Title: ${opp.title}
- Company: ${opp.employer}
- Tagged Skills: ${(opp.skills || []).join(", ") || "None"}
- Description: ${cleanDesc || "No detailed description provided."}`;

  const content = await callGroqJson(systemPrompt, userPrompt);
  if (!content) {
    throw new Error("Groq returned empty content");
  }
  const parsed = CategoryBatchSchema.parse(JSON.parse(content));
  return {
    focusTopics: parsed.focusTopics,
    questions: parsed.questions.slice(0, count).map((q, idx) => ({
      ...q,
      id: `${category}_${idx + 1}`,
      category,
    })),
  };
}

/**
 * Generates a role-specific interview preparation kit (10 technical, 10 project_deep_dive, 10 behavioral)
 * tailored to the job posting and the student's actual profile, projects, and experience.
 */
export async function generateInterviewPrepWithGroq(
  student: GroqFitStudentContext,
  opp: GroqFitOpportunityContext
): Promise<InterviewPrepKit> {
  const cacheKey = `prep_v2::${student.userId}::${opp.id}::${student.projects.length}::${student.skills.length}`;
  const cached = PREP_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.kit;
  }

  const cleanDesc = (opp.description || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 3500);

  const fallback = buildDeterministicPrepKit(student, opp);

  try {
    const [techRes, projRes, behRes] = await Promise.allSettled([
      generateCategoryBatch("technical", 10, student, opp, cleanDesc),
      generateCategoryBatch("project_deep_dive", 10, student, opp, cleanDesc),
      generateCategoryBatch("behavioral", 10, student, opp, cleanDesc),
    ]);

    const techQuestions =
      techRes.status === "fulfilled" && techRes.value.questions.length > 0
        ? techRes.value.questions
        : fallback.questions.filter((q) => q.category === "technical");

    const projQuestions =
      projRes.status === "fulfilled" && projRes.value.questions.length > 0
        ? projRes.value.questions
        : fallback.questions.filter((q) => q.category === "project_deep_dive");

    const behQuestions =
      behRes.status === "fulfilled" && behRes.value.questions.length > 0
        ? behRes.value.questions
        : fallback.questions.filter((q) => q.category === "behavioral");

    const anyGroqSucceeded =
      techRes.status === "fulfilled" ||
      projRes.status === "fulfilled" ||
      behRes.status === "fulfilled";

    const focusTopics = Array.from(
      new Set([
        ...(techRes.status === "fulfilled" ? techRes.value.focusTopics : []),
        ...(projRes.status === "fulfilled" ? projRes.value.focusTopics : []),
        ...(behRes.status === "fulfilled" ? behRes.value.focusTopics : []),
      ])
    ).slice(0, 6);

    const kit: InterviewPrepKit = {
      opportunityId: opp.id,
      title: opp.title,
      employer: opp.employer,
      poweredBy: anyGroqSucceeded ? "groq" : "deterministic",
      focusTopics: focusTopics.length > 0 ? focusTopics : fallback.focusTopics,
      questions: [...techQuestions, ...projQuestions, ...behQuestions],
    };

    PREP_CACHE.set(cacheKey, { expiresAt: Date.now() + PREP_CACHE_TTL_MS, kit });
    return kit;
  } catch (err) {
    console.warn("[interviewPrepService] Groq prep generation failed, using deterministic fallback:", err);
  }

  PREP_CACHE.set(cacheKey, { expiresAt: Date.now() + PREP_CACHE_TTL_MS, kit: fallback });
  return fallback;
}

/**
 * Evaluates a student's practice interview answer with Groq AI (or deterministic rubric fallback).
 */
export async function evaluateInterviewAnswerWithGroq(params: {
  question: string;
  category: InterviewQuestionCategory;
  userAnswer: string;
  opp: GroqFitOpportunityContext;
  student: GroqFitStudentContext;
}): Promise<InterviewAnswerEvaluation> {
  const trimmed = params.userAnswer.trim();

  try {
    const systemPrompt = `You are a supportive but honest technical interviewer evaluating a candidate's practice answer.
Return ONLY valid JSON matching:
{
  "score": number (integer 1-10),
  "strengths": string[] (2-3 things done well),
  "improvements": string[] (2-3 specific ways to make the answer stronger),
  "improvedAnswer": string (a concise, natural spoken-interview answer in 4-6 clean sentences using plain prose—no markdown asterisks or long checklists)
}`;

    const userPrompt = `ROLE: ${params.opp.title} at ${params.opp.employer}
QUESTION (${params.category}): ${params.question}
CANDIDATE SKILLS: ${params.student.skills.slice(0, 10).join(", ") || "Unspecified"}
CANDIDATE'S PRACTICE ANSWER:
${trimmed}`;

    const content = await callGroqJson(systemPrompt, userPrompt);
    if (content) {
      const parsed = GroqAnswerEvaluationSchema.parse(JSON.parse(content));
      return {
        score: Math.min(10, Math.max(1, Math.round(parsed.score))),
        strengths: parsed.strengths,
        improvements: parsed.improvements,
        improvedAnswer: parsed.improvedAnswer,
        poweredBy: "groq",
      };
    }
  } catch (err) {
    console.warn("[interviewPrepService] Answer evaluation failed, using deterministic fallback:", err);
  }

  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const score = wordCount >= 60 ? 7 : wordCount >= 25 ? 6 : 4;
  return {
    score,
    strengths: [
      "You directly addressed the prompt.",
      wordCount >= 30 ? "Good level of detail in your explanation." : "Concise starting point.",
    ],
    improvements: [
      "Add concrete technical details, trade-offs, or metrics to back up your points.",
      params.category === "behavioral"
        ? "Structure your story clearly with Situation, Task, Action, and Result (STAR)."
        : "Mention edge cases, testing, or how you validated the solution.",
    ],
    improvedAnswer: `${trimmed}\n\n(Tip: Strengthen this by specifying the exact tools used, one trade-off you considered, and the measurable outcome for ${params.opp.title}.)`,
    poweredBy: "deterministic",
  };
}
