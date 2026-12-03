"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, AlertCircle, ArrowRight, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { PillButton } from "@/components/ui/pill-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");
  const verifySent = searchParams.get("verify") === "sent";

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [rememberMe, setRememberMe] = React.useState(true);
  const [showPassword, setShowPassword] = React.useState(false);

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = React.useState(false);
  const [resendingVerify, setResendingVerify] = React.useState(false);
  const [resendNotice, setResendNotice] = React.useState<string | null>(null);
  const [remainingAttempts, setRemainingAttempts] = React.useState<number | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = React.useState<number | null>(null);

  // Countdown timer if rate limited
  React.useEffect(() => {
    if (lockoutSeconds === null || lockoutSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockoutSeconds((prev) => (prev && prev > 1 ? prev - 1 : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutSeconds]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsVerification(false);
    setResendNotice(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Failed to sign in.");
        setNeedsVerification(data.code === "EMAIL_NOT_VERIFIED");
        if (data.remainingAttempts !== undefined) {
          setRemainingAttempts(data.remainingAttempts);
        }
        if (data.retryAfter !== undefined) {
          setLockoutSeconds(data.retryAfter);
        }
        setLoading(false);
        return;
      }

      // Successful login -> route to target or role dashboard
      const roleRoute = data.user.role === "admin" ? "/admin/dashboard" : "/student/dashboard";
      const target = redirectTarget || data.redirectTo || roleRoute;
      router.push(target);
    } catch {
      setError("Network error occurred. Please check your connection.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Sign In
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Access your personalized career telemetry and readiness workspace.
        </p>
      </div>

      {verifySent && !error && (
        <div className="p-3.5 rounded-xl border border-success/40 bg-success/10 text-foreground text-xs flex items-center gap-2.5">
          <CheckCircle2 className="size-4 text-success shrink-0" />
          <span>Account created! Please check your inbox and click the verification link before signing in.</span>
        </div>
      )}

      {/* Error or Rate Limit Alert */}
      {error && (
        <div className="p-3.5 rounded-xl border border-[#A3D977] bg-[#EAF3E2] text-[#173D32] text-xs space-y-1.5">
          <div className="flex items-start gap-2">
            {needsVerification ? (
              <Mail className="size-4 text-[#4E8C2B] shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="size-4 text-[#173D32] shrink-0 mt-0.5" />
            )}
            <span className="font-semibold leading-relaxed">{error}</span>
          </div>
          {remainingAttempts !== null && remainingAttempts > 0 && (
            <p className="text-[11px] text-[#173D32]/80 pl-6">
              You have {remainingAttempts} attempt(s) remaining before account lockout.
            </p>
          )}
          {lockoutSeconds !== null && lockoutSeconds > 0 && (
            <p className="text-[11px] text-[#173D32] font-medium pl-6">
              Account locked due to rate limiting. Retry in {lockoutSeconds}s.
            </p>
          )}
          {needsVerification && email.trim() && (
            <div className="pl-6 pt-0.5 space-y-1">
              <button
                type="button"
                disabled={resendingVerify}
                onClick={async () => {
                  setResendingVerify(true);
                  setResendNotice(null);
                  try {
                    const r = await fetch("/api/auth/verify-email", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email: email.trim(), resend: true }),
                    });
                    const d = await r.json();
                    setResendNotice(d?.message || "Verification email sent.");
                  } catch {
                    setResendNotice("Could not resend verification email right now.");
                  } finally {
                    setResendingVerify(false);
                  }
                }}
                className="text-[11px] font-bold text-[#173D32] underline underline-offset-2 hover:text-[#4E8C2B] cursor-pointer disabled:opacity-50"
              >
                {resendingVerify ? "Sending verification email..." : "Resend verification email →"}
              </button>
              {resendNotice && (
                <p className="text-[11px] text-[#173D32]/85">{resendNotice}</p>
              )}
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-5">
        {/* Email input */}
        <div className="space-y-1.5">
          <Label htmlFor="login-email" className="text-xs font-semibold text-foreground/85 uppercase tracking-wider">
            Email Address
          </Label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@university.edu"
              className="pl-10 h-11 bg-white/[0.05] border-border bg-white/[0.05] text-foreground placeholder:text-muted-foreground/80 rounded-xl focus:border-ring"
            />
          </div>
        </div>

        {/* Password input */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password" className="text-xs font-semibold text-foreground/85 uppercase tracking-wider">
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs text-link hover:underline font-medium"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="pl-10 pr-10 h-11 bg-white/[0.05] border-border bg-white/[0.05] text-foreground placeholder:text-muted-foreground/80 rounded-xl focus:border-ring"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        {/* Remember me */}
        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="size-4 rounded-sm border-sky/30 bg-white/5 text-amber accent-amber cursor-pointer"
            />
            <span>Remember this device for 7 days</span>
          </label>
        </div>

        {/* Submit */}
        <PillButton
          type="submit"
          variant="primary"
          size="lg"
          disabled={loading || (lockoutSeconds !== null && lockoutSeconds > 0)}
          className="w-full justify-center text-sm font-semibold shadow-lg shadow-primary/20 cursor-pointer"
          icon={<ArrowRight className="size-4" />}
        >
          {loading ? "Signing In..." : "Sign In to Portal"}
        </PillButton>

        <p className="text-center text-xs text-muted-foreground pt-2">
          Don&apos;t have an account yet?{" "}
          <Link
            href={redirectTarget ? `/register?redirect=${encodeURIComponent(redirectTarget)}` : "/register"}
            className="text-link hover:underline font-semibold"
          >
            Create an Account
          </Link>
        </p>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div className="min-h-[420px] flex items-center justify-center text-muted-foreground">Loading portal...</div>}>
      <LoginForm />
    </React.Suspense>
  );
}
