import React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-white border border-tvk-border shadow-card transition-shadow duration-200",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("px-5 py-4 border-b border-tvk-border flex items-center justify-between gap-3", className)} {...props}>
      {children}
    </div>
  );
}

export function CardContent({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("p-5", className)} {...props}>
      {children}
    </div>
  );
}

export function Badge({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border", className)}>
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  accent = "red",
  onClick,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  accent?: "red" | "gold" | "green" | "blue" | "orange" | "gray";
  onClick?: () => void;
}) {
  const accentMap = {
    red: "bg-red-50 text-tvk-red border-red-100",
    gold: "bg-amber-50 text-amber-700 border-amber-200",
    green: "bg-emerald-50 text-emerald-700 border-emerald-100",
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    orange: "bg-orange-50 text-orange-700 border-orange-100",
    gray: "bg-stone-100 text-stone-700 border-stone-200",
  };
  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-2xl bg-white border border-tvk-border p-4 shadow-card hover:shadow-card-hover transition-all duration-200",
        onClick && "cursor-pointer hover:-translate-y-0.5"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-tvk-muted truncate">{label}</p>
          <p className="mt-1.5 text-2xl font-bold text-tvk-text tracking-tight">{value}</p>
          {sublabel && <p className="mt-1 text-[11px] text-tvk-muted truncate">{sublabel}</p>}
        </div>
        <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center border shrink-0", accentMap[accent])}>
          {icon}
        </div>
      </div>
    </div>
  );
}
