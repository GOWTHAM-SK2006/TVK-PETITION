"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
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
  CheckCircle2,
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
      <div className="min-h-screen bg-tvk-bg flex items-center justify-center">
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
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150",
              active
                ? "bg-tvk-red text-white shadow-sm"
                : "text-tvk-text hover:bg-tvk-bg hover:text-tvk-red"
            )}
          >
            <Icon className={cn("h-4 w-4 shrink-0", active ? "text-tvk-gold" : "text-tvk-muted")} />
            <span className="truncate">{t(item.labelKey)}</span>
            {item.href === "/notifications" && unreadCount > 0 && (
              <span className={cn("ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full", active ? "bg-tvk-gold text-tvk-red" : "bg-tvk-red text-white")}>
                {unreadCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-tvk-bg flex flex-col">
      {/* Official TVK Red Top Navigation Header */}
      <header className="sticky top-0 z-40 h-16 bg-gradient-to-r from-[#8A0000] via-[#A90000] to-[#8A0000] text-white border-b-4 border-tvk-gold shadow-[0_6px_22px_rgba(90,0,0,0.22)] flex items-center justify-between px-4 lg:px-7 print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-white/15"
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link href={ROLE_DASHBOARD_PATH[user.primary_role_code]} className="flex items-center gap-3">
            <BrandMark size="sm" />
            <div className="leading-tight">
              <p className="text-sm sm:text-base font-bold tracking-tight">{t("appName")}</p>
              <p className="text-[10px] text-tvk-gold font-medium hidden sm:block">{t("appSubtitle")}</p>
            </div>
          </Link>
          {demoMode && (
            <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-tvk-gold text-tvk-red tracking-wide">
              {t("demoBadge")}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Development-only DEMO Role Switcher — strictly disabled in production */}
          {demoMode && (
            <select
              value={user.primary_role_code}
              onChange={(e) => demoSwitchRole(e.target.value as RoleCode)}
              className="hidden xl:block bg-white/15 border border-white/25 text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none"
              title="DEV/DEMO Mode Role Switcher (disabled in production)"
            >
              {(["SUPER_ADMIN", "MINISTER", "DISTRICT_COORDINATOR", "PARTY_MEMBER", "DEPARTMENT_OFFICER"] as RoleCode[]).map((r) => (
                <option key={r} value={r} className="text-tvk-text bg-white">
                  [DEMO] {t(`role_${r}`)}
                </option>
              ))}
            </select>
          )}

          {/* Tamil / English Language Toggle */}
          <button
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold transition"
          >
            <Globe className="h-3.5 w-3.5 text-tvk-gold" />
            {lang === "en" ? "தமிழ்" : "EN"}
          </button>

          {/* Notifications Bell */}
          <Link
            href="/notifications"
            className="relative p-2 rounded-lg hover:bg-white/15 transition"
            title={t("navNotifications")}
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-tvk-gold text-tvk-red text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </Link>

          {/* User Chip */}
          <Link href="/profile" className="hidden sm:flex items-center gap-2 pl-2 border-l border-white/25">
            <div className="h-8 w-8 rounded-full bg-tvk-gold text-tvk-red font-bold text-xs flex items-center justify-center">
              {user.full_name.slice(0, 2).toUpperCase()}
            </div>
            <div className="text-left leading-tight">
              <p className="text-xs font-semibold truncate max-w-[130px]">{user.full_name}</p>
              <p className="text-[10px] text-white/80">{t(`role_${user.primary_role_code}`)}</p>
            </div>
          </Link>

          <button
            onClick={logout}
            className="p-2 rounded-lg hover:bg-white/15 text-white transition"
            title={t("navLogout")}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop White Sidebar */}
        <aside className="hidden lg:flex w-64 bg-white border-r border-tvk-border flex-col shrink-0 sticky top-16 h-[calc(100vh-4rem)] print:hidden">
          {renderSidebarLinks()}
          <div className="p-3 border-t border-tvk-border bg-tvk-bg/60">
            <p className="text-[10px] text-tvk-muted leading-snug">{t("staffOnlyNotice")}</p>
          </div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
            <aside className="relative z-10 w-64 max-w-[80vw] bg-white h-full flex flex-col shadow-2xl">
              <div className="px-4 py-3.5 bg-tvk-red text-white flex items-center justify-between">
                <span className="font-bold text-sm">{t("appName")}</span>
                <button onClick={() => setSidebarOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderSidebarLinks()}
            </aside>
          </div>
        )}

        {/* Main White / Warm-White Content Surface (optimized for laptop → 4K monitors) */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1920px] w-full mx-auto">
          {/* Official Print Letterhead (shown only when printing petitions/reports) */}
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
