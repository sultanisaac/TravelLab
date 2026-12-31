import React from "react";
import { setRequestLocale } from "next-intl/server";
import { decryptSensitive, maskSensitive } from "@/lib/crypto";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { Badge } from "@/components/ui/badge";

export default async function AgencyTravelersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  if (!can(user, "read", "jamaah") || user.role === "tour_leader") {
    return (
      <div data-testid="forbidden-403" className="p-8 font-bold text-[#C0392B]">
        403 Forbidden
      </div>
    );
  }

  const jamaahList = await bookingsRepo.listAllJamaah();

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Jamaah CRM Directory" : "CRM Data Jamaah"}
      </h1>
      <div className="grid gap-4 md:grid-cols-2">
        {jamaahList.map((j) => (
          <div
            key={j.id}
            className="space-y-2 rounded-2xl border border-[#DDE3EF] bg-white p-5 text-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-lg font-bold text-[#1D2D4A]">{j.fullNamePassport}</h2>
              <div className="flex gap-1">
                {j.tags.map((tag) => (
                  <Badge key={tag} variant="goldPale">
                    {tag}
                  </Badge>
                ))}
                {j.specialNeeds.wheelchair && <Badge variant="warning">Wheelchair</Badge>}
                {j.specialNeeds.elderly && <Badge variant="info">Elderly</Badge>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1 text-xs text-[#64748B]">
              <span>Paspor: {maskSensitive(decryptSensitive(j.passportNumberEncrypted))}</span>
              <span>Exp: {j.passportExpiryDate || "-"}</span>
              <span>Phone: {j.phone}</span>
              <span>Room: {j.roomNumber || "TBA"}</span>
            </div>
            {j.staffNotes && <p className="text-xs text-[#2E4A78]">Note: {j.staffNotes}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
