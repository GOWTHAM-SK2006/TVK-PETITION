"use client";

import React from "react";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import { PRIORITY_COLORS, STATUS_COLORS, WORKFLOW_STAGES } from "@/lib/constants";
import { useLanguage } from "@/lib/i18n";
import { cn, statusToLabel } from "@/lib/utils";
import { Priority } from "@/types";

export function StatusBadge({ status }: { status: string }) {
  const { t } = useLanguage();
  const label = t(`status_${status}`) !== `status_${status}` ? t(`status_${status}`) : statusToLabel(status);
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap",
        STATUS_COLORS[status] || "bg-stone-100 text-stone-700 border-stone-200"
      )}
    >
      {label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority | string }) {
  const { t } = useLanguage();
  const p = priority as Priority;
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border",
        PRIORITY_COLORS[p] || "bg-stone-100 text-stone-700 border-stone-200"
      )}
    >
      {t(`priority_${priority}`)}
    </span>
  );
}

export function WorkflowStepper({ currentStatus }: { currentStatus: string }) {
  const { t } = useLanguage();
  const linearStages = WORKFLOW_STAGES.filter((s) => s !== "REJECTED");
  const isRejected = currentStatus === "REJECTED";
  const activeIdx = linearStages.indexOf(currentStatus as (typeof linearStages)[number]);

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="flex items-start min-w-[780px] gap-1">
        {linearStages.map((stage, idx) => {
          const completed = !isRejected && activeIdx > idx;
          const active = !isRejected && activeIdx === idx;
          return (
            <div key={stage} className="flex-1 flex flex-col items-center relative">
              {idx < linearStages.length - 1 && (
                <div
                  className={cn(
                    "absolute top-3.5 left-1/2 w-full h-0.5",
                    completed ? "bg-emerald-500" : "bg-tvk-border"
                  )}
                />
              )}
              <div
                className={cn(
                  "relative z-10 h-7 w-7 rounded-full flex items-center justify-center border-2 transition-all",
                  completed
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : active
                    ? "bg-tvk-red border-tvk-gold text-white ring-4 ring-tvk-gold/30"
                    : "bg-white border-tvk-border text-tvk-muted"
                )}
              >
                {completed ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-3 w-3" />}
              </div>
              <span
                className={cn(
                  "mt-1.5 text-[10px] text-center leading-tight px-1 font-medium",
                  active ? "text-tvk-red font-bold" : completed ? "text-emerald-700" : "text-tvk-muted"
                )}
              >
                {t(`status_${stage}`)}
              </span>
            </div>
          );
        })}
      </div>
      {isRejected && (
        <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold">
          <XCircle className="h-4 w-4" />
          {t("status_REJECTED")}
        </div>
      )}
    </div>
  );
}
