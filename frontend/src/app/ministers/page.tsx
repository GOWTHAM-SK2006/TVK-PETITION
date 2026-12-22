"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Plus } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { EmptyState, LoadingState, Modal, Toast } from "@/components/ui/Feedback";
import { Card, CardContent } from "@/components/ui/Primitives";

export default function MinistersPage() {
  const { t } = useLanguage();
  const [profiles, setProfiles] = useState<Array<{
    id: string; full_name: string; email?: string; phone?: string;
    department_name?: string; designation_en: string; portfolio_note?: string;
    is_active: boolean; is_demo: boolean;
    stats: { total_petitions: number; resolved: number; pending: number; overdue: number; staff_count: number };
  }>>([]);
  const [users, setUsers] = useState<Array<{ id: string; full_name: string }>>([]);
  const [depts, setDepts] = useState<Array<{ id: string; name_en: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ user_id: "", department_id: "", designation_en: "", designation_ta: "", portfolio_note: "", contact_phone: "" });
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const load = async () => {
    setLoading(true);
    try { const r = await api.get("/ministers"); setProfiles(r.data || []); } finally { setLoading(false); }
  };
  useEffect(() => {
    load();
    api.get("/users?role=MINISTER").then((r) => setUsers(r.data || [])).catch(() => {});
    api.get("/departments").then((r) => setDepts(r.data || [])).catch(() => {});
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/ministers", form);
      setOpen(false);
      setToast({ msg: "Minister / Department Head profile created", type: "success" });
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
            <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navMinisters")}</h1>
            <p className="text-xs text-tvk-muted">Configure verified Minister / Department Head profiles (no unverified names hardcoded).</p>
          </div>
          <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Profile</Button>
        </div>

        {loading ? <LoadingState /> : profiles.length === 0 ? <Card><EmptyState title={t("noData")} /></Card> : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {profiles.map((mp) => (
              <Card key={mp.id}>
                <CardContent className="space-y-3 text-xs">
                  <div className="flex items-start gap-3">
                    <div className="h-12 w-12 rounded-2xl bg-tvk-red text-tvk-gold flex items-center justify-center shrink-0">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-tvk-text truncate">{mp.full_name}</h3>
                        {mp.is_demo && <span className="px-1.5 py-0.5 rounded bg-tvk-gold text-tvk-red text-[9px] font-bold">DEMO</span>}
                      </div>
                      <p className="text-tvk-red font-semibold">{mp.designation_en}</p>
                      <p className="text-tvk-muted">{mp.department_name || "No department assigned"}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center bg-tvk-bg rounded-xl p-2.5">
                    <div><p className="font-bold">{mp.stats.total_petitions}</p><p className="text-[10px] text-tvk-muted">Total</p></div>
                    <div><p className="font-bold text-emerald-700">{mp.stats.resolved}</p><p className="text-[10px] text-tvk-muted">Resolved</p></div>
                    <div><p className="font-bold text-tvk-red">{mp.stats.overdue}</p><p className="text-[10px] text-tvk-muted">Overdue</p></div>
                    <div><p className="font-bold text-blue-700">{mp.stats.staff_count}</p><p className="text-[10px] text-tvk-muted">Staff</p></div>
                  </div>
                  <p className="text-[11px] text-tvk-muted">{mp.email} {mp.phone ? `· ${mp.phone}` : ""}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Minister / Department Head Profile">
        <form onSubmit={create} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">User Account *</label>
            <select required value={form.user_id} onChange={(e) => setForm({ ...form, user_id: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
              <option value="">Select minister role user...</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}
            </select>
          </div>
          <div><label className="block font-semibold mb-1">Department</label>
            <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
              <option value="">Select department...</option>
              {depts.map((d) => <option key={d.id} value={d.id}>{d.name_en}</option>)}
            </select>
          </div>
          <div><label className="block font-semibold mb-1">Designation (English) *</label><input required value={form.designation_en} onChange={(e) => setForm({ ...form, designation_en: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
          <div><label className="block font-semibold mb-1">Designation (Tamil)</label><input value={form.designation_ta} onChange={(e) => setForm({ ...form, designation_ta: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
          <div><label className="block font-semibold mb-1">Portfolio Note</label><textarea rows={2} value={form.portfolio_note} onChange={(e) => setForm({ ...form, portfolio_note: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>{t("cancel")}</Button><Button type="submit">{t("save")}</Button></div>
        </form>
      </Modal>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </AppShell>
  );
}
