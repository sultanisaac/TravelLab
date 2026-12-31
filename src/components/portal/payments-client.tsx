"use client";

import React, { useState } from "react";
import { Check, CreditCard, Download, Sparkles } from "lucide-react";
import { useLocale } from "next-intl";
import { PriceDisplay } from "@/components/shared/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { formatIdr } from "@/lib/money";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";
import type { Booking, Invoice } from "@/types/schemas";

export function PortalPaymentsClient({
  items,
}: {
  items: Array<{ booking: Booking; invoices: Invoice[] }>;
}) {
  const locale = useLocale();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [partialAmount, setPartialAmount] = useState<Record<string, string>>({});

  const payInvoice = async (invoiceId: string) => {
    setLoadingId(invoiceId);
    try {
      const res = await fetch("/api/payments/create-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, locale }),
      });
      const data = (await res.json()) as { paymentUrl?: string };
      if (data.paymentUrl) {
        window.location.assign(data.paymentUrl);
      }
    } finally {
      setLoadingId(null);
    }
  };

  const payPartial = async (booking: Booking) => {
    const raw = Number(partialAmount[booking.id] || 0);
    if (!raw || raw <= 0) return;
    const baseAmount = booking.baseCurrency === "USD" ? Math.round(raw * 100) : Math.round(raw);
    setLoadingId(booking.id);
    try {
      const res = await fetch("/api/payments/create-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: booking.id, customAmountBase: baseAmount, locale }),
      });
      const data = (await res.json()) as { paymentUrl?: string };
      if (data.paymentUrl) {
        window.location.assign(data.paymentUrl);
      }
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {items.map(({ booking, invoices }) => {
        const remaining = Math.max(0, booking.totalBase - booking.paidBase);
        const pct =
          booking.totalBase > 0
            ? Math.min(100, Math.round((booking.paidBase / booking.totalBase) * 100))
            : 0;

        return (
          <section
            key={booking.id}
            className="space-y-5 rounded-2xl border border-[#DDE3EF] bg-white p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DDE3EF] pb-4">
              <div>
                <div className="font-mono text-xs font-bold text-[#C8952A]">{booking.code}</div>
                <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
                  {getLocalizedText(booking.packageTitle, locale)}
                </h2>
              </div>
              <div className="text-right">
                <div className="text-xs text-[#64748B]">
                  {locale === "en" ? "Remaining Balance" : "Sisa Tagihan"}
                </div>
                <PriceDisplay
                  amount={remaining}
                  baseCurrency={booking.baseCurrency}
                  className="text-xl text-[#1D2D4A]"
                />
              </div>
            </div>

            {/* Progress bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-[#1D2D4A]">
                <span>
                  {locale === "en" ? `Paid Progress: ${pct}%` : `Progres Pembayaran: ${pct}%`}
                </span>
                <span>
                  <PriceDisplay
                    amount={booking.paidBase}
                    baseCurrency={booking.baseCurrency}
                    className="text-xs text-[#1E8449]"
                  />{" "}
                  /{" "}
                  <PriceDisplay
                    amount={booking.totalBase}
                    baseCurrency={booking.baseCurrency}
                    className="text-xs"
                  />
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F0F2F7]">
                <div
                  className="h-full rounded-full bg-[#C8952A] transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            {/* Installment Timeline */}
            <div className="space-y-3">
              {invoices.map((inv) => {
                const isPaid = inv.status === "paid";
                return (
                  <div
                    key={inv.id}
                    data-testid={`portal-invoice-${inv.id}`}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-4"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          isPaid
                            ? "bg-[#C8952A] text-white"
                            : "border border-[#DDE3EF] bg-white text-[#64748B]"
                        }`}
                      >
                        {isPaid ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <CreditCard className="h-4 w-4" />
                        )}
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-[#1D2D4A]">
                          {inv.kind === "dp"
                            ? "Uang Muka (DP)"
                            : inv.kind === "full"
                              ? locale === "en"
                                ? "Full Settlement"
                                : "Pelunasan"
                              : `${locale === "en" ? "Installment" : "Cicilan"} #${inv.installmentNumber ?? ""}`}
                        </div>
                        <div className="text-xs text-[#64748B]">
                          {inv.invoiceNumber} · {locale === "en" ? "Due" : "Jatuh tempo"}{" "}
                          {formatWibDate(inv.dueAt, locale)}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-right">
                        <div className="font-serif font-bold text-[#1D2D4A] tabular-nums">
                          {formatIdr(inv.amountIdr)}
                        </div>
                        <Badge
                          variant={
                            isPaid ? "success" : inv.status === "overdue" ? "danger" : "warning"
                          }
                          className="text-[10px]"
                        >
                          {inv.status}
                        </Badge>
                      </div>

                      {isPaid ? (
                        <Button asChild variant="outline" size="sm">
                          <a
                            href={`/api/pdf/receipt/${inv.id}?locale=${locale}`}
                            data-testid={`receipt-pdf-${inv.id}`}
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{locale === "en" ? "Receipt PDF" : "Kuitansi PDF"}</span>
                          </a>
                        </Button>
                      ) : (
                        inv.status !== "cancelled" && (
                          <Button
                            type="button"
                            variant="gold"
                            size="sm"
                            disabled={loadingId === inv.id}
                            data-testid={`pay-installment-${inv.id}`}
                            onClick={() => payInvoice(inv.id)}
                          >
                            <span>
                              {loadingId === inv.id
                                ? "..."
                                : locale === "en"
                                  ? "Pay Now"
                                  : "Bayar Sekarang"}
                            </span>
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pay Partial / Early Settlement */}
            {remaining > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8B44A]/40 bg-[#FDF8EF] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1D2D4A]">
                  <Sparkles className="h-4 w-4 text-[#C8952A]" />
                  <span>
                    {locale === "en"
                      ? `Pay Partial / Early (${booking.baseCurrency})`
                      : `Bayar Sebagian / Lebih Awal (${booking.baseCurrency})`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    placeholder={booking.baseCurrency === "USD" ? "500" : "5000000"}
                    value={partialAmount[booking.id] || ""}
                    onChange={(e) =>
                      setPartialAmount((prev) => ({ ...prev, [booking.id]: e.target.value }))
                    }
                    className="w-40 bg-white"
                  />
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    disabled={loadingId === booking.id}
                    onClick={() => payPartial(booking)}
                  >
                    {locale === "en" ? "Pay Partial" : "Bayar Sebagian"}
                  </Button>
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
