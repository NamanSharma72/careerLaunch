"use client";

import * as React from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, ArrowDown } from "lucide-react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function HeroCanvasStage() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const pointerRef = React.useRef({ x: 0.5, y: 0.45, active: false });
  const scrollRatioRef = React.useRef(0);

  // Real-time 60fps high-DPI procedural topographic terrain & node constellation canvas
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const drawFrame = (nowMs: number) => {
      const t = prefersReduced ? 0 : nowMs * 0.00055;
      const scrollZoom = 1 + scrollRatioRef.current * 0.35;
      const px = (pointerRef.current.x - 0.5) * 38;
      const py = (pointerRef.current.y - 0.5) * 26;

      ctx.clearRect(0, 0, width, height);

      // Deep subtle vignette gradient
      const bgGrad = ctx.createRadialGradient(
        width * 0.65 - px * 0.6,
        height * 0.36 - py * 0.6,
        20,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      bgGrad.addColorStop(0, "rgba(31, 90, 74, 0.38)");
      bgGrad.addColorStop(0.55, "rgba(15, 42, 34, 0.25)");
      bgGrad.addColorStop(1, "rgba(7, 26, 20, 0.95)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(scrollZoom, scrollZoom);
      ctx.translate(-width / 2, -height / 2);

      // Topographic kinetic ridge waves
      const lineCount = 18;
      const stepX = Math.max(24, Math.floor(width / 38));
      for (let l = 0; l < lineCount; l++) {
        const progress = l / (lineCount - 1);
        const baseY = height * (0.18 + progress * 0.72);
        const alpha = 0.05 + Math.sin(progress * Math.PI) * 0.16;

        ctx.beginPath();
        ctx.strokeStyle =
          l % 4 === 0
            ? `rgba(163, 217, 119, ${alpha * 1.45})`
            : `rgba(234, 243, 226, ${alpha * 0.55})`;
        ctx.lineWidth = l % 4 === 0 ? 1.25 : 0.75;

        for (let x = -40; x <= width + 40; x += stepX) {
          const normX = x / Math.max(1, width);
          const wave1 = Math.sin(normX * 5.2 + t * 1.3 + l * 0.36) * 26;
          const wave2 = Math.cos(normX * 2.8 - t * 0.85 + l * 0.2) * 16;

          const dx = x - pointerRef.current.x * width;
          const dy = baseY - pointerRef.current.y * height;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const pull = Math.max(0, 1 - dist / 260) * 34;

          const y = baseY + wave1 + wave2 + (dy >= 0 ? pull : -pull) * 0.5 + py * (0.2 + progress * 0.4);
          if (x === -40) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Crisp optical nodes along accent ridges
        if (l % 4 === 0 && !prefersReduced) {
          const nodeNorm = ((t * 0.09 + l * 0.21) % 1);
          const nx = nodeNorm * width;
          const nw1 = Math.sin(nodeNorm * 5.2 + t * 1.3 + l * 0.36) * 26;
          const nw2 = Math.cos(nodeNorm * 2.8 - t * 0.85 + l * 0.2) * 16;
          const ny = baseY + nw1 + nw2 + py * (0.2 + progress * 0.4);

          ctx.beginPath();
          ctx.arc(nx, ny, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(163, 217, 119, 0.9)";
          ctx.fill();

          ctx.beginPath();
          ctx.arc(nx, ny, 8, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(163, 217, 119, 0.14)";
          ctx.fill();
        }
      }

      ctx.restore();

      if (!prefersReduced && inViewRef) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        rafId = 0;
      }
    };

    let inViewRef = true;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        inViewRef = visible;
        if (visible && !prefersReduced && !rafId) {
          rafId = requestAnimationFrame(drawFrame);
        }
      },
      { threshold: 0.01 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // GSAP entrance stagger + ScrollTrigger depth exit
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      gsap.from(".hero-mask-line", {
        yPercent: 115,
        opacity: 0,
        duration: 1.05,
        stagger: 0.12,
        ease: "power4.out",
        clearProps: "transform",
      });

      gsap.from(".hero-fade-in", {
        y: 22,
        opacity: 0,
        duration: 0.85,
        stagger: 0.09,
        delay: 0.35,
        ease: "power3.out",
        clearProps: "transform",
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => {
            scrollRatioRef.current = self.progress;
          },
        });

        if (contentRef.current) {
          gsap.to(contentRef.current, {
            y: -70,
            scale: 0.96,
            opacity: 0.3,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
        }
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      active: true,
    };
  };

  return (
    <section
      id="hero"
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      className="relative min-h-screen w-full bg-[#071A14] text-[#FAFAF5] flex flex-col justify-between pt-24 sm:pt-28 pb-8 sm:pb-12 px-5 sm:px-8 lg:px-12 overflow-hidden"
    >
      {/* Full-bleed interactive 60fps Canvas Video Backdrop */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
      />

      {/* Editorial Stage Content */}
      <div
        ref={contentRef}
        className="relative z-10 max-w-[1380px] mx-auto w-full flex-1 flex flex-col justify-center gap-8 sm:gap-10 py-6 will-change-transform"
      >
        {/* Monumental Masked Display Typography */}
        <div>
          <h1 className="font-heading font-extrabold tracking-[-0.035em] text-[clamp(2.85rem,7vw,6.2rem)] leading-[0.98] text-[#FAFAF5]">
            <span className="block overflow-hidden pb-1">
              <span className="hero-mask-line block">See your exact gap.</span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span className="hero-mask-line block">Tune your resume.</span>
            </span>
            <span className="block overflow-hidden pb-2">
              <span className="hero-mask-line block text-[#A3D977]">
                Bag the right role.
              </span>
            </span>
          </h1>
        </div>

        {/* Clean Action Row */}
        <div className="hero-fade-in flex flex-col md:flex-row md:items-end justify-between gap-6 pt-2">
          <div className="space-y-5 max-w-xl">
            <p className="text-sm sm:text-base text-[#EAF3E2]/80 leading-relaxed">
              CareerLaunch pairs verified engineering openings with eligibility checks, skill-gap roadmaps, PDF/DOCX ATS resume scoring, and AI mock interview coaching.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#A3D977] text-[#071A14] font-heading text-sm font-extrabold hover:bg-[#B8E692] transition-colors shadow-[0_12px_35px_-10px_rgba(163,217,119,0.5)]"
              >
                Open Free Workspace
                <ArrowUpRight className="size-4" />
              </Link>
              <Link
                href="/opportunities"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/25 bg-white/[0.04] text-[#FAFAF5] font-heading text-sm font-semibold hover:bg-white/[0.12] transition-colors"
              >
                Explore 246+ Live Roles
              </Link>
            </div>
          </div>

          <a
            href="#cinema"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A3D977] hover:text-white transition-colors self-start md:self-end"
          >
            Scroll to explore <ArrowDown className="size-3.5 animate-bounce" />
          </a>
        </div>
      </div>
    </section>
  );
}
