import React from "react";
import { notFound } from "next/navigation";
import { CalendarPlus, Download } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { PriceDisplay } from "@/components/shared/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatWibDate } from "@/lib/dates";
import { formatIdr } from "@/lib/money";
import { getLocalizedText } from "@/lib/utils";

export default async function PortalBookingDetailPage({
  params,
}: {
  params: Promise<{ locale: string; bookingId: string }>;
}) {
  const { locale, bookingId } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  const booking = await bookingsRepo.findBookingById(bookingId);
  if (!booking) notFound();

  if (
    !can(user, "read", "booking", { ownerId: booking.userId, departureId: booking.departureId })
  ) {
    return (
      <div className="rounded-2xl border border-[#C0392B]/40 bg-white p-8 text-center">
        <h1 className="font-serif text-2xl font-bold text-[#C0392B]">403 Forbidden</h1>
      </div>
    );
  }

  const [invoices, jamaahList] = await Promise.all([
    paymentsRepo.listInvoicesByBooking(booking.id),
    Promise.all(booking.jamaahIds.map((id) => bookingsRepo.findJamaahById(id))),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-sm font-bold text-[#C8952A]">{booking.code}</span>
          <h1 className="font-serif text-2xl font-bold text-[#1D2D4A]">
            {getLocalizedText(booking.packageTitle, locale)}
          </h1>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={`/api/ics/${booking.id}`}>
              <CalendarPlus className="h-4 w-4" /> .ics
            </a>
          </Button>
          <Button asChild variant="gold" size="sm">
            <Link href={{ pathname: "/checkout/[bookingId]", params: { bookingId: booking.id } }}>
              {locale === "en" ? "Pay Now" : "Bayar"}
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-6 text-sm">
          <h2 className="font-serif text-lg font-bold text-[#1D2D4A]">
            {locale === "en" ? "Price Breakdown" : "Rincian Biaya"}
          </h2>
          <div className="flex justify-between">
            <span>Subtotal</span>
            <PriceDisplay amount={booking.subtotalBase} baseCurrency={booking.baseCurrency} />
          </div>
          <div className="flex justify-between text-[#1E8449]">
            <span>{locale === "en" ? "Discount" : "Diskon"}</span>
            <span>
              -
              <PriceDisplay
                amount={booking.discountBase + booking.groupDiscountBase}
                baseCurrency={booking.baseCurrency}
              />
            </span>
          </div>
          <div className="flex justify-between border-t pt-2 font-bold">
            <span>Total</span>
            <PriceDisplay amount={booking.totalBase} baseCurrency={booking.baseCurrency} />
          </div>
          <div className="flex justify-between text-[#1E8449]">
            <span>{locale === "en" ? "Paid" : "Terbayar"}</span>
            <PriceDisplay amount={booking.paidBase} baseCurrency={booking.baseCurrency} />
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-6">
          <h2 className="font-serif text-lg font-bold text-[#1D2D4A]">
            {locale === "en" ? "Pilgrims" : "Daftar Jamaah"}
          </h2>
          {jamaahList.filter(Boolean).map((j) => (
            <div key={j!.id} className="rounded-xl bg-[#F7F8FC] p-3 text-sm">
              <div className="font-semibold text-[#1D2D4A]">{j!.fullNamePassport}</div>
              <div className="text-xs text-[#64748B]">
                {j!.gender} · {j!.relationToBooker}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-6">
        <h2 className="font-serif text-lg font-bold text-[#1D2D4A]">
          {locale === "en" ? "Invoices & Receipts" : "Tagihan & Kuitansi"}
        </h2>
        <div className="space-y-2">
          {invoices.map((inv) => (
            <div
              key={inv.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F7F8FC] p-3.5 text-sm"
            >
              <div>
                <div className="font-semibold text-[#1D2D4A]">
                  {inv.invoiceNumber} ({inv.kind.toUpperCase()}
                  {inv.installmentNumber ? ` #${inv.installmentNumber}` : ""})
                </div>
                <div className="text-xs text-[#64748B]">{formatWibDate(inv.dueAt, locale)}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold tabular-nums">{formatIdr(inv.amountIdr)}</span>
                <Badge variant={inv.status === "paid" ? "success" : "warning"}>{inv.status}</Badge>
                {inv.status === "paid" && (
                  <Button asChild variant="outline" size="sm">
                    <a href={`/api/pdf/receipt/${inv.id}?locale=${locale}`}>
                      <Download className="h-3.5 w-3.5" /> PDF
                    </a>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
