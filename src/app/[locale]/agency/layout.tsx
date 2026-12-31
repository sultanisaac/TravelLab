import React from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { PortalShell, type PortalNavItem } from "@/components/portal/portal-shell";

export default async function AgencyPortalLayout({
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
  if (!can(user, "read", "agency")) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FC] p-6">
        <div
          data-testid="forbidden-403"
          className="max-w-md space-y-3 rounded-2xl border border-[#C0392B]/40 bg-white p-8 text-center"
        >
          <h1 className="font-serif text-3xl font-bold text-[#C0392B]">403 Forbidden</h1>
          <p className="text-sm text-[#64748B]">
            {locale === "en"
              ? "You do not have permission to access the Agency Operations Portal."
              : "Anda tidak memiliki izin untuk mengakses Portal Operasional Agensi."}
          </p>
        </div>
      </div>
    );
  }

  const t = await getTranslations("agency");
  const u = user!;

  const allItems: Array<PortalNavItem & { allowed: boolean }> = [
    { href: "/agency", label: t("dashboard"), icon: "home", allowed: true },
    {
      href: "/agency/departures",
      label: t("departures"),
      icon: "departures",
      allowed: can(u, "update", "departure"),
    },
    {
      href: "/agency/bookings",
      label: t("bookings"),
      icon: "bookings",
      allowed: can(u, "update", "booking"),
    },
    {
      href: "/agency/travelers",
      label: t("travelers"),
      icon: "travelers",
      allowed: can(u, "read", "jamaah") && u.role !== "tour_leader",
    },
    {
      href: "/agency/documents",
      label: t("documents"),
      icon: "documents",
      allowed: can(u, "approve", "document"),
    },
    { href: "/agency/visa", label: t("visa"), icon: "visa", allowed: can(u, "update", "visa") },
    {
      href: "/agency/payments",
      label: t("payments"),
      icon: "payments",
      allowed: can(u, "approve", "payment"),
    },
    {
      href: "/agency/manifest",
      label: t("manifest"),
      icon: "manifest",
      allowed: can(u, "export", "manifest"),
    },
    {
      href: "/agency/manasik",
      label: t("manasik"),
      icon: "manasik",
      allowed: can(u, "update", "manasik"),
    },
    { href: "/agency/kit", label: t("kit"), icon: "kit", allowed: can(u, "update", "kit") },
    {
      href: "/agency/tour-leader",
      label: t("tourLeader"),
      icon: "tourLeader",
      allowed: can(u, "read", "tour_leader"),
    },
    { href: "/agency/leads", label: t("leads"), icon: "leads", allowed: can(u, "update", "lead") },
  ];

  const navItems: PortalNavItem[] = allItems
    .filter((i) => i.allowed)
    .map(({ href, label, icon }) => ({ href, label, icon }));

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
