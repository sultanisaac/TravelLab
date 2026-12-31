import React from "react";
import { setRequestLocale } from "next-intl/server";
import { decryptSensitive } from "@/lib/crypto";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { AnnouncementBroadcastForm } from "@/components/agency/ops-action-clients";
import { Badge } from "@/components/ui/badge";
import { formatWibDate } from "@/lib/dates";

export default async function AgencyTourLeaderPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  if (!can(user, "read", "tour_leader")) {
    return (
      <div data-testid="forbidden-403" className="p-8 font-bold text-[#C0392B]">
        403 Forbidden
      </div>
    );
  }

  const allDeps = await departuresRepo.listAll();
  const assignedDeps =
    user.role === "admin"
      ? allDeps.slice(0, 2)
      : allDeps.filter((d) => user.assignedDepartureIds.includes(d.id));

  const primaryDep = assignedDeps[0];
  const bookings = primaryDep ? await bookingsRepo.listBookingsByDeparture(primaryDep.id) : [];
  const jamaahList = (
    await Promise.all(
      bookings.flatMap((b) => b.jamaahIds.map((id) => bookingsRepo.findJamaahById(id))),
    )
  ).filter((j): j is NonNullable<typeof j> => j !== null);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Tour Leader / Muthawwif Console" : "Konsol Tour Leader & Muthawwif"}
      </h1>
      {primaryDep && (
        <>
          <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
            <div className="font-serif text-lg font-bold text-[#1D2D4A]">
              Assigned Departure: {primaryDep.id} ({primaryDep.flightNumberOutbound})
            </div>
            <div className="text-xs text-[#64748B]">
              {formatWibDate(primaryDep.departureDate, locale)}
            </div>
          </div>

          <AnnouncementBroadcastForm departureId={primaryDep.id} />

          <div className="grid gap-4 md:grid-cols-2">
            {jamaahList.map((j) => (
              <div
                key={j.id}
                className="space-y-1.5 rounded-2xl border border-[#DDE3EF] bg-white p-4 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1D2D4A]">{j.fullNamePassport}</span>
                  <Badge variant="goldPale">Room {j.roomNumber || "TBA"}</Badge>
                </div>
                <div className="text-xs text-[#64748B]">
                  Emergency: {j.emergencyContactName} ({j.emergencyContactPhone})
                </div>
                <div className="text-xs text-[#C0392B]">
                  Medical: {decryptSensitive(j.specialNeeds.medicalNotesEncrypted) || "None"}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
