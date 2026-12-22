import React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-white border border-[#EBE4DB] shadow-[0_1px_2px_rgba(35,25,18,0.035),0_4px_16px_rgba(35,25,18,0.03)] transition-shadow duration-200",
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
 * 4K+ Highlighted Executive KPI StatCard:
 * Crisp semantic left accent bar, subtle luminous tint gradient, glossy icon
 * container, high-contrast tabular numeral, and color-matched percentage pill.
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
  const styles = {
    red: {
      card: "bg-gradient-to-br from-white via-white to-[#FFF5F5] border-[#F0DADA] hover:border-[#A90000]/40 hover:shadow-[0_10px_26px_rgba(169,0,0,0.12)]",
      bar: "bg-[#A90000]",
      icon: "bg-gradient-to-br from-[#FDECEC] to-[#F9DADA] text-[#A90000] border-[#F2CACA] shadow-[0_2px_8px_rgba(169,0,0,0.10)]",
      pill: "bg-[#FDECEC] text-[#9A0000] border-[#F3CCCC]",
      num: "text-[#1A1212]",
    },
    gold: {
      card: "bg-gradient-to-br from-white via-white to-[#FFFBF0] border-[#EFE3BF] hover:border-[#D9A400]/55 hover:shadow-[0_10px_26px_rgba(217,164,0,0.15)]",
      bar: "bg-[#E0A800]",
      icon: "bg-gradient-to-br from-[#FFF7DB] to-[#FCEBB6] text-[#9A6B00] border-[#F2DC96] shadow-[0_2px_8px_rgba(217,164,0,0.14)]",
      pill: "bg-[#FFF6D6] text-[#8F6300] border-[#F2DC96]",
      num: "text-[#1E1910]",
    },
    green: {
      card: "bg-gradient-to-br from-white via-white to-[#F2FCF7] border-[#D3ECDE] hover:border-[#059669]/45 hover:shadow-[0_10px_26px_rgba(5,150,105,0.12)]",
      bar: "bg-[#059669]",
      icon: "bg-gradient-to-br from-[#E7F9F0] to-[#CCF2DF] text-[#047857] border-[#BDE8D2] shadow-[0_2px_8px_rgba(5,150,105,0.12)]",
      pill: "bg-[#E6F9EF] text-[#047857] border-[#BCE6D0]",
      num: "text-[#111D17]",
    },
    blue: {
      card: "bg-gradient-to-br from-white via-white to-[#F3F8FF] border-[#D5E3FA] hover:border-[#2563EB]/45 hover:shadow-[0_10px_26px_rgba(37,99,235,0.12)]",
      bar: "bg-[#2563EB]",
      icon: "bg-gradient-to-br from-[#EBF2FF] to-[#D6E6FF] text-[#1D4ED8] border-[#C5DAFC] shadow-[0_2px_8px_rgba(37,99,235,0.12)]",
      pill: "bg-[#EAF2FF] text-[#1D4ED8] border-[#C5DAFC]",
      num: "text-[#121926]",
    },
    purple: {
      card: "bg-gradient-to-br from-white via-white to-[#F8F5FF] border-[#E2D9FA] hover:border-[#7C3AED]/45 hover:shadow-[0_10px_26px_rgba(124,58,237,0.12)]",
      bar: "bg-[#7C3AED]",
      icon: "bg-gradient-to-br from-[#F2ECFF] to-[#E5D9FF] text-[#6D28D9] border-[#D5C4FA] shadow-[0_2px_8px_rgba(124,58,237,0.12)]",
      pill: "bg-[#F1EBFF] text-[#6D28D9] border-[#D5C4FA]",
      num: "text-[#1A1426]",
    },
    orange: {
      card: "bg-gradient-to-br from-white via-white to-[#FFF7F0] border-[#F4DEC8] hover:border-[#EA580C]/45 hover:shadow-[0_10px_26px_rgba(234,88,12,0.12)]",
      bar: "bg-[#EA580C]",
      icon: "bg-gradient-to-br from-[#FFF1E5] to-[#FDE0C7] text-[#C2410C] border-[#F6D0AE] shadow-[0_2px_8px_rgba(234,88,12,0.12)]",
      pill: "bg-[#FFF0E3] text-[#C2410C] border-[#F6D0AE]",
      num: "text-[#221710]",
    },
    gray: {
      card: "bg-gradient-to-br from-white via-white to-[#F7F6F4] border-[#E2DDD6] hover:border-[#78716C]/45 hover:shadow-[0_10px_24px_rgba(68,64,60,0.10)]",
      bar: "bg-[#6B6560]",
      icon: "bg-gradient-to-br from-[#F3F1EE] to-[#E6E2DC] text-[#57504A] border-[#D8D3CC] shadow-[0_2px_6px_rgba(68,64,60,0.08)]",
      pill: "bg-[#F2F0EC] text-[#57504A] border-[#DBD6CF]",
      num: "text-[#23201D]",
    },
  };

  const s = styles[accent];

  return (
    <div
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-2xl border px-4 py-4 shadow-[0_2px_10px_rgba(35,25,18,0.045)] transition-all duration-200 flex items-center gap-3.5 min-w-0",
        s.card,
        onClick && "cursor-pointer hover:-translate-y-0.5"
      )}
    >
      {/* Crisp vertical semantic highlight bar */}
      <span className={cn("absolute left-0 top-3 bottom-3 w-[3.5px] rounded-r-full opacity-90", s.bar)} aria-hidden="true" />

      <div
        className={cn(
          "h-11 w-11 rounded-xl flex items-center justify-center border shrink-0 transition-transform duration-200 group-hover:scale-105 ml-1",
          s.icon
        )}
      >
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.03em] text-[#5F564F] truncate">
          {label}
        </p>
        <div className="flex items-center justify-between gap-2 mt-1.5">
          <p className={cn("text-[1.6rem] sm:text-[1.72rem] font-extrabold tabular-nums tracking-tight leading-none", s.num)}>
            {value}
          </p>
          {sublabel && (
            <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap shrink-0 tabular-nums", s.pill)}>
              {sublabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
