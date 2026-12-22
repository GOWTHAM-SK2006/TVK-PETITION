"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { UserCheck } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { formatDate } from "@/lib/utils";
import { AppShell } from "@/components/layout/AppShell";
import { PriorityBadge, StatusBadge } from "@/components/petitions/BadgesAndStepper";
import { Button } from "@/components/ui/Button";
import { EmptyState, LoadingState, Modal, Toast } from "@/components/ui/Feedback";
import { Card } from "@/components/ui/Primitives";

interface AssignmentRow {
  id: string;
  petition_id: string;
  reference_no: string;
  subject: string;
  petition_status: string;
  assigned_to_name: string;
  assigned_role_code: string;
  assigned_by_name: string;
  due_date?: string | null;
  priority: string;
  instructions?: string | null;
  assignment_status: string;
  assigned_at: string;
}

export default function AssignmentsPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [rows, setRows] = useState<AssignmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [petitions, setPetitions] = useState<Array<{ id: string; reference_no: string; subject: string }>>([]);
  const [users, setUsers] = useState<Array<{ id: string; full_name: string; primary_role_code: string }>>([]);
  const [form, setForm] = useState({ petition_id: "", assigned_to_user_id: "", due_date: "", priority: "NORMAL", instructions: "" });
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const canAssign = user && ["SUPER_ADMIN", "MINISTER", "DISTRICT_COORDINATOR"].includes(user.primary_role_code);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/assignments");
      setRows(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    if (canAssign) {
      api.get("/petitions?page_size=100").then((r) => setPetitions(r.data.items || [])).catch(() => {});
      api.get("/users").then((r) => setUsers(r.data || [])).catch(() => {});
    }
  }, [canAssign]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/assignments", {
        ...form,
        due_date: form.due_date ? new Date(form.due_date).toISOString() : undefined,
      });
      setToast({ msg: "Assignment created and user notified", type: "success" });
      setOpen(false);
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
            <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navAssignments")}</h1>
            <p className="text-xs text-tvk-muted">Track staff and party member task assignments, deadlines, and instructions.</p>
          </div>
          {canAssign && (
            <Button onClick={() => setOpen(true)} size="sm">
              <UserCheck className="h-4 w-4" /> New Assignment
            </Button>
          )}
        </div>

        <Card className="overflow-hidden">
          {loading ? <LoadingState /> : rows.length === 0 ? <EmptyState title={t("noData")} /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-tvk-bg text-tvk-muted border-b border-tvk-border">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Petition ID</th>
                    <th className="text-left px-3 py-3 font-semibold">Assigned To</th>
                    <th className="text-left px-3 py-3 font-semibold">Assigned By</th>
                    <th className="text-left px-3 py-3 font-semibold">Priority</th>
                    <th className="text-left px-3 py-3 font-semibold">Due Date</th>
                    <th className="text-left px-3 py-3 font-semibold">Petition Status</th>
                    <th className="text-left px-3 py-3 font-semibold">Task Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tvk-border">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-tvk-bg/50">
                      <td className="px-4 py-3">
                        <Link href={`/petitions/${r.petition_id}`} className="font-bold text-tvk-red hover:underline">{r.reference_no}</Link>
                        <p className="text-[11px] text-tvk-muted truncate max-w-[240px]">{r.subject}</p>
                      </td>
                      <td className="px-3 py-3"><span className="font-semibold">{r.assigned_to_name}</span><p className="text-[10px] text-tvk-muted">{t(`role_${r.assigned_role_code}`)}</p></td>
                      <td className="px-3 py-3 text-tvk-muted">{r.assigned_by_name}</td>
                      <td className="px-3 py-3"><PriorityBadge priority={r.priority} /></td>
                      <td className="px-3 py-3 text-tvk-muted">{formatDate(r.due_date)}</td>
                      <td className="px-3 py-3"><StatusBadge status={r.petition_status} /></td>
                      <td className="px-3 py-3 font-semibold">{r.assignment_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Petition Assignment">
        <form onSubmit={submit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Petition *</label>
            <select required value={form.petition_id} onChange={(e) => setForm({ ...form, petition_id: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
              <option value="">Select petition...</option>
              {petitions.map((p) => <option key={p.id} value={p.id}>{p.reference_no} — {p.subject}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Assign To *</label>
            <select required value={form.assigned_to_user_id} onChange={(e) => setForm({ ...form, assigned_to_user_id: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
              <option value="">Select staff or party member...</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.full_name} ({t(`role_${u.primary_role_code}`)})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Due Date</label>
              <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
                {["NORMAL", "HIGH", "URGENT", "CRITICAL"].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Instructions</label>
            <textarea rows={3} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button type="submit">Assign Petition</Button>
          </div>
        </form>
      </Modal>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </AppShell>
  );
}
