import React from "react";
import { setRequestLocale } from "next-intl/server";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { convertMoney, formatIdr, formatUsd } from "@/lib/money";

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [bookings, invoices, fx, funnel] = await Promise.all([
    bookingsRepo.listAllBookings(),
    paymentsRepo.listAllInvoices(),
    paymentsRepo.getCurrentFx(),
    opsRepo.getFunnel(),
  ]);

  const paidRevenueIdr = invoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + i.amountIdr, 0);
  const revenueUsd = convertMoney(paidRevenueIdr, "IDR", "USD", fx.rate);

  const receivablesIdr = bookings
    .filter((b) => b.status !== "cancelled" && b.status !== "refunded")
    .reduce((sum, b) => {
      const remBase = Math.max(0, b.totalBase - b.paidBase);
      return sum + convertMoney(remBase, b.baseCurrency, "IDR", fx.rate);
    }, 0);

  const seatsSoldTotal = bookings
    .filter((b) => b.status !== "cancelled" && b.status !== "pending_dp")
    .reduce((sum, b) => sum + b.totalSeats, 0);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Executive Business KPIs" : "Dasbor KPI Bisnis Admin"}
      </h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
          <div className="text-xs text-[#64748B]">Confirmed Revenue</div>
          <div className="mt-1 font-serif text-2xl font-bold text-[#1D2D4A] tabular-nums">
            {formatIdr(paidRevenueIdr)}
          </div>
          <div className="text-xs text-[#C8952A]">≈ {formatUsd(revenueUsd)}</div>
        </div>
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
          <div className="text-xs text-[#64748B]">Outstanding Receivables</div>
          <div className="mt-1 font-serif text-2xl font-bold text-[#C8952A] tabular-nums">
            {formatIdr(receivablesIdr)}
          </div>
        </div>
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
          <div className="text-xs text-[#64748B]">Confirmed Seats Sold</div>
          <div className="mt-1 font-serif text-2xl font-bold text-[#1E8449] tabular-nums">
            {seatsSoldTotal}
          </div>
        </div>
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
          <div className="text-xs text-[#64748B]">Active USD/IDR Rate</div>
          <div className="mt-1 font-serif text-2xl font-bold text-[#1D2D4A] tabular-nums">
            {formatIdr(fx.rate)}
          </div>
        </div>
      </div>

      {/* Conversion Funnel */}
      <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6">
        <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
          {locale === "en" ? "Customer Conversion Funnel" : "Funnel Konversi Jamaah"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-5">
          {(["view", "compare", "hold", "dp", "paid_in_full"] as const).map((stage) => (
            <div
              key={stage}
              className="rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-4 text-center"
            >
              <div className="text-xs tracking-wider text-[#64748B] uppercase">{stage}</div>
              <div className="mt-1 font-serif text-2xl font-bold text-[#1D2D4A] tabular-nums">
                {funnel[stage] ?? 0}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
