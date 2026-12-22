"use client";

import React, { useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { RoleCode, UserSummary } from "@/types";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { LoadingState, Modal, Toast } from "@/components/ui/Feedback";
import { Card } from "@/components/ui/Primitives";

export default function StaffPage() {
  const { user: currentUser } = useAuth();
  const { t } = useLanguage();
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [depts, setDepts] = useState<Array<{ id: string; name_en: string }>>([]);
  const [districts, setDistricts] = useState<Array<{ id: string; name_en: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    username: "", email: "", password: "", full_name: "", full_name_ta: "",
    mobile: "", designation: "", primary_role_code: "DEPARTMENT_OFFICER" as RoleCode,
    department_id: "", district_id: "",
  });
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const load = async () => {
    setLoading(true);
    try { const r = await api.get("/users"); setUsers(r.data || []); } finally { setLoading(false); }
  };
  useEffect(() => {
    load();
    api.get("/departments").then((r) => setDepts(r.data || [])).catch(() => {});
    api.get("/geography/districts").then((r) => setDistricts(r.data || [])).catch(() => {});
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/users", {
        ...form,
        department_id: form.department_id || undefined,
        district_id: form.district_id || undefined,
      });
      setOpen(false);
      setToast({ msg: "User account created", type: "success" });
      load();
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  const toggleStatus = async (u: UserSummary) => {
    try {
      await api.put(`/users/${u.id}`, { is_active: !u.is_active });
      setToast({ msg: `Account ${u.is_active ? "deactivated" : "activated"}`, type: "success" });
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
            <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navStaff")}</h1>
            <p className="text-xs text-tvk-muted">Manage authorized accounts, RBAC role assignments, department/district scopes, and status.</p>
          </div>
          {currentUser?.primary_role_code === "SUPER_ADMIN" && (
            <Button size="sm" onClick={() => setOpen(true)}><UserPlus className="h-4 w-4" /> Create User</Button>
          )}
        </div>

        <Card className="overflow-hidden">
          {loading ? <LoadingState /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-tvk-bg text-tvk-muted border-b border-tvk-border">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Name</th>
                    <th className="text-left px-3 py-3 font-semibold">Email / Username</th>
                    <th className="text-left px-3 py-3 font-semibold">Role</th>
                    <th className="text-left px-3 py-3 font-semibold">Department</th>
                    <th className="text-left px-3 py-3 font-semibold">District</th>
                    <th className="text-left px-3 py-3 font-semibold">Status</th>
                    <th className="text-right px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tvk-border">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-tvk-bg/50">
                      <td className="px-4 py-3 font-semibold text-tvk-text">{u.full_name} {u.is_demo && <span className="ml-1 px-1.5 py-0.5 rounded bg-tvk-gold text-tvk-red text-[9px] font-bold">DEMO</span>}</td>
                      <td className="px-3 py-3 text-tvk-muted">{u.email}<p className="text-[10px]">@{u.username}</p></td>
                      <td className="px-3 py-3"><span className="px-2 py-0.5 rounded-full bg-red-50 text-tvk-red border border-red-100 font-semibold text-[10px]">{t(`role_${u.primary_role_code}`)}</span></td>
                      <td className="px-3 py-3 text-tvk-muted">{u.department_name || "—"}</td>
                      <td className="px-3 py-3 text-tvk-muted">{u.district_name || "—"}</td>
                      <td className="px-3 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${u.is_active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"}`}>
                          {u.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {currentUser?.primary_role_code === "SUPER_ADMIN" && u.id !== currentUser.id && (
                          <button onClick={() => toggleStatus(u)} className="text-tvk-red font-semibold hover:underline">
                            {u.is_active ? "Deactivate" : "Activate"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Authorized User Account">
        <form onSubmit={create} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Full Name *</label><input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
            <div><label className="block font-semibold mb-1">Username *</label><input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Email *</label><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
            <div><label className="block font-semibold mb-1">Temporary Password *</label><input required minLength={8} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
          </div>
          <div><label className="block font-semibold mb-1">Role *</label>
            <select value={form.primary_role_code} onChange={(e) => setForm({ ...form, primary_role_code: e.target.value as RoleCode })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
              {(["SUPER_ADMIN", "MINISTER", "DISTRICT_COORDINATOR", "PARTY_MEMBER", "DEPARTMENT_OFFICER"] as RoleCode[]).map((r) => (
                <option key={r} value={r}>{t(`role_${r}`)}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Department</label>
              <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
                <option value="">None</option>
                {depts.map((d) => <option key={d.id} value={d.id}>{d.name_en}</option>)}
              </select>
            </div>
            <div><label className="block font-semibold mb-1">District</label>
              <select value={form.district_id} onChange={(e) => setForm({ ...form, district_id: e.target.value })} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
                <option value="">None</option>
                {districts.map((d) => <option key={d.id} value={d.id}>{d.name_en}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>{t("cancel")}</Button><Button type="submit">{t("save")}</Button></div>
        </form>
      </Modal>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </AppShell>
  );
}
