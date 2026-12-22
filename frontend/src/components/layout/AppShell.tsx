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
      <div className="min-h-screen bg-[#F8F6F2] flex items-center justify-center">
        <LoadingState message={t("loading")} />
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.primary_role_code));

  const renderSidebarLinks = () => (
    <nav className="flex-1 overflow-y-auto px-3 py-3.5 space-y-0.5">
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
              "group flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-150",
              active
                ? "bg-[#A90000] text-white font-semibold shadow-[0_2px_8px_rgba(169,0,0,0.22)]"
                : "text-[#3E3732] hover:bg-[#F5F0E9] hover:text-[#A90000]"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                active ? "text-[#FFC400]" : "text-[#766D65] group-hover:text-[#A90000]"
              )}
            />
            <span className="truncate">{t(item.labelKey)}</span>
            {item.href === "/notifications" && unreadCount > 0 && (
              <span
                className={cn(
                  "ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                  active ? "bg-[#FFC400] text-[#7A0000]" : "bg-[#A90000] text-white"
                )}
              >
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
    <div className="min-h-screen bg-[#F8F6F2] flex flex-col">
      {/* Ultra-Clean Crimson Header with Subtle 2px Golden Hairline */}
      <header className="sticky top-0 z-40 h-[60px] bg-[#9E0000] text-white border-b-2 border-[#FFC400]/85 shadow-[0_2px_10px_rgba(60,0,0,0.14)] flex items-center justify-between px-4 lg:px-6 print:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-white/15 shrink-0 transition"
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link href={ROLE_DASHBOARD_PATH[user.primary_role_code]} className="flex items-center gap-3 min-w-0">
            <BrandMark size="sm" className="rounded-md border border-[#FFC400]/55 shadow-sm" />
            <div className="leading-tight min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-[15px] font-bold tracking-tight truncate">{t("appName")}</p>
                <span className="hidden sm:inline text-[11px] font-semibold text-[#FFC400]/95">
                  மக்கள் சேவை
                </span>
              </div>
              <p className="text-[10px] text-white/75 font-normal hidden md:block truncate">
                {t("appSubtitle")}
              </p>
            </div>
          </Link>
          {demoMode && (
            <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFC400] text-[#7A0000] tracking-wide">
              {t("demoBadge")}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {demoMode && (
            <select
              value={user.primary_role_code}
              onChange={(e) => demoSwitchRole(e.target.value as RoleCode)}
              className="hidden xl:block bg-white/10 border border-white/20 text-white text-xs rounded-lg px-2.5 py-1 focus:outline-none"
              title="DEV/DEMO Mode Role Switcher (disabled in production)"
            >
              {(["SUPER_ADMIN", "MINISTER", "DISTRICT_COORDINATOR", "PARTY_MEMBER", "DEPARTMENT_OFFICER"] as RoleCode[]).map((r) => (
                <option key={r} value={r} className="text-tvk-text bg-white">
                  [DEMO] {t(`role_${r}`)}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium transition"
          >
            <Globe className="h-3.5 w-3.5 text-[#FFC400]" />
            <span>{lang === "en" ? "தமிழ்" : "EN"}</span>
            <ChevronDown className="hidden sm:block h-3 w-3 opacity-75" />
          </button>

          <Link
            href="/notifications"
            className="relative p-2 rounded-lg hover:bg-white/15 transition"
            title={t("navNotifications")}
          >
            <Bell className="h-[17px] w-[17px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 h-3.5 min-w-[14px] px-1 rounded-full bg-[#FFC400] text-[#7A0000] text-[9px] font-extrabold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </Link>

          <Link href="/profile" className="hidden sm:flex items-center gap-2.5 pl-2.5 ml-0.5 border-l border-white/20">
            <div className="h-8 w-8 rounded-full bg-[#FFC400] text-[#6B0000] font-bold text-[11px] flex items-center justify-center">
              {initials}
            </div>
            <div className="text-left leading-tight">
              <p className="text-xs font-semibold truncate max-w-[130px]">{user.full_name}</p>
              <p className="text-[10px] text-white/75">{t(`role_${user.primary_role_code}`)}</p>
            </div>
          </Link>

          <button
            onClick={logout}
            className="p-2 rounded-lg hover:bg-white/15 text-white/90 hover:text-white transition"
            title={t("navLogout")}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Clean Minimal White Sidebar */}
        <aside className="hidden lg:flex w-60 bg-white border-r border-[#EAE4DC] flex-col shrink-0 sticky top-[60px] h-[calc(100vh-60px)] print:hidden">
          {renderSidebarLinks()}
          <div className="px-4 py-3 border-t border-[#F0EAE2] bg-[#FCFAF7]">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
              <p className="text-[10.5px] font-medium text-[#6B6259] truncate">
                TVK Makkal Sevai · Staff Portal
              </p>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px]" onClick={() => setSidebarOpen(false)} />
            <aside className="relative z-10 w-64 max-w-[82vw] bg-white h-full flex flex-col shadow-2xl">
              <div className="px-4 py-3.5 bg-[#9E0000] text-white border-b-2 border-[#FFC400]/80 flex items-center justify-between">
                <span className="font-bold text-sm">{t("appName")}</span>
                <button onClick={() => setSidebarOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderSidebarLinks()}
            </aside>
          </div>
        )}

        {/* Main 4K-Crisp Workspace Canvas */}
        <main className="flex-1 min-w-0 p-4 sm:p-5 lg:p-6 max-w-[1920px] w-full mx-auto">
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
