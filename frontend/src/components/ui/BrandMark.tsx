"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Displays the official TVK flag artwork when placed at `/public/tvk-flag.png`.
 * Never creates or alters any political emblem — falls back to a clean official
 * colour-band mark (#A90000 / #FFC400 / #A90000) with typography only.
 */
export function BrandMark({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  const dims = size === "sm" ? "h-8 w-12" : size === "lg" ? "h-12 w-20" : "h-9 w-14";

  if (!imgFailed) {
    return (
      <div className={cn("relative rounded-md overflow-hidden border border-white/30 bg-white/10 shrink-0 flex items-center justify-center", dims, className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/tvk-flag.png"
          alt="TVK Official Flag"
          className="h-full w-full object-contain"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-md overflow-hidden border border-white/40 shrink-0 flex flex-col shadow-sm",
        dims,
        className
      )}
      aria-label="TVK Makkal Sevai Brand Colors"
    >
      <div className="flex-1 bg-tvk-red" />
      <div className="flex-[1.3] bg-tvk-gold flex items-center justify-center">
        <span className="text-[9px] font-extrabold tracking-widest text-tvk-red leading-none">TVK</span>
      </div>
      <div className="flex-1 bg-tvk-red" />
    </div>
  );
}
