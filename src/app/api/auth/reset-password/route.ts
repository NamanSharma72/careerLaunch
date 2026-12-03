import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth-utils";

const resetSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = resetSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const { token, password } = result.data;
    const now = new Date();

    const tokenRecord = await prisma.verificationToken.findUnique({
      where: { token },
    });

    if (!tokenRecord || tokenRecord.type !== "password_reset" || tokenRecord.used) {
      return NextResponse.json(
        { success: false, error: "Invalid or previously used reset token." },
        { status: 400 }
      );
    }

    if (tokenRecord.expiresAt < now) {
      return NextResponse.json(
        { success: false, error: "This password reset link has expired. Please request a new one." },
        { status: 400 }
      );
    }

    const newHash = await hashPassword(password);

    await prisma.user.update({
      where: { id: tokenRecord.userId },
      data: { passwordHash: newHash },
    });

    await prisma.verificationToken.update({
      where: { id: tokenRecord.id },
      data: { used: true },
    });

    // Invalidate existing sessions on password change
    await prisma.session.deleteMany({
      where: { userId: tokenRecord.userId },
    });

    // Keep local db.json user/session fallback in sync if present
    try {
      const { readDb, writeDb } = await import("@/lib/db");
      const db = readDb();
      let changed = false;
      const fileUser = (db.users || []).find((u) => u.id === tokenRecord.userId);
      if (fileUser) {
        fileUser.passwordHash = newHash;
        changed = true;
      }
      if (Array.isArray(db.sessions)) {
        const before = db.sessions.length;
        db.sessions = db.sessions.filter((s) => s.userId !== tokenRecord.userId);
        if (db.sessions.length !== before) changed = true;
      }
      if (changed) writeDb(db);
    } catch {
      // Ignore on read-only deployment filesystems
    }

    return NextResponse.json({
      success: true,
      message: "Your password has been reset successfully. Please sign in with your new password.",
      redirectTo: "/login",
    });
  } catch (error) {
    console.error("Reset password API error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to reset password." },
      { status: 500 }
    );
  }
}
