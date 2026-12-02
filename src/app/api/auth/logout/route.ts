// src/app/api/auth/logout/route.ts
export const dynamic = "force-dynamic";

import { NextResponse, type NextRequest } from "next/server";
import { destroySession, SESSION_COOKIE_NAME } from "@/lib/session";

export async function POST(req?: NextRequest) {
  await destroySession();
  const response = NextResponse.json(
    {
      success: true,
      message: "Signed out successfully.",
    },
    {
      headers: {
        "Cache-Control": "private, no-store, no-cache, must-revalidate",
        Vary: "Cookie",
      },
    }
  );

  const proto = req?.headers?.get("x-forwarded-proto");
  const isSecure =
    process.env.COOKIE_SECURE === "true"
      ? true
      : process.env.COOKIE_SECURE === "false"
      ? false
      : proto
      ? proto.split(",")[0].trim().toLowerCase() === "https"
      : process.env.NODE_ENV === "production";

  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isSecure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set("cl_role", "", {
    httpOnly: true,
    secure: isSecure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  response.headers.set("Clear-Site-Data", '"cache", "cookies", "storage"');
  return response;
}
