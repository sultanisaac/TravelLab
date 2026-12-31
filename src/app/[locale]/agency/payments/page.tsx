import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { AgencyPaymentsClient } from "@/components/agency/payments-ledger-client";

export default async function AgencyPaymentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  if (!can(user, "approve", "payment")) {
    return (
      <div data-testid="forbidden-403" className="p-8 font-bold text-[#C0392B]">
        403 Forbidden
      </div>
    );
  }

  const invoices = await paymentsRepo.listAllInvoices();
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Payments & Installments Ledger" : "Buku Besar Pembayaran & Cicilan"}
      </h1>
      <AgencyPaymentsClient invoices={invoices} />
    </div>
  );
}
