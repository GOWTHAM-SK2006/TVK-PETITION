"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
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
import { formatDate } from "@/lib/utils";
import { DashboardSummary } from "@/types";
import { DashboardCharts } from "@/components/charts/DashboardCharts";
import { PriorityBadge, StatusBadge } from "@/components/petitions/BadgesAndStepper";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/Feedback";
import { Card, CardContent, CardHeader, StatCard } from "@/components/ui/Primitives";

export function RoleDashboardView({ title, subtitle, showAllAdminCharts = false }: { title: string; subtitle: string; showAllAdminCharts?: boolean }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<DashboardSummary>("/dashboard/summary")
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) return <LoadingState message={t("loading")} />;
  const k = data.kpis;
  const canRegister = user && user.primary_role_code !== "PARTY_MEMBER";

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{title}</h1>
          <p className="text-xs sm:text-sm text-tvk-muted mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/petitions">
            <Button variant="outline" size="sm">{t("navPetitions")}</Button>
          </Link>
          {canRegister && (
            <Link href="/petitions/new">
              <Button variant="primary" size="sm">
                <FilePlus2 className="h-4 w-4" />
                {t("navRegisterPetition")}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* 10 Dynamic DB-Backed KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <StatCard label={t("kpiTotal")} value={k.total} icon={<FileText className="h-5 w-5" />} accent="red" onClick={() => router.push("/petitions")} />
        <StatCard label={t("kpiReceived")} value={k.received} icon={<Inbox className="h-5 w-5" />} accent="blue" onClick={() => router.push("/petitions?status=RECEIVED,UNDER_REVIEW")} />
        <StatCard label={t("kpiAssignedMember")} value={k.assigned_to_party_member} icon={<UserCheck className="h-5 w-5" />} accent="gold" onClick={() => router.push("/petitions?status=ASSIGNED_TO_PARTY_MEMBER,FIELD_VERIFICATION")} />
        <StatCard label={t("kpiForwarded")} value={k.forwarded_to_department} icon={<Send className="h-5 w-5" />} accent="blue" onClick={() => router.push("/petitions?status=FORWARDED_TO_DEPARTMENT")} />
        <StatCard label={t("kpiInProgress")} value={k.in_progress} icon={<Clock className="h-5 w-5" />} accent="orange" onClick={() => router.push("/petitions?status=IN_PROGRESS,ACTION_TAKEN,RESOLUTION_REVIEW")} />
        <StatCard label={t("kpiResolved")} value={k.resolved} icon={<CheckCircle2 className="h-5 w-5" />} accent="green" onClick={() => router.push("/petitions?status=RESOLVED")} />
        <StatCard label={t("kpiRejected")} value={k.rejected} icon={<XCircle className="h-5 w-5" />} accent="gray" onClick={() => router.push("/petitions?status=REJECTED")} />
        <StatCard label={t("kpiOverdue")} value={k.overdue} icon={<AlertTriangle className="h-5 w-5" />} accent="red" onClick={() => router.push("/petitions?overdue=true")} />
        <StatCard label={t("kpiPendingDept")} value={k.pending_with_departments} icon={<Building2 className="h-5 w-5" />} accent="orange" />
        <StatCard label={t("kpiResolutionRate")} value={`${k.resolution_rate}%`} icon={<TrendingUp className="h-5 w-5" />} accent="green" />
      </div>

      {/* Charts & Scorecard */}
      {showAllAdminCharts && <DashboardCharts data={data} />}

      {/* F. Overdue Escalations & Recent Petitions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-tvk-red" />
              <h3 className="text-sm font-bold text-tvk-text">F. Overdue Escalations</h3>
            </div>
            <Link href="/petitions?overdue=true" className="text-xs font-semibold text-tvk-red hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {data.overdue_escalations.length === 0 ? (
              <p className="text-xs text-tvk-muted p-6 text-center">No overdue petitions — SLA compliance on track.</p>
            ) : (
              <div className="divide-y divide-tvk-border">
                {data.overdue_escalations.map((item) => (
                  <Link key={item.id} href={`/petitions/${item.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-red-50/40 transition">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-tvk-red">{item.reference_no}</span>
                        <PriorityBadge priority={item.priority} />
                      </div>
                      <p className="text-xs text-tvk-text font-medium truncate mt-0.5">{item.subject}</p>
                      <p className="text-[11px] text-tvk-muted">{item.department_name} · Due {formatDate(item.due_date)}</p>
                    </div>
                    <StatusBadge status={item.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-tvk-text">Recent Petitions</h3>
            <Link href="/petitions" className="text-xs font-semibold text-tvk-red hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-tvk-border">
              {data.recent_petitions.map((item) => (
                <Link key={item.id} href={`/petitions/${item.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-tvk-bg/60 transition">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-tvk-red">{item.reference_no}</span>
                      <span className="text-[11px] text-tvk-muted">{item.citizen_name}</span>
                    </div>
                    <p className="text-xs font-medium text-tvk-text truncate mt-0.5">{item.subject}</p>
                    <p className="text-[11px] text-tvk-muted">{item.department_name} · {formatDate(item.received_date)}</p>
                  </div>
                  <StatusBadge status={item.status} />
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
