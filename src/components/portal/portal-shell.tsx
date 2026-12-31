"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  LogOut,
  Home,
  BookOpen,
  CreditCard,
  Users,
  FileText,
  Stamp,
  Plane,
  Briefcase,
  PiggyBank,
  User,
  Calendar,
  ClipboardList,
  ShieldCheck,
  Settings,
  BarChart3,
  DollarSign,
  Tag,
  Database,
  History,
  FileSpreadsheet,
  Inbox,
  Type,
  Globe,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { CurrencyToggle } from "@/components/shared/currency-toggle";
import { PrototypeBanner } from "@/components/shared/prototype-banner";
import { cn } from "@/lib/utils";
import type { AppPathname } from "@/i18n/routing";
import type { Role } from "@/types/schemas";

const ICON_MAP = {
  home: Home,
  bookings: BookOpen,
  payments: CreditCard,
  travelers: Users,
  documents: FileText,
  visa: Stamp,
  trip: Plane,
  manasik: Calendar,
  kit: Briefcase,
  savings: PiggyBank,
  profile: User,
  departures: Calendar,
  manifest: FileSpreadsheet,
  leads: Inbox,
  tourLeader: ShieldCheck,
  packages: ClipboardList,
  fx: DollarSign,
  promos: Tag,
  staff: Users,
  cms: BookOpen,
  settings: Settings,
  audit: History,
  backup: Database,
  kpi: BarChart3,
} as const;

export type PortalIconKey = keyof typeof ICON_MAP;

export interface PortalNavItem {
  href: AppPathname;
  label: string;
  icon: PortalIconKey;
}

const SIDEBAR_STORAGE_KEY = "tl_portal_sidebar_collapsed";

