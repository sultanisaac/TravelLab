import React from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getSessionUser } from "@/server/auth/session-read";
import { PortalShell, type PortalNavItem } from "@/components/portal/portal-shell";

export default async function JamaahPortalLayout({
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
  const t = await getTranslations("portal");

  const navItems: PortalNavItem[] = [
    { href: "/portal", label: t("dashboard"), icon: "home" },
    { href: "/portal/bookings", label: t("bookings"), icon: "bookings" },
    { href: "/portal/payments", label: t("payments"), icon: "payments" },
    { href: "/portal/travelers", label: t("travelers"), icon: "travelers" },
    { href: "/portal/documents", label: t("documents"), icon: "documents" },
    { href: "/portal/visa", label: t("visa"), icon: "visa" },
    { href: "/portal/trip", label: t("trip"), icon: "trip" },
    { href: "/portal/manasik", label: t("manasik"), icon: "manasik" },
    { href: "/portal/kit", label: t("kit"), icon: "kit" },
    { href: "/portal/savings", label: t("savings"), icon: "savings" },
    { href: "/portal/profile", label: t("profile"), icon: "profile" },
  ];

  return (
    <PortalShell
      portalTitle={t("title")}
      navItems={navItems}
      user={{
        id: user!.id,
        name: user!.name,
        email: user!.email,
        role: user!.role,
        elderlyMode: user!.elderlyMode,
      }}
    >
      {children}
    </PortalShell>
  );
}
