"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Eye,
  FileText,
  FileUp,
  MessageSquare,
  Printer,
  Send,
  UserCheck,
  AlertTriangle,
} from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { formatBytes, formatDate, formatDateTime, getSlaRemaining } from "@/lib/utils";
import { PetitionDetail } from "@/types";
import { AppShell } from "@/components/layout/AppShell";
import { PriorityBadge, StatusBadge, WorkflowStepper } from "@/components/petitions/BadgesAndStepper";
import { Button } from "@/components/ui/Button";
import { LoadingState, Modal, Toast } from "@/components/ui/Feedback";
import { Card, CardContent, CardHeader } from "@/components/ui/Primitives";

export default function PetitionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [petition, setPetition] = useState<PetitionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  // Modals
  const [previewDoc, setPreviewDoc] = useState<{ name: string; mime: string; url: string } | null>(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [staffList, setStaffList] = useState<Array<{ id: string; full_name: string; primary_role_code: string }>>([]);

  // Forms
  const [nextStatus, setNextStatus] = useState("");
  const [statusRemarks, setStatusRemarks] = useState("");
  const [assignUserId, setAssignUserId] = useState("");
  const [assignInstructions, setAssignInstructions] = useState("");
  const [remarkText, setRemarkText] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadType, setUploadType] = useState("SUPPORTING_DOCUMENT");

  const loadPetition = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<PetitionDetail>(`/petitions/${id}`);
      setPetition(res.data);
      setNextStatus(res.data.allowed_next_statuses[0] || "");
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPetition();
    if (user && ["SUPER_ADMIN", "MINISTER", "DISTRICT_COORDINATOR"].includes(user.primary_role_code)) {
      api.get("/users").then((r) => setStaffList(r.data || [])).catch(() => {});
    }
  }, [loadPetition, user]);

  const handleOpenPreview = async (docId: string, name: string, mime: string) => {
    try {
      const res = await api.get(`/documents/${docId}/signed-url`);
      setPreviewDoc({ name, mime, url: res.data.signed_url });
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  const handleStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petition || !nextStatus) return;
    try {
      await api.post(`/petitions/${petition.id}/status`, {
        to_status: nextStatus,
        remarks: statusRemarks,
        rejection_reason: nextStatus === "REJECTED" ? statusRemarks : undefined,
        resolution_summary: nextStatus === "RESOLVED" ? statusRemarks : undefined,
      });
      setToast({ msg: `Status updated to ${nextStatus}`, type: "success" });
      setStatusModalOpen(false);
      setStatusRemarks("");
      loadPetition();
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petition || !assignUserId) return;
    try {
      await api.post("/assignments", {
        petition_id: petition.id,
        assigned_to_user_id: assignUserId,
        instructions: assignInstructions,
      });
      setToast({ msg: "Petition assigned successfully", type: "success" });
      setAssignModalOpen(false);
      setAssignInstructions("");
      loadPetition();
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  const handleRemark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petition || !remarkText.trim()) return;
    try {
      await api.post(`/petitions/${petition.id}/remarks`, {
        content: remarkText,
        remark_type: "INTERNAL",
      });
      setRemarkText("");
      setToast({ msg: "Remark added", type: "success" });
      loadPetition();
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petition || !uploadFile) return;
    const fd = new FormData();
    fd.append("petition_id", petition.id);
    fd.append("document_type", uploadType);
    fd.append("file", uploadFile);
    try {
      await api.post("/documents/upload", fd);
      setUploadModalOpen(false);
      setUploadFile(null);
      setToast({ msg: "Document uploaded securely", type: "success" });
      loadPetition();
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  if (loading) return <AppShell><LoadingState message={t("loading")} /></AppShell>;
  if (!petition) return <AppShell><div className="p-8 text-center text-sm text-tvk-muted">Petition not found or access denied.</div></AppShell>;

  const sla = getSlaRemaining(petition.due_date, petition.is_overdue);
  const canAssign = user && ["SUPER_ADMIN", "MINISTER", "DISTRICT_COORDINATOR"].includes(user.primary_role_code);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link href="/petitions" className="inline-flex items-center gap-1 text-xs font-semibold text-tvk-muted hover:text-tvk-red print:hidden">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Petitions
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-tvk-red">{petition.reference_no}</h1>
              <StatusBadge status={petition.status} />
              <PriorityBadge priority={petition.priority} />
              {petition.is_overdue && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white">
                  <AlertTriangle className="h-3 w-3" /> {sla.label}
                </span>
              )}
              {petition.is_demo && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-tvk-gold text-tvk-red">DEMO</span>
              )}
            </div>
            <p className="text-sm font-medium text-tvk-text">{petition.subject}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> {t("print")}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setUploadModalOpen(true)}>
              <FileUp className="h-3.5 w-3.5" /> Upload Doc
            </Button>
            {canAssign && (
              <Button variant="gold" size="sm" onClick={() => setAssignModalOpen(true)}>
                <UserCheck className="h-3.5 w-3.5" /> Assign
              </Button>
            )}
            {petition.allowed_next_statuses.length > 0 && (
              <Button variant="primary" size="sm" onClick={() => setStatusModalOpen(true)}>
                <Send className="h-3.5 w-3.5" /> Update Status
              </Button>
            )}
          </div>
        </div>

        {/* 10-Stage Lifecycle Stepper */}
        <Card className="p-5">
          <WorkflowStepper currentStatus={petition.status} />
        </Card>

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-6">
            {/* B. Petition Information */}
            <Card>
              <CardHeader><h2 className="text-sm font-bold text-tvk-red">Petition Information</h2></CardHeader>
              <CardContent className="space-y-4 text-xs">
                <p className="text-sm text-tvk-text leading-relaxed whitespace-pre-wrap">{petition.description}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t border-tvk-border">
                  <div><p className="text-tvk-muted">Category</p><p className="font-semibold mt-0.5">{petition.category_name || "—"}</p></div>
                  <div><p className="text-tvk-muted">Department / Desk</p><p className="font-semibold mt-0.5">{petition.department_name || "—"}</p></div>
                  <div><p className="text-tvk-muted">Received Date</p><p className="font-semibold mt-0.5">{formatDate(petition.received_date)}</p></div>
                  <div><p className="text-tvk-muted">Received Location</p><p className="font-semibold mt-0.5">{petition.received_location || "—"}</p></div>
                  <div><p className="text-tvk-muted">Source</p><p className="font-semibold mt-0.5">{petition.petition_source.replaceAll("_", " ")}</p></div>
                  <div><p className="text-tvk-muted">SLA Due Date</p><p className={`font-semibold mt-0.5 ${petition.is_overdue ? "text-tvk-red" : ""}`}>{formatDate(petition.due_date)} ({petition.sla_days_applied || "—"}d)</p></div>
                </div>
                {petition.rejection_reason && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-red-900">
                    <strong>Rejection Reason:</strong> {petition.rejection_reason}
                  </div>
                )}
                {petition.resolution_summary && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-emerald-900">
                    <strong>Resolution Summary:</strong> {petition.resolution_summary}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* C. Original Petition & Supporting Documents */}
            <Card>
              <CardHeader>
                <h2 className="text-sm font-bold text-tvk-red">Original Scanned Letters & Documents ({petition.documents.length})</h2>
              </CardHeader>
              <CardContent>
                {petition.documents.length === 0 ? (
                  <p className="text-xs text-tvk-muted py-4 text-center">No documents uploaded yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {petition.documents.map((doc) => (
                      <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-tvk-bg/60 border border-tvk-border">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 rounded-lg bg-red-50 text-tvk-red flex items-center justify-center shrink-0">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 text-xs">
                            <p className="font-semibold text-tvk-text truncate">{doc.file_name}</p>
                            <p className="text-[11px] text-tvk-muted">
                              {doc.document_type.replaceAll("_", " ")} · {formatBytes(doc.file_size_bytes)} · {doc.uploaded_by || "Staff"} · {formatDateTime(doc.created_at)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 print:hidden">
                          <Button variant="outline" size="sm" onClick={() => handleOpenPreview(doc.id, doc.file_name, doc.mime_type)}>
                            <Eye className="h-3.5 w-3.5" /> Preview
                          </Button>
                          <a href={doc.signed_url} target="_blank" rel="noopener noreferrer">
                            <Button variant="secondary" size="sm">
                              <Download className="h-3.5 w-3.5" />
                            </Button>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Field Verification Reports & Action Taken Reports */}
            {petition.field_verifications.length > 0 && (
              <Card>
                <CardHeader><h2 className="text-sm font-bold text-tvk-red">Field Verification Reports</h2></CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {petition.field_verifications.map((fv) => (
                    <div key={fv.id} className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-tvk-text">{fv.submitted_by} — Visit {formatDate(fv.visit_date)}</span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-amber-300 font-semibold text-[10px]">{fv.verification_status}</span>
                      </div>
                      <p className="text-tvk-text">{fv.findings}</p>
                      {fv.citizen_feedback && <p className="text-tvk-muted"><strong>Citizen Feedback:</strong> {fv.citizen_feedback}</p>}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {petition.action_reports.length > 0 && (
              <Card>
                <CardHeader><h2 className="text-sm font-bold text-tvk-red">Action Taken Reports</h2></CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {petition.action_reports.map((atr) => (
                    <div key={atr.id} className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-tvk-text">{atr.action_summary}</span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-300 font-semibold text-[10px]">{atr.review_status}</span>
                      </div>
                      <p className="text-tvk-text">{atr.action_details}</p>
                      <p className="text-tvk-muted">By {atr.submitted_by} · {formatDate(atr.action_date)}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {petition.referrals.length > 0 && (
              <Card>
                <CardHeader><h2 className="text-sm font-bold text-tvk-red">External Govt Department Referrals</h2></CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {petition.referrals.map((rf) => (
                    <div key={rf.id} className="p-3 rounded-xl bg-purple-50 border border-purple-200">
                      <p className="font-bold text-purple-900">{rf.external_authority_name || "External Authority"}</p>
                      <p className="text-purple-800">Letter Ref: {rf.external_letter_ref_no || "—"} · Referred {formatDate(rf.referred_date)} · {rf.response_status}</p>
                      {rf.remarks && <p className="text-tvk-muted mt-1">{rf.remarks}</p>}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* F. Internal Remarks */}
            <Card className="print:hidden">
              <CardHeader><h2 className="text-sm font-bold text-tvk-red flex items-center gap-2"><MessageSquare className="h-4 w-4" /> Internal Remarks</h2></CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleRemark} className="flex gap-2">
                  <input
                    value={remarkText}
                    onChange={(e) => setRemarkText(e.target.value)}
                    placeholder="Add an official internal remark..."
                    className="flex-1 rounded-xl border border-tvk-border px-3.5 py-2 text-xs focus:border-tvk-red focus:outline-none"
                  />
                  <Button type="submit" size="sm">Post</Button>
                </form>
                <div className="space-y-2.5">
                  {petition.remarks.map((rm) => (
                    <div key={rm.id} className="p-3 rounded-xl bg-tvk-bg border border-tvk-border text-xs">
                      <div className="flex items-center justify-between text-[11px] text-tvk-muted mb-1">
                        <span className="font-semibold text-tvk-text">{rm.author} ({rm.author_role})</span>
                        <span>{formatDateTime(rm.created_at)}</span>
                      </div>
                      <p className="text-tvk-text">{rm.content}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar: Citizen + Assignments + Action History */}
          <div className="space-y-6">
            {/* A. Citizen Information */}
            <Card>
              <CardHeader><h2 className="text-sm font-bold text-tvk-red">Citizen Information</h2></CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div><p className="text-tvk-muted">Name</p><p className="font-bold text-sm text-tvk-text">{petition.citizen.full_name}</p></div>
                <div><p className="text-tvk-muted">Mobile</p><p className="font-semibold">{petition.citizen.mobile}{petition.citizen.alternate_mobile ? ` / ${petition.citizen.alternate_mobile}` : ""}</p></div>
                {petition.citizen.email && <div><p className="text-tvk-muted">Email</p><p className="font-semibold">{petition.citizen.email}</p></div>}
                <div>
                  <p className="text-tvk-muted">Address</p>
                  <p className="font-medium leading-snug">
                    {[petition.citizen.door_number, petition.citizen.street, petition.citizen.village_town, petition.citizen.taluk_name, petition.citizen.pincode].filter(Boolean).join(", ") || "—"}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-tvk-border">
                  <div><p className="text-tvk-muted">District</p><p className="font-semibold">{petition.district_name || "—"}</p></div>
                  <div><p className="text-tvk-muted">Constituency</p><p className="font-semibold">{petition.constituency_name || "—"}</p></div>
                </div>
              </CardContent>
            </Card>

            {/* D. Assignment Details */}
            <Card>
              <CardHeader><h2 className="text-sm font-bold text-tvk-red">Assignment Details</h2></CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                {[
                  ["Minister / Dept Head", petition.assignments.minister?.full_name],
                  ["District Coordinator", petition.assignments.coordinator?.full_name],
                  ["Party Member (Field)", petition.assignments.party_member?.full_name],
                  ["Department Officer", petition.assignments.officer?.full_name],
                  ["Registered By", petition.assignments.registered_by?.full_name],
                ].map(([label, val]) => (
                  <div key={label as string} className="flex items-center justify-between py-1.5 border-b border-tvk-border/60 last:border-0">
                    <span className="text-tvk-muted">{label}</span>
                    <span className="font-semibold text-tvk-text">{val || "—"}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* E. Action History Timeline */}
            <Card>
              <CardHeader><h2 className="text-sm font-bold text-tvk-red">Action History</h2></CardHeader>
              <CardContent>
                <ol className="relative border-l-2 border-tvk-border ml-2 space-y-4">
                  {petition.status_history.map((h) => (
                    <li key={h.id} className="ml-4 text-xs">
                      <span className="absolute -left-[7px] h-3 w-3 rounded-full bg-tvk-red border-2 border-white ring-2 ring-tvk-gold/60" />
                      <div className="flex flex-col gap-0.5">
                        <StatusBadge status={h.to_status} />
                        {h.remarks && <p className="text-tvk-text mt-1">{h.remarks}</p>}
                        <p className="text-[10px] text-tvk-muted">{h.changed_by} · {formatDateTime(h.created_at)}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Document Preview Modal */}
      <Modal open={Boolean(previewDoc)} onClose={() => setPreviewDoc(null)} title={previewDoc?.name || "Document Preview"} size="xl">
        {previewDoc && (
          previewDoc.mime.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewDoc.url} alt={previewDoc.name} className="max-h-[70vh] mx-auto rounded-lg" />
          ) : (
            <iframe src={previewDoc.url} title={previewDoc.name} className="w-full h-[70vh] rounded-lg border border-tvk-border" />
          )
        )}
      </Modal>

      {/* Status Transition Modal */}
      <Modal open={statusModalOpen} onClose={() => setStatusModalOpen(false)} title="Update Petition Status">
        <form onSubmit={handleStatusChange} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1.5">Next Workflow Status</label>
            <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="w-full rounded-xl border border-tvk-border px-3 py-2.5 text-sm">
              {petition.allowed_next_statuses.map((s) => (
                <option key={s} value={s}>{t(`status_${s}`)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1.5">
              {nextStatus === "REJECTED" ? "Mandatory Rejection Reason *" : nextStatus === "RESOLVED" ? "Resolution Summary" : "Official Remarks"}
            </label>
            <textarea
              required={nextStatus === "REJECTED"}
              rows={3}
              value={statusRemarks}
              onChange={(e) => setStatusRemarks(e.target.value)}
              className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setStatusModalOpen(false)}>{t("cancel")}</Button>
            <Button type="submit">{t("submit")}</Button>
          </div>
        </form>
      </Modal>

      {/* Assign Modal */}
      <Modal open={assignModalOpen} onClose={() => setAssignModalOpen(false)} title="Assign Petition to Staff / Party Member">
        <form onSubmit={handleAssign} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1.5">Select Staff / Party Member</label>
            <select required value={assignUserId} onChange={(e) => setAssignUserId(e.target.value)} className="w-full rounded-xl border border-tvk-border px-3 py-2.5 text-sm">
              <option value="">Choose user...</option>
              {staffList.map((u) => (
                <option key={u.id} value={u.id}>{u.full_name} — {t(`role_${u.primary_role_code}`)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1.5">Instructions</label>
            <textarea rows={3} value={assignInstructions} onChange={(e) => setAssignInstructions(e.target.value)} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" placeholder="Provide field verification or processing instructions..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAssignModalOpen(false)}>{t("cancel")}</Button>
            <Button type="submit">Assign Task</Button>
          </div>
        </form>
      </Modal>

      {/* Upload Document Modal */}
      <Modal open={uploadModalOpen} onClose={() => setUploadModalOpen(false)} title="Upload Supporting Document">
        <form onSubmit={handleUploadDoc} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1.5">Document Category</label>
            <select value={uploadType} onChange={(e) => setUploadType(e.target.value)} className="w-full rounded-xl border border-tvk-border px-3 py-2.5 text-sm">
              <option value="ORIGINAL_PETITION">Original Scanned Petition</option>
              <option value="SUPPORTING_DOCUMENT">Supporting Document</option>
              <option value="FIELD_VERIFICATION_PHOTO">Field Verification Photo</option>
              <option value="FIELD_VERIFICATION_REPORT">Field Verification Report</option>
              <option value="ACTION_TAKEN_REPORT">Action Taken Report</option>
              <option value="RESOLUTION_EVIDENCE">Resolution Evidence</option>
            </select>
          </div>
          <input type="file" required accept=".pdf,.jpg,.jpeg,.png,.docx" onChange={(e) => setUploadFile(e.target.files?.[0] || null)} className="w-full text-xs" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setUploadModalOpen(false)}>{t("cancel")}</Button>
            <Button type="submit">Upload Securely</Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </AppShell>
  );
}
