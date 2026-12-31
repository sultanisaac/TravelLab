import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { DEFAULT_UMRAH_DOCS } from "@/server/seed/packages";
import { PortalDocumentsClient } from "@/components/portal/documents-client";
import { getLocalizedText } from "@/lib/utils";

export default async function PortalDocumentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  const bookings = (await bookingsRepo.listBookingsByUser(user.id))
    .filter((b) => b.status !== "cancelled")
    .sort((a, b) => (a.status === "pending_dp" ? 1 : 0) - (b.status === "pending_dp" ? 1 : 0));

  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl border border-[#DDE3EF] bg-white p-8 text-center text-[#64748B]">
        {locale === "en"
          ? "Book a package first to upload travel documents."
          : "Silakan buat pesanan terlebih dahulu untuk mengunggah dokumen."}
      </div>
    );
  }

  const seenJamaah = new Set<string>();
  const bookingSections = (
    await Promise.all(
      bookings.map(async (booking) => {
        const pkg = await packagesRepo.findById(booking.packageId);
        const checklist = pkg?.documentChecklist ?? DEFAULT_UMRAH_DOCS;
        const uniqueIds = booking.jamaahIds.filter((jId) => {
          if (seenJamaah.has(jId)) return false;
          seenJamaah.add(jId);
          return true;
        });
        if (uniqueIds.length === 0) return null;
        const jamaahDocs = (
          await Promise.all(
            uniqueIds.map(async (jId) => {
              const jamaah = await bookingsRepo.findJamaahById(jId);
              if (!jamaah) return null;
              const docs = await bookingsRepo.listDocumentsByJamaah(jId);
              return { jamaah, docs };
            }),
          )
        ).filter((x): x is NonNullable<typeof x> => x !== null);
        return { booking, checklist, jamaahDocs };
      }),
    )
  ).filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
          {locale === "en" ? "Passport & Visa Documents" : "Unggah Paspor & Dokumen Visa"}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {locale === "en"
            ? "Accepted formats: JPG, PNG, or PDF up to 10 MB. Files are stored privately and encrypted."
            : "Format didukung: JPG, PNG, atau PDF maksimal 10 MB. Berkas disimpan secara privat dan terenkripsi."}
        </p>
      </div>

      {bookingSections.map(({ booking, checklist, jamaahDocs }) => (
        <div key={booking.id} className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1D2D4A]">
            <span className="rounded-lg bg-[#1D2D4A] px-2.5 py-1 font-mono text-xs text-[#E8B44A]">
              {booking.code}
            </span>
            <span>{getLocalizedText(booking.packageTitle, locale)}</span>
          </div>
          <PortalDocumentsClient
            bookingId={booking.id}
            checklist={checklist}
            jamaahDocs={jamaahDocs}
          />
        </div>
      ))}
    </div>
  );
}
