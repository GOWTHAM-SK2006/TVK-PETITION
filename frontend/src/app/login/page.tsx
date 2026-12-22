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
  const [flagStage, setFlagStage] = useState<"jpg" | "png" | "hidden">("jpg");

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

  const flagSrc = flagStage === "jpg" ? "/tvk-flag.jpg" : "/tvk-flag.png";

  return (
    <div
      className="relative min-h-[100dvh] w-full max-w-full overflow-x-hidden flex flex-col lg:flex-row"
      style={{
        background:
          "radial-gradient(circle at 82% 18%, rgba(255, 168, 0, 0.28) 0%, rgba(169, 0, 0, 0.96) 44%, #610000 100%)",
      }}
    >
      {/* Desktop right warm-cream background overlay (preserves original split desktop design) */}
      <div
        className="pointer-events-none hidden lg:block absolute inset-y-0 right-0 w-full bg-[#FAF7F2]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 92% 92%, rgba(255, 196, 0, 0.14), transparent 36%), radial-gradient(circle at 90% 10%, rgba(169, 0, 0, 0.05), transparent 34%)",
        }}
      />

      {/* Fluid shell (switches cleanly to split hero on lg+, side-by-side on short landscape phones) */}
      <div className="login-mobile-shell relative z-10 flex flex-col lg:flex-row flex-1 w-full min-w-0">
        {/* ================================================================
            HEADER + HERO PANEL
            Mobile/Tablet: fluid crimson top section blending into card
            Desktop (lg+): diagonal crimson hero with golden slash divider
           ================================================================ */}
        <section className="relative w-full lg:w-[58%] xl:w-[60%] text-white flex flex-col justify-between overflow-hidden lg:min-h-[100dvh] shrink-0">
          {/* Desktop angled golden-yellow border slash */}
          <div
            className="pointer-events-none hidden lg:block absolute inset-0 bg-[#FFC400]"
            style={{ clipPath: "polygon(0 0, 100% 0, 90% 100%, 0% 100%)" }}
          />
          {/* Desktop angled crimson panel */}
          <div
            className="pointer-events-none hidden lg:block absolute inset-0 lg:mr-[7px]"
            style={{
              background:
                "radial-gradient(circle at 74% 56%, rgba(255, 174, 0, 0.36) 0%, rgba(180, 10, 10, 0.78) 38%, rgba(108, 0, 0, 0.99) 78%), linear-gradient(135deg, #8E0000 0%, #A90000 48%, #5C0000 100%)",
              clipPath: "polygon(0 0, 100% 0, 90% 100%, 0% 100%)",
            }}
          />

          {/* Desktop official TVK Flag showcase (exact 3:2 ratio) */}
          {flagStage !== "hidden" && (
            <div className="pointer-events-none hidden lg:flex items-center justify-end absolute right-[12%] top-[30%] w-[36%] max-w-[340px]">
              <div className="w-full aspect-[3/2] rounded-xl overflow-hidden border-2 border-[#FFC400]/70 shadow-[0_24px_60px_rgba(0,0,0,0.52)] bg-[#A90000] -rotate-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={flagSrc}
                  alt="TVK Official Flag"
                  className="w-full h-full object-contain block select-none"
                  draggable={false}
                  onError={() => setFlagStage((p) => (p === "jpg" ? "png" : "hidden"))}
                />
              </div>
            </div>
          )}

          {/* Desktop bottom crimson + gold wave */}
          <svg
            className="pointer-events-none hidden lg:block absolute bottom-0 left-0 w-full h-24 opacity-95"
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0,78 C220,24 440,118 760,72 C950,46 1080,68 1200,52 L1200,120 L0,120 Z" fill="#6D0000" opacity="0.7" />
            <path d="M0,62 C260,18 480,108 790,78 C980,58 1100,82 1200,68 L1200,86 C1060,96 930,72 740,92 C430,124 210,38 0,78 Z" fill="#FFC400" opacity="0.92" />
          </svg>

          {/* Inner Fluid Content */}
          <div className="relative z-10 flex flex-col justify-between flex-1 safe-px safe-pt pb-4 sm:px-7 sm:pt-5 sm:pb-5 lg:px-12 lg:py-9 lg:pr-[16%] min-w-0">
            {/* Compact Fluid Branded Header */}
            <header className="flex items-center justify-between gap-2 sm:gap-4 min-w-0">
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                <BrandMark
                  size="responsive"
                  className="rounded-lg lg:rounded-xl border border-[#FFC400]/70 lg:border-2 shadow-md"
                />
                <div className="border-l border-white/30 pl-2.5 sm:pl-3.5 min-w-0 flex-1">
                  <h1 className="login-brand-title font-extrabold tracking-tight text-white truncate">
                    {t("appName")}
                  </h1>
                  <p className="login-brand-ta font-bold text-[#FFC400] truncate">
                    மக்கள் சேவை
                  </p>
                  <p className="hidden min-[380px]:block text-[clamp(0.6rem,2.1vw,0.75rem)] text-white/80 font-medium truncate">
                    {t("appSubtitle")}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleLang}
                className="shrink-0 inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-black/20 hover:bg-black/30 border border-white/30 text-[11px] sm:text-xs font-semibold text-white transition backdrop-blur-sm min-h-[34px]"
                aria-label="Toggle language"
              >
                <Globe className="h-3.5 w-3.5 text-[#FFC400] shrink-0" />
                <span>{lang === "en" ? "தமிழ்" : "EN"}</span>
                <ChevronDown className="hidden min-[380px]:block h-3 w-3 opacity-80 shrink-0" />
              </button>
            </header>

            {/* Hero Body — Fluid side-by-side flag showcase on mobile/tablet, full left hero on desktop */}
            <div className="mt-4 sm:mt-5 lg:my-0 space-y-3 sm:space-y-4 lg:space-y-5 min-w-0">
              {/* Mobile/Tablet Hero Row: Headline on left + Official Flag on right */}
              <div className="flex items-center justify-between gap-3 sm:gap-5">
                <div className="min-w-0 flex-1 space-y-2 sm:space-y-3">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-[#FFC400] text-[#4A1200] text-[clamp(0.56rem,2.2vw,0.7rem)] font-extrabold tracking-wider uppercase shadow-md max-w-full">
                    <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                    <span className="truncate">
                      {lang === "ta" ? "அங்கீகரிக்கப்பட்ட பணியாளர்கள்" : "Authorized Personnel Only"}
                    </span>
                  </span>

                  <h2 className="login-hero-heading font-extrabold tracking-tight drop-shadow-sm break-words">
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

                  <div className="w-10 sm:w-12 h-1 rounded-full bg-[#FFC400]" />
                </div>

                {/* Official TVK Flag gracefully displayed on mobile/tablet hero right side */}
                {flagStage !== "hidden" && (
                  <div className="lg:hidden shrink-0 w-[clamp(86px,26vw,175px)]">
                    <div className="w-full aspect-[3/2] rounded-lg sm:rounded-xl overflow-hidden border border-[#FFC400]/75 shadow-[0_12px_28px_rgba(0,0,0,0.45)] bg-[#A90000] -rotate-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={flagSrc}
                        alt="TVK Official Flag"
                        className="w-full h-full object-contain block select-none"
                        draggable={false}
                        onError={() => setFlagStage((p) => (p === "jpg" ? "png" : "hidden"))}
                      />
                    </div>
                  </div>
                )}
              </div>

              <p className="text-[clamp(0.69rem,2.7vw,0.875rem)] text-white/90 leading-snug sm:leading-relaxed max-w-md drop-shadow-sm">
                {lang === "ta"
                  ? "நேரில் பெறப்பட்ட மனுக்களை ஸ்கேன் செய்து பதிவு செய்யவும், கள ஆய்வுகளை ஒருங்கிணைக்கவும், துறை பரிந்துரைகள் மற்றும் தீர்வுகளை வெளிப்படையாக கண்காணிக்கவும்."
                  : "Register scanned physical letters, coordinate field verifications, track department referrals, and monitor transparent SLA resolution."}
              </p>

              {/* Fluid 2×2 Feature Cards Grid (adapts seamlessly 320px → 1440px+) */}
              <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-0.5 max-w-md">
                {features.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-center gap-2 sm:gap-3 rounded-xl sm:rounded-2xl bg-[#540000]/55 border border-white/22 backdrop-blur-md px-2.5 py-2 sm:px-3.5 sm:py-3 shadow-sm hover:bg-[#540000]/70 transition min-w-0"
                    >
                      <div className="h-[clamp(26px,7.5vw,36px)] w-[clamp(26px,7.5vw,36px)] rounded-lg sm:rounded-xl bg-[#FFC400]/16 border border-[#FFC400]/40 flex items-center justify-center shrink-0">
                        <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#FFC400]" />
                      </div>
                      <span className="login-feature-text font-semibold text-white whitespace-pre-line break-words min-w-0">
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
        </section>

        {/* ================================================================
            SIGN IN CARD PANEL
            Mobile/Tablet: fluid elevated card over continuous crimson base
            Desktop (lg+): centered cleanly on warm-cream right side
           ================================================================ */}
        <section className="relative flex-1 flex flex-col items-center justify-between lg:justify-center safe-px pt-1 pb-0 sm:px-6 sm:pt-2 lg:p-10 lg:pl-4 lg:pr-12 min-w-0">
          <div className="w-full max-w-[440px] mx-auto my-auto min-w-0 pb-5 lg:pb-0">
            <div className="relative bg-white rounded-[22px] sm:rounded-[26px] border border-[#EAE2D6] shadow-[0_18px_46px_rgba(40,0,0,0.28)] lg:shadow-[0_20px_50px_rgba(70,25,15,0.10)] login-card-pad overflow-hidden">
              {/* Top-right red & golden diagonal corner ribbon */}
              <div
                className="pointer-events-none absolute top-0 right-0 w-20 h-10 sm:w-24 sm:h-12 overflow-hidden"
                aria-hidden="true"
              >
                <div className="absolute -top-6 -right-6 w-28 h-7 bg-[#A90000] rotate-[22deg]" />
                <div className="absolute -top-2 -right-6 w-28 h-2.5 bg-[#FFC400] rotate-[22deg]" />
              </div>

              {/* Card Header */}
              <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6 pr-6 min-w-0">
                <div className="h-11 w-11 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl bg-[#FDF0F0] border border-[#F3D2D2] flex items-center justify-center shrink-0">
                  <Users className="h-5 w-5 sm:h-7 sm:w-7 text-[#A90000]" />
                </div>
                <div className="pt-0.5 min-w-0">
                  <h3 className="text-[clamp(1.2rem,5vw,1.65rem)] font-extrabold text-[#1F1A17] tracking-tight leading-tight">
                    {t("signIn")}
                  </h3>
                  <p className="text-[clamp(0.68rem,2.6vw,0.78rem)] text-[#6B6560] mt-0.5 sm:mt-1 leading-snug break-words">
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
                      placeholder="admin@tvk.com"
                      className="w-full min-w-0 rounded-xl border border-[#DDD5C9] bg-white pl-10 pr-3.5 py-2.5 sm:py-3 min-h-[44px] text-base sm:text-sm text-[#2A2420] placeholder:text-[#A39B93] focus:border-[#A90000] focus:outline-none focus:ring-2 focus:ring-[#A90000]/15 transition"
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
                      className="w-full min-w-0 rounded-xl border border-[#DDD5C9] bg-white pl-10 pr-11 py-2.5 sm:py-3 min-h-[44px] text-base sm:text-sm text-[#2A2420] placeholder:text-[#A39B93] focus:border-[#A90000] focus:outline-none focus:ring-2 focus:ring-[#A90000]/15 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8A827A] hover:text-[#A90000] p-2 min-w-[36px] min-h-[36px] flex items-center justify-center"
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

              {/* Amber Physical Letter Workflow Notice inside the card */}
              <div className="mt-4 sm:mt-5 rounded-xl sm:rounded-2xl bg-[#FFF8E6] border border-[#F5E0A0] p-3 sm:p-3.5 flex items-start gap-2.5 sm:gap-3">
                <div className="h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-[#FFC400] text-[#5B2E00] flex items-center justify-center shrink-0 mt-0.5">
                  <Info className="h-3 w-3 sm:h-3.5 sm:w-3.5 stroke-[2.5]" />
                </div>
                <div className="text-[clamp(0.66rem,2.5vw,0.73rem)] leading-snug sm:leading-relaxed text-[#4E3E1F] min-w-0 break-words">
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
          </div>
        </section>
      </div>

      {/* Mobile/Tablet Edge-to-Edge Flowing Golden Wave + Safe-Area Footer */}
      <footer className="lg:hidden relative z-10 w-full mt-auto pt-8 safe-pb bg-[#7D0000] text-center overflow-hidden shrink-0">
        <svg
          className="pointer-events-none absolute inset-x-0 top-0 w-full h-9"
          viewBox="0 0 1200 60"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,0 L1200,0 L1200,14 C1120,28 1020,50 860,34 C540,0 240,56 0,18 Z" fill="#8E0000" opacity="0.25" />
          <path d="M0,22 C240,58 540,4 860,34 C1020,48 1120,26 1200,12 L1200,24 C1120,38 1020,58 860,44 C540,14 240,64 0,32 Z" fill="#FFC400" />
        </svg>
        <p className="relative z-10 text-[clamp(0.62rem,2.4vw,0.72rem)] text-white/95 font-medium px-4">
          © {new Date().getFullYear()} TVK Makkal Sevai. Authorized Staff Portal.
        </p>
      </footer>
    </div>
  );
}
