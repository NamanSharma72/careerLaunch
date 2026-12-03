"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: "top" | "bottom";
  className?: string;
}

/**
 * Botanical Pine & Sage styled hover tooltip that replaces native browser `title` popups.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  className,
}: TooltipProps) {
  if (!content) return <>{children}</>;

  return (
    <span className={cn("group/tooltip relative inline-flex", className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute left-1/2 -translate-x-1/2 z-50 w-max max-w-[230px] rounded-xl bg-[#173D32] text-[#FAFAF5] border border-[#4E8C2B]/40 px-3 py-1.5 text-[11px] font-medium leading-snug shadow-lg text-center opacity-0 scale-95 transition-all duration-150 group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 group-focus-within/tooltip:opacity-100 group-focus-within/tooltip:scale-100",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2"
        )}
      >
        {content}
        <span
          className={cn(
            "absolute left-1/2 -translate-x-1/2 size-2 rotate-45 bg-[#173D32] border-[#4E8C2B]/40",
            side === "top"
              ? "-bottom-1 border-r border-b"
              : "-top-1 border-l border-t"
          )}
        />
      </span>
    </span>
  );
}
