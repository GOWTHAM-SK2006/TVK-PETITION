"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Inbox,
  Send,
  TrendingUp,
  UserCheck,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { formatDate, getSlaRemaining } from "@/lib/utils";
import { DashboardSummary } from "@/types";
import { DashboardCharts } from "@/components/charts/DashboardCharts";
import { PriorityBadge } from "@/components/petitions/BadgesAndStepper";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/Feedback";
import { Card, CardContent, CardHeader, StatCard } from "@/components/ui/Primitives";

export function RoleDashboardView({
  title,
  subtitle,
  showAllAdminCharts = false,
}: {
  title: string;
  subtitle: string;
  showAllAdminCharts?: boolean;
}) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [bannerFlag, setBannerFlag] = useState<"jpg" | "png" | "hidden">("jpg");

  useEffect(() => {
    api
      .get<DashboardSummary>("/dashboard/summary")
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) return <LoadingState message={t("loading")} />;
  const k = data.kpis;
  const canRegister = user && user.primary_role_code !== "PARTY_MEMBER";
  const pctOf = (n: number) => (k.total > 0 ? `${Math.round((n / k.total) * 100)}%` : "0%");

  return (
    <div className="space-y-5">
      {/* Executive Welcome Hero Banner */}
      <div
        className="relative rounded-2xl overflow-hidden text-white shadow-[0_10px_28px_rgba(120,0,0,0.22)] px-5 py-5 sm:px-7 sm:py-6 flex items-center justify-between gap-6"
        style={{
          background:
            "radial-gradient(circle at 76% 50%, rgba(255, 180, 0, 0.34) 0%, rgba(169, 0, 0, 0.92) 48%, rgba(112, 0, 0, 1) 100%)",
        }}
      >
        <div className="relative z-10 flex items-stretch gap-3.5 min-w-0 max-w-2xl">
          <div className="w-1 rounded-full bg-[#FFC400] shrink-0" />
          <div className="min-w-0">
            <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-tight truncate">
              Welcome back, {user ? t(`role_${user.primary_role_code}`) : "Admin"}
            </h2>
            <p className="text-xs sm:text-[13px] text-white/90 mt-1 leading-relaxed line-clamp-2">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Official unmodified TVK Flag accent on right side of banner */}
        {bannerFlag !== "hidden" && (
          <div className="hidden sm:flex items-center justify-end shrink-0 relative z-10 pr-2">
            <div className="w-36 md:w-44 aspect-[3/2] rounded-xl overflow-hidden border-2 border-[#FFC400]/75 shadow-[0_14px_32px_rgba(0,0,0,0.42)] bg-[#A90000] -rotate-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bannerFlag === "jpg" ? "/tvk-flag.jpg" : "/tvk-flag.png"}
                alt="TVK Official Flag"
                className="w-full h-full object-contain block select-none"
                draggable={false}
                onError={() => setBannerFlag((p) => (p === "jpg" ? "png" : "hidden"))}
              />
            </div>
          </div>
        )}
      </div>

      {/* Dashboard Title & Quick Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="h-5 w-5 text-[#A90000]" />
          <h1 className="text-lg sm:text-xl font-extrabold text-[#1F1A17] tracking-tight">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/petitions">
            <Button variant="outline" size="sm" className="rounded-xl border-[#E0D6C9] text-[#3B332D] hover:border-[#A90000] hover:text-[#A90000]">
              {t("navPetitions")}
            </Button>
          </Link>
          {canRegister && (
            <Link href="/petitions/new">
              <Button variant="primary" size="sm" className="rounded-xl shadow-[0_4px_12px_rgba(169,0,0,0.28)]">
                <FilePlus2 className="h-4 w-4" />
                {t("navRegisterPetition")}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* 10 Executive Dynamic DB-Backed KPI Cards (5 × 2 grid on desktop) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-3.5">
        <StatCard label={t("kpiTotal")} value={k.total} sublabel={k.total > 0 ? "Live" : undefined} icon={<FileText className="h-5 w-5" />} accent="red" onClick={() => router.push("/petitions")} />
        <StatCard label={t("kpiReceived")} value={k.received} sublabel={pctOf(k.received)} icon={<Inbox className="h-5 w-5" />} accent="blue" onClick={() => router.push("/petitions?status=RECEIVED,UNDER_REVIEW")} />
        <StatCard label={t("kpiAssignedMember")} value={k.assigned_to_party_member} sublabel={pctOf(k.assigned_to_party_member)} icon={<UserCheck className="h-5 w-5" />} accent="gold" onClick={() => router.push("/petitions?status=ASSIGNED_TO_PARTY_MEMBER,FIELD_VERIFICATION")} />
        <StatCard label={t("kpiForwarded")} value={k.forwarded_to_department} sublabel={pctOf(k.forwarded_to_department)} icon={<Send className="h-5 w-5" />} accent="purple" onClick={() => router.push("/petitions?status=FORWARDED_TO_DEPARTMENT")} />
        <StatCard label={t("kpiInProgress")} value={k.in_progress} sublabel={pctOf(k.in_progress)} icon={<Clock className="h-5 w-5" />} accent="orange" onClick={() => router.push("/petitions?status=IN_PROGRESS,ACTION_TAKEN,RESOLUTION_REVIEW")} />
        <StatCard label={t("kpiResolved")} value={k.resolved} sublabel={pctOf(k.resolved)} icon={<CheckCircle2 className="h-5 w-5" />} accent="green" onClick={() => router.push("/petitions?status=RESOLVED")} />
        <StatCard label={t("kpiRejected")} value={k.rejected} sublabel={pctOf(k.rejected)} icon={<XCircle className="h-5 w-5" />} accent="gray" onClick={() => router.push("/petitions?status=REJECTED")} />
        <StatCard label={t("kpiOverdue")} value={k.overdue} sublabel={k.overdue > 0 ? "SLA" : undefined} icon={<AlertTriangle className="h-5 w-5" />} accent="red" onClick={() => router.push("/petitions?overdue=true")} />
        <StatCard label={t("kpiPendingDept")} value={k.pending_with_departments} sublabel={pctOf(k.pending_with_departments)} icon={<Building2 className="h-5 w-5" />} accent="gold" />
        <StatCard label={t("kpiResolutionRate")} value={`${k.resolution_rate}%`} icon={<TrendingUp className="h-5 w-5" />} accent="green" />
      </div>

      {/* Charts & Scorecard */}
      {showAllAdminCharts && <DashboardCharts data={data} />}

      {/* Bottom Row: Overdue Escalations Table + Recent Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-7 overflow-hidden">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#A90000]" />
              <h3 className="text-sm font-bold text-[#1F1A17]">Overdue Escalations</h3>
            </div>
            <Link
              href="/petitions?overdue=true"
              className="text-xs font-bold text-[#A90000] border border-[#E6D9CD] rounded-full px-3 py-1 hover:bg-[#FAF7F2] inline-flex items-center gap-1 transition"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          {data.overdue_escalations.length === 0 ? (
            <p className="text-xs text-tvk-muted p-8 text-center">No overdue petitions — SLA compliance is on track.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF7F2] text-[#6E655E] border-b border-[#EFE8DE]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-bold">Petition ID</th>
                    <th className="text-left px-3 py-2.5 font-bold">Subject</th>
                    <th className="text-left px-3 py-2.5 font-bold">Department</th>
                    <th className="text-center px-3 py-2.5 font-bold">SLA Status</th>
                    <th className="text-right px-4 py-2.5 font-bold">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EBE2]">
                  {data.overdue_escalations.map((item) => {
                    const sla = getSlaRemaining(item.due_date, true);
                    return (
                      <tr key={item.id} className="hover:bg-[#FFF5F5]/60 transition">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Link href={`/petitions/${item.id}`} className="font-bold text-[#A90000] hover:underline">
                            {item.reference_no}
                          </Link>
                        </td>
                        <td className="px-3 py-3 max-w-[200px]">
                          <p className="font-semibold text-[#2A2420] truncate">{item.subject}</p>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-[#6E655E]">
                          {item.department_name || "—"}
                        </td>
                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FDECEC] text-[#B42318] border border-[#F5C7C7] text-[10.5px] font-bold">
                            {sla.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <PriorityBadge priority={item.priority} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="xl:col-span-5 overflow-hidden">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#A90000]" />
              <h3 className="text-sm font-bold text-[#1F1A17]">Recent Activity</h3>
            </div>
            <Link
              href="/petitions"
              className="text-xs font-bold text-[#A90000] border border-[#E6D9CD] rounded-full px-3 py-1 hover:bg-[#FAF7F2] inline-flex items-center gap-1 transition"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {data.recent_petitions.length === 0 ? (
              <p className="text-xs text-tvk-muted p-8 text-center">No recent petitions yet.</p>
            ) : (
              <div className="divide-y divide-[#F1EBE2]">
                {data.recent_petitions.slice(0, 6).map((item) => {
                  const isResolved = item.status === "RESOLVED";
                  const isField = item.status === "FIELD_VERIFICATION" || item.status === "ASSIGNED_TO_PARTY_MEMBER";
                  return (
                    <Link
                      key={item.id}
                      href={`/petitions/${item.id}`}
                      className="flex items-start gap-3 px-5 py-3.5 hover:bg-[#FAF7F2]/80 transition"
                    >
                      <div
                        className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isResolved
                            ? "bg-[#ECFDF3] text-[#059669]"
                            : isField
                            ? "bg-[#F5F3FF] text-[#7C3AED]"
                            : "bg-[#EFF6FF] text-[#2563EB]"
                        }`}
                      >
                        {isResolved ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : isField ? (
                          <UserCheck className="h-4 w-4" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 text-xs">
                        <p className="font-bold text-[#1F1A17] truncate">
                          {item.reference_no} — {item.subject}
                        </p>
                        <p className="text-[11px] text-[#7A7169] truncate mt-0.5">
                          {item.citizen_name} · {item.department_name || "Unassigned"}
                        </p>
                      </div>
                      <span className="text-[10.5px] font-medium text-[#8A8178] whitespace-nowrap shrink-0 mt-0.5">
                        {formatDate(item.received_date)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
