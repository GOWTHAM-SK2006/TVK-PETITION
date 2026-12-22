"use client";

import React, { useEffect, useState } from "react";
import { History, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { formatDateTime } from "@/lib/utils";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState, LoadingState } from "@/components/ui/Feedback";
import { Card } from "@/components/ui/Primitives";

export default function AuditLogsPage() {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<Array<{
    id: string; actor_email?: string; actor_role?: string; action: string;
    entity_type: string; petition_id?: string; ip_address?: string; created_at: string; new_value?: Record<string, unknown>;
  }>>([]);
  const [actionFilter, setActionFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      api.get("/audit-logs", { params: { action: actionFilter || undefined, limit: 150 } })
        .then((r) => setLogs(r.data || []))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [actionFilter]);

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-tvk-text flex items-center gap-2"><History className="h-5 w-5 text-tvk-red" /> {t("navAuditLogs")}</h1>
            <p className="text-xs text-tvk-muted">Immutable append-only audit trail. Modification or deletion is blocked at the database trigger layer.</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-tvk-muted" />
            <input
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              placeholder="Filter action (e.g. LOGIN, STATUS)..."
              className="w-full rounded-xl border border-tvk-border bg-white pl-9 pr-3 py-2 text-xs"
            />
          </div>
        </div>

        <Card className="overflow-hidden">
          {loading ? <LoadingState /> : logs.length === 0 ? <EmptyState title={t("noData")} /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-tvk-bg text-tvk-muted border-b border-tvk-border">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Timestamp</th>
                    <th className="text-left px-3 py-3 font-semibold">Action</th>
                    <th className="text-left px-3 py-3 font-semibold">Actor</th>
                    <th className="text-left px-3 py-3 font-semibold">Role</th>
                    <th className="text-left px-3 py-3 font-semibold">Entity</th>
                    <th className="text-left px-3 py-3 font-semibold">IP</th>
                    <th className="text-left px-4 py-3 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tvk-border">
                  {logs.map((l) => (
                    <tr key={l.id} className="hover:bg-tvk-bg/50">
                      <td className="px-4 py-2.5 whitespace-nowrap text-tvk-muted">{formatDateTime(l.created_at)}</td>
                      <td className="px-3 py-2.5 font-bold text-tvk-red whitespace-nowrap">{l.action}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap">{l.actor_email || "System"}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-tvk-muted">{l.actor_role || "—"}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-tvk-muted">{l.entity_type}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-tvk-muted">{l.ip_address || "—"}</td>
                      <td className="px-4 py-2.5 max-w-[260px] truncate text-[11px] text-tvk-muted">{l.new_value ? JSON.stringify(l.new_value) : "—"}</td>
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
