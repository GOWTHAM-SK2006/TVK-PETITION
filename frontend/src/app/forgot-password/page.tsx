"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMsg(null);
    try {
      const res = await api.post("/auth/forgot-password", { email });
      setMsg(res.data.message);
      if (res.data.dev_reset_token) setDevToken(res.data.dev_reset_token);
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
            <h1 className="text-lg font-bold text-tvk-red">Forgot Password</h1>
            <p className="text-xs text-tvk-muted">Request a secure password reset token</p>
          </div>
        </div>

        {msg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 space-y-2">
            <p>{msg}</p>
            {devToken && (
              <Link href={`/reset-password?token=${encodeURIComponent(devToken)}`} className="inline-block font-bold text-tvk-red underline">
                [DEV MODE] Continue to Reset Password →
              </Link>
            )}
          </div>
        )}
        {error && <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-800">{error}</div>}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-tvk-text mb-1.5">Registered Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-tvk-muted" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-tvk-border pl-10 pr-3.5 py-2.5 text-sm focus:border-tvk-red focus:outline-none"
                placeholder="you@tvkmakkalsevai.local"
              />
            </div>
          </div>
          <Button type="submit" loading={loading} className="w-full">Send Reset Instructions</Button>
        </form>

        <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-tvk-muted hover:text-tvk-red">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>
      </div>
    </div>
  );
}
