"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Globe,
  History,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  Menu,
  Settings,
  ShieldCheck,
  UserCheck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROLE_DASHBOARD_PATH } from "@/lib/constants";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { RoleCode } from "@/types";
import { BrandMark } from "@/components/ui/BrandMark";
import { LoadingState } from "@/components/ui/Feedback";

interface NavItem {
  href: string;
  labelKey: string;
  icon: React.ElementType;
  roles: RoleCode[];
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", labelKey: "navDashboard", icon: LayoutDashboard, roles: ["SUPER_ADMIN", "MINISTER", "PARTY_MEMBER", "DISTRICT_COORDINATOR", "DEPARTMENT_OFFICER"] },
  { href: "/petitions", labelKey: "navPetitions", icon: FileText, roles: ["SUPER_ADMIN", "MINISTER", "PARTY_MEMBER", "DISTRICT_COORDINATOR", "DEPARTMENT_OFFICER"] },
  { href: "/petitions/new", labelKey: "navRegisterPetition", icon: FilePlus2, roles: ["SUPER_ADMIN", "MINISTER", "DISTRICT_COORDINATOR", "DEPARTMENT_OFFICER"] },
  { href: "/assignments", labelKey: "navAssignments", icon: UserCheck, roles: ["SUPER_ADMIN", "MINISTER", "PARTY_MEMBER", "DISTRICT_COORDINATOR", "DEPARTMENT_OFFICER"] },
  { href: "/verification", labelKey: "navVerification", icon: ClipboardCheck, roles: ["SUPER_ADMIN", "MINISTER", "PARTY_MEMBER", "DISTRICT_COORDINATOR"] },
  { href: "/action-taken", labelKey: "navActionTaken", icon: CheckCircle2, roles: ["SUPER_ADMIN", "MINISTER", "DEPARTMENT_OFFICER"] },
  { href: "/documents", labelKey: "navDocuments", icon: FolderOpen, roles: ["SUPER_ADMIN", "MINISTER", "PARTY_MEMBER", "DISTRICT_COORDINATOR", "DEPARTMENT_OFFICER"] },
  { href: "/departments", labelKey: "navDepartments", icon: Building2, roles: ["SUPER_ADMIN", "MINISTER"] },
  { href: "/ministers", labelKey: "navMinisters", icon: ShieldCheck, roles: ["SUPER_ADMIN"] },
  { href: "/staff", labelKey: "navStaff", icon: Users, roles: ["SUPER_ADMIN", "MINISTER"] },
  { href: "/districts", labelKey: "navDistricts", icon: Map, roles: ["SUPER_ADMIN", "DISTRICT_COORDINATOR"] },
  { href: "/constituencies", labelKey: "navConstituencies", icon: MapPin, roles: ["SUPER_ADMIN", "DISTRICT_COORDINATOR"] },
  { href: "/reports", labelKey: "navReports", icon: FileSpreadsheet, roles: ["SUPER_ADMIN", "MINISTER", "DISTRICT_COORDINATOR"] },
  { href: "/audit-logs", labelKey: "navAuditLogs", icon: History, roles: ["SUPER_ADMIN"] },
  { href: "/notifications", labelKey: "navNotifications", icon: Bell, roles: ["SUPER_ADMIN", "MINISTER", "PARTY_MEMBER", "DISTRICT_COORDINATOR", "DEPARTMENT_OFFICER"] },
  { href: "/profile", labelKey: "navProfile", icon: UserCircle, roles: ["SUPER_ADMIN", "MINISTER", "PARTY_MEMBER", "DISTRICT_COORDINATOR", "DEPARTMENT_OFFICER"] },
  { href: "/settings", labelKey: "navSettings", icon: Settings, roles: ["SUPER_ADMIN"] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout, demoMode, demoSwitchRole } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    api.get("/notifications").then((r) => setUnreadCount(r.data?.unread_count || 0)).catch(() => {});
  }, [user, pathname]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center">
        <LoadingState message={t("loading")} />
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.primary_role_code));

  const renderSidebarLinks = () => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      {visibleNav.map((item) => {
        const Icon = item.icon;
        const targetHref = item.href === "/dashboard" ? ROLE_DASHBOARD_PATH[user.primary_role_code] : item.href;
        const active =
          item.href === "/dashboard"
            ? pathname.startsWith("/dashboard")
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={targetHref}
            onClick={() => setSidebarOpen(false)}
            className={cn(
              "group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150",
              active
                ? "bg-gradient-to-r from-[#A90000] to-[#8C0000] text-white shadow-[0_6px_16px_rgba(169,0,0,0.28)]"
                : "text-[#3B332D] hover:bg-[#F5EFE7] hover:text-[#A90000]"
            )}
          >
            <Icon className={cn("h-4 w-4 shrink-0 transition-colors", active ? "text-[#FFC400]" : "text-[#6D635B] group-hover:text-[#A90000]")} />
            <span className="truncate">{t(item.labelKey)}</span>
            {item.href === "/notifications" && unreadCount > 0 && (
              <span className={cn("ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full", active ? "bg-[#FFC400] text-[#7A0000]" : "bg-[#A90000] text-white")}>
                {unreadCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const initials = (user.full_name || "TV")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col">
      {/* Official TVK Crimson Header with flowing golden wave ribbon */}
      <header className="sticky top-0 z-40 h-16 bg-gradient-to-r from-[#870000] via-[#A90000] to-[#820000] text-white border-b-[3px] border-[#FFC400] shadow-[0_6px_22px_rgba(88,0,0,0.24)] flex items-center justify-between px-3 sm:px-5 lg:px-6 overflow-hidden print:hidden">
        {/* Decorative golden/crimson sweeping ribbon behind header */}
        <svg
          className="pointer-events-none hidden md:block absolute inset-y-0 left-[44%] h-full w-[260px] opacity-90"
          viewBox="0 0 260 64"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,64 C60,64 115,40 165,0 L215,0 C155,48 100,64 25,64 Z" fill="#FFC400" opacity="0.88" />
          <path d="M35,64 C110,64 168,38 228,0 L260,0 L260,64 Z" fill="#6F0000" opacity="0.55" />
        </svg>

        <div className="relative z-10 flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-white/15 shrink-0"
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link href={ROLE_DASHBOARD_PATH[user.primary_role_code]} className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <BrandMark size="sm" className="rounded-lg border border-[#FFC400]/70 shadow-md" />
            <div className="leading-tight min-w-0">
              <p className="text-sm sm:text-[17px] font-extrabold tracking-tight truncate">{t("appName")}</p>
              <p className="text-[10.5px] text-[#FFC400] font-bold leading-none hidden sm:block">மக்கள் சேவை</p>
              <p className="text-[9.5px] text-white/80 font-medium hidden md:block truncate">{t("appSubtitle")}</p>
            </div>
          </Link>
          {demoMode && (
            <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFC400] text-[#7A0000] tracking-wide">
              {t("demoBadge")}
            </span>
          )}
        </div>

        <div className="relative z-10 flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Development-only DEMO Role Switcher */}
          {demoMode && (
            <select
              value={user.primary_role_code}
              onChange={(e) => demoSwitchRole(e.target.value as RoleCode)}
              className="hidden xl:block bg-black/20 border border-white/25 text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none"
              title="DEV/DEMO Mode Role Switcher (disabled in production)"
            >
              {(["SUPER_ADMIN", "MINISTER", "DISTRICT_COORDINATOR", "PARTY_MEMBER", "DEPARTMENT_OFFICER"] as RoleCode[]).map((r) => (
                <option key={r} value={r} className="text-tvk-text bg-white">
                  [DEMO] {t(`role_${r}`)}
                </option>
              ))}
            </select>
          )}

          {/* Pill Language Toggle */}
          <button
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/30 border border-white/30 text-xs font-semibold transition backdrop-blur-sm"
          >
            <Globe className="h-3.5 w-3.5 text-[#FFC400]" />
            <span>{lang === "en" ? "தமிழ்" : "EN"}</span>
            <ChevronDown className="hidden sm:block h-3 w-3 opacity-80" />
          </button>

          {/* Notification Bell */}
          <Link
            href="/notifications"
            className="relative p-2 rounded-full hover:bg-white/15 transition"
            title={t("navNotifications")}
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-0.5 right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-[#FFC400] text-[#7A0000] text-[10px] font-extrabold flex items-center justify-center shadow">
                {unreadCount}
              </span>
            )}
          </Link>

          {/* User Profile Pill */}
          <Link href="/profile" className="hidden sm:flex items-center gap-2.5 pl-2.5 border-l border-white/25">
            <div className="h-9 w-9 rounded-full bg-[#FFC400] text-[#7A0000] font-extrabold text-xs flex items-center justify-center shadow-sm border border-white/40">
              {initials}
            </div>
            <div className="text-left leading-tight">
              <p className="text-xs font-bold truncate max-w-[140px]">{user.full_name}</p>
              <p className="text-[10px] text-white/85 flex items-center gap-0.5">
                {t(`role_${user.primary_role_code}`)}
                <ChevronDown className="h-3 w-3 opacity-75" />
              </p>
            </div>
          </Link>

          <button
            onClick={logout}
            className="p-2 rounded-full hover:bg-white/15 text-white transition"
            title={t("navLogout")}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Warm-White Sidebar with Subtle Crimson/Gold Bottom Wave */}
        <aside className="hidden lg:flex w-60 xl:w-64 bg-[#FDFBF8] border-r border-[#E8E0D5] flex-col shrink-0 sticky top-16 h-[calc(100vh-4rem)] overflow-hidden print:hidden">
          {renderSidebarLinks()}
          <div className="relative pt-10 pb-2 px-4 overflow-hidden border-t border-[#EEE7DC]">
            <svg
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 w-full"
              viewBox="0 0 260 60"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M0,26 C75,6 160,42 260,18 L260,60 L0,60 Z" fill="#A90000" />
              <path d="M0,32 C70,12 165,46 260,24 L260,29 C165,51 70,17 0,37 Z" fill="#FFC400" opacity="0.95" />
            </svg>
            <p className="relative z-10 text-[9.5px] font-semibold text-white/95 drop-shadow-sm">
              TVK Makkal Sevai · Staff Portal
            </p>
          </div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/45" onClick={() => setSidebarOpen(false)} />
            <aside className="relative z-10 w-64 max-w-[82vw] bg-[#FDFBF8] h-full flex flex-col shadow-2xl">
              <div className="px-4 py-3.5 bg-[#A90000] text-white border-b-2 border-[#FFC400] flex items-center justify-between">
                <span className="font-bold text-sm">{t("appName")}</span>
                <button onClick={() => setSidebarOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderSidebarLinks()}
            </aside>
          </div>
        )}

        {/* Main Executive Content Surface (4K ready) */}
        <main className="flex-1 min-w-0 p-3.5 sm:p-5 lg:p-6 max-w-[1920px] w-full mx-auto">
          {/* Official Print Letterhead */}
          <div className="hidden print:flex items-center gap-4 pb-4 mb-5 border-b-2 border-[#A90000]">
            <BrandMark size="md" />
            <div>
              <h1 className="text-lg font-extrabold text-[#A90000] leading-tight">TVK Makkal Sevai — மக்கள் சேவை</h1>
              <p className="text-xs text-[#555555]">Enterprise Petition & Grievance Management System</p>
            </div>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
