import { prisma } from "@/lib/prisma";
import { readDb } from "@/lib/db";

export interface StoredResumePayload {
  fileName: string;
  fileSize?: number;
  mimeType?: string;
  uploadedAt?: string;
  dataUrl: string;
}

export interface ExtractedResumeText {
  text: string;
  wordCount: number;
  extractor: "pdf" | "docx" | "text";
}

/**
 * Loads the student's active uploaded resume payload from Prisma (or db.json fallback).
 */
export async function loadStudentResume(userId: string): Promise<StoredResumePayload | null> {
  try {
    const activeResume = await prisma.resume.findFirst({
      where: { studentId: userId },
      orderBy: { createdAt: "desc" },
      include: {
        versions: {
          where: { isActive: true },
          orderBy: { versionNumber: "desc" },
          take: 1,
        },
      },
    });

    const activeVer = activeResume?.versions?.[0];
    const parsedObj = (activeVer?.parsedData as Record<string, unknown> | null) || null;
    const dataUrl = typeof parsedObj?.dataUrl === "string" ? parsedObj.dataUrl : "";
    if (activeVer && dataUrl) {
      return {
        fileName: activeVer.originalFileName,
        fileSize: activeVer.fileSize,
        mimeType: activeVer.mimeType,
        uploadedAt: activeVer.uploadedAt?.toISOString?.() || undefined,
        dataUrl,
      };
    }
  } catch {
    // Fall back to db.json below
  }

  try {
    const db = readDb();
    const legacyProfile = (db.studentProfiles || []).find((p) => p.userId === userId) as
      | { resume?: StoredResumePayload | null }
      | undefined;
    if (legacyProfile?.resume?.dataUrl) {
      return legacyProfile.resume;
    }
  } catch {
    // ignore
  }

  return null;
}

function decodeDataUrlToBuffer(dataUrl: string): Buffer {
  const commaIdx = dataUrl.indexOf(",");
  const raw = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Buffer.from(raw, "base64");
}

/**
 * Extracts plain text from a base64-encoded PDF, DOCX, or text resume payload.
 */
export async function extractTextFromResumePayload(
  resume: StoredResumePayload
): Promise<ExtractedResumeText> {
  const buffer = decodeDataUrlToBuffer(resume.dataUrl);
  const lowerName = (resume.fileName || "").toLowerCase();
  const lowerMime = (resume.mimeType || "").toLowerCase();

  let rawText = "";
  let extractor: "pdf" | "docx" | "text" = "text";

  if (lowerMime.includes("pdf") || lowerName.endsWith(".pdf")) {
    extractor = "pdf";
    // Import internal parser directly to avoid pdf-parse/index.js reading ./test/data/05-versions-space.pdf in bundled runtimes
    // @ts-expect-error pdf-parse/lib/pdf-parse.js has no bundled type declarations
    const pdfMod = await import("pdf-parse/lib/pdf-parse.js");
    const pdfParse = (pdfMod as { default?: (buf: Buffer) => Promise<{ text?: string }> }).default ??
      (pdfMod as unknown as (buf: Buffer) => Promise<{ text?: string }>);
    const parsed = await pdfParse(buffer);
    rawText = parsed?.text || "";
  } else if (
    lowerMime.includes("wordprocessingml") ||
    lowerMime.includes("msword") ||
    lowerName.endsWith(".docx")
  ) {
    extractor = "docx";
    const mammothMod = await import("mammoth");
    const mammoth = mammothMod.default ?? mammothMod;
    const parsed = await mammoth.extractRawText({ buffer });
    rawText = parsed?.value || "";
  } else {
    rawText = buffer.toString("utf8");
  }

  const text = rawText.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0;

  return { text, wordCount, extractor };
}
