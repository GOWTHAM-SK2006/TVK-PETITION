"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Check, RotateCcw } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { formatDate } from "@/lib/utils";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { EmptyState, LoadingState, Modal, Toast } from "@/components/ui/Feedback";
import { Card, CardContent } from "@/components/ui/Primitives";

export default function ActionTakenPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [reports, setReports] = useState<Array<Record<string, string>>>([]);
  const [petitions, setPetitions] = useState<Array<{ id: string; reference_no: string; subject: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    petition_id: "",
    action_date: new Date().toISOString().split("T")[0],
    action_summary: "",
    action_details: "",
    outcome: "READY_FOR_REVIEW",
    external_reference_no: "",
  });
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const canSubmit = user && ["SUPER_ADMIN", "DEPARTMENT_OFFICER", "MINISTER"].includes(user.primary_role_code);
  const canReview = user && ["SUPER_ADMIN", "MINISTER"].includes(user.primary_role_code);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.get("/action-taken/reports");
      setReports(r.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    api.get("/petitions?page_size=100").then((r) => setPetitions(r.data.items || [])).catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/action-taken/reports", form);
      setToast({ msg: "Action-taken report submitted", type: "success" });
      setOpen(false);
      load();
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  const review = async (id: string, decision: "APPROVED" | "RETURNED") => {
    try {
      await api.post(`/action-taken/reports/${id}/review`, { decision, reviewer_remarks: `ATR ${decision}` });
      setToast({ msg: `Action report ${decision.toLowerCase()}`, type: "success" });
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
            <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navActionTaken")}</h1>
            <p className="text-xs text-tvk-muted">Department officer completion reports, evidence references, and resolution sign-off.</p>
          </div>
          {canSubmit && (
            <Button size="sm" onClick={() => setOpen(true)}>
              <CheckCircle2 className="h-4 w-4" /> Submit Action Report
            </Button>
          )}
        </div>

        {loading ? <LoadingState /> : reports.length === 0 ? <Card><EmptyState title={t("noData")} /></Card> : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {reports.map((r) => (
              <Card key={r.id}>
                <CardContent className="space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link href={`/petitions/${r.petition_id}`} className="font-bold text-tvk-red hover:underline">{r.reference_no}</Link>
                      <p className="font-semibold text-tvk-text">{r.action_summary}</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 border border-emerald-300 text-emerald-800">
                      {r.review_status}
                    </span>
                  </div>
                  <p className="text-tvk-text">{r.action_details}</p>
                  <p className="text-[11px] text-tvk-muted">
                    {r.department_name || "—"} · Action Date: {formatDate(r.action_date)} · By {r.submitted_by}
                  </p>
                  {canReview && r.review_status === "PENDING_REVIEW" && (
                    <div className="flex gap-2 pt-2 border-t border-tvk-border">
                      <Button size="sm" onClick={() => review(r.id, "APPROVED")}><Check className="h-3.5 w-3.5" /> Approve & Resolve</Button>
                      <Button size="sm" variant="outline" onClick={() => review(r.id, "RETURNED")}><RotateCcw className="h-3.5 w-3.5" /> Return</Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Submit Action Taken Report">
        <form onSubmit={submit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold mb-1">Petition *</label>
            <select required value={form.petition_id} onChange={(e) => setForm({ ...form, petition_id: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
              <option value="">Select petition...</option>
              {petitions.map((p) => <option key={p.id} value={p.id}>{p.reference_no} — {p.subject}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Action Date *</label>
              <input type="date" required value={form.action_date} onChange={(e) => setForm({ ...form, action_date: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Outcome</label>
              <select value={form.outcome} onChange={(e) => setForm({ ...form, outcome: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
                <option value="IN_PROGRESS">In Progress</option>
                <option value="READY_FOR_REVIEW">Ready for Review</option>
                <option value="ADDITIONAL_INFO_REQUIRED">Additional Info Required</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Action Summary *</label>
            <input required value={form.action_summary} onChange={(e) => setForm({ ...form, action_summary: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Detailed Action Taken *</label>
            <textarea required rows={3} value={form.action_details} onChange={(e) => setForm({ ...form, action_details: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block font-semibold mb-1">External Govt Reference No. (Optional)</label>
            <input value={form.external_reference_no} onChange={(e) => setForm({ ...form, external_reference_no: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button type="submit">{t("submit")}</Button>
          </div>
        </form>
      </Modal>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </AppShell>
  );
}
