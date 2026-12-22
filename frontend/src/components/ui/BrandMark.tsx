"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Displays the official unmodified TVK flag artwork (exact 3:2 ratio)
 * without cropping, stretching, or altering the emblem.
 * Uses lightweight `/tvk-flag.jpg` first (fast on mobile), falling back to
 * `/tvk-flag.png`, then clean official color-band typography if offline.
 */
export function BrandMark({
  size = "md",
  className,
}: {
  size?: "sm" | "md" | "lg" | "responsive";
  className?: string;
}) {
  const [stage, setStage] = useState<"jpg" | "png" | "fallback">("jpg");

  // Exact 3:2 aspect ratio matching official flag dimensions (894x596 & 2400x1600)
  const dims =
    size === "sm"
      ? "h-8 w-12"
      : size === "lg"
      ? "h-12 w-[72px]"
      : size === "responsive"
      ? "h-8 w-12 sm:h-10 sm:w-[60px] lg:h-12 lg:w-[72px]"
      : "h-10 w-[60px]";

  if (stage !== "fallback") {
    const src = stage === "jpg" ? "/tvk-flag.jpg" : "/tvk-flag.png";
    return (
      <div
        className={cn(
          "relative rounded-lg overflow-hidden border border-[#FFC400]/65 bg-[#A90000] shrink-0 aspect-[3/2] shadow-[0_2px_10px_rgba(0,0,0,0.22)]",
          dims,
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="TVK Official Flag"
          width={894}
          height={596}
          className="h-full w-full object-contain block select-none"
          draggable={false}
          loading="eager"
          onError={() => setStage((prev) => (prev === "jpg" ? "png" : "fallback"))}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg overflow-hidden border border-[#FFC400]/70 shrink-0 aspect-[3/2] flex flex-col shadow-sm",
        dims,
        className
      )}
      aria-label="TVK Makkal Sevai Brand Colors"
    >
      <div className="flex-1 bg-[#A90000]" />
      <div className="flex-1 bg-[#FFC400] flex items-center justify-center">
        <span className="text-[9px] font-extrabold tracking-widest text-[#A90000] leading-none">TVK</span>
      </div>
      <div className="flex-1 bg-[#A90000]" />
    </div>
  );
}
