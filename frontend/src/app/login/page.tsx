"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Info,
  Languages,
  Layers,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { BrandMark } from "@/components/ui/BrandMark";

export default function LoginPage() {
  const { login } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flagHeroOk, setFlagHeroOk] = useState(true);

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

  const features = [
    {
      icon: Users,
      title: lang === "ta" ? "பங்கு அடிப்படையிலான அணுகல்" : "Role-Based\nAccess Control",
    },
    {
      icon: Layers,
      title: lang === "ta" ? "மாற்ற முடியாத தணிக்கை பதிவு" : "Immutable\nAudit Trail",
    },
    {
      icon: FileText,
      title: lang === "ta" ? "பாதுகாப்பான ஆவண பெட்டகம்" : "Private\nDocument Vault",
    },
    {
      icon: Languages,
      title: lang === "ta" ? "இருமொழி\nEN / தமிழ்" : "Bilingual\nEN / தமிழ்",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] relative overflow-x-hidden flex flex-col lg:flex-row">
      {/* Subtle warm cream decorative corner glow on right side */}
      <div
        className="pointer-events-none hidden lg:block absolute inset-y-0 right-0 w-[52%] opacity-60"
        style={{
          background:
            "radial-gradient(circle at 85% 95%, rgba(255, 196, 0, 0.14), transparent 45%), radial-gradient(circle at 90% 10%, rgba(169, 0, 0, 0.05), transparent 40%)",
        }}
      />

      {/* LEFT PANEL: Deep Crimson Hero with Angled Golden Divider */}
      <div className="relative lg:w-[58%] xl:w-[60%] text-white flex flex-col justify-between overflow-hidden min-h-[460px] lg:min-h-screen">
        {/* Angled crimson backdrop with crisp golden-yellow slash edge on desktop */}
        <div
          className="absolute inset-0 lg:right-[-2px] bg-[#FFC400] hidden lg:block"
          style={{ clipPath: "polygon(0 0, 100% 0, 90% 100%, 0% 100%)" }}
        />
        <div
          className="absolute inset-0 lg:mr-[7px]"
          style={{
            background:
              "radial-gradient(circle at 72% 58%, rgba(255, 168, 0, 0.35) 0%, rgba(180, 10, 10, 0.72) 38%, rgba(112, 0, 0, 0.98) 78%), linear-gradient(135deg, #8E0000 0%, #A90000 45%, #5C0000 100%)",
            clipPath: "polygon(0 0, 100% 0, 90% 100%, 0% 100%)",
          }}
        />
        {/* Mobile solid gradient background */}
        <div
          className="absolute inset-0 lg:hidden border-b-[6px] border-[#FFC400]"
          style={{
            background:
              "radial-gradient(circle at 80% 45%, rgba(255, 175, 0, 0.28) 0%, transparent 45%), linear-gradient(140deg, #8E0000 0%, #A90000 55%, #650000 100%)",
          }}
        />

        {/* Official TVK Flag (unmodified, exact 3:2 ratio) showcased cleanly on right side of hero */}
        {flagHeroOk && (
          <div className="pointer-events-none hidden md:flex items-center justify-end absolute right-[13%] top-[30%] w-[36%] max-w-[340px]">
            <div className="w-full aspect-[3/2] rounded-xl overflow-hidden border-2 border-[#FFC400]/65 shadow-[0_24px_60px_rgba(0,0,0,0.52)] bg-[#A90000] -rotate-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/tvk-flag.png"
                alt="TVK Official Flag"
                className="w-full h-full object-contain block select-none"
                draggable={false}
                onError={() => setFlagHeroOk(false)}
              />
            </div>
          </div>
        )}
        {!flagHeroOk && (
          /* Clean minimalist golden/crimson light streak when official flag image is not yet placed */
          <div
            className="pointer-events-none hidden md:block absolute right-[12%] top-[28%] w-[36%] h-[34%] rounded-2xl border border-[#FFC400]/25 bg-gradient-to-br from-[#FFC400]/20 via-[#A90000]/10 to-transparent rotate-[-4deg] shadow-[0_24px_55px_rgba(0,0,0,0.35)] overflow-hidden"
            aria-hidden="true"
          >
            <div className="h-1/3 bg-[#A90000]/75" />
            <div className="h-1/3 bg-[#FFC400]/80 flex items-center justify-center">
              <span className="text-xl font-black tracking-[0.25em] text-[#7A0000]/85">TVK</span>
            </div>
            <div className="h-1/3 bg-[#A90000]/75" />
          </div>
        )}

        {/* Flowing crimson + gold bottom wave accent */}
        <svg
          className="pointer-events-none absolute bottom-0 left-0 w-full h-24 opacity-95"
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,78 C220,24 440,118 760,72 C950,46 1080,68 1200,52 L1200,120 L0,120 Z" fill="#6D0000" opacity="0.7" />
          <path d="M0,62 C260,18 480,108 790,78 C980,58 1100,82 1200,68 L1200,86 C1060,96 930,72 740,92 C430,124 210,38 0,78 Z" fill="#FFC400" opacity="0.92" />
        </svg>

        {/* Left Panel Content */}
        <div className="relative z-10 flex flex-col justify-between flex-1 px-6 sm:px-10 lg:px-12 py-7 lg:py-9 lg:pr-[16%]">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <BrandMark size="lg" className="rounded-xl border-2 border-[#FFC400]/50 shadow-lg" />
              <div className="border-l border-white/30 pl-4 leading-tight min-w-0">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate">
                  {t("appName")}
                </h1>
                <p className="text-sm sm:text-base font-bold text-[#FFC400] truncate">
                  மக்கள் சேவை
                </p>
                <p className="text-[11px] sm:text-xs text-white/80 font-medium truncate">
                  {t("appSubtitle")}
                </p>
              </div>
            </div>

            <button
              onClick={toggleLang}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-black/20 hover:bg-black/30 border border-white/25 text-xs font-semibold text-white transition backdrop-blur-sm"
            >
              <Globe className="h-3.5 w-3.5 text-[#FFC400]" />
              <span>{lang === "en" ? "தமிழ்" : "EN"}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-80" />
            </button>
          </div>

          {/* Center Hero Copy */}
          <div className="my-10 lg:my-0 max-w-lg space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFC400] text-[#4A1200] text-[11px] font-extrabold tracking-wider uppercase shadow-md">
              <ShieldCheck className="h-3.5 w-3.5" />
              {lang === "ta" ? "அங்கீகரிக்கப்பட்ட பணியாளர்கள் மட்டும்" : "Authorized Personnel Only"}
            </span>

            <h2 className="text-3xl sm:text-4xl xl:text-[2.85rem] font-extrabold leading-[1.12] tracking-tight drop-shadow-sm">
              {lang === "ta" ? (
                <>
                  குடிமக்கள் மனுக்களுக்கான{" "}
                  <span className="text-[#FFC400]">டிஜிட்டல் மேலாண்மை</span>
                </>
              ) : (
                <>
                  Digital Lifecycle
                  <br />
                  Management for
                  <br />
                  <span className="text-[#FFC400]">Citizen Petitions</span>
                </>
              )}
            </h2>

            <div className="w-12 h-1 rounded-full bg-[#FFC400]" />

            <p className="text-xs sm:text-sm text-white/90 leading-relaxed max-w-md drop-shadow-sm">
              {lang === "ta"
                ? "நேரில் பெறப்பட்ட மனுக்களை ஸ்கேன் செய்து பதிவு செய்யவும், கள ஆய்வுகளை ஒருங்கிணைக்கவும், துறை பரிந்துரைகள் மற்றும் தீர்வுகளை வெளிப்படையாக கண்காணிக்கவும்."
                : "Register scanned physical letters, coordinate field verifications, track department referrals, and monitor transparent SLA resolution across every constituency."}
            </p>

            {/* 2x2 Frosted Glass Feature Cards */}
            <div className="grid grid-cols-2 gap-3 pt-1 max-w-md">
              {features.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-center gap-3 rounded-2xl bg-[#5C0000]/55 border border-white/20 backdrop-blur-md px-3.5 py-3 shadow-sm hover:bg-[#5C0000]/70 transition"
                  >
                    <div className="h-9 w-9 rounded-xl bg-[#FFC400]/15 border border-[#FFC400]/35 flex items-center justify-center shrink-0">
                      <Icon className="h-4 w-4 text-[#FFC400]" />
                    </div>
                    <span className="text-[11px] sm:text-xs font-semibold leading-snug text-white whitespace-pre-line">
                      {item.title}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer Copyright */}
          <p className="text-[11px] text-white/85 pt-4 drop-shadow-sm">
            © {new Date().getFullYear()} TVK Makkal Sevai. {t("staffOnlyNotice")}
          </p>
        </div>
      </div>

      {/* RIGHT PANEL: Elevated Sign In Card */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-5 py-10 sm:p-10 lg:pl-4 lg:pr-12">
        <div className="w-full max-w-[430px]">
          <div className="relative bg-white rounded-[26px] border border-[#EAE2D6] shadow-[0_20px_50px_rgba(70,25,15,0.10)] p-7 sm:p-9 overflow-hidden">
            {/* Subtle top-right red/gold ribbon accent matching reference */}
            <div className="pointer-events-none absolute top-0 right-0 w-24 h-12 overflow-hidden" aria-hidden="true">
              <div className="absolute -top-6 -right-6 w-28 h-7 bg-[#A90000] rotate-[22deg]" />
              <div className="absolute -top-2 -right-6 w-28 h-2.5 bg-[#FFC400] rotate-[22deg]" />
            </div>

            {/* Card Header */}
            <div className="flex items-start gap-4 mb-7">
              <div className="h-14 w-14 rounded-2xl bg-[#FDF0F0] border border-[#F3D2D2] flex items-center justify-center shrink-0">
                <Users className="h-7 w-7 text-[#A90000]" />
              </div>
              <div className="pt-0.5">
                <h3 className="text-2xl sm:text-[1.7rem] font-extrabold text-[#1F1A17] tracking-tight leading-tight">
                  {t("signIn")}
                </h3>
                <p className="text-xs text-[#6B6560] mt-1 leading-snug">
                  {lang === "ta"
                    ? "உங்கள் அங்கீகரிக்கப்பட்ட பயனர்பெயர் அல்லது மின்னஞ்சல் மூலம் உள்நுழைக."
                    : "Sign in with your authorized username or official email."}
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-red-800">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#2E2723] mb-1.5">
                  {lang === "ta" ? "பயனர்பெயர் அல்லது மின்னஞ்சல்" : "Username or Email"}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7D756E]" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="admin@tvkmakkalsevai.local"
                    className="w-full rounded-xl border border-[#DDD5C9] bg-white pl-10 pr-3.5 py-3 text-sm text-[#2A2420] placeholder:text-[#A39B93] focus:border-[#A90000] focus:outline-none focus:ring-2 focus:ring-[#A90000]/15 transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-[#2E2723]">
                    {lang === "ta" ? "கடவுச்சொல்" : "Password"}
                  </label>
                  <Link href="/forgot-password" className="text-xs font-bold text-[#A90000] hover:underline">
                    {t("forgotPassword")}
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7D756E]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#DDD5C9] bg-white pl-10 pr-10 py-3 text-sm text-[#2A2420] placeholder:text-[#A39B93] focus:border-[#A90000] focus:outline-none focus:ring-2 focus:ring-[#A90000]/15 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A827A] hover:text-[#A90000] p-0.5"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#A90000] hover:bg-[#840000] active:scale-[0.99] text-white font-bold text-sm py-3.5 px-5 shadow-[0_8px_20px_rgba(169,0,0,0.28)] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    <span>{t("signIn")}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>

            {/* Physical Letter Workflow Notice inside the card */}
            <div className="mt-6 rounded-2xl bg-[#FFF8E6] border border-[#F5E0A0] p-4 flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-[#FFC400] text-[#5B2E00] flex items-center justify-center shrink-0 mt-0.5">
                <Info className="h-3.5 w-3.5 stroke-[2.5]" />
              </div>
              <div className="text-[11.5px] leading-relaxed text-[#4E3E1F]">
                <p className="font-bold text-[#3D2E10] mb-0.5">
                  {lang === "ta" ? "அறிவிப்பு — நேரில் மனு செயல்முறை" : "Notice — Physical Letter Workflow"}
                </p>
                <p>
                  {lang === "ta"
                    ? "குடிமக்கள் இங்கு தாங்களாக பதிவு செய்ய முடியாது. அங்கீகரிக்கப்பட்ட பணியாளர்கள் மட்டுமே ஸ்கேன் செய்யப்பட்ட மனுக்களை பதிவேற்றி செயலாக்க முடியும்."
                    : "Citizens do not self-register here. Authorized staff log in to digitize scanned physical letters and route them through approved workflows."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
