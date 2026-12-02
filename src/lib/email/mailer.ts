import type { NextRequest } from "next/server";

function hasValidKey(val: string | undefined, placeholder: string): boolean {
  const key = val?.trim();
  return Boolean(key && key !== placeholder);
}

export function isEmailServiceConfigured(): boolean {
  return (
    hasValidKey(process.env.BREVO_API_KEY, "xkeysib-your_brevo_api_key_here") ||
    hasValidKey(process.env.RESEND_API_KEY, "re_your_resend_api_key_here")
  );
}

export function getAppBaseUrl(req?: NextRequest): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  if (req) {
    const host =
      req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
      req.headers.get("host")?.trim();
    const proto =
      req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
      (host?.includes("localhost") || host?.startsWith("127.") ? "http" : "https");
    if (host) {
      return `${proto}://${host}`;
    }
  }

  return "http://localhost:3000";
}

function parseSender(rawFrom: string | undefined): { name: string; email: string } {
  const raw = rawFrom?.trim() || "";
  const match = raw.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].replace(/^["']|["']$/g, "").trim() || "CareerLaunch",
      email: match[2].trim(),
    };
  }
  if (raw.includes("@")) {
    return { name: "CareerLaunch", email: raw };
  }
  return { name: "CareerLaunch", email: "onboarding@resend.dev" };
}

export async function sendAuthEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ sent: boolean; provider: "brevo" | "resend" | "console" }> {
  // 1. Brevo REST API (works with a verified Gmail — no custom domain required)
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  if (hasValidKey(brevoKey, "xkeysib-your_brevo_api_key_here") && brevoKey) {
    const sender = parseSender(process.env.EMAIL_FROM);
    try {
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": brevoKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender,
          to: [{ email: params.to }],
          subject: params.subject,
          htmlContent: params.html,
          textContent: params.text,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error(`[Mailer] Brevo API failed (${res.status}):`, errText);
        return { sent: false, provider: "brevo" };
      }

      return { sent: true, provider: "brevo" };
    } catch (err) {
      console.error("[Mailer] Error sending email via Brevo:", err);
      return { sent: false, provider: "brevo" };
    }
  }

  // 2. Resend REST API fallback
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (hasValidKey(resendKey, "re_your_resend_api_key_here") && resendKey) {
    const from = process.env.EMAIL_FROM?.trim() || "CareerLaunch <onboarding@resend.dev>";
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [params.to],
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error(`[Mailer] Resend API failed (${res.status}):`, errText);
        return { sent: false, provider: "resend" };
      }

      return { sent: true, provider: "resend" };
    } catch (err) {
      console.error("[Mailer] Error sending email via Resend:", err);
      return { sent: false, provider: "resend" };
    }
  }

  // 3. Dev console fallback
  console.info(`[Mailer][DEV] To: ${params.to} | Subject: ${params.subject}\n${params.text}`);
  return { sent: false, provider: "console" };
}
