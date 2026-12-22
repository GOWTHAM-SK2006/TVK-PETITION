"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Lock, Mail, ShieldAlert, Globe } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";

export default function LoginPage() {
  const { login } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(identifier, password);
    } catch (err) {
      setError(getApiErrorMessage(err, "Invalid credentials"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-tvk-bg flex flex-col lg:flex-row">
      {/* Left Official Branding Panel */}
      <div className="lg:w-[46%] bg-tvk-red text-white relative overflow-hidden flex flex-col justify-between p-8 lg:p-12 border-b-8 lg:border-b-0 lg:border-r-8 border-tvk-gold">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandMark size="md" />
            <div>
              <h1 className="text-xl font-bold tracking-tight">{t("appName")}</h1>
              <p className="text-xs text-tvk-gold font-medium">{t("appSubtitle")}</p>
            </div>
          </div>
          <button
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold"
          >
            <Globe className="h-3.5 w-3.5 text-tvk-gold" />
            {lang === "en" ? "தமிழ்" : "EN"}
          </button>
        </div>

        <div className="my-10 lg:my-0 space-y-5">
          <span className="inline-block px-3 py-1 rounded-full bg-tvk-gold text-tvk-red text-[11px] font-extrabold tracking-wider uppercase">
            Authorized Personnel Only
          </span>
          <h2 className="text-3xl lg:text-4xl font-extrabold leading-tight">
            Digital Lifecycle Management for Citizen Petitions
          </h2>
          <p className="text-sm text-white/85 leading-relaxed max-w-md">
            Register scanned physical letters, coordinate field verifications, track department referrals, and monitor transparent SLA resolution across every constituency.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2 max-w-md">
            {["Role-Based Access Control", "Immutable Audit Trail", "Private Document Vault", "Bilingual EN / தமிழ்"].map((f) => (
              <div key={f} className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-medium">
                {f}
              </div>
            ))}
          </div>
        </div>

        <p className="text-[11px] text-white/75">
          © {new Date().getFullYear()} TVK Makkal Sevai. {t("staffOnlyNotice")}
        </p>
      </div>

      {/* Right Login Card */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="bg-white rounded-2xl border border-tvk-border shadow-card p-7 sm:p-8 space-y-6">
            <div>
              <h3 className="text-2xl font-bold text-tvk-text">{t("signIn")}</h3>
              <p className="text-xs text-tvk-muted mt-1">Sign in with your authorized username or official email.</p>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-red-800">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-tvk-text mb-1.5">Username or Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-tvk-muted" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="admin@tvkmakkalsevai.local"
                    className="w-full rounded-xl border border-tvk-border bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-tvk-red focus:outline-none focus:ring-2 focus:ring-tvk-red/15"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-tvk-text">Password</label>
                  <Link href="/forgot-password" className="text-xs font-semibold text-tvk-red hover:underline">
                    {t("forgotPassword")}
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-tvk-muted" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-tvk-border bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-tvk-red focus:outline-none focus:ring-2 focus:ring-tvk-red/15"
                  />
                </div>
              </div>

              <Button type="submit" size="lg" loading={loading} className="w-full">
                {t("signIn")}
              </Button>
            </form>
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-[11px] text-amber-900 space-y-1">
            <p className="font-bold">Notice — Physical Letter Workflow</p>
            <p>Citizens do not self-register here. Authorized staff log in to digitize scanned physical letters and route them through approved workflows.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
