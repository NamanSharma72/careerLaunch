"use client";

import * as React from "react";
import Link from "next/link";
import { Compass, ShieldCheck } from "lucide-react";

export function Footer() {
  const [year, setYear] = React.useState<number>(2026);

  React.useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="w-full bg-[#173D32] text-[#EAF3E2]/80 border-t border-[#1F5243] pt-14 pb-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          {/* Brand info */}
          <div className="lg:col-span-5 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex items-center justify-center size-9 rounded-xl bg-[#A3D977] text-[#173D32] font-bold shadow-xs">
                <Compass className="size-5" />
              </div>
              <span className="font-heading font-bold text-xl tracking-tight text-[#FAFAF5]">
                Career<span className="text-[#A3D977]">Launch</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed max-w-sm text-[#EAF3E2]/75">
              Verified tech opportunities paired with diagnostic Skill Gap Analysis, PDF/DOCX ATS Resume Checks, and AI Mock Interview Prep.
            </p>
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-white/[0.06] border border-white/10 max-w-sm text-xs text-[#EAF3E2]/85">
              <ShieldCheck className="size-4 text-[#A3D977] shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Direct Source Pledge:</strong> Every listing links directly to the official employer portal with zero invented criteria.
              </span>
            </div>
          </div>

          {/* Core Tools */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-heading text-xs font-bold text-[#A3D977] uppercase tracking-wider">
              Tools
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/opportunities" className="hover:text-[#A3D977] transition-colors">
                  Explore Roles
                </Link>
              </li>
              <li>
                <Link href="/student/skill-gap" className="hover:text-[#A3D977] transition-colors">
                  Skill Gap Analysis
                </Link>
              </li>
              <li>
                <Link href="/student/skill-gap" className="hover:text-[#A3D977] transition-colors">
                  ATS Resume Check
                </Link>
              </li>
              <li>
                <Link href="/student/interview-prep" className="hover:text-[#A3D977] transition-colors">
                  Interview Prep
                </Link>
              </li>
            </ul>
          </div>

          {/* Platform */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-heading text-xs font-bold text-[#A3D977] uppercase tracking-wider">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#platform" className="hover:text-[#A3D977] transition-colors">
                  Why CareerLaunch
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-[#A3D977] transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/student/recommended" className="hover:text-[#A3D977] transition-colors">
                  Recommended for Me
                </Link>
              </li>
              <li>
                <Link href="/student/applications" className="hover:text-[#A3D977] transition-colors">
                  Application Tracker
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-heading text-xs font-bold text-[#A3D977] uppercase tracking-wider">
              Account
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/login" className="hover:text-[#A3D977] transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#A3D977] transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/student/dashboard" className="hover:text-[#A3D977] transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/student/profile" className="hover:text-[#A3D977] transition-colors">
                  My Profile
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#EAF3E2]/60">
          <div>
            © {year} CareerLaunch. All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <Link href="/" className="hover:text-[#A3D977] transition-colors">
              Privacy Policy
            </Link>
            <Link href="/" className="hover:text-[#A3D977] transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
