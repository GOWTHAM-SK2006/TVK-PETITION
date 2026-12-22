import { PetitionStatus, Priority, RoleCode } from "@/types";

export const ROLE_DASHBOARD_PATH: Record<RoleCode, string> = {
  SUPER_ADMIN: "/dashboard/admin",
  MINISTER: "/dashboard/minister",
  PARTY_MEMBER: "/dashboard/party-member",
  DISTRICT_COORDINATOR: "/dashboard/coordinator",
  DEPARTMENT_OFFICER: "/dashboard/officer",
};

export const WORKFLOW_STAGES: PetitionStatus[] = [
  "RECEIVED",
  "UNDER_REVIEW",
  "ASSIGNED_TO_PARTY_MEMBER",
  "FIELD_VERIFICATION",
  "FORWARDED_TO_DEPARTMENT",
  "IN_PROGRESS",
  "ACTION_TAKEN",
  "RESOLUTION_REVIEW",
  "RESOLVED",
  "REJECTED",
];

export const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-stone-100 text-stone-700 border-stone-200",
  RECEIVED: "bg-blue-50 text-blue-700 border-blue-200",
  UNDER_REVIEW: "bg-indigo-50 text-indigo-700 border-indigo-200",
  ASSIGNED_TO_PARTY_MEMBER: "bg-amber-50 text-amber-800 border-amber-300",
  FIELD_VERIFICATION: "bg-yellow-50 text-yellow-800 border-yellow-300",
  FORWARDED_TO_DEPARTMENT: "bg-purple-50 text-purple-700 border-purple-200",
  IN_PROGRESS: "bg-sky-50 text-sky-700 border-sky-200",
  ACTION_TAKEN: "bg-teal-50 text-teal-700 border-teal-200",
  RESOLUTION_REVIEW: "bg-orange-50 text-orange-700 border-orange-200",
  RESOLVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
  RETURNED_FOR_CORRECTION: "bg-rose-50 text-rose-700 border-rose-200",
  ADDITIONAL_INFO_REQUIRED: "bg-amber-50 text-amber-700 border-amber-200",
  ON_HOLD: "bg-neutral-100 text-neutral-700 border-neutral-300",
  REOPENED: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200",
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  NORMAL: "bg-stone-100 text-stone-700 border-stone-200",
  HIGH: "bg-amber-50 text-amber-800 border-amber-300",
  URGENT: "bg-orange-50 text-orange-800 border-orange-300",
  CRITICAL: "bg-red-100 text-red-800 border-red-300",
};

export const CHART_COLORS = [
  "#A90000",
  "#FFC400",
  "#2563EB",
  "#059669",
  "#7C3AED",
  "#EA580C",
  "#0D9488",
  "#6B7280",
];
