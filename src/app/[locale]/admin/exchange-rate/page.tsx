import React from "react";
import { setRequestLocale } from "next-intl/server";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { FxRateForm } from "@/components/admin/admin-clients";
import { formatIdr } from "@/lib/money";
import { formatWibDate } from "@/lib/dates";

export default async function AdminExchangeRatePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [current, history] = await Promise.all([
    paymentsRepo.getCurrentFx(),
    paymentsRepo.listFxHistory(),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "USD / IDR Exchange Rate" : "Kurs USD terhadap IDR"}
      </h1>
      <FxRateForm currentRate={current.rate} />
      <div className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-6">
        <h2 className="font-serif text-lg font-bold text-[#1D2D4A]">Rate History</h2>
        {history.map((item, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between rounded-xl bg-[#F7F8FC] p-3 text-sm"
          >
            <div>
              <span className="font-bold text-[#1D2D4A]">1 USD = {formatIdr(item.rate)}</span>
              {item.note && <span className="ml-2 text-xs text-[#64748B]">({item.note})</span>}
            </div>
            <div className="text-xs text-[#64748B]">
              {item.setBy} · {formatWibDate(item.effectiveAt, locale, true)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
