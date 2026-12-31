import React from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { CheckoutView } from "@/components/booking/checkout-view";

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; bookingId: string }>;
  searchParams: Promise<{ paid?: string; invoiceId?: string }>;
}) {
  const { locale, bookingId } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  await ensureSeeded();

  const user = await getSessionUser();
  if (!user) {
    redirect({ href: "/login", locale });
  }

  const booking = await bookingsRepo.findBookingById(bookingId);
  if (!booking) notFound();

  if (
    !can(user!, "read", "booking", { ownerId: booking.userId, departureId: booking.departureId })
  ) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-serif text-2xl font-bold text-[#C0392B]">403 Forbidden</h1>
      </div>
    );
  }

  const [invoices, settings] = await Promise.all([
    paymentsRepo.listInvoicesByBooking(booking.id),
    opsRepo.getSettings(),
  ]);

  return (
    <CheckoutView
      booking={booking}
      invoices={invoices}
      settings={settings}
      paidFlag={query.paid === "1"}
      focusedInvoiceId={query.invoiceId}
    />
  );
}
