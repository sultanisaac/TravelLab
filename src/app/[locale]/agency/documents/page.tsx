import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { DocumentQueueClient, type DocQueueRow } from "@/components/agency/document-queue-client";

export default async function AgencyDocumentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  if (!can(user, "approve", "document")) {
    return (
      <div data-testid="forbidden-403" className="p-8 font-bold text-[#C0392B]">
        403 Forbidden
      </div>
    );
  }

  const allDocs = await bookingsRepo.listAllDocuments();
  const rows: DocQueueRow[] = [];
  const depSet = new Set<string>();

  for (const doc of allDocs) {
    const [jamaah, booking] = await Promise.all([
      bookingsRepo.findJamaahById(doc.jamaahId),
      bookingsRepo.findBookingById(doc.bookingId),
    ]);
    if (!jamaah || !booking) continue;
    depSet.add(booking.departureId);
    const { localDataBase64: _omit, ...safeDoc } = doc;
    rows.push({
      doc: safeDoc,
      jamaahName: jamaah.fullNamePassport,
      bookingCode: booking.code,
      departureId: booking.departureId,
      passportExpiry: jamaah.passportExpiryDate,
    });
  }

  // Show pending / uploaded first
  rows.sort((a, b) => {
    const rank = (s: string) =>
      s === "uploaded" || s === "in_review" ? 0 : s === "rejected" ? 1 : 2;
    return rank(a.doc.status) - rank(b.doc.status);
  });

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Document Verification Queue" : "Antrean Verifikasi Dokumen"}
      </h1>
      <DocumentQueueClient rows={rows} departureIds={Array.from(depSet)} />
    </div>
  );
}
