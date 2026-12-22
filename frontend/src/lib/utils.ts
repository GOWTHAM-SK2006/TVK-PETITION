import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getSlaRemaining(dueDate?: string | null, isOverdue?: boolean): { label: string; urgent: boolean } {
  if (!dueDate) return { label: "—", urgent: false };
  const diffMs = new Date(dueDate).getTime() - Date.now();
  const hours = Math.round(diffMs / (1000 * 60 * 60));
  if (isOverdue || hours < 0) {
    const daysLate = Math.max(1, Math.ceil(Math.abs(hours) / 24));
    return { label: `${daysLate}d overdue`, urgent: true };
  }
  if (hours < 24) return { label: `${hours}h left`, urgent: true };
  const days = Math.ceil(hours / 24);
  return { label: `${days}d left`, urgent: days <= 2 };
}

export function statusToLabel(status: string): string {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
