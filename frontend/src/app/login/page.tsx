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
  const [heroFlagStage, setHeroFlagStage] = useState<"png" | "jpg" | "hidden">("png");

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
      title: lang === "ta" ? "பங்கு அணுகல்\nகட்டுப்பாடு" : "Role-Based\nAccess Control",
    },
    {
      icon: Layers,
      title: lang === "ta" ? "மாற்ற முடியாத\nதணிக்கை பதிவு" : "Immutable\nAudit Trail",
    },
    {
      icon: FileText,
      title: lang === "ta" ? "பாதுகாப்பான\nஆவண பெட்டகம்" : "Private\nDocument Vault",
    },
    {
      icon: Languages,
      title: lang === "ta" ? "இருமொழி\nEN / தமிழ்" : "Bilingual\nEN / தமிழ்",
    },
  ];

  return (
    <div className="min-h-screen w-full max-w-full bg-[#FAF7F2] relative overflow-x-hidden flex flex-col lg:flex-row">
      {/* Subtle warm cream decorative corner glow on right side (desktop) */}
      <div
        className="pointer-events-none hidden lg:block absolute inset-y-0 right-0 w-[52%] opacity-60"
        style={{
          background:
            "radial-gradient(circle at 85% 95%, rgba(255, 196, 0, 0.14), transparent 45%), radial-gradient(circle at 90% 10%, rgba(169, 0, 0, 0.05), transparent 40%)",
        }}
      />

      {/* LEFT / TOP PANEL: Compact on mobile (320px–430px), full diagonal hero on desktop */}
      <div className="relative w-full lg:w-[58%] xl:w-[60%] text-white flex flex-col justify-between overflow-hidden lg:min-h-screen shrink-0">
        {/* Desktop angled crimson backdrop with crisp golden-yellow slash edge */}
        <div
          className="absolute inset-0 lg:right-[-2px] bg-[#FFC400] hidden lg:block"
          style={{ clipPath: "polygon(0 0, 100% 0, 90% 100%, 0% 100%)" }}
        />
        <div
          className="absolute inset-0 lg:mr-[7px] hidden lg:block"
          style={{
            background:
              "radial-gradient(circle at 72% 58%, rgba(255, 168, 0, 0.35) 0%, rgba(180, 10, 10, 0.72) 38%, rgba(112, 0, 0, 0.98) 78%), linear-gradient(135deg, #8E0000 0%, #A90000 45%, #5C0000 100%)",
            clipPath: "polygon(0 0, 100% 0, 90% 100%, 0% 100%)",
          }}
        />

        {/* Mobile/Tablet compact solid crimson backdrop with golden bottom stripe */}
        <div
          className="absolute inset-0 lg:hidden border-b-[5px] border-[#FFC400]"
          style={{
            background:
              "radial-gradient(circle at 85% 25%, rgba(255, 175, 0, 0.25) 0%, transparent 48%), linear-gradient(135deg, #8E0000 0%, #A90000 58%, #680000 100%)",
          }}
        />

        {/* Official TVK Flag showcased cleanly on right side of desktop hero (exact 3:2 ratio) */}
        {heroFlagStage !== "hidden" && (
          <div className="pointer-events-none hidden lg:flex items-center justify-end absolute right-[13%] top-[30%] w-[36%] max-w-[340px]">
            <div className="w-full aspect-[3/2] rounded-xl overflow-hidden border-2 border-[#FFC400]/65 shadow-[0_24px_60px_rgba(0,0,0,0.52)] bg-[#A90000] -rotate-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroFlagStage === "png" ? "/tvk-flag.png" : "/tvk-flag.jpg"}
                alt="TVK Official Flag"
                width={2400}
                height={1600}
                className="w-full h-full object-contain block select-none"
                draggable={false}
                onError={() =>
                  setHeroFlagStage((prev) => (prev === "png" ? "jpg" : "hidden"))
                }
              />
            </div>
          </div>
        )}

        {/* Flowing crimson + gold bottom wave accent (slim on mobile, full on desktop) */}
        <svg
          className="pointer-events-none absolute bottom-0 left-0 w-full h-6 sm:h-10 lg:h-24 opacity-95"
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,78 C220,24 440,118 760,72 C950,46 1080,68 1200,52 L1200,120 L0,120 Z" fill="#6D0000" opacity="0.7" />
          <path d="M0,62 C260,18 480,108 790,78 C980,58 1100,82 1200,68 L1200,86 C1060,96 930,72 740,92 C430,124 210,38 0,78 Z" fill="#FFC400" opacity="0.92" />
        </svg>

        {/* Left / Top Content */}
        <div className="relative z-10 flex flex-col justify-between flex-1 px-4 pt-3.5 pb-5 sm:px-7 sm:pt-5 sm:pb-6 lg:px-12 lg:py-9 lg:pr-[16%] min-w-0">
          {/* Compact Header Row */}
          <div className="flex items-center justify-between gap-2.5 sm:gap-4 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3.5 lg:gap-4 min-w-0 flex-1">
              <BrandMark size="responsive" className="rounded-md sm:rounded-lg lg:rounded-xl border border-[#FFC400]/65 lg:border-2 shadow-md" />
              <div className="border-l border-white/30 pl-2.5 sm:pl-3.5 lg:pl-4 leading-tight min-w-0 flex-1">
                <h1 className="text-[15px] sm:text-xl lg:text-2xl font-extrabold tracking-tight text-white truncate">
                  {t("appName")}
                </h1>
                <p className="text-[11px] sm:text-sm lg:text-base font-bold text-[#FFC400] truncate">
                  மக்கள் சேவை
                </p>
                <p className="hidden sm:block text-[11px] lg:text-xs text-white/80 font-medium truncate">
                  {t("appSubtitle")}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleLang}
              className="shrink-0 inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl bg-black/20 hover:bg-black/30 border border-white/25 text-[11px] sm:text-xs font-semibold text-white transition backdrop-blur-sm"
              aria-label="Toggle language"
            >
              <Globe className="h-3.5 w-3.5 text-[#FFC400] shrink-0" />
              <span>{lang === "en" ? "தமிழ்" : "EN"}</span>
              <ChevronDown className="hidden sm:block h-3.5 w-3.5 opacity-80" />
            </button>
          </div>

          {/* Center Hero Copy (tight on mobile so Sign In card is immediately visible) */}
          <div className="mt-3.5 sm:mt-5 lg:my-0 max-w-lg space-y-2.5 sm:space-y-4 lg:space-y-5 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-[#FFC400] text-[#4A1200] text-[9.5px] sm:text-[11px] font-extrabold tracking-wider uppercase shadow-md max-w-full">
              <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
              <span className="truncate">
                {lang === "ta" ? "அங்கீகரிக்கப்பட்ட பணியாளர்கள் மட்டும்" : "Authorized Personnel Only"}
              </span>
            </span>

            <h2 className="text-[1.35rem] sm:text-3xl lg:text-4xl xl:text-[2.85rem] font-extrabold leading-[1.14] tracking-tight drop-shadow-sm break-words">
              {lang === "ta" ? (
                <>
                  குடிமக்கள் மனுக்களுக்கான{" "}
                  <span className="text-[#FFC400]">டிஜிட்டல் மேலாண்மை</span>
                </>
              ) : (
                <>
                  <span className="lg:hidden">
                    Digital Management for{" "}
                    <span className="text-[#FFC400]">Citizen Petitions</span>
                  </span>
                  <span className="hidden lg:inline">
                    Digital Lifecycle
                    <br />
                    Management for
                    <br />
                    <span className="text-[#FFC400]">Citizen Petitions</span>
                  </span>
                </>
              )}
            </h2>

            <div className="hidden sm:block w-12 h-1 rounded-full bg-[#FFC400]" />

            <p className="hidden sm:block text-xs lg:text-sm text-white/90 leading-relaxed max-w-md drop-shadow-sm">
              {lang === "ta"
                ? "நேரில் பெறப்பட்ட மனுக்களை ஸ்கேன் செய்து பதிவு செய்யவும், கள ஆய்வுகளை ஒருங்கிணைக்கவும், துறை பரிந்துரைகள் மற்றும் தீர்வுகளை வெளிப்படையாக கண்காணிக்கவும்."
                : "Register scanned physical letters, coordinate field verifications, track department referrals, and monitor transparent SLA resolution across every constituency."}
            </p>

            {/* 2x2 Frosted Glass Feature Cards (compact & overflow-safe at 320px) */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-0.5 lg:pt-1 max-w-md">
              {features.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-center gap-2 sm:gap-3 rounded-xl sm:rounded-2xl bg-[#5C0000]/55 border border-white/20 backdrop-blur-md px-2.5 py-2 sm:px-3.5 sm:py-3 shadow-sm hover:bg-[#5C0000]/70 transition min-w-0"
                  >
                    <div className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl bg-[#FFC400]/15 border border-[#FFC400]/35 flex items-center justify-center shrink-0">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#FFC400]" />
                    </div>
                    <span className="text-[10px] sm:text-xs font-semibold leading-tight text-white whitespace-pre-line break-words min-w-0">
                      {item.title}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Desktop Footer Copyright */}
          <p className="hidden lg:block text-[11px] text-white/85 pt-4 drop-shadow-sm">
            © {new Date().getFullYear()} TVK Makkal Sevai. {t("staffOnlyNotice")}
          </p>
        </div>
      </div>

      {/* RIGHT / BOTTOM PANEL: Clean Elevated Sign In Card */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-start lg:justify-center px-3.5 pt-4 pb-6 sm:px-8 sm:py-8 lg:pl-4 lg:pr-12 min-w-0">
        <div className="w-full max-w-[430px] min-w-0">
          <div className="relative bg-white rounded-2xl sm:rounded-[26px] border border-[#EAE2D6] shadow-[0_14px_40px_rgba(70,25,15,0.09)] lg:shadow-[0_20px_50px_rgba(70,25,15,0.10)] p-5 sm:p-8 lg:p-9 overflow-hidden">
            {/* Subtle top-right red/gold ribbon accent */}
            <div className="pointer-events-none absolute top-0 right-0 w-20 h-10 sm:w-24 sm:h-12 overflow-hidden" aria-hidden="true">
              <div className="absolute -top-6 -right-6 w-28 h-7 bg-[#A90000] rotate-[22deg]" />
              <div className="absolute -top-2 -right-6 w-28 h-2.5 bg-[#FFC400] rotate-[22deg]" />
            </div>

            {/* Card Header */}
            <div className="flex items-start gap-3 sm:gap-4 mb-5 sm:mb-7 pr-6 min-w-0">
              <div className="h-11 w-11 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl bg-[#FDF0F0] border border-[#F3D2D2] flex items-center justify-center shrink-0">
                <Users className="h-5 w-5 sm:h-7 sm:w-7 text-[#A90000]" />
              </div>
              <div className="pt-0.5 min-w-0">
                <h3 className="text-xl sm:text-[1.7rem] font-extrabold text-[#1F1A17] tracking-tight leading-tight">
                  {t("signIn")}
                </h3>
                <p className="text-[11px] sm:text-xs text-[#6B6560] mt-0.5 sm:mt-1 leading-snug break-words">
                  {lang === "ta"
                    ? "உங்கள் அங்கீகரிக்கப்பட்ட பயனர்பெயர் அல்லது மின்னஞ்சல் மூலம் உள்நுழைக."
                    : "Sign in with your authorized username or official email."}
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 flex items-start gap-2 text-xs text-red-800 break-words">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="min-w-0">{error}</span>
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-3.5 sm:space-y-4">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-xs font-bold text-[#2E2723] mb-1.5"
                >
                  {lang === "ta" ? "பயனர்பெயர் அல்லது மின்னஞ்சல்" : "Username or Email"}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7D756E] pointer-events-none" />
                  <input
                    id="login-identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="admin@tvkmakkalsevai.local"
                    className="w-full min-w-0 rounded-xl border border-[#DDD5C9] bg-white pl-10 pr-3.5 py-2.5 sm:py-3 text-base sm:text-sm text-[#2A2420] placeholder:text-[#A39B93] focus:border-[#A90000] focus:outline-none focus:ring-2 focus:ring-[#A90000]/15 transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="text-xs font-bold text-[#2E2723]"
                  >
                    {lang === "ta" ? "கடவுச்சொல்" : "Password"}
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-[11px] sm:text-xs font-bold text-[#A90000] hover:underline whitespace-nowrap"
                  >
                    {t("forgotPassword")}
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7D756E] pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-w-0 rounded-xl border border-[#DDD5C9] bg-white pl-10 pr-11 py-2.5 sm:py-3 text-base sm:text-sm text-[#2A2420] placeholder:text-[#A39B93] focus:border-[#A90000] focus:outline-none focus:ring-2 focus:ring-[#A90000]/15 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8A827A] hover:text-[#A90000] p-1.5"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group w-full mt-1.5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#A90000] hover:bg-[#840000] active:scale-[0.99] text-white font-bold text-sm py-3 sm:py-3.5 px-5 min-h-[46px] shadow-[0_8px_20px_rgba(169,0,0,0.28)] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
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

            {/* Compact Physical Letter Workflow Notice inside the card */}
            <div className="mt-4 sm:mt-6 rounded-xl sm:rounded-2xl bg-[#FFF8E6] border border-[#F5E0A0] p-3 sm:p-4 flex items-start gap-2.5 sm:gap-3">
              <div className="h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-[#FFC400] text-[#5B2E00] flex items-center justify-center shrink-0 mt-0.5">
                <Info className="h-3 w-3 sm:h-3.5 sm:w-3.5 stroke-[2.5]" />
              </div>
              <div className="text-[11px] sm:text-[11.5px] leading-snug sm:leading-relaxed text-[#4E3E1F] min-w-0 break-words">
                <p className="font-bold text-[#3D2E10] mb-0.5">
                  {lang === "ta" ? "அறிவிப்பு — நேரில் மனு செயல்முறை" : "Notice — Physical Letter Workflow"}
                </p>
                <p>
                  {lang === "ta"
                    ? "குடிமக்கள் இங்கு தாங்களாக பதிவு செய்ய முடியாது. அங்கீகரிக்கப்பட்ட பணியாளர்கள் மட்டுமே மனுக்களை பதிவேற்ற முடியும்."
                    : "Citizens do not self-register here. Authorized staff log in to digitize scanned physical letters and route them through approved workflows."}
                </p>
              </div>
            </div>
          </div>

          {/* Mobile Footer Copyright */}
          <p className="lg:hidden text-center text-[10px] text-[#7D756E] mt-4 px-2 leading-snug">
            © {new Date().getFullYear()} TVK Makkal Sevai. {t("staffOnlyNotice")}
          </p>
        </div>
      </div>
    </div>
  );
}
