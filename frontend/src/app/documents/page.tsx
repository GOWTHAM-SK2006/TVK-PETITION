"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Download, FileText } from "lucide-react";
import { api } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { formatBytes, formatDateTime } from "@/lib/utils";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { EmptyState, LoadingState } from "@/components/ui/Feedback";
import { Card } from "@/components/ui/Primitives";

export default function DocumentsPage() {
  const { t } = useLanguage();
  const [docs, setDocs] = useState<Array<{
    id: string; petition_id: string; reference_no?: string; document_type: string;
    file_name: string; file_size_bytes: number; uploaded_by?: string; created_at: string; signed_url: string;
  }>>([]);
  const [filterType, setFilterType] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get("/documents", { params: { document_type: filterType || undefined } })
      .then((r) => setDocs(r.data || []))
      .finally(() => setLoading(false));
  }, [filterType]);

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navDocuments")}</h1>
            <p className="text-xs text-tvk-muted">Private Supabase Storage vault (`petition-documents`). Access strictly via short-lived signed URLs.</p>
          </div>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="rounded-xl border border-tvk-border bg-white px-3 py-2 text-xs">
            <option value="">All Categories</option>
            <option value="ORIGINAL_PETITION">Original Scanned Petition</option>
            <option value="SUPPORTING_DOCUMENT">Supporting Document</option>
            <option value="FIELD_VERIFICATION_PHOTO">Field Verification Photo</option>
            <option value="FIELD_VERIFICATION_REPORT">Field Verification Report</option>
            <option value="ACTION_TAKEN_REPORT">Action Taken Report</option>
            <option value="RESOLUTION_EVIDENCE">Resolution Evidence</option>
          </select>
        </div>

        <Card className="overflow-hidden">
          {loading ? <LoadingState /> : docs.length === 0 ? <EmptyState title={t("noData")} description="Uploaded original letters and evidence documents will appear here." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-tvk-bg text-tvk-muted border-b border-tvk-border">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">File</th>
                    <th className="text-left px-3 py-3 font-semibold">Petition ID</th>
                    <th className="text-left px-3 py-3 font-semibold">Category</th>
                    <th className="text-left px-3 py-3 font-semibold">Size</th>
                    <th className="text-left px-3 py-3 font-semibold">Uploaded By</th>
                    <th className="text-left px-3 py-3 font-semibold">Date</th>
                    <th className="text-right px-4 py-3 font-semibold">Signed Download</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tvk-border">
                  {docs.map((d) => (
                    <tr key={d.id} className="hover:bg-tvk-bg/50">
                      <td className="px-4 py-3 font-semibold flex items-center gap-2"><FileText className="h-4 w-4 text-tvk-red shrink-0" /> {d.file_name}</td>
                      <td className="px-3 py-3"><Link href={`/petitions/${d.petition_id}`} className="font-bold text-tvk-red hover:underline">{d.reference_no || "—"}</Link></td>
                      <td className="px-3 py-3 text-tvk-muted">{d.document_type.replaceAll("_", " ")}</td>
                      <td className="px-3 py-3 text-tvk-muted">{formatBytes(d.file_size_bytes)}</td>
                      <td className="px-3 py-3 text-tvk-muted">{d.uploaded_by || "—"}</td>
                      <td className="px-3 py-3 text-tvk-muted">{formatDateTime(d.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <a href={d.signed_url} target="_blank" rel="noopener noreferrer">
                          <Button variant="outline" size="sm"><Download className="h-3.5 w-3.5" /> Open</Button>
                        </a>
                      </td>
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
