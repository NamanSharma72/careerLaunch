export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import { z } from "zod";
import { requireAuth, handleAuthError } from "@/lib/auth-guard";
import { opportunityQueryService } from "@/lib/services/opportunities/opportunityQueryService";

const StringListItem = z.union([
  z.string(),
  z.object({ text: z.string() }).transform((v) => v.text),
  z.object({ point: z.string() }).transform((v) => v.point),
]);

const SummarySchema = z.object({
  tldr: z.string().min(10),
  responsibilities: z.array(StringListItem).default([]),
  mustHave: z.array(StringListItem).default([]),
  niceToKnow: z.array(StringListItem).default([]),
});

export interface RoleSummaryResult {
  tldr: string;
  responsibilities: string[];
  mustHave: string[];
  niceToKnow: string[];
  poweredBy: "groq" | "deterministic";
}

const summaryCache = new Map<string, RoleSummaryResult>();

const BOILERPLATE_RE =
  /equal opportunity|affirmative action|reasonable accommodation|disability|veteran status|we are committed to diversity|million learners|enterprise customers|now one company|mission-driven|founded in \d{4}|about the company|who we are/i;

function splitLinesAndSentences(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[•▪◦●]/g, "\n")
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.replace(/^[-*\d.)\s]+/, "").trim())
    .filter((s) => s.length >= 20 && s.length <= 240 && !BOILERPLATE_RE.test(s));
}

function extractSectionText(fullText: string, headingPattern: RegExp): string {
  const lines = fullText.replace(/\r\n/g, "\n").split("\n");
  const stopHeading =
    /^(about us|about the company|responsibilities|what you['’]ll do|what you will do|your role|key responsibilities|requirements|qualifications|what you bring|who you are|preferred qualifications|nice to have|benefits|perks|compensation)\b[:\s]*$/i;

  let capturing = false;
  const collected: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (headingPattern.test(line)) {
      capturing = true;
      continue;
    }
    if (capturing && line.length < 60 && stopHeading.test(line)) {
      break;
    }
    if (capturing) {
      collected.push(line);
    }
  }
  return collected.join("\n");
}

function buildDeterministicSummary(opp: {
  title: string;
  org: string;
  description: string;
  skills: string[];
  location?: string;
  workMode?: string;
}): RoleSummaryResult {
  const raw = (opp.description || "").trim();
  const allSentences = splitLinesAndSentences(raw);
  const used = new Set<string>();

  // 1. Pick a role-focused TL;DR (prefer sentences mentioning the role, seeking, or hands-on work)
  const roleSentence =
    allSentences.find((s) =>
      /\b(seeking a|looking for a|this role|you['’]ll lead|you will|join as|as a)\b/i.test(s)
    ) ||
    allSentences.find((s) => s.toLowerCase().includes((opp.title || "").split(" ")[0]?.toLowerCase() || "")) ||
    `${opp.title} at ${opp.org}${opp.location ? ` (${opp.location})` : ""}.`;

  used.add(roleSentence);

  // 2. Responsibilities section first, then verb-matched sentences
  const respSection = extractSectionText(
    raw,
    /^(responsibilities|what you['’]?ll do|what you will do|your role|key responsibilities|in this role)\b/i
  );
  const respFromSection = splitLinesAndSentences(respSection).filter((s) => !used.has(s));

  const respFromVerbs = allSentences.filter(
    (s) =>
      !used.has(s) &&
      /\b(build|design|develop|architect|implement|maintain|own|lead|optimize|deploy|test|collaborate with|write|manage|analyze)\b/i.test(
        s
      )
  );

  const responsibilities = (respFromSection.length > 0 ? respFromSection : respFromVerbs).slice(0, 4);
  responsibilities.forEach((s) => used.add(s));

  // 3. Requirements section first, then requirement-matched sentences (strictly excluding already used items)
  const reqSection = extractSectionText(
    raw,
    /^(requirements|qualifications|what you bring|who you are|minimum qualifications|basic qualifications|skills required|must have)\b/i
  );
  const reqFromSection = splitLinesAndSentences(reqSection).filter((s) => !used.has(s));

  const reqFromKeywords = allSentences.filter(
    (s) =>
      !used.has(s) &&
      /\b(years? of|experience (with|in)|proficient|proficiency|bachelor|master|degree|computer science|strong understanding|hands-on experience|familiarity with)\b/i.test(
        s
      )
  );

  let mustHave = (reqFromSection.length > 0 ? reqFromSection : reqFromKeywords).slice(0, 4);
  if (mustHave.length === 0 && opp.skills.length > 0) {
    mustHave = [`Required skills: ${opp.skills.slice(0, 6).join(", ")}`];
  }

  const niceToKnow: string[] = [];
  if (opp.workMode) niceToKnow.push(`Work mode: ${opp.workMode}`);
  if (opp.location) niceToKnow.push(`Location: ${opp.location}`);

  return {
    tldr: roleSentence,
    responsibilities,
    mustHave,
    niceToKnow,
    poweredBy: "deterministic",
  };
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req);
    const { id } = await context.params;

    const cached = summaryCache.get(id);
    if (cached && cached.poweredBy === "groq") {
      return NextResponse.json({ success: true, summary: cached });
    }

    const opp = await opportunityQueryService.getOpportunityById(id);
    if (!opp) {
      return NextResponse.json(
        { success: false, error: "Opportunity not found." },
        { status: 404 }
      );
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (apiKey) {
      try {
        const groq = new Groq({ apiKey });
        const truncatedDesc = (opp.description || "").slice(0, 5000);

        const completion = await groq.chat.completions.create({
          model: "llama-3.1-8b-instant",
          temperature: 0.15,
          max_tokens: 650,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You summarize job postings for engineering/business students. Ignore company marketing/About Us/EEO boilerplate. Focus strictly on the specific job role. Return ONLY valid JSON with keys: tldr (string: 1-2 sentences describing what this specific role does), responsibilities (array of 3-4 concise strings: day-to-day duties), mustHave (array of 3-4 concise strings: concrete skills, degree, and experience requirements), niceToKnow (array of 0-2 strings: team, location, or compensation/perks if mentioned).",
            },
            {
              role: "user",
              content: `Role: ${opp.title}\nCompany: ${opp.org}\nLocation: ${opp.location}\nWork Mode: ${opp.workMode}\nTagged Skills: ${(opp.skills || []).join(", ")}\n\nJob Description:\n${truncatedDesc}`,
            },
          ],
        });

        const rawContent = completion.choices?.[0]?.message?.content || "{}";
        const parsed = SummarySchema.safeParse(JSON.parse(rawContent));
        if (parsed.success) {
          const result: RoleSummaryResult = {
            ...parsed.data,
            poweredBy: "groq",
          };
          summaryCache.set(id, result);
          return NextResponse.json({ success: true, summary: result });
        }
      } catch (aiErr) {
        console.warn("[Opportunity Summary API] Groq failed, using deterministic fallback:", aiErr);
      }
    }

    const fallback = buildDeterministicSummary(opp);
    return NextResponse.json({ success: true, summary: fallback });
  } catch (error) {
    return handleAuthError(error);
  }
}
