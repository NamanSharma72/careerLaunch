"use client";

import * as React from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export function GsapSmoothScrollRoot({ children }: { children: React.ReactNode }) {
  const progressBarRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let lenis: Lenis | null = null;
    let tickerFn: ((time: number) => void) | null = null;

    if (!prefersReducedMotion) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.4,
      });

      lenis.on("scroll", ScrollTrigger.update);

      tickerFn = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);
    }

    // GSAP scrubbed global scroll progress hairline
    const ctx = gsap.context(() => {
      if (progressBarRef.current) {
        gsap.fromTo(
          progressBarRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: document.documentElement,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.25,
            },
          }
        );
      }
    });

    // Smooth hash navigation compatible with Lenis
    const handleHashClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      if (!href.startsWith("/#") && !href.startsWith("#")) return;
      const hashId = href.replace(/^\/?#/, "");
      const dest = document.getElementById(hashId);
      if (!dest) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(dest, { offset: -72, duration: 1.1 });
      } else {
        dest.scrollIntoView({ behavior: "smooth" });
      }
    };

    document.addEventListener("click", handleHashClick);

    return () => {
      document.removeEventListener("click", handleHashClick);
      ctx.revert();
      if (tickerFn) {
        gsap.ticker.remove(tickerFn);
      }
      if (lenis) {
        lenis.destroy();
      }
    };
  }, []);

  return (
    <>
      {/* Fixed 2px architectural progress hairline */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2.5px] z-[70] pointer-events-none bg-transparent"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-[#A3D977] shadow-[0_0_10px_rgba(163,217,119,0.55)] will-change-transform"
          style={{ transform: "scaleX(0)" }}
        />
      </div>
      {children}
    </>
  );
}
