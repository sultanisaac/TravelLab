import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { SavingsClient } from "@/components/portal/savings-client";

export default async function PortalSavingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  const entries = await paymentsRepo.listSavingsByUser(user.id);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Umrah Savings Ledger" : "Buku Tabungan Umroh"}
      </h1>
      <SavingsClient entries={entries} />
    </div>
  );
}
