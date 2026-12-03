export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { z } from "zod";
import { requireRole, handleAuthError } from "@/lib/auth/authorization";
import { opportunityQueryService } from "@/lib/services/opportunities/opportunityQueryService";
import { profileService } from "@/lib/services/student/profileService";
import { extendedProfileService } from "@/lib/services/student/extendedProfileService";
import {
  generateInterviewPrepWithGroq,
  evaluateInterviewAnswerWithGroq,
} from "@/lib/services/ai/interviewPrepService";
import { personalizedJsonResponse } from "@/lib/api/response";

const EvaluateAnswerBodySchema = z.object({
  opportunityId: z.string().min(1),
  question: z.string().min(3),
  category: z.enum(["technical", "project_deep_dive", "behavioral"]).default("technical"),
  userAnswer: z.string().min(10, "Please write at least 10 characters before requesting feedback."),
});

async function loadStudentAndOppContext(userId: string, opportunityId: string) {
  const [opp, profile, skills, projects, experience, interests, preferences] = await Promise.all([
    opportunityQueryService.getOpportunityById(opportunityId),
    profileService.getProfile(userId).catch(() => null),
    extendedProfileService.getStudentSkills(userId).catch(() => []),
    extendedProfileService.getProjects(userId).catch(() => []),
    extendedProfileService.getExperiences(userId).catch(() => []),
    extendedProfileService.getCareerInterests(userId).catch(() => []),
    extendedProfileService.getPreferences(userId).catch(() => null),
  ]);

  let legacySkills: string[] = [];
  try {
    const { readDb } = await import("@/lib/db");
    const db = readDb();
    const legacyProfile = (db.studentProfiles || []).find((p) => p.userId === userId);
    legacySkills = (legacyProfile?.skills || []).map((s) => s.name).filter(Boolean);
  } catch {
    // ignore fallback read error
  }

  const allSkillNames = Array.from(
    new Set([...skills.map((s) => s.name).filter(Boolean), ...legacySkills])
  );

  return {
    opp,
    studentCtx: {
      userId,
      updatedAt: profile?.updatedAt,
      college: profile?.college,
      degree: profile?.degree,
      branch: profile?.branch,
      graduationYear: profile?.graduationYear,
      cgpa: profile?.cgpa,
      skills: allSkillNames,
      targetRoles: interests.map((i) => i.targetRole),
      projects: projects.map((p) => ({
        title: p.title,
        technologies: p.technologies || [],
        description: p.description,
      })),
      experience: experience.map((e) => ({
        title: e.title,
        company: e.company,
        description: e.description,
      })),
      preferredWorkModes: preferences?.preferredWorkModes || [],
      preferredLocations: preferences?.preferredLocations || [],
    },
  };
}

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

    const { opp, studentCtx } = await loadStudentAndOppContext(user.id, opportunityId);
    if (!opp) {
      return personalizedJsonResponse(
        { success: false, error: "Opportunity not found." },
        { status: 404 }
      );
    }

    const kit = await generateInterviewPrepWithGroq(studentCtx, {
      id: opp.id,
      title: opp.title,
      employer: opp.org || "Company",
      description: opp.description,
      location: opp.location,
      workMode: opp.workMode,
      skills: opp.skills || [],
    });

    return personalizedJsonResponse({
      success: true,
      opportunity: {
        id: opp.id,
        title: opp.title,
        org: opp.org || "Company",
        location: opp.location,
        workMode: opp.workMode,
      },
      prepKit: kit,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireRole(["student"], req);
    const body = await req.json();
    const parsed = EvaluateAnswerBodySchema.safeParse(body);

    if (!parsed.success) {
      return personalizedJsonResponse(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid request payload.",
        },
        { status: 400 }
      );
    }

    const { opportunityId, question, category, userAnswer } = parsed.data;
    const { opp, studentCtx } = await loadStudentAndOppContext(user.id, opportunityId);

    if (!opp) {
      return personalizedJsonResponse(
        { success: false, error: "Opportunity not found." },
        { status: 404 }
      );
    }

    const evaluation = await evaluateInterviewAnswerWithGroq({
      question,
      category,
      userAnswer,
      opp: {
        id: opp.id,
        title: opp.title,
        employer: opp.org || "Company",
        description: opp.description,
        location: opp.location,
        workMode: opp.workMode,
        skills: opp.skills || [],
      },
      student: studentCtx,
    });

    return personalizedJsonResponse({
      success: true,
      evaluation,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
