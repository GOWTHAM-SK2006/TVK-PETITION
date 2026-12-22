"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Displays the official unmodified TVK flag artwork (`/tvk-flag.png`, exact 3:2 ratio)
 * without cropping, stretching, or altering the emblem.
 */
export function BrandMark({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  // Exact 3:2 aspect ratio matching official flag dimensions (2400x1600)
  const dims = size === "sm" ? "h-8 w-12" : size === "lg" ? "h-12 w-[72px]" : "h-10 w-[60px]";

  if (!imgFailed) {
    return (
      <div
        className={cn(
          "relative rounded-lg overflow-hidden border border-[#FFC400]/55 bg-[#A90000] shrink-0 shadow-[0_2px_10px_rgba(0,0,0,0.22)]",
          dims,
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/tvk-flag.png"
          alt="TVK Official Flag"
          className="h-full w-full object-contain block select-none"
          draggable={false}
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg overflow-hidden border border-white/40 shrink-0 flex flex-col shadow-sm",
        dims,
        className
      )}
      aria-label="TVK Makkal Sevai Brand Colors"
    >
      <div className="flex-1 bg-tvk-red" />
      <div className="flex-1 bg-tvk-gold flex items-center justify-center">
        <span className="text-[9px] font-extrabold tracking-widest text-tvk-red leading-none">TVK</span>
      </div>
      <div className="flex-1 bg-tvk-red" />
    </div>
  );
}
