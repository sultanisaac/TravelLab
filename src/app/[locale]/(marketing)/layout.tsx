import React from "react";
import { setRequestLocale } from "next-intl/server";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { opsRepo } from "@/server/repositories/ops.repo";
import { getSessionUser } from "@/server/auth/session-read";
import { Navbar } from "@/components/marketing/navbar";
import { Footer } from "@/components/marketing/footer";
import { WhatsAppFloat } from "@/components/marketing/whatsapp-float";
import { CompareTray } from "@/components/compare/compare-tray";
import { getLocalizedText } from "@/lib/utils";

export default async function MarketingLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  await ensureSeeded();

  const [settings, user] = await Promise.all([opsRepo.getSettings(), getSessionUser()]);
  const announcementText = settings.announcementBarActive
    ? getLocalizedText(settings.announcementBar, locale)
    : null;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <Navbar
        announcementText={announcementText}
        user={user ? { id: user.id, name: user.name, role: user.role } : null}
      />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} locale={locale} />
      <CompareTray />
      <WhatsAppFloat whatsappNumber={settings.whatsappNumber} />
    </div>
  );
}
