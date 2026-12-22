"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, Check, RotateCcw } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { formatDate } from "@/lib/utils";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { EmptyState, LoadingState, Modal, Toast } from "@/components/ui/Feedback";
import { Card, CardContent } from "@/components/ui/Primitives";

export default function VerificationPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [reports, setReports] = useState<Array<Record<string, string>>>([]);
  const [petitions, setPetitions] = useState<Array<{ id: string; reference_no: string; subject: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    petition_id: "",
    visit_date: new Date().toISOString().split("T")[0],
    location_details: "",
    findings: "",
    citizen_feedback: "",
    recommendation: "FORWARD_TO_DEPARTMENT",
  });
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const canSubmit = user && ["SUPER_ADMIN", "PARTY_MEMBER", "DISTRICT_COORDINATOR"].includes(user.primary_role_code);
  const canReview = user && ["SUPER_ADMIN", "MINISTER", "DISTRICT_COORDINATOR"].includes(user.primary_role_code);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.get("/verification/reports");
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
      await api.post("/verification/reports", form);
      setToast({ msg: "Field verification report submitted", type: "success" });
      setOpen(false);
      load();
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  const review = async (id: string, decision: "APPROVED" | "RETURNED") => {
    try {
      await api.post(`/verification/reports/${id}/review`, { decision, reviewer_remarks: `Reviewed: ${decision}` });
      setToast({ msg: `Verification report ${decision.toLowerCase()}`, type: "success" });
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
            <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navVerification")}</h1>
            <p className="text-xs text-tvk-muted">Party member site visits, citizen feedback, and verification approvals.</p>
          </div>
          {canSubmit && (
            <Button size="sm" onClick={() => setOpen(true)}>
              <ClipboardCheck className="h-4 w-4" /> Submit Field Report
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
                      <p className="font-semibold text-tvk-text">{r.subject}</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 border border-amber-300 text-amber-900">
                      {r.verification_status}
                    </span>
                  </div>
                  <p className="text-tvk-text">{r.findings}</p>
                  {r.citizen_feedback && <p className="text-tvk-muted"><strong>Citizen Feedback:</strong> {r.citizen_feedback}</p>}
                  <p className="text-[11px] text-tvk-muted">Location: {r.location_details || "—"} · Visit: {formatDate(r.visit_date)} · By {r.submitted_by}</p>
                  {canReview && r.verification_status === "SUBMITTED" && (
                    <div className="flex gap-2 pt-2 border-t border-tvk-border">
                      <Button size="sm" variant="primary" onClick={() => review(r.id, "APPROVED")}><Check className="h-3.5 w-3.5" /> Approve & Forward</Button>
                      <Button size="sm" variant="outline" onClick={() => review(r.id, "RETURNED")}><RotateCcw className="h-3.5 w-3.5" /> Return</Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Submit Field Verification Report">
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
              <label className="block font-semibold mb-1">Visit Date *</label>
              <input type="date" required value={form.visit_date} onChange={(e) => setForm({ ...form, visit_date: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Recommendation</label>
              <select value={form.recommendation} onChange={(e) => setForm({ ...form, recommendation: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
                <option value="FORWARD_TO_DEPARTMENT">Forward to Department</option>
                <option value="REQUEST_MORE_INFO">Request More Info</option>
                <option value="ESCALATE">Escalate Urgently</option>
                <option value="ON_HOLD">Place on Hold</option>
                <option value="NOT_GENUINE">Not Verified / Close</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Location Details</label>
            <input value={form.location_details} onChange={(e) => setForm({ ...form, location_details: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" placeholder="Street, ward, landmark..." />
          </div>
          <div>
            <label className="block font-semibold mb-1">Field Findings *</label>
            <textarea required rows={3} value={form.findings} onChange={(e) => setForm({ ...form, findings: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Citizen Feedback</label>
            <textarea rows={2} value={form.citizen_feedback} onChange={(e) => setForm({ ...form, citizen_feedback: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" />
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
