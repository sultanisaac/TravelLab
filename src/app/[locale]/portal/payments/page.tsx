import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { PortalPaymentsClient } from "@/components/portal/payments-client";

export default async function PortalPaymentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  const bookings = await bookingsRepo.listBookingsByUser(user.id);
  const items = await Promise.all(
    bookings.map(async (booking) => ({
      booking,
      invoices: await paymentsRepo.listInvoicesByBooking(booking.id),
    })),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
          {locale === "en" ? "Payments & Installments" : "Pembayaran & Cicilan"}
        </h1>
      </div>
      <PortalPaymentsClient items={items} />
    </div>
  );
}
