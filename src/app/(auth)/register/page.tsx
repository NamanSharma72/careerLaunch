"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Lock,
  Mail,
  User as UserIcon,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { PillButton } from "@/components/ui/pill-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { evaluatePasswordStrength } from "@/lib/auth-utils";
import { cn } from "@/lib/utils";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");

  // Form fields (prefill from homepage teaser if provided)
  const [name, setName] = React.useState(searchParams.get("name") || "");
  const [email, setEmail] = React.useState(searchParams.get("email") || "");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [termsAccepted, setTermsAccepted] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);

  // Status
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const passwordStrength = evaluatePasswordStrength(password);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (passwordStrength.score < 2) {
      setError("Please choose a stronger password before proceeding.");
      return;
    }

    if (!termsAccepted) {
      setError("You must agree to the Terms of Service and Privacy Policy.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role: "student",
          termsAccepted: true,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Registration failed. Please try again.");
        setLoading(false);
        return;
      }

      // Successful registration -> route to verification notice if required, else redirect target or onboarding
      if (data.requiresEmailVerification) {
        router.push(data.redirectTo || "/login?verify=sent");
      } else {
        router.push(redirectTarget || data.redirectTo || "/onboarding");
      }
    } catch {
      setError("An unexpected network error occurred. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-4">
      {error && (
        <div className="p-3 rounded-xl border border-danger/50 bg-danger/15 text-foreground text-xs flex items-center gap-2.5">
          <AlertCircle className="size-4 text-danger shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleRegister} className="space-y-3.5">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Create Your Account
          </h1>
          <p className="text-xs text-muted-foreground">
            Set up your CareerLaunch workspace for job discovery, Skill Gap, ATS checks, and Interview Prep.
          </p>
        </div>

          {/* Full Name */}
          <div className="space-y-1.5">
            <Label htmlFor="reg-name" className="text-xs font-semibold text-foreground/85 uppercase tracking-wider">
              Full Name
            </Label>
            <div className="relative">
              <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                id="reg-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="pl-10 h-11 bg-white/[0.05] border-border text-foreground placeholder:text-muted-foreground/80 rounded-xl focus:border-ring"
              />
            </div>
          </div>

          {/* Email Address */}
          <div className="space-y-1.5">
            <Label htmlFor="reg-email" className="text-xs font-semibold text-foreground/85 uppercase tracking-wider">
              Email Address
            </Label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@university.edu"
                className="pl-10 h-11 bg-white/[0.05] border-border text-foreground placeholder:text-muted-foreground/80 rounded-xl focus:border-ring"
              />
            </div>
          </div>

          {/* Password with Strength Meter */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="reg-password" className="text-xs font-semibold text-foreground/85 uppercase tracking-wider">
                Password
              </Label>
              {password.length > 0 && (
                <span
                  className="text-xs font-semibold"
                  style={{ color: passwordStrength.color }}
                >
                  {passwordStrength.label}
                </span>
              )}
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters"
                className="pl-10 pr-10 h-11 bg-white/[0.05] border-border text-foreground placeholder:text-muted-foreground/80 rounded-xl focus:border-ring"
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

            {/* Password Strength Meter Bars */}
            {password.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((index) => (
                    <div
                      key={index}
                      className="h-1 rounded-full transition-all duration-300"
                      style={{
                        backgroundColor:
                          index <= passwordStrength.score - 1
                            ? passwordStrength.color
                            : "var(--border)",
                      }}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground pt-0.5">
                  <span className={cn(passwordStrength.checks.length && "text-success")}>
                    ✓ 8+ chars
                  </span>
                  <span
                    className={cn(
                      passwordStrength.checks.hasUppercase &&
                        passwordStrength.checks.hasLowercase &&
                        "text-success"
                    )}
                  >
                    ✓ Upper & lowercase
                  </span>
                  <span className={cn(passwordStrength.checks.hasNumber && "text-success")}>
                    ✓ Number
                  </span>
                  <span className={cn(passwordStrength.checks.hasSpecial && "text-success")}>
                    ✓ Symbol
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <Label htmlFor="reg-confirm" className="text-xs font-semibold text-foreground/85 uppercase tracking-wider">
              Confirm Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                id="reg-confirm"
                type={showPassword ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="pl-10 h-11 bg-white/[0.05] border-border text-foreground placeholder:text-muted-foreground/80 rounded-xl focus:border-ring"
              />
            </div>
            {confirmPassword.length > 0 && confirmPassword !== password && (
              <p className="text-[11px] text-danger">Passwords do not match.</p>
            )}
          </div>

          {/* Terms and Conditions Checkbox */}
          <div className="flex items-start gap-3 pt-1">
            <input
              id="terms"
              type="checkbox"
              required
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="size-4 mt-0.5 rounded-sm border-sky/30 bg-white/5 text-amber accent-amber cursor-pointer"
            />
            <label htmlFor="terms" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
              I agree to the{" "}
              <span className="text-link underline underline-offset-2">Terms of Service</span> and{" "}
              <span className="text-link underline underline-offset-2">Privacy Policy</span>, and consent to career readiness credential verification.
            </label>
          </div>

          {/* Submit Button */}
          <PillButton
            type="submit"
            variant="primary"
            size="lg"
            disabled={loading}
            className="w-full justify-center text-sm font-semibold shadow-lg shadow-primary/20 cursor-pointer mt-2"
          >
            {loading ? "Creating Account..." : "Complete Registration"}
          </PillButton>

          <p className="text-center text-xs text-muted-foreground pt-2">
            Already have an account?{" "}
            <Link
              href={redirectTarget ? `/login?redirect=${encodeURIComponent(redirectTarget)}` : "/login"}
              className="text-link hover:underline font-semibold"
            >
              Sign In
            </Link>
          </p>
        </form>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <React.Suspense fallback={<div className="min-h-[420px] flex items-center justify-center text-muted-foreground">Loading registration...</div>}>
      <RegisterForm />
    </React.Suspense>
  );
}
