import React from "react";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSessionUser } from "@/server/auth/session-read";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { PriceDisplay } from "@/components/shared/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export default async function PortalBookingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  const bookings = await bookingsRepo.listBookingsByUser(user.id);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "My Bookings" : "Pesanan Saya"}
      </h1>
      <div className="space-y-4">
        {bookings.map((b) => (
          <div
            key={b.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DDE3EF] bg-white p-5 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-[#1D2D4A]">{b.code}</span>
                <Badge
                  variant={
                    b.status === "paid_in_full"
                      ? "success"
                      : b.status === "overdue"
                        ? "danger"
                        : "gold"
                  }
                >
                  {b.status}
                </Badge>
              </div>
              <h2 className="font-serif text-lg font-bold text-[#1D2D4A]">
                {getLocalizedText(b.packageTitle, locale)}
              </h2>
              <div className="text-xs text-[#64748B]">
                {formatWibDate(b.departureDate, locale)} · {b.totalSeats} pax
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right text-xs">
                <div className="text-[#64748B]">
                  {locale === "en" ? "Paid / Total" : "Terbayar / Total"}
                </div>
                <PriceDisplay
                  amount={b.paidBase}
                  baseCurrency={b.baseCurrency}
                  className="text-sm text-[#1E8449]"
                />{" "}
                /{" "}
                <PriceDisplay
                  amount={b.totalBase}
                  baseCurrency={b.baseCurrency}
                  className="text-sm text-[#1D2D4A]"
                />
              </div>
              <Button asChild variant="outline" size="sm">
                <Link
                  href={{ pathname: "/portal/bookings/[bookingId]", params: { bookingId: b.id } }}
                >
                  {locale === "en" ? "Details" : "Detail"}
                </Link>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
