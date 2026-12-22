import React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-white border border-[#EDE7DF] shadow-[0_1px_2px_rgba(35,25,18,0.035),0_4px_14px_rgba(35,25,18,0.03)] transition-shadow duration-200",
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
    <div className={cn("px-5 py-3.5 border-b border-[#F2ECE4] flex items-center justify-between gap-3", className)} {...props}>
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
 * Clean 4K-sharp Executive KPI StatCard:
 * Soft border, crisp elevation, left tinted icon square, bold tabular value.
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
    red: "bg-[#FEF2F2] text-[#A90000]",
    gold: "bg-[#FFF9E6] text-[#B77900]",
    green: "bg-[#ECFDF5] text-[#059669]",
    blue: "bg-[#EFF6FF] text-[#2563EB]",
    purple: "bg-[#F5F3FF] text-[#7C3AED]",
    orange: "bg-[#FFF7ED] text-[#EA580C]",
    gray: "bg-[#F5F4F2] text-[#5C554E]",
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        "group rounded-2xl bg-white border border-[#EDE7DF] px-4 py-3.5 shadow-[0_1px_2px_rgba(35,25,18,0.03),0_4px_12px_rgba(35,25,18,0.025)] hover:border-[#D8CFC4] hover:shadow-[0_6px_20px_rgba(35,25,18,0.06)] transition-all duration-150 flex items-center gap-3.5 min-w-0",
        onClick && "cursor-pointer hover:-translate-y-0.5"
      )}
    >
      <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105", accentMap[accent])}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-[#756C64] truncate">{label}</p>
        <div className="flex items-baseline justify-between gap-1.5 mt-0.5">
          <p className="text-xl sm:text-[1.45rem] font-bold text-[#1C1815] tabular-nums tracking-tight leading-none">
            {value}
          </p>
          {sublabel && (
            <span className="text-[10.5px] font-semibold whitespace-nowrap text-[#059669] shrink-0">
              {sublabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
