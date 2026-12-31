import React from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { PortalShell, type PortalNavItem } from "@/components/portal/portal-shell";

export default async function AdminPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getSessionUser();
  if (!user) {
    redirect({ href: "/login", locale });
  }
  if (!can(user, "manage", "admin")) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FC] p-6">
        <div
          data-testid="forbidden-403"
          className="max-w-md space-y-3 rounded-2xl border border-[#C0392B]/40 bg-white p-8 text-center"
        >
          <h1 className="font-serif text-3xl font-bold text-[#C0392B]">403 Forbidden</h1>
          <p className="text-sm text-[#64748B]">
            {locale === "en"
              ? "Admin Portal is restricted to Agency Owners / Super Admins."
              : "Portal Admin hanya dapat diakses oleh Pemilik / Super Admin."}
          </p>
        </div>
      </div>
    );
  }

  const t = await getTranslations("admin");
  const u = user!;

  const navItems: PortalNavItem[] = [
    { href: "/admin", label: t("dashboard"), icon: "kpi" },
    { href: "/admin/packages", label: t("packages"), icon: "packages" },
    { href: "/admin/departures", label: t("departures"), icon: "departures" },
    { href: "/admin/exchange-rate", label: t("exchangeRate"), icon: "fx" },
    { href: "/admin/promos", label: t("promos"), icon: "promos" },
    { href: "/admin/staff", label: t("staff"), icon: "staff" },
    { href: "/admin/cms", label: t("cms"), icon: "cms" },
    { href: "/admin/settings", label: t("settings"), icon: "settings" },
    { href: "/admin/audit", label: t("audit"), icon: "audit" },
    { href: "/admin/backup", label: t("backup"), icon: "backup" },
  ];

  return (
    <PortalShell
      portalTitle={t("title")}
      navItems={navItems}
      user={{ id: u.id, name: u.name, email: u.email, role: u.role }}
    >
      {children}
    </PortalShell>
  );
}
