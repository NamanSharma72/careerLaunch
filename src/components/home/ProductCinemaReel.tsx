"use client";

import * as React from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Play, Pause, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const SCENES = [
  { id: 0, label: "01 · Official Feed Sync", startSec: 0, endSec: 4 },
  { id: 1, label: "02 · Eligibility & Match", startSec: 4, endSec: 8 },
  { id: 2, label: "03 · PDF ATS Scanline", startSec: 8, endSec: 12 },
  { id: 3, label: "04 · AI Interview Coach", startSec: 12, endSec: 16 },
];

const DURATION_SEC = 16;

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function ProductCinemaReel() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const frameRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [isPlaying, setIsPlaying] = React.useState(true);
  const [activeScene, setActiveScene] = React.useState(0);
  const [timeSec, setTimeSec] = React.useState(0);

  const isPlayingRef = React.useRef(true);
  const currentTimeRef = React.useRef(0);
  const lastUiSyncRef = React.useRef(0);

  React.useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // GSAP ScrollTrigger expanding cinema frame from 0.84 scale -> 1.0 full bleed feel
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (frameRef.current) {
          gsap.fromTo(
            frameRef.current,
            { scale: 0.85, borderRadius: "36px", y: 40 },
            {
              scale: 1,
              borderRadius: "22px",
              y: 0,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top 88%",
                end: "center 48%",
                scrub: 1,
              },
            }
          );
        }
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  // High-DPI 60fps Product Motion Video Loop on Canvas
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTs = 0;
    let width = 960;
    let height = 540;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || 960;
      height = canvas.clientHeight || 540;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const drawScene = (ts: number) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (isPlayingRef.current) {
        currentTimeRef.current = (currentTimeRef.current + dt) % DURATION_SEC;
      }

      const sec = currentTimeRef.current;
      const sceneIdx = Math.min(3, Math.floor(sec / 4));
      const localP = (sec % 4) / 4; // 0 -> 1 inside current 4s scene

      if (ts - lastUiSyncRef.current > 110) {
        lastUiSyncRef.current = ts;
        setActiveScene(sceneIdx);
        setTimeSec(Number(sec.toFixed(1)));
      }

      // 1. Crisp Studio Pine Background + Coordinate Grid
      ctx.clearRect(0, 0, width, height);
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#091F18");
      bg.addColorStop(1, "#0E2D23");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "rgba(163, 217, 119, 0.06)";
      ctx.lineWidth = 1;
      const step = Math.max(36, Math.floor(width / 22));
      for (let gx = 0; gx < width; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      const padX = width * 0.06;
      const padY = height * 0.1;
      const innerW = width - padX * 2;
      const innerH = height - padY * 2;
      const smallFont = Math.max(11, width * 0.013);
      const headFont = Math.max(18, width * 0.028);

      // SCENE 0: OFFICIAL FEED INGESTION STREAM
      if (sceneIdx === 0) {
        ctx.fillStyle = "#FAFAF5";
        ctx.font = `700 ${headFont}px sans-serif`;
        ctx.fillText("246+ verified openings synced from direct portals", padX, padY + headFont * 0.8);

        const sources = ["Greenhouse Boards", "Adzuna India Feed", "Freshness Sweeper"];
        const employers = [
          { name: "Stripe", role: "Backend Software Engineer Intern", tag: "Hybrid · BLR" },
          { name: "Rubrik", role: "Systems Engineering Intern", tag: "Onsite · BLR" },
          { name: "MongoDB", role: "Full Stack Engineer Intern", tag: "Remote / Hybrid" },
          { name: "Datadog", role: "Platform & Observability Intern", tag: "Remote" },
        ];

        const srcX = padX;
        const dstX = padX + innerW * 0.44;
        const cardW = innerW * 0.56;

        sources.forEach((src, i) => {
          const sy = padY + innerH * (0.28 + i * 0.24);
          roundRectPath(ctx, srcX, sy, innerW * 0.28, innerH * 0.15, 10);
          ctx.fillStyle = "rgba(255,255,255,0.06)";
          ctx.fill();
          ctx.strokeStyle = "rgba(163, 217, 119, 0.35)";
          ctx.stroke();

          ctx.fillStyle = "#A3D977";
          ctx.font = `600 ${smallFont}px sans-serif`;
          ctx.fillText(src, srcX + 14, sy + innerH * 0.092);

          // Animated curve pulse toward target rows
          const targetY = padY + innerH * (0.25 + (i % 3) * 0.22);
          ctx.beginPath();
          ctx.moveTo(srcX + innerW * 0.28, sy + innerH * 0.075);
          ctx.bezierCurveTo(
            srcX + innerW * 0.36,
            sy + innerH * 0.075,
            dstX - innerW * 0.08,
            targetY + innerH * 0.07,
            dstX,
            targetY + innerH * 0.07
          );
          ctx.strokeStyle = "rgba(163, 217, 119, 0.28)";
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Traveling packet dot along bezier wave
          const pulseT = (localP * 1.8 + i * 0.25) % 1;
          const px = srcX + innerW * 0.28 + (dstX - (srcX + innerW * 0.28)) * pulseT;
          const py =
            sy + innerH * 0.075 + (targetY + innerH * 0.07 - (sy + innerH * 0.075)) * pulseT;
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = "#A3D977";
          ctx.fill();
        });

        employers.forEach((emp, i) => {
          const slide = Math.min(1, Math.max(0, (localP - i * 0.08) * 3));
          const ey = padY + innerH * (0.2 + i * 0.2);
          ctx.save();
          ctx.globalAlpha = 0.2 + slide * 0.8;
          roundRectPath(ctx, dstX + (1 - slide) * 24, ey, cardW, innerH * 0.155, 10);
          ctx.fillStyle = "rgba(255,255,255,0.08)";
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.14)";
          ctx.stroke();

          ctx.fillStyle = "#FFFFFF";
          ctx.font = `700 ${smallFont * 1.05}px sans-serif`;
          ctx.fillText(emp.name, dstX + 14 + (1 - slide) * 24, ey + innerH * 0.07);

          ctx.fillStyle = "rgba(234, 243, 226, 0.72)";
          ctx.font = `400 ${smallFont * 0.9}px sans-serif`;
          ctx.fillText(`${emp.role}  ·  ${emp.tag}`, dstX + 14 + (1 - slide) * 24, ey + innerH * 0.12);
          ctx.restore();
        });
      }

      // SCENE 1: ELIGIBILITY GATE + 4-DIMENSION MATCHING SCORE
      else if (sceneIdx === 1) {
        ctx.fillStyle = "#FAFAF5";
        ctx.font = `700 ${headFont}px sans-serif`;
        ctx.fillText("Eligibility checked first. Four-dimension match computed out of 100.", padX, padY + headFont * 0.8);

        const cx = padX + innerW * 0.2;
        const cy = padY + innerH * 0.58;
        const r = Math.min(innerW, innerH) * 0.23;

        // Score Circle Ring
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = Math.max(10, r * 0.16);
        ctx.stroke();

        const sweep = Math.min(1, localP * 1.45);
        const endAngle = -Math.PI / 2 + Math.PI * 2 * 0.89 * sweep;
        ctx.beginPath();
        ctx.arc(cx, cy, r, -Math.PI / 2, endAngle);
        ctx.strokeStyle = "#A3D977";
        ctx.lineCap = "round";
        ctx.stroke();

        const dispScore = Math.round(89 * sweep);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 ${Math.max(26, r * 0.56)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(`${dispScore}%`, cx, cy + r * 0.14);
        ctx.fillStyle = "#A3D977";
        ctx.font = `600 ${smallFont}px monospace`;
        ctx.fillText("READY TO BAG", cx, cy + r * 0.42);
        ctx.textAlign = "left";

        // 4 Dimensions Bar Breakdown
        const bars = [
          { label: "Skills & Project Stack Fit", score: 36, max: 40 },
          { label: "Target & Inferred Role Alignment", score: 26, max: 30 },
          { label: "Academic & Branch Fit", score: 14, max: 15 },
          { label: "Location & Work Mode", score: 13, max: 15 },
        ];

        const bx = padX + innerW * 0.44;
        const bw = innerW * 0.54;
        bars.forEach((b, i) => {
          const by = padY + innerH * (0.28 + i * 0.18);
          const p = Math.min(1, Math.max(0, (localP - i * 0.1) * 1.8));
          ctx.fillStyle = "#EAF3E2";
          ctx.font = `600 ${smallFont}px sans-serif`;
          ctx.fillText(b.label, bx, by);

          ctx.fillStyle = "#A3D977";
          ctx.font = `700 ${smallFont}px monospace`;
          ctx.fillText(`${Math.round(b.score * p)} / ${b.max}`, bx + bw - 56, by);

          roundRectPath(ctx, bx, by + 10, bw, 10, 5);
          ctx.fillStyle = "rgba(255,255,255,0.1)";
          ctx.fill();

          roundRectPath(ctx, bx, by + 10, bw * (b.score / b.max) * p, 10, 5);
          ctx.fillStyle = "#A3D977";
          ctx.fill();
        });
      }

      // SCENE 2: PDF / DOCX LASER SCANLINE & BULLET REWRITE
      else if (sceneIdx === 2) {
        ctx.fillStyle = "#FAFAF5";
        ctx.font = `700 ${headFont}px sans-serif`;
        ctx.fillText("Parse any PDF/DOCX CV and rewrite bullets with real metrics.", padX, padY + headFont * 0.8);

        // Resume paper silhouette left
        const docX = padX;
        const docY = padY + innerH * 0.22;
        const docW = innerW * 0.34;
        const docH = innerH * 0.72;

        roundRectPath(ctx, docX, docY, docW, docH, 12);
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fill();
        ctx.strokeStyle = "rgba(163, 217, 119, 0.35)";
        ctx.stroke();

        // Resume mock lines
        for (let line = 0; line < 8; line++) {
          const ly = docY + 26 + line * (docH * 0.1);
          const lw = line === 0 ? docW * 0.55 : docW * (0.62 + ((line * 17) % 24) / 100);
          roundRectPath(ctx, docX + 20, ly, lw, 8, 4);
          ctx.fillStyle =
            line * 0.11 <= localP ? "rgba(163, 217, 119, 0.75)" : "rgba(255, 255, 255, 0.22)";
          ctx.fill();
        }

        // Animated Laser Scanline sweeping vertical over doc
        const beamY = docY + 14 + Math.sin(localP * Math.PI * 1.5) * 0.5 * (docH - 28) + (docH - 28) * 0.5;
        const beamGrad = ctx.createLinearGradient(docX, beamY - 12, docX, beamY + 12);
        beamGrad.addColorStop(0, "transparent");
        beamGrad.addColorStop(0.5, "rgba(163, 217, 119, 0.85)");
        beamGrad.addColorStop(1, "transparent");
        ctx.fillStyle = beamGrad;
        ctx.fillRect(docX + 2, beamY - 12, docW - 4, 24);

        // Before / After panel right
        const rx = padX + innerW * 0.4;
        const rw = innerW * 0.6;
        roundRectPath(ctx, rx, docY, rw, docH, 14);
        ctx.fillStyle = "rgba(255,255,255,0.06)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.14)";
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 165, 165, 0.8)";
        ctx.font = `700 ${smallFont * 0.9}px monospace`;
        ctx.fillText("BEFORE · GENERIC BULLET", rx + 22, docY + 34);
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.font = `400 ${smallFont}px sans-serif`;
        ctx.fillText("Built a tracker app using Next.js and PostgreSQL for students.", rx + 22, docY + 60);

        const rewriteAlpha = Math.min(1, Math.max(0.25, localP * 1.5));
        ctx.save();
        ctx.globalAlpha = rewriteAlpha;
        ctx.fillStyle = "#A3D977";
        ctx.font = `700 ${smallFont * 0.9}px monospace`;
        ctx.fillText("AFTER · ATS QUANTIFIED REWRITE (+28 PTS)", rx + 22, docY + docH * 0.5);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `600 ${smallFont * 1.02}px sans-serif`;
        ctx.fillText(
          "Architected a full-stack academic platform (Next.js, FastAPI, PostgreSQL)",
          rx + 22,
          docY + docH * 0.62
        );
        ctx.fillText(
          "serving automated LLM quizzes and real-time analytics at <45ms latency.",
          rx + 22,
          docY + docH * 0.72
        );
        ctx.restore();
      }

      // SCENE 3: AI MOCK INTERVIEW COACH + AUDIO WAVEFORM
      else {
        ctx.fillStyle = "#FAFAF5";
        ctx.font = `700 ${headFont}px sans-serif`;
        ctx.fillText("Tailored technical & project mock interviews with rubric scoring.", padX, padY + headFont * 0.8);

        // Animated harmonic synthesizer waveform
        const waveY = padY + innerH * 0.48;
        const barCount = 44;
        const barGap = innerW / barCount;
        for (let b = 0; b < barCount; b++) {
          const amp =
            Math.abs(Math.sin(b * 0.35 + sec * 3.8) * Math.cos(b * 0.14 - sec * 2.1)) *
            (innerH * 0.24) +
            8;
          roundRectPath(ctx, padX + b * barGap, waveY - amp / 2, Math.max(4, barGap * 0.55), amp, 3);
          ctx.fillStyle = b % 3 === 0 ? "#A3D977" : "rgba(163, 217, 119, 0.45)";
          ctx.fill();
        }

        // Bottom rubric bar strip
        const stripY = padY + innerH * 0.74;
        const metrics = [
          { k: "ARCHITECTURE", v: "9.2 / 10" },
          { k: "PROJECT PROOF", v: "8.8 / 10" },
          { k: "DELIVERY & CLARITY", v: "8.9 / 10" },
        ];
        metrics.forEach((m, i) => {
          const mw = (innerW - 32) / 3;
          const mx = padX + i * (mw + 16);
          roundRectPath(ctx, mx, stripY, mw, innerH * 0.2, 10);
          ctx.fillStyle = "rgba(255,255,255,0.07)";
          ctx.fill();
          ctx.strokeStyle = "rgba(163, 217, 119, 0.3)";
          ctx.stroke();

          ctx.fillStyle = "rgba(234, 243, 226, 0.65)";
          ctx.font = `600 ${smallFont * 0.85}px monospace`;
          ctx.fillText(m.k, mx + 16, stripY + 24);
          ctx.fillStyle = "#A3D977";
          ctx.font = `800 ${smallFont * 1.4}px sans-serif`;
          ctx.fillText(m.v, mx + 16, stripY + 50);
        });
      }

      rafId = requestAnimationFrame(drawScene);
    };

    rafId = requestAnimationFrame(drawScene);

    return () => {
      window.removeEventListener("resize", resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const jumpToScene = (idx: number) => {
    currentTimeRef.current = SCENES[idx].startSec + 0.05;
    setActiveScene(idx);
    setTimeSec(Number(currentTimeRef.current.toFixed(1)));
  };

  return (
    <section
      id="cinema"
      ref={sectionRef}
      className="relative bg-[#F7F7F3] text-[#173D32] py-16 sm:py-24 px-4 sm:px-8 lg:px-12 border-b border-[#173D32]/10"
    >
      <div className="max-w-[1380px] mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#173D32]">
              One continuous workflow, not scattered tabs.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#173D32]/70">
            <span>{timeSec.toFixed(1)}s / 16.0s</span>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#173D32]/20 bg-white text-[#173D32] hover:bg-[#173D32] hover:text-[#A3D977] transition-colors cursor-pointer font-semibold"
            >
              {isPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              {isPlaying ? "Pause Reel" : "Play Reel"}
            </button>
            <button
              type="button"
              onClick={() => jumpToScene(0)}
              aria-label="Restart product reel"
              className="p-1.5 rounded-full border border-[#173D32]/20 bg-white hover:bg-[#EAF3E2] transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Scroll-Scrubbed Expanding Cinema Stage */}
        <div
          ref={frameRef}
          className="relative w-full aspect-[16/9] min-h-[300px] sm:min-h-[420px] bg-[#071A14] overflow-hidden shadow-[0_40px_100px_-25px_rgba(7,26,20,0.45)] border border-[#173D32]/20 will-change-transform"
        >
          <canvas
            ref={canvasRef}
            onClick={() => setIsPlaying((p) => !p)}
            className="w-full h-full block cursor-pointer"
          />

          {/* Bottom Interactive Scene Selector Bar */}
          <div className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-6 sm:right-6 flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-[#071A14]/80 backdrop-blur-md border border-white/15">
            {SCENES.map((scene) => {
              const active = activeScene === scene.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => jumpToScene(scene.id)}
                  className={cn(
                    "flex-1 min-w-[130px] text-left px-3 py-2 rounded-xl text-[11px] font-mono font-semibold transition-all cursor-pointer",
                    active
                      ? "bg-[#A3D977] text-[#071A14]"
                      : "text-[#EAF3E2]/70 hover:text-white hover:bg-white/[0.06]"
                  )}
                >
                  {scene.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
