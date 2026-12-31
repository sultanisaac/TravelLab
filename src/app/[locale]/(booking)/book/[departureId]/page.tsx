import React from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { getSessionUser } from "@/server/auth/session-read";
import { BookingWizard } from "@/components/booking/booking-wizard";

export default async function BookDeparturePage({
  params,
}: {
  params: Promise<{ locale: string; departureId: string }>;
}) {
  const { locale, departureId } = await params;
  setRequestLocale(locale);
  await ensureSeeded();

  const departure = await departuresRepo.findById(departureId);
  if (!departure) notFound();
  const [pkg, seats, user] = await Promise.all([
    packagesRepo.findById(departure.packageId),
    departuresRepo.getSeats(departure.id),
    getSessionUser(),
  ]);
  if (!pkg) notFound();

  return (
    <BookingWizard
      pkg={pkg}
      departure={departure}
      initialSeats={seats}
      currentUser={
        user ? { id: user.id, name: user.name, email: user.email, phone: user.phone } : null
      }
    />
  );
}
