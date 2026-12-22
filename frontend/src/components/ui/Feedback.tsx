"use client";

import React from "react";
import { X, Inbox, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Modal({
  open,
  onClose,
  title,
  size = "md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  size?: "sm" | "md" | "lg" | "xl";
  children: React.ReactNode;
}) {
  if (!open) return null;
  const maxW = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
      <div className={cn("w-full rounded-2xl bg-white shadow-2xl border border-tvk-border overflow-hidden max-h-[90vh] flex flex-col", maxW)}>
        <div className="flex items-center justify-between px-5 py-3.5 bg-tvk-red text-white">
          <h3 className="text-sm font-semibold">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/15 transition">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function LoadingState({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-tvk-muted">
      <Loader2 className="h-7 w-7 animate-spin text-tvk-red mb-2.5" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function EmptyState({
  title = "No records found",
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
      <div className="h-12 w-12 rounded-2xl bg-tvk-bg border border-tvk-border flex items-center justify-center text-tvk-muted mb-3">
        <Inbox className="h-6 w-6" />
      </div>
      <p className="text-sm font-semibold text-tvk-text">{title}</p>
      {description && <p className="text-xs text-tvk-muted mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Toast({ message, type = "success", onClose }: { message: string; type?: "success" | "error"; onClose: () => void }) {
  return (
    <div
      className={cn(
        "fixed bottom-5 right-5 z-[60] flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-medium border",
        type === "success" ? "bg-emerald-700 text-white border-emerald-600" : "bg-red-800 text-white border-red-700"
      )}
    >
      <span>{message}</span>
      <button onClick={onClose} className="opacity-80 hover:opacity-100">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
