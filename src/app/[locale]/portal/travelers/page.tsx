import React from "react";
import { setRequestLocale } from "next-intl/server";
import { decryptSensitive, maskSensitive } from "@/lib/crypto";
import { getSessionUser } from "@/server/auth/session-read";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { TravelersClient } from "@/components/portal/travelers-client";

export default async function PortalTravelersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  const jamaahList = await bookingsRepo.listJamaahByUser(user.id);

  const masked = jamaahList.map((j) => ({
    id: j.id,
    fullNamePassport: j.fullNamePassport,
    gender: j.gender,
    dateOfBirth: j.dateOfBirth,
    nikMasked: maskSensitive(decryptSensitive(j.nikEncrypted)),
    passportMasked: maskSensitive(decryptSensitive(j.passportNumberEncrypted)),
    passportExpiryDate: j.passportExpiryDate,
    phone: j.phone,
    relationToBooker: j.relationToBooker,
    clothingSize: j.clothingSize,
    wheelchair: j.specialNeeds.wheelchair,
    elderly: j.specialNeeds.elderly,
    roomNumber: j.roomNumber,
  }));

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Family & Group Pilgrims" : "Data Jamaah & Keluarga"}
      </h1>
      <TravelersClient travelers={masked} />
    </div>
  );
}