export function PortalShell({
  portalTitle,
  navItems,
  user,
  children,
}: {
  portalTitle: string;
  navItems: PortalNavItem[];
  user: { id: string; name: string; email: string; role: Role; elderlyMode?: boolean };
  children: React.ReactNode;
}) {
  const locale = useLocale();
  const tNav = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();

  const [collapsed, setCollapsed] = useState(false);
  const [elderlyMode, setElderlyMode] = useState(Boolean(user.elderlyMode));

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "1") setCollapsed(true);
    } catch {
      // ignore
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleElderlyMode = () => {
    const next = !elderlyMode;
    setElderlyMode(next);
    fetch("/api/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ elderlyMode: next }),
    }).catch(() => {});
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div
      className={cn(
        "flex min-h-screen flex-col bg-[#F7F8FC] md:flex-row",
        elderlyMode && "elderly-mode",
      )}
    >
      {/* Desktop Collapsible Left Sidebar (244px <-> 68px) */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-white/10 bg-[#1D2D4A] text-white transition-all duration-200 md:flex",
          collapsed ? "w-[68px]" : "w-[244px]",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-3">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C8952A] text-white">
              <Compass className="h-5 w-5" />
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate font-serif text-base leading-tight font-bold">
                  TravelLab
                </div>
                <div className="truncate text-[10px] font-semibold tracking-wider text-[#E8B44A] uppercase">
                  {portalTitle}
                </div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-white/10 hover:bg-white/20"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-3">
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const isActive =
              pathname === item.href ||
              (item.href !== "/portal" &&
                item.href !== "/agency" &&
                item.href !== "/admin" &&
                pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href as "/portal"}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-[#C8952A] text-white shadow-xs"
                    : "text-slate-200 hover:bg-white/10 hover:text-white",
                  collapsed && "justify-center px-0",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}

          {/* Cross-portal links for staff/admin */}
          {!collapsed && user.role === "admin" && (
            <div className="mt-4 space-y-1 border-t border-white/10 pt-4 text-xs">
              <div className="px-3 text-[10px] tracking-wider text-slate-400 uppercase">
                {locale === "en" ? "Switch Portal" : "Pindah Portal"}
              </div>
              <Link
                href="/admin"
                className="block rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10"
              >
                {tNav("adminPortal")}
              </Link>
              <Link
                href="/agency"
                className="block rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10"
              >
                {tNav("agencyPortal")}
              </Link>
              <Link
                href="/portal"
                className="block rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10"
              >
                {tNav("jamaahPortal")}
              </Link>
            </div>
          )}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-3">
          {!collapsed && (
            <div className="px-1">
              <div className="truncate text-xs font-semibold">{user.name}</div>
              <div className="truncate text-[11px] text-slate-400">{user.role}</div>
            </div>
          )}
          <Link
            href="/"
            title={locale === "en" ? "Public Website" : "Website Publik"}
            className={cn(
              "flex w-full items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/15 hover:text-white",
              collapsed && "justify-center px-0",
            )}
          >
            <Globe className="h-4 w-4 shrink-0 text-[#E8B44A]" />
            {!collapsed && <span>{locale === "en" ? "Public Website" : "Website Publik"}</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title={tNav("logout")}
            data-testid="portal-logout"
            className={cn(
              "flex w-full cursor-pointer items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#C0392B]",
              collapsed && "justify-center px-0",
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{tNav("logout")}</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        <PrototypeBanner placement="top" />
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#DDE3EF] bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C8952A] text-white md:hidden"
            >
              <Compass className="h-5 w-5" />
            </Link>
            <span className="truncate font-serif text-lg font-bold text-[#1D2D4A]">
              {portalTitle}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {user.role === "admin" && (
              <div className="hidden items-center gap-1 rounded-full border border-[#DDE3EF] bg-[#F7F8FC] p-0.5 text-[11px] font-semibold lg:flex">
                <Link
                  href="/admin"
                  className={cn(
                    "rounded-full px-2.5 py-1 transition-colors",
                    pathname.startsWith("/admin")
                      ? "bg-[#1D2D4A] text-white"
                      : "text-[#64748B] hover:text-[#1D2D4A]",
                  )}
                >
                  Admin
                </Link>
                <Link
                  href="/agency"
                  className={cn(
                    "rounded-full px-2.5 py-1 transition-colors",
                    pathname.startsWith("/agency")
                      ? "bg-[#1D2D4A] text-white"
                      : "text-[#64748B] hover:text-[#1D2D4A]",
                  )}
                >
                  Agency
                </Link>
                <Link
                  href="/portal"
                  className={cn(
                    "rounded-full px-2.5 py-1 transition-colors",
                    pathname.startsWith("/portal")
                      ? "bg-[#1D2D4A] text-white"
                      : "text-[#64748B] hover:text-[#1D2D4A]",
                  )}
                >
                  Jamaah
                </Link>
              </div>
            )}
            {user.role === "jamaah" && (
              <button
                type="button"
                onClick={toggleElderlyMode}
                title={locale === "en" ? "Large Text Mode" : "Mode Teks Besar"}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold",
                  elderlyMode
                    ? "border-[#C8952A] bg-[#FDF8EF] text-[#1D2D4A]"
                    : "border-[#DDE3EF] bg-white text-[#64748B]",
                )}
              >
                <Type className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">A+</span>
              </button>
            )}
            <CurrencyToggle />
            <LanguageToggle />
            <button
              type="button"
              onClick={handleLogout}
              aria-label={tNav("logout")}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#DDE3EF] text-[#1D2D4A] md:hidden"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 p-4 sm:p-6 lg:p-8">
          <div>{children}</div>
          <PrototypeBanner placement="footer" />
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (Horizontal scroll, zero overflow at 375px) */}
      <nav
        aria-label="Portal mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DDE3EF] bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="flex items-center gap-1 overflow-x-auto px-2 py-1.5">
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href as "/portal"}
                className={cn(
                  "flex min-w-[68px] shrink-0 flex-col items-center justify-center rounded-xl px-2 py-1.5 text-[10px] font-semibold",
                  isActive ? "bg-[#FDF8EF] text-[#C8952A]" : "text-[#64748B]",
                )}
              >
                <Icon className="mb-0.5 h-4 w-4" />
                <span className="max-w-[64px] truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
