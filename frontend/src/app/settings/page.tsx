"use client";

import React, { useEffect, useState } from "react";
import { Clock, Database, Settings, Trash2 } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { LoadingState, Toast } from "@/components/ui/Feedback";
import { Card, CardContent, CardHeader } from "@/components/ui/Primitives";

interface SlaConfig {
  id: string;
  name: string;
  priority: string;
  target_days: number;
  warning_hours_before: number;
  escalation_role_code?: string;
}

export default function SettingsPage() {
  const { t } = useLanguage();
  const [slas, setSlas] = useState<SlaConfig[]>([]);
  const [settings, setSettings] = useState<Array<{ key: string; value: unknown; category: string; description?: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [demoBusy, setDemoBusy] = useState<"seed" | "clear" | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const handleSeedDemo = async () => {
    setDemoBusy("seed");
    try {
      const res = await api.post("/admin/seed-demo");
      setToast({
        msg:
          res.data?.status === "already_loaded"
            ? `Demo data already loaded (${res.data.demo_petitions} petitions).`
            : `Imported ${res.data.demo_petitions_created} professional [DEMO] petitions!`,
        type: "success",
      });
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    } finally {
      setDemoBusy(null);
    }
  };

  const handleClearDemo = async () => {
    setDemoBusy("clear");
    try {
      const res = await api.delete("/admin/clear-demo");
      setToast({ msg: `Cleared ${res.data.demo_petitions_removed} [DEMO] petition(s).`, type: "success" });
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    } finally {
      setDemoBusy(null);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const [sRes, cfgRes] = await Promise.all([api.get("/sla/configurations"), api.get("/settings")]);
      setSlas(sRes.data || []);
      setSettings(cfgRes.data || []);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const saveSla = async (cfg: SlaConfig) => {
    try {
      await api.put(`/sla/configurations/${cfg.id}`, {
        target_days: Number(cfg.target_days),
        warning_hours_before: Number(cfg.warning_hours_before),
        escalation_role_code: cfg.escalation_role_code,
      });
      setToast({ msg: `SLA updated for ${cfg.priority}`, type: "success" });
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-tvk-text flex items-center gap-2"><Settings className="h-5 w-5 text-tvk-red" /> {t("navSettings")}</h1>
          <p className="text-xs text-tvk-muted">Configure SLA target timelines, escalation routing, and portal settings. SLAs are internal operational targets, not statutory legal deadlines.</p>
        </div>

        {loading ? <LoadingState /> : (
          <>
            <Card>
              <CardHeader><h2 className="text-sm font-bold text-tvk-red flex items-center gap-2"><Clock className="h-4 w-4" /> SLA Configurations (Configurable Deadlines)</h2></CardHeader>
              <CardContent className="space-y-3">
                {slas.map((cfg, idx) => (
                  <div key={cfg.id} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end p-3.5 rounded-xl bg-tvk-bg border border-tvk-border text-xs">
                    <div className="sm:col-span-2">
                      <p className="font-bold text-tvk-text">{cfg.name}</p>
                      <p className="text-[11px] text-tvk-red font-semibold">{cfg.priority}</p>
                    </div>
                    <div>
                      <label className="block text-[10px] text-tvk-muted mb-1">Target Days</label>
                      <input
                        type="number"
                        min={1}
                        value={cfg.target_days}
                        onChange={(e) => {
                          const next = [...slas];
                          next[idx] = { ...cfg, target_days: Number(e.target.value) };
                          setSlas(next);
                        }}
                        className="w-full rounded-lg border border-tvk-border bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-tvk-muted mb-1">Warn (hours before)</label>
                      <input
                        type="number"
                        min={0}
                        value={cfg.warning_hours_before}
                        onChange={(e) => {
                          const next = [...slas];
                          next[idx] = { ...cfg, warning_hours_before: Number(e.target.value) };
                          setSlas(next);
                        }}
                        className="w-full rounded-lg border border-tvk-border bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <Button size="sm" onClick={() => saveSla(cfg)}>Update</Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><h2 className="text-sm font-bold text-tvk-red flex items-center gap-2"><Database className="h-4 w-4" /> Sample Demo Data Management</h2></CardHeader>
              <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <p className="text-tvk-muted max-w-xl">
                  Import 36 clearly labeled <strong>[DEMO]</strong> petitions across 8 Tamil Nadu districts, 6 departments, 6 months of trends, assignments, field verification reports, action-taken reports, and escalations for preview/testing. Real records are never affected when clearing demo data.
                </p>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button variant="gold" size="sm" loading={demoBusy === "seed"} onClick={handleSeedDemo}>
                    <Database className="h-3.5 w-3.5" /> Load Demo Data
                  </Button>
                  <Button variant="outline" size="sm" loading={demoBusy === "clear"} onClick={handleClearDemo}>
                    <Trash2 className="h-3.5 w-3.5" /> Clear Demo Data
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><h2 className="text-sm font-bold text-tvk-red">System Configuration Keys</h2></CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-tvk-bg text-tvk-muted border-b border-tvk-border">
                    <tr>
                      <th className="text-left px-4 py-2.5 font-semibold">Category</th>
                      <th className="text-left px-3 py-2.5 font-semibold">Key</th>
                      <th className="text-left px-3 py-2.5 font-semibold">Value</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-tvk-border">
                    {settings.map((s) => (
                      <tr key={s.key}>
                        <td className="px-4 py-2.5 font-semibold text-tvk-red">{s.category}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px]">{s.key}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px]">{JSON.stringify(s.value)}</td>
                        <td className="px-4 py-2.5 text-tvk-muted">{s.description || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </AppShell>
  );
}
