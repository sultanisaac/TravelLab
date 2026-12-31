import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { listUpcomingDepartures } from "@/server/services/catalog.service";
import { ManifestRoomForm } from "@/components/agency/ops-action-clients";
import { Badge } from "@/components/ui/badge";

export default async function AgencyManifestPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  if (!can(user, "export", "manifest")) {
    return (
      <div data-testid="forbidden-403" className="p-8 font-bold text-[#C0392B]">
        403 Forbidden
      </div>
    );
  }

  const departures = await listUpcomingDepartures();
  const primaryDep = departures.find((d) => d.id === "dep-umroh-reg-9-1") ?? departures[0];
  if (!primaryDep) return null;

  const [bookings, rooms] = await Promise.all([
    bookingsRepo.listBookingsByDeparture(primaryDep.id),
    bookingsRepo.listRoomsByDeparture(primaryDep.id),
  ]);

  const jamaahOptions: Array<{ id: string; name: string }> = [];
  for (const b of bookings) {
    for (const jId of b.jamaahIds) {
      const j = await bookingsRepo.findJamaahById(jId);
      if (j) jamaahOptions.push({ id: j.id, name: j.fullNamePassport });
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en"
          ? "Flight Manifest & Rooming List"
          : "Manifest Penerbangan & Pembagian Kamar"}
      </h1>
      <p className="text-sm text-[#64748B]">
        Departure: {primaryDep.id} ({primaryDep.flightNumberOutbound})
      </p>

      <ManifestRoomForm departureId={primaryDep.id} jamaahOptions={jamaahOptions} />

      <div className="grid gap-4 md:grid-cols-2">
        {rooms.map((r) => (
          <div
            key={r.roomNo}
            className="space-y-2 rounded-2xl border border-[#DDE3EF] bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-lg font-bold text-[#1D2D4A]">Room {r.roomNo}</span>
              <div className="flex gap-1.5">
                <Badge variant="goldPale">{r.roomType}</Badge>
                <Badge variant="info">{r.genderPolicy}</Badge>
              </div>
            </div>
            <div className="text-xs text-[#64748B]">
              Occupants: {r.jamaahIds.length} ({r.jamaahIds.join(", ")})
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
