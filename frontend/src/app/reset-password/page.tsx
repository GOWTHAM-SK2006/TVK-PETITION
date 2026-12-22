"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";

function ResetPasswordInner() {
  const params = useSearchParams();
  const [token, setToken] = useState(params.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post("/auth/reset-password", { token, new_password: newPassword });
      setMsg(res.data.message);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-tvk-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-2xl border border-tvk-border shadow-card p-8 space-y-5">
        <div className="flex items-center gap-3">
          <BrandMark size="sm" />
          <div>
            <h1 className="text-lg font-bold text-tvk-red">Reset Password</h1>
            <p className="text-xs text-tvk-muted">Set a strong new password (minimum 8 characters)</p>
          </div>
        </div>
        {msg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
            {msg} <Link href="/login" className="font-bold underline ml-1">Sign In</Link>
          </div>
        )}
        {error && <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-800">{error}</div>}
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Reset Token</label>
            <input required value={token} onChange={(e) => setToken(e.target.value)} className="w-full rounded-xl border border-tvk-border px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">New Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-tvk-muted" />
              <input type="password" minLength={8} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-xl border border-tvk-border pl-10 pr-3.5 py-2.5 text-sm" />
            </div>
          </div>
          <Button type="submit" loading={loading} className="w-full">Update Password</Button>
        </form>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-tvk-bg" />}>
      <ResetPasswordInner />
    </Suspense>
  );
}
