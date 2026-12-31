import React from "react";
import { setRequestLocale } from "next-intl/server";
import { opsRepo } from "@/server/repositories/ops.repo";
import { SettingsForm } from "@/components/admin/admin-clients";

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await opsRepo.getSettings();

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Business & Platform Settings" : "Pengaturan Bisnis & Platform"}
      </h1>
      <SettingsForm settings={settings} />
    </div>
  );
}
