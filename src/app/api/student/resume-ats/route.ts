export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { requireRole, handleAuthError } from "@/lib/auth/authorization";
import { opportunityQueryService } from "@/lib/services/opportunities/opportunityQueryService";
import { loadStudentResume, extractTextFromResumePayload } from "@/lib/services/ai/resumeTextExtractor";
import { analyzeResumeAts } from "@/lib/services/ai/resumeAtsAnalyzer";
import { getFixedJobRequirements } from "@/lib/services/ai/skillGapAnalyzer";
import { personalizedJsonResponse } from "@/lib/api/response";

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireRole(["student"], req);
    const { searchParams } = new URL(req.url);
    const opportunityId = searchParams.get("opportunityId")?.trim();

    if (!opportunityId) {
      return personalizedJsonResponse(
        { success: false, error: "opportunityId query parameter is required." },
        { status: 400 }
      );
    }

    const [opp, resume] = await Promise.all([
      opportunityQueryService.getOpportunityById(opportunityId),
      loadStudentResume(user.id),
    ]);

    if (!opp) {
      return personalizedJsonResponse(
        { success: false, error: "Opportunity not found." },
        { status: 404 }
      );
    }

    if (!resume) {
      return personalizedJsonResponse({
        success: true,
        hasResume: false,
        opportunity: { id: opp.id, title: opp.title, org: opp.org },
      });
    }

    const extracted = await extractTextFromResumePayload(resume);
    if (extracted.wordCount < 15) {
      return personalizedJsonResponse(
        {
          success: false,
          error:
            "Could not extract readable text from your uploaded resume (it may be a scanned image PDF). Please upload a text-based PDF or DOCX file.",
        },
        { status: 422 }
      );
    }

    const rawRequired: unknown[] = [
      ...(Array.isArray(opp.enrichment?.requiredSkills) ? opp.enrichment.requiredSkills : []),
      ...(Array.isArray(opp.skills) ? opp.skills : []),
    ];
    const rawPreferred: unknown[] = Array.isArray(opp.enrichment?.preferredSkills)
      ? opp.enrichment.preferredSkills
      : [];

    const fallbackRequired: string[] = Array.from(
      new Set(
        rawRequired.filter((s: unknown): s is string => typeof s === "string" && s.trim().length > 0)
      )
    );
    const fallbackPreferred: string[] = Array.from(
      new Set(
        rawPreferred.filter((s: unknown): s is string => typeof s === "string" && s.trim().length > 0)
      )
    );

    const cleanDesc = (opp.description || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 4500);

    const canonicalReqs = await getFixedJobRequirements(
      {
        id: opp.id,
        title: opp.title,
        employer: opp.org || "Company",
        description: opp.description,
        location: opp.location,
        workMode: opp.workMode,
        skills: fallbackRequired,
      },
      null,
      cleanDesc
    );

    const requiredSkills =
      canonicalReqs.requiredSkills.length > 0 ? canonicalReqs.requiredSkills : fallbackRequired;
    const preferredSkills =
      canonicalReqs.preferredSkills.length > 0 ? canonicalReqs.preferredSkills : fallbackPreferred;

    const ats = await analyzeResumeAts({
      userId: user.id,
      opportunity: {
        id: opp.id,
        title: opp.title,
        org: opp.org,
        description: opp.description || "",
        requiredSkills,
        preferredSkills,
      },
      resumeMeta: resume,
      resumeText: extracted.text,
      wordCount: extracted.wordCount,
      extractor: extracted.extractor,
    });

    return personalizedJsonResponse({
      success: true,
      hasResume: true,
      opportunity: { id: opp.id, title: opp.title, org: opp.org },
      ats,
    });
  } catch (err) {
    return handleAuthError(err);
  }
}
