import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { VisaPipelineClient, type VisaRow } from "@/components/agency/visa-pipeline-client";

export default async function AgencyVisaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  if (!can(user, "update", "visa")) {
    return (
      <div data-testid="forbidden-403" className="p-8 font-bold text-[#C0392B]">
        403 Forbidden
      </div>
    );
  }

  const bookings = await bookingsRepo.listAllBookings();
  const rows: VisaRow[] = [];
  for (const b of bookings) {
    if (b.status === "cancelled" || b.status === "pending_dp") continue;
    for (const jId of b.jamaahIds) {
      const [j, v] = await Promise.all([
        bookingsRepo.findJamaahById(jId),
        bookingsRepo.findVisa(jId, b.departureId),
      ]);
      if (!j) continue;
      rows.push({
        jamaahId: j.id,
        jamaahName: j.fullNamePassport,
        departureId: b.departureId,
        bookingId: b.id,
        bookingCode: b.code,
        userId: b.userId,
        status: v?.status ?? "waiting_documents",
        visaNumber: v?.visaNumber,
      });
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Visa Processing Pipeline" : "Pipeline Pengurusan Visa"}
      </h1>
      <VisaPipelineClient rows={rows} />
    </div>
  );
}
