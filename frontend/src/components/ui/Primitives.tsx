import React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-white border border-[#EBE3D8] shadow-[0_3px_16px_rgba(65,35,20,0.045)] hover:shadow-[0_10px_26px_rgba(169,0,0,0.07)] transition-all duration-200",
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
    <div className={cn("px-5 py-3.5 border-b border-[#EFE8DE] flex items-center justify-between gap-3", className)} {...props}>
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

/**
 * Executive KPI StatCard matching reference layout:
 * Left tinted icon badge + label + bold tabular value + optional trend/share chip.
 */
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
  accent?: "red" | "gold" | "green" | "blue" | "purple" | "orange" | "gray";
  onClick?: () => void;
}) {
  const accentMap = {
    red: "bg-[#FDF0F0] text-[#A90000] border-[#F5D6D6]",
    gold: "bg-[#FFF8E2] text-[#C88A00] border-[#F5E0A0]",
    green: "bg-[#ECFDF3] text-[#059669] border-[#C6F0D8]",
    blue: "bg-[#EFF6FF] text-[#2563EB] border-[#CEE0FB]",
    purple: "bg-[#F5F3FF] text-[#7C3AED] border-[#E0D7FE]",
    orange: "bg-[#FFF4EB] text-[#EA580C] border-[#FBD9BC]",
    gray: "bg-[#F5F4F2] text-[#5C554E] border-[#E2DDD6]",
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        "group rounded-2xl bg-white border border-[#EBE3D8] px-4 py-3.5 shadow-[0_3px_14px_rgba(65,35,20,0.045)] hover:shadow-[0_10px_24px_rgba(169,0,0,0.09)] hover:border-[#FFC400]/80 transition-all duration-200 flex items-center gap-3.5 min-w-0",
        onClick && "cursor-pointer hover:-translate-y-0.5"
      )}
    >
      <div className={cn("h-11 w-11 rounded-xl flex items-center justify-center border shrink-0 transition-transform group-hover:scale-105", accentMap[accent])}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold text-[#6E655E] truncate">{label}</p>
        <div className="flex items-baseline justify-between gap-1.5 mt-0.5">
          <p className="text-xl sm:text-[1.45rem] font-extrabold text-[#1F1A17] tabular-nums tracking-tight leading-none">
            {value}
          </p>
          {sublabel && (
            <span className="text-[10px] font-bold whitespace-nowrap text-[#059669] shrink-0">
              {sublabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
