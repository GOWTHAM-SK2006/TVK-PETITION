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
  Database,
  FilePlus2,
  FileText,
  Inbox,
  Send,
  TrendingUp,
  UserCheck,
  XCircle,
} from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { formatDate, getSlaRemaining } from "@/lib/utils";
import { DashboardSummary } from "@/types";
import { DashboardCharts } from "@/components/charts/DashboardCharts";
import { PriorityBadge } from "@/components/petitions/BadgesAndStepper";
import { Button } from "@/components/ui/Button";
import { LoadingState, Toast } from "@/components/ui/Feedback";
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
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const loadDashboard = () => {
    setLoading(true);
    api
      .get<DashboardSummary>("/dashboard/summary")
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleLoadDemo = async () => {
    setSeeding(true);
    try {
      const res = await api.post("/admin/seed-demo");
      const count = res.data?.demo_petitions_created ?? res.data?.demo_petitions ?? 0;
      setToast({ msg: `Loaded ${count} professional [DEMO] petitions successfully!`, type: "success" });
      loadDashboard();
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    } finally {
      setSeeding(false);
    }
  };

  if (loading || !data) return <LoadingState message={t("loading")} />;
  const k = data.kpis;
  const canRegister = user && user.primary_role_code !== "PARTY_MEMBER";
  const pctOf = (n: number) => (k.total > 0 ? `${Math.round((n / k.total) * 100)}%` : "0%");

  return (
    <div className="space-y-5">
      {/* Simple, Ultra-Clean Single-Row Welcome & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EAE4DC]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-1 h-10 rounded-full bg-[#A90000] shrink-0" />
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-[#1C1815] tracking-tight truncate">
              {title}
            </h1>
            <p className="text-xs text-[#6E655D] truncate mt-0.5">
              Welcome back, <span className="font-semibold text-[#3B332D]">{user ? user.full_name : "Admin"}</span> · {subtitle}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user?.primary_role_code === "SUPER_ADMIN" && k.total === 0 && (
            <Button
              variant="gold"
              size="sm"
              loading={seeding}
              onClick={handleLoadDemo}
              className="rounded-xl"
            >
              <Database className="h-4 w-4" />
              Load Demo Data
            </Button>
          )}
          <Link href="/petitions">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl border-[#E2DBD1] text-[#3B332D] hover:bg-white hover:border-[#A90000] hover:text-[#A90000]"
            >
              {t("navPetitions")}
            </Button>
          </Link>
          {canRegister && (
            <Link href="/petitions/new">
              <Button variant="primary" size="sm" className="rounded-xl bg-[#A90000] hover:bg-[#8A0000]">
                <FilePlus2 className="h-4 w-4" />
                {t("navRegisterPetition")}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* 10 Crisp Executive KPI Cards (5 × 2 grid) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <StatCard label={t("kpiTotal")} value={k.total} sublabel={k.total > 0 ? "Live" : undefined} icon={<FileText className="h-[18px] w-[18px]" />} accent="red" onClick={() => router.push("/petitions")} />
        <StatCard label={t("kpiReceived")} value={k.received} sublabel={pctOf(k.received)} icon={<Inbox className="h-[18px] w-[18px]" />} accent="blue" onClick={() => router.push("/petitions?status=RECEIVED,UNDER_REVIEW")} />
        <StatCard label={t("kpiAssignedMember")} value={k.assigned_to_party_member} sublabel={pctOf(k.assigned_to_party_member)} icon={<UserCheck className="h-[18px] w-[18px]" />} accent="gold" onClick={() => router.push("/petitions?status=ASSIGNED_TO_PARTY_MEMBER,FIELD_VERIFICATION")} />
        <StatCard label={t("kpiForwarded")} value={k.forwarded_to_department} sublabel={pctOf(k.forwarded_to_department)} icon={<Send className="h-[18px] w-[18px]" />} accent="purple" onClick={() => router.push("/petitions?status=FORWARDED_TO_DEPARTMENT")} />
        <StatCard label={t("kpiInProgress")} value={k.in_progress} sublabel={pctOf(k.in_progress)} icon={<Clock className="h-[18px] w-[18px]" />} accent="orange" onClick={() => router.push("/petitions?status=IN_PROGRESS,ACTION_TAKEN,RESOLUTION_REVIEW")} />
        <StatCard label={t("kpiResolved")} value={k.resolved} sublabel={pctOf(k.resolved)} icon={<CheckCircle2 className="h-[18px] w-[18px]" />} accent="green" onClick={() => router.push("/petitions?status=RESOLVED")} />
        <StatCard label={t("kpiRejected")} value={k.rejected} sublabel={pctOf(k.rejected)} icon={<XCircle className="h-[18px] w-[18px]" />} accent="gray" onClick={() => router.push("/petitions?status=REJECTED")} />
        <StatCard label={t("kpiOverdue")} value={k.overdue} sublabel={k.overdue > 0 ? "SLA" : undefined} icon={<AlertTriangle className="h-[18px] w-[18px]" />} accent="red" onClick={() => router.push("/petitions?overdue=true")} />
        <StatCard label={t("kpiPendingDept")} value={k.pending_with_departments} sublabel={pctOf(k.pending_with_departments)} icon={<Building2 className="h-[18px] w-[18px]" />} accent="gold" />
        <StatCard label={t("kpiResolutionRate")} value={`${k.resolution_rate}%`} icon={<TrendingUp className="h-[18px] w-[18px]" />} accent="green" />
      </div>

      {/* Charts & Scorecard */}
      {showAllAdminCharts && <DashboardCharts data={data} />}

      {/* Bottom Row: Overdue Escalations + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-7 overflow-hidden">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#A90000]" />
              <h3 className="text-sm font-bold text-[#1C1815]">Overdue Escalations</h3>
            </div>
            <Link
              href="/petitions?overdue=true"
              className="text-xs font-semibold text-[#A90000] border border-[#EAE2D8] rounded-full px-3 py-1 hover:bg-[#FAF7F2] inline-flex items-center gap-1 transition"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          {data.overdue_escalations.length === 0 ? (
            <p className="text-xs text-[#7B726A] p-8 text-center">No overdue petitions — SLA compliance is on track.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF8F5] text-[#6E655D] border-b border-[#EFEAE2]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">Petition ID</th>
                    <th className="text-left px-3 py-2.5 font-semibold">Subject</th>
                    <th className="text-left px-3 py-2.5 font-semibold">Department</th>
                    <th className="text-center px-3 py-2.5 font-semibold">SLA Status</th>
                    <th className="text-right px-4 py-2.5 font-semibold">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EDE5]">
                  {data.overdue_escalations.map((item) => {
                    const sla = getSlaRemaining(item.due_date, true);
                    return (
                      <tr key={item.id} className="hover:bg-[#FFF9F9] transition">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Link href={`/petitions/${item.id}`} className="font-bold text-[#A90000] hover:underline">
                            {item.reference_no}
                          </Link>
                        </td>
                        <td className="px-3 py-3 max-w-[200px]">
                          <p className="font-medium text-[#2A2420] truncate">{item.subject}</p>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-[#6E655D]">
                          {item.department_name || "—"}
                        </td>
                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FEF2F2] text-[#B42318] border border-[#FECACA] text-[10.5px] font-semibold">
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
              <h3 className="text-sm font-bold text-[#1C1815]">Recent Activity</h3>
            </div>
            <Link
              href="/petitions"
              className="text-xs font-semibold text-[#A90000] border border-[#EAE2D8] rounded-full px-3 py-1 hover:bg-[#FAF7F2] inline-flex items-center gap-1 transition"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {data.recent_petitions.length === 0 ? (
              <p className="text-xs text-[#7B726A] p-8 text-center">No recent petitions yet.</p>
            ) : (
              <div className="divide-y divide-[#F3EDE5]">
                {data.recent_petitions.slice(0, 6).map((item) => {
                  const isResolved = item.status === "RESOLVED";
                  const isField = item.status === "FIELD_VERIFICATION" || item.status === "ASSIGNED_TO_PARTY_MEMBER";
                  return (
                    <Link
                      key={item.id}
                      href={`/petitions/${item.id}`}
                      className="flex items-start gap-3 px-5 py-3.5 hover:bg-[#FAF8F5] transition"
                    >
                      <div
                        className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isResolved
                            ? "bg-[#ECFDF5] text-[#059669]"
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
                        <p className="font-semibold text-[#1C1815] truncate">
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
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
