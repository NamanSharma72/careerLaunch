export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { readDb, writeDb, StudentProfile } from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/auth-guard";
import { profileService } from "@/lib/services/student/profileService";
import { extendedProfileService } from "@/lib/services/student/extendedProfileService";
import { prisma } from "@/lib/prisma";

// GET: Student profile (hydrated from Supabase PostgreSQL + db.json fallback)
export async function GET(req: NextRequest) {
  try {
    const { user } = await requireRole(["student"], req);
    const db = readDb();
    let profile = db.studentProfiles.find((p) => p.userId === user.id);

    if (!profile) {
      profile = {
        userId: user.id,
        skills: [],
        projects: [],
        experience: [],
        certifications: [],
        achievements: [],
        updatedAt: new Date().toISOString(),
      };
      db.studentProfiles.push(profile);
      try {
        writeDb(db);
      } catch {
        // ignore read-only FS
      }
    }

    // Hydrate from Supabase PostgreSQL (canonical profileService, extendedProfileService & Resume)
    try {
      const [canonProfile, canonSkills, canonProjects, canonExp, rawDbProfile, activeResume] =
        await Promise.all([
          profileService.getProfile(user.id).catch(() => null),
          extendedProfileService.getStudentSkills(user.id).catch(() => []),
          extendedProfileService.getProjects(user.id).catch(() => []),
          extendedProfileService.getExperiences(user.id).catch(() => []),
          (prisma.studentProfile as any).findUnique({ where: { userId: user.id } }).catch(() => null),
          prisma.resume
            .findFirst({
              where: { studentId: user.id },
              orderBy: { createdAt: "desc" },
              include: {
                versions: {
                  where: { isActive: true },
                  orderBy: { uploadedAt: "desc" },
                  take: 1,
                },
              },
            })
            .catch(() => null),
        ]);

      if (canonProfile) {
        profile = {
          ...profile,
          phone: profile.phone ?? canonProfile.phone ?? undefined,
          bio: profile.bio ?? canonProfile.bio ?? undefined,
          location: profile.location ?? canonProfile.location ?? undefined,
          institution: profile.institution ?? canonProfile.college ?? undefined,
          department: profile.department ?? canonProfile.branch ?? undefined,
          degree: profile.degree ?? canonProfile.degree ?? undefined,
          graduationYear: profile.graduationYear ?? canonProfile.graduationYear ?? undefined,
          cgpa: profile.cgpa ?? canonProfile.cgpa ?? undefined,
          portfolioUrl: profile.portfolioUrl ?? canonProfile.portfolioUrl ?? undefined,
          githubUrl: profile.githubUrl ?? canonProfile.githubUrl ?? undefined,
          linkedinUrl: profile.linkedinUrl ?? canonProfile.linkedinUrl ?? undefined,
        };
      }

      if (rawDbProfile) {
        if (Array.isArray(rawDbProfile.certifications) && rawDbProfile.certifications.length > 0) {
          profile.certifications = rawDbProfile.certifications;
        }
        if (Array.isArray(rawDbProfile.achievements) && rawDbProfile.achievements.length > 0) {
          profile.achievements = rawDbProfile.achievements;
        }
      }

      if (canonSkills.length > 0) {
        const existingNames = new Set(
          (profile.skills || []).map((s) => s.name.trim().toLowerCase())
        );
        const mergedSkills = [...(profile.skills || [])];
        for (const s of canonSkills) {
          const key = s.name.trim().toLowerCase();
          if (!existingNames.has(key)) {
            existingNames.add(key);
            mergedSkills.push({
              id: s.id,
              name: s.name,
              category:
                s.category === "soft" || s.category === "non-technical"
                  ? "non-technical"
                  : "technical",
              level: (s.proficiency as any) || "intermediate",
              status: s.verificationState === "VERIFIED" ? "verified" : "self_declared",
            });
          }
        }
        profile.skills = mergedSkills;
      }

      if (canonProjects.length > 0) {
        profile.projects = canonProjects.map((p) => ({
          id: p.id,
          title: p.title,
          description: p.description || "",
          technologies: p.technologies || [],
          githubUrl: p.repoUrl || undefined,
          deploymentUrl: p.liveUrl || undefined,
        }));
      }

      if (canonExp.length > 0) {
        profile.experience = canonExp.map((e) => ({
          id: e.id,
          role: e.title,
          company: e.company,
          location: e.location || undefined,
          startDate: e.startDate ? String(e.startDate).slice(0, 7) : "",
          endDate: e.endDate ? String(e.endDate).slice(0, 7) : undefined,
          current: e.isCurrent,
          description: e.description || "",
        }));
      }

      const activeVer = activeResume?.versions?.[0];
      if (activeVer) {
        const parsedObj = (activeVer.parsedData as any) || {};
        profile.resume = {
          fileName: activeVer.originalFileName,
          fileSize: activeVer.fileSize,
          mimeType: activeVer.mimeType,
          uploadedAt: activeVer.uploadedAt.toISOString(),
          dataUrl: parsedObj.dataUrl || "",
        };
      }
    } catch {
      // Fallback to file profile as-is
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
      },
      profile,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

// PUT: Update student profile (persists to Supabase PostgreSQL + db.json fallback)
export async function PUT(req: NextRequest) {
  try {
    const { user } = await requireRole(["student"], req);
    const body = await req.json();
    const db = readDb();

    let profile = db.studentProfiles.find((p) => p.userId === user.id);
    const now = new Date().toISOString();

    if (!profile) {
      profile = {
        userId: user.id,
        skills: [],
        projects: [],
        experience: [],
        certifications: [],
        achievements: [],
        updatedAt: now,
      };
      db.studentProfiles.push(profile);
    }

    const {
      name,
      phone,
      bio,
      location,
      institution,
      department,
      degree,
      graduationYear,
      cgpa,
      avatarUrl,
      portfolioUrl,
      githubUrl,
      leetcodeUrl,
      linkedinUrl,
      skills,
      projects,
      experience,
      certifications,
      achievements,
      resume,
    } = body;

    if (name) {
      const dbUser = db.users.find((u) => u.id === user.id);
      if (dbUser) dbUser.name = name;
    }

    if (phone !== undefined) profile.phone = phone;
    if (bio !== undefined) profile.bio = bio;
    if (location !== undefined) profile.location = location;
    if (institution !== undefined) profile.institution = institution;
    if (department !== undefined) profile.department = department;
    if (degree !== undefined) profile.degree = degree;
    if (graduationYear !== undefined && graduationYear !== "") profile.graduationYear = Number(graduationYear);
    if (cgpa !== undefined && cgpa !== "") profile.cgpa = Number(cgpa);
    if (avatarUrl !== undefined) {
      profile.avatarUrl = avatarUrl;
      const dbUser = db.users.find((u) => u.id === user.id);
      if (dbUser) dbUser.avatarUrl = avatarUrl;
    }
    if (portfolioUrl !== undefined) profile.portfolioUrl = portfolioUrl;
    if (githubUrl !== undefined) profile.githubUrl = githubUrl;
    if (leetcodeUrl !== undefined) profile.leetcodeUrl = leetcodeUrl;
    if (linkedinUrl !== undefined) profile.linkedinUrl = linkedinUrl;

    if (Array.isArray(skills)) profile.skills = skills;
    if (Array.isArray(projects)) profile.projects = projects;
    if (Array.isArray(experience)) profile.experience = experience;
    if (Array.isArray(certifications)) profile.certifications = certifications;
    if (Array.isArray(achievements)) profile.achievements = achievements;
    if (resume !== undefined) profile.resume = resume;

    profile.updatedAt = now;
    try {
      writeDb(db);
    } catch {
      // ignore read-only FS in serverless deployments
    }

    // Sync everything to Supabase PostgreSQL
    try {
      await profileService.updateProfile(user.id, {
        phone: phone ?? undefined,
        bio: bio ?? undefined,
        location: location ?? undefined,
        college: institution ?? undefined,
        branch: department ?? undefined,
        degree: degree ?? undefined,
        graduationYear:
          graduationYear !== undefined && graduationYear !== "" ? Number(graduationYear) : undefined,
        cgpa: cgpa !== undefined && cgpa !== "" ? Number(cgpa) : undefined,
        portfolioUrl: portfolioUrl ?? undefined,
        githubUrl: githubUrl ?? undefined,
        linkedinUrl: linkedinUrl ?? undefined,
        source: "STUDENT",
        confirmed: true,
      });

      const dbProfile = await (prisma.studentProfile as any)
        .findUnique({ where: { userId: user.id } })
        .catch(() => null);

      if (dbProfile) {
        // Persist certifications & achievements JSON columns on StudentProfile
        if (Array.isArray(certifications) || Array.isArray(achievements)) {
          await (prisma.studentProfile as any)
            .update({
              where: { id: dbProfile.id },
              data: {
                ...(Array.isArray(certifications) ? { certifications } : {}),
                ...(Array.isArray(achievements) ? { achievements } : {}),
              },
            })
            .catch(() => {});
        }

        // Sync Projects to Supabase StudentProject table
        if (Array.isArray(projects)) {
          await prisma.studentProject
            .deleteMany({ where: { studentProfileId: dbProfile.id } })
            .catch(() => {});
          if (projects.length > 0) {
            await prisma.studentProject
              .createMany({
                data: projects
                  .filter((p: any) => p?.title?.trim())
                  .map((p: any) => ({
                    studentProfileId: dbProfile.id,
                    title: String(p.title).trim(),
                    description: p.description || "",
                    technologies: Array.isArray(p.technologies) ? p.technologies : [],
                    repoUrl: p.githubUrl || null,
                    liveUrl: p.deploymentUrl || null,
                    source: "STUDENT_ENTERED" as any,
                  })),
              })
              .catch(() => {});
          }
        }

        // Sync Experience to Supabase StudentExperience table
        if (Array.isArray(experience)) {
          await prisma.studentExperience
            .deleteMany({ where: { studentProfileId: dbProfile.id } })
            .catch(() => {});
          if (experience.length > 0) {
            await prisma.studentExperience
              .createMany({
                data: experience
                  .filter((e: any) => e?.role?.trim() || e?.company?.trim())
                  .map((e: any) => ({
                    studentProfileId: dbProfile.id,
                    title: String(e.role || "Role").trim(),
                    company: String(e.company || "Company").trim(),
                    location: e.location || null,
                    startDate: e.startDate ? new Date(`${e.startDate}-01`) : null,
                    endDate: e.endDate && !e.current ? new Date(`${e.endDate}-01`) : null,
                    isCurrent: Boolean(e.current),
                    description: e.description || null,
                    source: "STUDENT_ENTERED" as any,
                  })),
              })
              .catch(() => {});
          }
        }
      }

      // Sync Skills to Supabase StudentSkill table
      if (Array.isArray(skills)) {
        const existingSkills = await extendedProfileService.getStudentSkills(user.id).catch(() => []);
        const incomingNames = new Set(skills.map((s: any) => String(s.name || "").trim().toLowerCase()));
        const existingByName = new Map(
          existingSkills.map((ex) => [ex.name.trim().toLowerCase(), ex])
        );

        const removals = existingSkills
          .filter((ex) => !incomingNames.has(ex.name.trim().toLowerCase()))
          .map((ex) => extendedProfileService.removeStudentSkill(user.id, ex.id).catch(() => {}));

        await Promise.all(removals);

        const additions = skills
          .filter((s: any) => {
            const key = String(s?.name || "").trim().toLowerCase();
            if (!key) return false;
            const existing = existingByName.get(key);
            return !existing || (s.level && existing.proficiency !== s.level);
          })
          .map((s: any) =>
            extendedProfileService
              .addOrUpdateStudentSkill(user.id, {
                name: s.name.trim(),
                proficiency: s.level || "intermediate",
                source: "STUDENT_ENTERED",
                confirmed: true,
              })
              .catch(() => {})
          );

        await Promise.all(additions);
      }

      // Sync Resume to Supabase Resume + ResumeVersion tables
      if (resume !== undefined) {
        let parentResume = await prisma.resume
          .findFirst({ where: { studentId: user.id }, orderBy: { createdAt: "desc" } })
          .catch(() => null);

        if (resume === null) {
          if (parentResume) {
            await prisma.resumeVersion
              .updateMany({
                where: { resumeId: parentResume.id, isActive: true },
                data: { isActive: false },
              })
              .catch(() => {});
          }
        } else if (resume?.fileName) {
          if (!parentResume) {
            parentResume = await prisma.resume.create({
              data: {
                studentId: user.id,
                title: "Profile Resume",
              },
            });
          }

          const prevCount = await prisma.resumeVersion.count({
            where: { resumeId: parentResume.id },
          });

          await prisma.resumeVersion.updateMany({
            where: { resumeId: parentResume.id, isActive: true },
            data: { isActive: false },
          });

          const checksum = crypto
            .createHash("sha256")
            .update(resume.dataUrl || resume.fileName)
            .digest("hex");

          await prisma.resumeVersion.create({
            data: {
              resumeId: parentResume.id,
              versionNumber: prevCount + 1,
              originalFileName: String(resume.fileName),
              mimeType: String(resume.mimeType || "application/pdf"),
              fileSize: Number(resume.fileSize || 0),
              storageKey: `profile_${user.id}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
              checksum,
              status: "ready",
              isActive: true,
              uploadedAt: resume.uploadedAt ? new Date(resume.uploadedAt) : new Date(),
              parsedAt: new Date(),
              parsedData: { dataUrl: resume.dataUrl || "" },
            },
          });
        }
      }
    } catch (syncErr) {
      console.warn("[profile/student] Supabase sync warning:", syncErr);
    }

    return NextResponse.json({
      success: true,
      profile,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
