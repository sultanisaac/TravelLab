import React from "react";
import { Check, Download, Stamp } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatWibDate } from "@/lib/dates";

const VISA_STEPS = [
  { key: "waiting_documents", id: "Menunggu Dokumen", en: "Waiting Documents" },
  { key: "ready_to_submit", id: "Siap Diajukan", en: "Ready to Submit" },
  { key: "submitted", id: "Diajukan ke Kedutaan", en: "Submitted" },
  { key: "issued", id: "E-Visa Terbit", en: "E-Visa Issued" },
] as const;

export default async function PortalVisaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  const bookings = (await bookingsRepo.listBookingsByUser(user.id)).filter(
    (b) => b.status !== "cancelled" && b.status !== "pending_dp",
  );

  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl border border-[#DDE3EF] bg-white p-8 text-center text-[#64748B]">
        {locale === "en" ? "No active bookings for visa tracking." : "Belum ada pesanan aktif."}
      </div>
    );
  }

  const seen = new Set<string>();
  const rows: Array<{
    key: string;
    bookingCode: string;
    jamaah: NonNullable<Awaited<ReturnType<typeof bookingsRepo.findJamaahById>>>;
    visa: Awaited<ReturnType<typeof bookingsRepo.findVisa>>;
  }> = [];

  for (const booking of bookings) {
    for (const jId of booking.jamaahIds) {
      const k = `${jId}:${booking.departureId}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const [jamaah, visa] = await Promise.all([
        bookingsRepo.findJamaahById(jId),
        bookingsRepo.findVisa(jId, booking.departureId),
      ]);
      if (jamaah) rows.push({ key: k, bookingCode: booking.code, jamaah, visa });
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Visa Status Tracker" : "Pelacakan Status Visa"}
      </h1>

      <div className="space-y-5">
        {rows.map(({ key, bookingCode, jamaah, visa }) => {
          const status = visa?.status ?? "waiting_documents";
          const currentIdx = VISA_STEPS.findIndex((s) => s.key === status);

          return (
            <div
              key={key}
              data-testid={`visa-card-${jamaah.id}`}
              className="space-y-5 rounded-2xl border border-[#DDE3EF] bg-white p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Stamp className="h-5 w-5 text-[#C8952A]" />
                  <div>
                    <h2 className="font-serif text-lg font-bold text-[#1D2D4A]">
                      {jamaah.fullNamePassport}
                    </h2>
                    <div className="text-xs text-[#64748B]">
                      {bookingCode}
                      {visa?.visaNumber ? ` · Visa No: ${visa.visaNumber}` : ""}
                    </div>
                  </div>
                </div>
                <Badge
                  variant={
                    status === "issued" ? "success" : status === "rejected" ? "danger" : "goldPale"
                  }
                  data-testid={`visa-status-${jamaah.id}`}
                >
                  {status}
                </Badge>
              </div>

              {/* Sequential Stepper */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {VISA_STEPS.map((st, idx) => {
                  const completed = status !== "rejected" && currentIdx >= idx;
                  return (
                    <div
                      key={st.key}
                      className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
                        completed
                          ? "border-[#C8952A] bg-[#FDF8EF] text-[#1D2D4A]"
                          : "border-[#DDE3EF] bg-[#F7F8FC] text-[#64748B]"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          completed ? "bg-[#C8952A] text-white" : "bg-[#DDE3EF] text-[#64748B]"
                        }`}
                      >
                        {completed ? <Check className="h-3 w-3" /> : idx + 1}
                      </span>
                      <span>{locale === "en" ? st.en : st.id}</span>
                    </div>
                  );
                })}
              </div>

              {status === "issued" && visa?.eVisaDocId && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E8449]/30 bg-[#1E8449]/10 p-4">
                  <div className="text-sm text-[#1D2D4A]">
                    {locale === "en" ? "Your E-Visa is ready!" : "E-Visa Anda sudah terbit!"}{" "}
                    {visa.issuedAt && (
                      <span className="text-xs text-[#64748B]">
                        ({formatWibDate(visa.issuedAt, locale)})
                      </span>
                    )}
                  </div>
                  <Button asChild variant="success" size="sm">
                    <a
                      href={`/api/files/${visa.eVisaDocId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`download-evisa-${jamaah.id}`}
                    >
                      <Download className="h-4 w-4" />
                      <span>{locale === "en" ? "Download E-Visa PDF" : "Unduh E-Visa PDF"}</span>
                    </a>
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
