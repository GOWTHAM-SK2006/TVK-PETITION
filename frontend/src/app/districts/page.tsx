"use client";

import React, { useEffect, useState } from "react";
import { Map, Plus } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { LoadingState, Modal, Toast } from "@/components/ui/Feedback";
import { Card } from "@/components/ui/Primitives";

export default function DistrictsPage() {
  const { user } = useAuth();
  const { t, lang } = useLanguage();
  const [rows, setRows] = useState<Array<{ id: string; code: string; name_en: string; name_ta: string; constituency_count: number; petition_count: number; resolved_count: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: "", name_en: "", name_ta: "", state_name: "Tamil Nadu" });
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const load = async () => { setLoading(true); try { const r = await api.get("/geography/districts"); setRows(r.data || []); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await api.post("/geography/districts", form); setOpen(false); setToast({ msg: "District added", type: "success" }); load(); }
    catch (err) { setToast({ msg: getApiErrorMessage(err), type: "error" }); }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navDistricts")}</h1>
            <p className="text-xs text-tvk-muted">State → District → Taluk → Constituency → Locality hierarchy master data.</p>
          </div>
          {user?.primary_role_code === "SUPER_ADMIN" && <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add District</Button>}
        </div>
        <Card className="overflow-hidden">
          {loading ? <LoadingState /> : (
            <table className="w-full text-xs">
              <thead className="bg-tvk-bg text-tvk-muted border-b border-tvk-border">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Code</th>
                  <th className="text-left px-3 py-3 font-semibold">District</th>
                  <th className="text-right px-3 py-3 font-semibold">Constituencies</th>
                  <th className="text-right px-3 py-3 font-semibold">Petitions</th>
                  <th className="text-right px-4 py-3 font-semibold">Resolved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tvk-border">
                {rows.map((d) => (
                  <tr key={d.id} className="hover:bg-tvk-bg/50">
                    <td className="px-4 py-3 font-bold text-tvk-red">{d.code}</td>
                    <td className="px-3 py-3 font-semibold flex items-center gap-2"><Map className="h-3.5 w-3.5 text-tvk-muted" /> {lang === "ta" ? d.name_ta : d.name_en}</td>
                    <td className="px-3 py-3 text-right">{d.constituency_count}</td>
                    <td className="px-3 py-3 text-right font-semibold">{d.petition_count}</td>
                    <td className="px-4 py-3 text-right text-emerald-700 font-semibold">{d.resolved_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Add District">
        <form onSubmit={create} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">Code *</label><input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" placeholder="VLR" /></div>
          <div><label className="block font-semibold mb-1">Name (English) *</label><input required value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
          <div><label className="block font-semibold mb-1">Name (Tamil) *</label><input required value={form.name_ta} onChange={(e) => setForm({ ...form, name_ta: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>{t("cancel")}</Button><Button type="submit">{t("save")}</Button></div>
        </form>
      </Modal>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </AppShell>
  );
}
