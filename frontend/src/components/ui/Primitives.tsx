import React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-white/95 backdrop-blur-[2px] border border-[#E6DFD5] shadow-[0_4px_20px_rgba(51,30,20,0.055)] hover:shadow-[0_10px_28px_rgba(169,0,0,0.075)] transition-all duration-200",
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
        "group rounded-2xl bg-white border border-[#E6DFD5] p-4 sm:p-5 shadow-[0_4px_18px_rgba(51,30,20,0.05)] hover:shadow-[0_12px_30px_rgba(169,0,0,0.10)] hover:border-[#FFC400]/70 transition-all duration-200 relative overflow-hidden",
        onClick && "cursor-pointer hover:-translate-y-0.5"
      )}
    >
      <div className="pointer-events-none absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#A90000]/0 via-[#FFC400]/0 to-[#A90000]/0 group-hover:from-[#A90000] group-hover:via-[#FFC400] group-hover:to-[#A90000] transition-all duration-300" />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-tvk-muted truncate">{label}</p>
          <p className="mt-1.5 text-2xl sm:text-[1.7rem] font-extrabold text-[#231E1A] tracking-tight">{value}</p>
          {sublabel && <p className="mt-1 text-[11px] text-tvk-muted truncate">{sublabel}</p>}
        </div>
        <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center border shrink-0 shadow-sm", accentMap[accent])}>
          {icon}
        </div>
      </div>
    </div>
  );
}
