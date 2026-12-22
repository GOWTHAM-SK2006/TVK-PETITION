"use client";

import React, { useState } from "react";
import { Lock, UserCircle } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Feedback";
import { Card, CardContent, CardHeader } from "@/components/ui/Primitives";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { t, setLang } = useLanguage();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [mobile, setMobile] = useState(user?.mobile || "");
  const [preferredLang, setPreferredLang] = useState<"en" | "ta">(user?.preferred_language || "en");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put("/auth/profile", { full_name: fullName, mobile, preferred_language: preferredLang });
      setLang(preferredLang);
      await refreshUser();
      setToast({ msg: "Profile updated", type: "success" });
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  const changePwd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/auth/change-password", { current_password: currentPassword, new_password: newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setToast({ msg: "Password changed successfully", type: "success" });
    } catch (err) {
      setToast({ msg: getApiErrorMessage(err), type: "error" });
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navProfile")}</h1>
          <p className="text-xs text-tvk-muted">Manage your personal details, language preference, and account password.</p>
        </div>

        <Card>
          <CardHeader><h2 className="text-sm font-bold text-tvk-red flex items-center gap-2"><UserCircle className="h-4 w-4" /> Account Information</h2></CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div><label className="block font-semibold mb-1">Full Name</label><input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
              <div><label className="block font-semibold mb-1">Email (Read-only)</label><input disabled value={user?.email || ""} className="w-full rounded-xl border border-tvk-border bg-tvk-bg px-3 py-2 text-sm text-tvk-muted" /></div>
              <div><label className="block font-semibold mb-1">Mobile</label><input value={mobile} onChange={(e) => setMobile(e.target.value)} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
              <div><label className="block font-semibold mb-1">Preferred Language</label>
                <select value={preferredLang} onChange={(e) => setPreferredLang(e.target.value as "en" | "ta")} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm">
                  <option value="en">English</option>
                  <option value="ta">தமிழ் (Tamil)</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex justify-between items-center pt-2 border-t border-tvk-border">
                <span className="text-tvk-muted">Role: <strong className="text-tvk-red">{user ? t(`role_${user.primary_role_code}`) : ""}</strong></span>
                <Button type="submit" size="sm">Save Profile</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="text-sm font-bold text-tvk-red flex items-center gap-2"><Lock className="h-4 w-4" /> Change Password</h2></CardHeader>
          <CardContent>
            <form onSubmit={changePwd} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div><label className="block font-semibold mb-1">Current Password</label><input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
              <div><label className="block font-semibold mb-1">New Password (min 8 chars)</label><input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-xl border border-tvk-border px-3 py-2 text-sm" /></div>
              <div className="sm:col-span-2 flex justify-end"><Button type="submit" variant="outline" size="sm">Update Password</Button></div>
            </form>
          </CardContent>
        </Card>
      </div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </AppShell>
  );
}
