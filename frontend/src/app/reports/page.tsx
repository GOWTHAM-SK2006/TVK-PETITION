"use client";

import React, { useEffect, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { api, downloadAuthenticatedFile } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/Feedback";
import { Card, CardContent, CardHeader } from "@/components/ui/Primitives";

const REPORT_TYPES = [
  { key: "total", label: "Total Petition Report" },
  { key: "department", label: "Department-wise Report" },
  { key: "district", label: "District-wise Report" },
  { key: "category", label: "Category-wise Report" },
  { key: "resolved", label: "Resolved Petitions Report" },
  { key: "pending", label: "Pending Petitions Report" },
  { key: "overdue", label: "Overdue / SLA Breach Report" },
];

export default function ReportsPage() {
  const { t } = useLanguage();
  const [reportType, setReportType] = useState("department");
  const [departmentId, setDepartmentId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [depts, setDepts] = useState<Array<{ id: string; name_en: string }>>([]);
  const [preview, setPreview] = useState<{ title: string; headers: string[]; rows: string[][] } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { api.get("/departments").then((r) => setDepts(r.data || [])).catch(() => {}); }, []);

  const generate = async () => {
    setLoading(true);
    try {
      const r = await api.get("/reports/generate", {
        params: {
          report_type: reportType,
          format: "json",
          department_id: departmentId || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        },
      });
      setPreview(r.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { generate(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [reportType]);

  const exportFile = (fmt: "csv" | "xlsx" | "pdf") => {
    downloadAuthenticatedFile("/reports/generate", `tvk_${reportType}_report.${fmt}`, {
      report_type: reportType,
      format: fmt,
      department_id: departmentId || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    });
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navReports")}</h1>
            <p className="text-xs text-tvk-muted">Generate dynamic database-backed reports and export as PDF, Excel, or CSV.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => exportFile("csv")}><Download className="h-3.5 w-3.5" /> CSV</Button>
            <Button variant="secondary" size="sm" onClick={() => exportFile("xlsx")}><FileSpreadsheet className="h-3.5 w-3.5" /> Excel</Button>
            <Button variant="primary" size="sm" onClick={() => exportFile("pdf")}><Download className="h-3.5 w-3.5" /> PDF</Button>
          </div>
        </div>

        <Card>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="rounded-xl border border-tvk-border px-3 py-2 text-xs lg:col-span-2">
              {REPORT_TYPES.map((rt) => <option key={rt.key} value={rt.key}>{rt.label}</option>)}
            </select>
            <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="rounded-xl border border-tvk-border px-3 py-2 text-xs">
              <option value="">All Departments</option>
              {depts.map((d) => <option key={d.id} value={d.id}>{d.name_en}</option>)}
            </select>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="rounded-xl border border-tvk-border px-3 py-2 text-xs" />
            <div className="flex gap-2">
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="flex-1 rounded-xl border border-tvk-border px-3 py-2 text-xs" />
              <Button size="sm" onClick={generate}>Apply</Button>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader><h3 className="text-sm font-bold text-tvk-red">{preview?.title || "Report Preview"}</h3></CardHeader>
          {loading ? <LoadingState /> : preview && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-tvk-bg text-tvk-muted border-b border-tvk-border">
                  <tr>
                    {preview.headers.map((h) => <th key={h} className="text-left px-4 py-3 font-semibold">{h}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-tvk-border">
                  {preview.rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-tvk-bg/50">
                      {row.map((cell, ci) => <td key={ci} className="px-4 py-2.5 whitespace-nowrap">{cell}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
