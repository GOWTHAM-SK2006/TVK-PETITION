"use client";

import React, { useEffect, useState } from "react";
import { Building2, Plus } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { LoadingState, Modal, Toast } from "@/components/ui/Feedback";
import { Card, CardContent } from "@/components/ui/Primitives";

interface DeptRow {
  id: string;
  code: string;
  name_en: string;
  name_ta: string;
  department_type: string;
  head_name?: string | null;
  contact_email?: string | null;
  is_active: boolean;
  is_demo: boolean;
  stats: { total: number; resolved: number; pending: number; overdue: number; resolution_rate: number };
}

export default function DepartmentsPage() {
  const { user } = useAuth();
  const { t, lang } = useLanguage();
  const [depts, setDepts] = useState<DeptRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: "", name_en: "", name_ta: "", department_type: "PARTY_COORDINATION", description: "", contact_email: "" });
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const load = async () => {
    setLoading(true);
    try { const r = await api.get("/departments"); setDepts(r.data || []); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/departments", form);
      setOpen(false);
      setForm({ code: "", name_en: "", name_ta: "", department_type: "PARTY_COORDINATION", description: "", contact_email: "" });
      setToast({ msg: "Department created", type: "success" });
      load();
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  const toggleActive = async (d: DeptRow) => {
    try {
      await api.put(`/departments/${d.id}`, { is_active: !d.is_active });
      setToast({ msg: `Department ${d.is_active ? "deactivated" : "activated"}`, type: "success" });
      load();
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navDepartments")}</h1>
            <p className="text-xs text-tvk-muted">Party coordination desks are kept clearly distinct from external government referral records.</p>
          </div>
          {user?.primary_role_code === "SUPER_ADMIN" && (
            <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Department</Button>
          )}
        </div>

        {loading ? <LoadingState /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {depts.map((d) => (
              <Card key={d.id}>
                <CardContent className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-xl bg-red-50 text-tvk-red flex items-center justify-center"><Building2 className="h-4 w-4" /></div>
                      <div>
                        <p className="text-sm font-bold text-tvk-text">{lang === "ta" ? d.name_ta : d.name_en}</p>
                        <p className="text-[11px] text-tvk-muted">{d.code}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${d.department_type === "EXTERNAL_GOVT_REFERRAL" ? "bg-purple-50 text-purple-800 border-purple-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}>
                      {d.department_type === "EXTERNAL_GOVT_REFERRAL" ? "External Referral" : "Party Desk"}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center bg-tvk-bg rounded-xl p-2.5 text-xs">
                    <div><p className="font-bold text-tvk-text">{d.stats.total}</p><p className="text-[10px] text-tvk-muted">Total</p></div>
                    <div><p className="font-bold text-emerald-700">{d.stats.resolved}</p><p className="text-[10px] text-tvk-muted">Resolved</p></div>
                    <div><p className="font-bold text-blue-700">{d.stats.pending}</p><p className="text-[10px] text-tvk-muted">Pending</p></div>
                    <div><p className="font-bold text-tvk-red">{d.stats.overdue}</p><p className="text-[10px] text-tvk-muted">Overdue</p></div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-tvk-border">
                    <span className="text-tvk-muted">Head: <strong className="text-tvk-text">{d.head_name || "Unassigned"}</strong></span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-emerald-700">{d.stats.resolution_rate}%</span>
                      {user?.primary_role_code === "SUPER_ADMIN" && (
                        <button onClick={() => toggleActive(d)} className="text-tvk-red font-semibold hover:underline">
                          {d.is_active ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Configurable Department">
        <form onSubmit={create} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Code *</label><input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" placeholder="AGRI-DESK" /></div>
            <div><label className="block font-semibold mb-1">Type *</label>
              <select value={form.department_type} onChange={(e) => setForm({ ...form, department_type: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
                <option value="PARTY_COORDINATION">Party Coordination Desk</option>
                <option value="PUBLIC_GRIEVANCE_DESK">Public Grievance Desk</option>
                <option value="EXTERNAL_GOVT_REFERRAL">External Govt Referral</option>
              </select>
            </div>
          </div>
          <div><label className="block font-semibold mb-1">Name (English) *</label><input required value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
          <div><label className="block font-semibold mb-1">Name (Tamil) *</label><input required value={form.name_ta} onChange={(e) => setForm({ ...form, name_ta: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
          <div><label className="block font-semibold mb-1">Contact Email</label><input type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button type="submit">{t("save")}</Button>
          </div>
        </form>
      </Modal>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </AppShell>
  );
}
