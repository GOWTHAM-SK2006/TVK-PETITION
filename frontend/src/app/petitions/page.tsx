"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, Eye, FilePlus2, Printer, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { api, downloadAuthenticatedFile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { formatDate, getSlaRemaining } from "@/lib/utils";
import { PetitionListItem } from "@/types";
import { AppShell } from "@/components/layout/AppShell";
import { PriorityBadge, StatusBadge } from "@/components/petitions/BadgesAndStepper";
import { Button } from "@/components/ui/Button";
import { EmptyState, LoadingState } from "@/components/ui/Feedback";
import { Card } from "@/components/ui/Primitives";

function PetitionListInner() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const searchParams = useSearchParams();

  const [items, setItems] = useState<PetitionListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priority, setPriority] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [overdueOnly, setOverdueOnly] = useState(searchParams.get("overdue") === "true");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortDir, setSortDir] = useState("desc");

  const [departments, setDepartments] = useState<Array<{ id: string; name_en: string }>>([]);
  const [districts, setDistricts] = useState<Array<{ id: string; name_en: string }>>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name_en: string }>>([]);

  useEffect(() => {
    Promise.all([api.get("/departments"), api.get("/geography/districts"), api.get("/categories")])
      .then(([d, dist, cat]) => {
        setDepartments(d.data || []);
        setDistricts(dist.data || []);
        setCategories(cat.data || []);
      })
      .catch(() => {});
  }, []);

  const fetchPetitions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/petitions", {
        params: {
          search: search || undefined,
          department_id: departmentId || undefined,
          district_id: districtId || undefined,
          category_id: categoryId || undefined,
          priority: priority || undefined,
          status: status || undefined,
          overdue_only: overdueOnly || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          sort_by: sortBy,
          sort_dir: sortDir,
          page,
          page_size: 12,
        },
      });
      setItems(res.data.items || []);
      setTotal(res.data.total || 0);
      setTotalPages(res.data.total_pages || 1);
    } finally {
      setLoading(false);
    }
  }, [search, departmentId, districtId, categoryId, priority, status, overdueOnly, dateFrom, dateTo, sortBy, sortDir, page]);

  useEffect(() => {
    const timer = setTimeout(fetchPetitions, 200);
    return () => clearTimeout(timer);
  }, [fetchPetitions]);

  const inputCls = "rounded-xl border border-tvk-border bg-white px-3 py-2 text-xs focus:border-tvk-red focus:outline-none";

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navPetitions")}</h1>
          <p className="text-xs text-tvk-muted">{total} petition(s) matching current scope and filters</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => downloadAuthenticatedFile("/petitions/export", "tvk_petitions.csv", { format: "csv", search, department_id: departmentId, district_id: districtId, status })}>
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => downloadAuthenticatedFile("/petitions/export", "tvk_petitions.xlsx", { format: "xlsx", search, department_id: departmentId, district_id: districtId, status })}>
            <Download className="h-3.5 w-3.5" /> Excel
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> {t("print")}
          </Button>
          {user?.primary_role_code !== "PARTY_MEMBER" && (
            <Link href="/petitions/new">
              <Button variant="primary" size="sm">
                <FilePlus2 className="h-4 w-4" /> {t("navRegisterPetition")}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-tvk-muted" />
            <input
              type="text"
              placeholder="Search ID, citizen name, mobile, or subject..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-tvk-border pl-9 pr-3 py-2 text-xs focus:border-tvk-red focus:outline-none"
            />
          </div>
          <select value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }} className={inputCls}>
            <option value="">All Departments</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name_en}</option>)}
          </select>
          <select value={districtId} onChange={(e) => { setDistrictId(e.target.value); setPage(1); }} className={inputCls}>
            <option value="">All Districts</option>
            {districts.map((d) => <option key={d.id} value={d.id}>{d.name_en}</option>)}
          </select>
          <select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }} className={inputCls}>
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name_en}</option>)}
          </select>
          <select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }} className={inputCls}>
            <option value="">All Priorities</option>
            {["NORMAL", "HIGH", "URGENT", "CRITICAL"].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={inputCls}>
            <option value="">All Statuses</option>
            {[
              "DRAFT","RECEIVED","UNDER_REVIEW","ASSIGNED_TO_PARTY_MEMBER","FIELD_VERIFICATION",
              "FORWARDED_TO_DEPARTMENT","IN_PROGRESS","ACTION_TAKEN","RESOLUTION_REVIEW","RESOLVED",
              "REJECTED","RETURNED_FOR_CORRECTION","ADDITIONAL_INFO_REQUIRED","ON_HOLD","REOPENED",
            ].map((s) => <option key={s} value={s}>{t(`status_${s}`)}</option>)}
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={inputCls} title="From date" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className={inputCls} title="To date" />
          <select value={`${sortBy}:${sortDir}`} onChange={(e) => { const [b, d] = e.target.value.split(":"); setSortBy(b); setSortDir(d); }} className={inputCls}>
            <option value="created_at:desc">Newest First</option>
            <option value="received_date:desc">Received Date ↓</option>
            <option value="due_date:asc">Due Date (Soonest)</option>
            <option value="reference_no:asc">Reference ID ↑</option>
          </select>
          <label className="flex items-center gap-2 text-xs font-medium text-tvk-text px-2">
            <input type="checkbox" checked={overdueOnly} onChange={(e) => { setOverdueOnly(e.target.checked); setPage(1); }} className="rounded text-tvk-red" />
            Overdue Only
          </label>
        </div>
      </Card>

      {/* Data Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <LoadingState message={t("loading")} />
        ) : items.length === 0 ? (
          <EmptyState title={t("noData")} description="Try adjusting your search or filter criteria." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-tvk-bg text-tvk-muted border-b border-tvk-border">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Petition ID</th>
                  <th className="text-left px-3 py-3 font-semibold">Citizen</th>
                  <th className="text-left px-3 py-3 font-semibold">Subject</th>
                  <th className="text-left px-3 py-3 font-semibold">Department</th>
                  <th className="text-left px-3 py-3 font-semibold">District</th>
                  <th className="text-left px-3 py-3 font-semibold">Priority</th>
                  <th className="text-left px-3 py-3 font-semibold">Received</th>
                  <th className="text-left px-3 py-3 font-semibold">Assigned</th>
                  <th className="text-left px-3 py-3 font-semibold">Status</th>
                  <th className="text-left px-3 py-3 font-semibold">Due / SLA</th>
                  <th className="text-right px-4 py-3 font-semibold print:hidden">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tvk-border">
                {items.map((p) => {
                  const sla = getSlaRemaining(p.due_date, p.is_overdue);
                  return (
                    <tr key={p.id} className="hover:bg-tvk-bg/50 transition">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Link href={`/petitions/${p.id}`} className="font-bold text-tvk-red hover:underline">
                          {p.reference_no}
                        </Link>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="font-semibold text-tvk-text">{p.citizen_name}</div>
                        <div className="text-[11px] text-tvk-muted">{p.citizen_mobile}</div>
                      </td>
                      <td className="px-3 py-3 max-w-[220px]">
                        <p className="truncate font-medium text-tvk-text" title={p.subject}>{p.subject}</p>
                        <p className="text-[10px] text-tvk-muted">{p.category_name || "—"}</p>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-tvk-muted">{p.department_name || "—"}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-tvk-muted">{p.district_name || "—"}</td>
                      <td className="px-3 py-3 whitespace-nowrap"><PriorityBadge priority={p.priority} /></td>
                      <td className="px-3 py-3 whitespace-nowrap text-tvk-muted">{formatDate(p.received_date)}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-tvk-muted">{p.assigned_officer_name || "Unassigned"}</td>
                      <td className="px-3 py-3 whitespace-nowrap"><StatusBadge status={p.status} /></td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className={p.is_overdue ? "text-tvk-red font-bold" : "text-tvk-text"}>{formatDate(p.due_date)}</div>
                        {p.status !== "RESOLVED" && p.status !== "REJECTED" && (
                          <div className={`text-[10px] ${sla.urgent ? "text-tvk-red font-semibold" : "text-tvk-muted"}`}>{sla.label}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right print:hidden">
                        <Link href={`/petitions/${p.id}`}>
                          <Button variant="outline" size="sm">
                            <Eye className="h-3.5 w-3.5" /> {t("view")}
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-tvk-border flex items-center justify-between text-xs text-tvk-muted print:hidden">
          <span>Page {page} of {totalPages} ({total} total)</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </Button>
            <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function PetitionsPage() {
  return (
    <AppShell>
      <Suspense fallback={<LoadingState />}>
        <PetitionListInner />
      </Suspense>
    </AppShell>
  );
}
