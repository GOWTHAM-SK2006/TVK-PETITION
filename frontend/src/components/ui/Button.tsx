"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "gold";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  loading,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const variants = {
    primary: "bg-tvk-red text-white hover:bg-tvk-red-dark shadow-sm focus:ring-tvk-red/40",
    secondary: "bg-tvk-bg text-tvk-text hover:bg-[#ECE7DF] border border-tvk-border",
    outline: "bg-white text-tvk-red border border-tvk-red/40 hover:bg-tvk-red/5",
    ghost: "bg-transparent text-tvk-text hover:bg-tvk-bg",
    danger: "bg-red-700 text-white hover:bg-red-800 shadow-sm",
    gold: "bg-tvk-gold text-[#332200] hover:bg-tvk-gold-dark font-semibold shadow-sm",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
    md: "px-4 py-2 text-sm rounded-lg gap-2",
    lg: "px-5 py-2.5 text-sm rounded-xl gap-2",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
