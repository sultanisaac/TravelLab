import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { listUpcomingDepartures } from "@/server/services/catalog.service";
import { BookingOpsControls } from "@/components/agency/ops-action-clients";
import { PriceDisplay } from "@/components/shared/price-display";
import { Badge } from "@/components/ui/badge";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export default async function AgencyBookingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  if (!can(user, "update", "booking")) {
    return (
      <div data-testid="forbidden-403" className="p-8 font-bold text-[#C0392B]">
        403 Forbidden
      </div>
    );
  }

  const [bookings, departures] = await Promise.all([
    bookingsRepo.listAllBookings(),
    listUpcomingDepartures(),
  ]);
  const depOpts = departures.map((d) => ({
    id: d.id,
    label: `${d.package ? getLocalizedText(d.package.title, locale) : d.packageId} (${formatWibDate(d.departureDate, locale)})`,
  }));

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Booking Management" : "Kelola Pesanan Jamaah"}
      </h1>
      <div className="space-y-4">
        {bookings.map((b) => (
          <div key={b.id} className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#1D2D4A]">{b.code}</span>
                  <Badge
                    variant={
                      b.status === "paid_in_full"
                        ? "success"
                        : b.status === "cancelled"
                          ? "danger"
                          : "gold"
                    }
                  >
                    {b.status}
                  </Badge>
                </div>
                <div className="font-serif text-lg font-bold text-[#1D2D4A]">
                  {getLocalizedText(b.packageTitle, locale)}
                </div>
                <div className="text-xs text-[#64748B]">
                  {formatWibDate(b.departureDate, locale)} · {b.totalSeats} pax
                </div>
              </div>
              <div className="text-right text-sm">
                <PriceDisplay
                  amount={b.paidBase}
                  baseCurrency={b.baseCurrency}
                  className="text-[#1E8449]"
                />{" "}
                /{" "}
                <PriceDisplay
                  amount={b.totalBase}
                  baseCurrency={b.baseCurrency}
                  className="text-[#1D2D4A]"
                />
              </div>
            </div>
            <BookingOpsControls bookingId={b.id} status={b.status} departures={depOpts} />
          </div>
        ))}
      </div>
    </div>
  );
}
