// src/app/api/student/saved/route.ts
export const dynamic = "force-dynamic";

import type { NextRequest } from "next/server";
import { requireRole, handleAuthError } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { personalizedJsonResponse } from "@/lib/api/response";
import { checkAndNotifyExpiredOpportunities } from "@/lib/services/notifications/deadlineNotificationService";
import * as fs from "node:fs";
import * as path from "node:path";

function readDbStore(): any {
  try {
    const dbPath = path.resolve(process.cwd(), "src/data/db.json");
    if (fs.existsSync(dbPath)) {
      return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
    }
  } catch (err) {
    console.error("[savedRoute] Failed reading db.json", err);
  }
  return { bookmarks: [], opportunities: [] };
}

function formatDeadlineInfo(deadlineVal: Date | string | null | undefined, now: number) {
  let deadlineAlert: string | null = "Rolling application";
  let isExpired = false;
  let deadlineIso: string | null = null;

  if (deadlineVal) {
    const deadlineTime = new Date(deadlineVal).getTime();
    if (!isNaN(deadlineTime)) {
      deadlineIso = new Date(deadlineTime).toISOString();
      const diffHours = Math.round((deadlineTime - now) / (1000 * 60 * 60));
      if (diffHours < 0) {
        isExpired = true;
        deadlineAlert = "Deadline passed";
      } else if (diffHours <= 24) {
        deadlineAlert = "Closes today";
      } else {
        const days = Math.ceil(diffHours / 24);
        deadlineAlert = `Closes in ${days} days`;
      }
    }
  }

  return { deadlineAlert, isExpired, deadlineIso };
}

/**
 * GET /api/student/saved
 * Retrieves bookmarked/saved opportunities for the authenticated student from Supabase PostgreSQL
 * and merges/backfills any legacy db.json bookmarks so pre-migration saves are never lost.
 */
export async function GET(req: NextRequest) {
  try {
    const { user } = await requireRole(["student"], req);
    const now = Date.now();

    await checkAndNotifyExpiredOpportunities(user.id).catch(() => {});

    // 1. Query Supabase Bookmark table + Application(status='saved')
    let prismaBookmarks: any[] = [];
    let savedApps: any[] = [];
    try {
      [prismaBookmarks, savedApps] = await Promise.all([
        (prisma as any).bookmark
          .findMany({
            where: { userId: user.id },
            include: { opportunity: true },
            orderBy: { createdAt: "desc" },
          })
          .catch(() => []),
        prisma.application
          .findMany({
            where: { userId: user.id, status: "saved" },
            include: { opportunity: true },
            orderBy: { createdAt: "desc" },
          })
          .catch(() => []),
      ]);
    } catch {
      prismaBookmarks = [];
      savedApps = [];
    }

    // 2. One-time migration: only backfill from db.json if user has 0 rows in Supabase Bookmark table
    const db = readDbStore();
    const legacyBookmarks = (db.bookmarks || []).filter((b: any) => b.userId === user.id);

    if (prismaBookmarks.length === 0 && legacyBookmarks.length > 0) {
      try {
        await (prisma as any).bookmark.createMany({
          data: legacyBookmarks.map((b: any) => ({
            userId: user.id,
            opportunityId: b.opportunityId,
          })),
          skipDuplicates: true,
        });
        prismaBookmarks = await (prisma as any).bookmark
          .findMany({
            where: { userId: user.id },
            include: { opportunity: true },
            orderBy: { createdAt: "desc" },
          })
          .catch(() => []);
      } catch {
        // Ignore if opportunityId doesn't exist in PostgreSQL Opportunity table
      }
    }

    const seenOppIds = new Set<string>();
    const saved: any[] = [];

    for (const bm of [...prismaBookmarks, ...savedApps]) {
      const opp = bm.opportunity;
      if (!opp || seenOppIds.has(opp.id)) continue;
      seenOppIds.add(opp.id);

      const { deadlineAlert, isExpired, deadlineIso } = formatDeadlineInfo(
        opp.applicationDeadline || opp.deadline,
        now
      );

      const locationStr = opp.locationCity
        ? `${opp.locationCity}${opp.locationState ? `, ${opp.locationState}` : ""}`
        : opp.locationCountry || opp.location || "India";

      saved.push({
        bookmarkId: bm.id,
        savedAt: bm.createdAt.toISOString(),
        opportunity: {
          id: opp.id,
          title: opp.title,
          org: opp.organizationName || opp.org || "Company",
          employer: opp.organizationName || opp.org || "Company",
          location: locationStr,
          workMode: opp.workMode,
          workplaceType: opp.workMode,
          status: opp.lifecycleStatus === "removed" ? "closed" : opp.lifecycleStatus || "active",
          applicationUrl: opp.sourceUrl || opp.applicationUrl || "",
          deadline: deadlineIso,
          deadlineAlert,
          isExpired,
        },
      });
    }

    // 3. Fallback to legacy db.json bookmarks only if Supabase Bookmark table had none
    if (prismaBookmarks.length === 0) {
      for (const bm of legacyBookmarks) {
        if (seenOppIds.has(bm.opportunityId)) continue;
        const opp = (db.opportunities || []).find((o: any) => o.id === bm.opportunityId);
        if (!opp) continue;
        seenOppIds.add(opp.id);

        const { deadlineAlert, isExpired, deadlineIso } = formatDeadlineInfo(opp.deadline, now);

        saved.push({
          bookmarkId: bm.id,
          savedAt: bm.savedAt,
          opportunity: {
            id: opp.id,
            title: opp.title,
            org: opp.org || opp.employer || "Company",
            employer: opp.org || opp.employer || "Company",
            location: opp.location || "India",
            workMode: opp.workMode,
            workplaceType: opp.workMode,
            status: opp.status || "active",
            applicationUrl: opp.sourceUrl || opp.applicationUrl || "",
            deadline: deadlineIso,
            deadlineAlert,
            isExpired,
          },
        });
      }
    }

    return personalizedJsonResponse({
      success: true,
      saved,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
