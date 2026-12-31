import React from "react";
import { Calendar, CreditCard, FileText, Stamp, Megaphone, ArrowRight } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSessionUser } from "@/server/auth/session-read";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { PriceDisplay } from "@/components/shared/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { daysUntil, formatHijriDate, formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export default async function JamaahDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;

  const [bookings, jamaahList] = await Promise.all([
    bookingsRepo.listBookingsByUser(user.id),
    bookingsRepo.listJamaahByUser(user.id),
  ]);

  const activeBooking = bookings.find((b) => b.status !== "cancelled") ?? bookings[0] ?? null;

  const [invoices, docsPerJamaah, visas, announcements] = activeBooking
    ? await Promise.all([
        paymentsRepo.listInvoicesByBooking(activeBooking.id),
        Promise.all(activeBooking.jamaahIds.map((id) => bookingsRepo.listDocumentsByJamaah(id))),
        Promise.all(
          activeBooking.jamaahIds.map((id) => bookingsRepo.findVisa(id, activeBooking.departureId)),
        ),
        opsRepo.listAnnouncementsByDeparture(activeBooking.departureId),
      ])
    : [[], [], [], []];

  const allDocs = docsPerJamaah.flat();
  const approvedDocs = allDocs.filter((d) => d.status === "approved").length;
  const requiredDocsCount = Math.max(1, (activeBooking?.jamaahIds.length ?? 1) * 4);
  const docPct = Math.min(100, Math.round((approvedDocs / requiredDocsCount) * 100));

  const nextInvoice = invoices.find(
    (i) => i.status === "pending" || i.status === "overdue" || i.status === "scheduled",
  );
  const countdownDays = activeBooking ? Math.max(0, daysUntil(activeBooking.departureDate)) : null;
  const primaryVisa = visas.find((v) => v !== null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
          Assalamu&apos;alaikum, {user.name}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {locale === "en"
            ? "Track your departure countdown, installments, passport uploads, and visa progress."
            : "Pantau hitung mundur keberangkatan, cicilan, kelengkapan paspor, dan status visa Anda."}
        </p>
      </div>

      {!activeBooking ? (
        <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-10 text-center">
          <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
            {locale === "en" ? "No Active Bookings Yet" : "Belum Ada Pesanan Aktif"}
          </h2>
          <Button asChild variant="gold">
            <Link href="/packages">
              {locale === "en" ? "Explore Umrah & Hajj Packages" : "Jelajahi Paket Umroh & Haji"}
            </Link>
          </Button>
        </div>
      ) : (
        <>
          {/* Hero Countdown Card */}
          <div className="flex flex-col justify-between gap-6 rounded-3xl bg-[#1D2D4A] p-6 text-white sm:p-8 md:flex-row md:items-center">
            <div className="space-y-2">
              <Badge variant="gold">{activeBooking.code}</Badge>
              <h2 className="font-serif text-2xl font-bold">
                {getLocalizedText(activeBooking.packageTitle, locale)}
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#E8B44A]" />
                  {formatWibDate(activeBooking.departureDate, locale)}
                </span>
                <span className="text-[#E8B44A]">
                  ({formatHijriDate(activeBooking.departureDate, locale)})
                </span>
              </div>
            </div>
            <div className="shrink-0 rounded-2xl bg-white/10 px-6 py-4 text-center">
              <div className="font-serif text-4xl font-bold text-[#E8B44A] tabular-nums">
                H-{countdownDays}
              </div>
              <div className="mt-1 text-xs text-slate-200">
                {locale === "en" ? "Days to Departure" : "Hari Menuju Berangkat"}
              </div>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2 rounded-2xl border border-[#DDE3EF] bg-white p-5">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>{locale === "en" ? "Outstanding Balance" : "Sisa Tagihan"}</span>
                <CreditCard className="h-4 w-4 text-[#C8952A]" />
              </div>
              <PriceDisplay
                amount={Math.max(0, activeBooking.totalBase - activeBooking.paidBase)}
                baseCurrency={activeBooking.baseCurrency}
                className="block text-xl text-[#1D2D4A]"
              />
              <Link
                href="/portal/payments"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E4A78] hover:underline"
              >
                {locale === "en" ? "View Installments" : "Lihat Cicilan"}{" "}
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="space-y-2 rounded-2xl border border-[#DDE3EF] bg-white p-5">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>{locale === "en" ? "Next Installment Due" : "Cicilan Berikutnya"}</span>
                <Calendar className="h-4 w-4 text-[#C8952A]" />
              </div>
              <div className="font-serif text-lg font-bold text-[#1D2D4A]">
                {nextInvoice
                  ? formatWibDate(nextInvoice.dueAt, locale)
                  : locale === "en"
                    ? "Paid in Full"
                    : "Lunas"}
              </div>
              {nextInvoice && (
                <PriceDisplay
                  amount={nextInvoice.baseAmount}
                  baseCurrency={nextInvoice.baseCurrency}
                  className="text-sm text-[#C8952A]"
                />
              )}
            </div>

            <div className="space-y-2 rounded-2xl border border-[#DDE3EF] bg-white p-5">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>{locale === "en" ? "Documents Approved" : "Kelengkapan Dokumen"}</span>
                <FileText className="h-4 w-4 text-[#C8952A]" />
              </div>
              <div className="font-serif text-2xl font-bold text-[#1D2D4A] tabular-nums">
                {docPct}%
              </div>
              <Link
                href="/portal/documents"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E4A78] hover:underline"
              >
                {locale === "en" ? "Upload Passport / Docs" : "Unggah Paspor / Dokumen"}{" "}
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="space-y-2 rounded-2xl border border-[#DDE3EF] bg-white p-5">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>{locale === "en" ? "Visa Status" : "Status Visa"}</span>
                <Stamp className="h-4 w-4 text-[#C8952A]" />
              </div>
              <div>
                <Badge variant={primaryVisa?.status === "issued" ? "success" : "goldPale"}>
                  {primaryVisa?.status ?? "waiting_documents"}
                </Badge>
              </div>
              <Link
                href="/portal/visa"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E4A78] hover:underline"
              >
                {locale === "en" ? "Track Visa" : "Pantau Visa"} <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* Announcements */}
          {announcements.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-[#E8B44A]/50 bg-[#FDF8EF] p-5">
              <div className="flex items-center gap-2 font-serif text-base font-bold text-[#1D2D4A]">
                <Megaphone className="h-4 w-4 text-[#C8952A]" />
                <span>{locale === "en" ? "Group Announcements" : "Pengumuman Rombongan"}</span>
              </div>
              {announcements.map((ann) => (
                <div key={ann.id} className="rounded-xl border border-[#DDE3EF] bg-white p-4">
                  <div className="text-sm font-semibold text-[#1D2D4A]">
                    {getLocalizedText(ann.title, locale)}
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {getLocalizedText(ann.body, locale)}
                  </p>
                  <div className="mt-2 text-[11px] text-[#64748B]">
                    {ann.authorName} · {formatWibDate(ann.createdAt, locale)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quick Travelers Summary */}
          <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[#1D2D4A]">
                {locale === "en"
                  ? `Registered Pilgrims (${jamaahList.length})`
                  : `Daftar Jamaah (${jamaahList.length})`}
              </h3>
              <Button asChild variant="outline" size="sm">
                <Link href="/portal/travelers">{locale === "en" ? "Manage" : "Kelola"}</Link>
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {jamaahList.map((j) => (
                <div key={j.id} className="rounded-xl bg-[#F7F8FC] p-3 text-sm">
                  <div className="font-semibold text-[#1D2D4A]">{j.fullNamePassport}</div>
                  <div className="text-xs text-[#64748B]">
                    {j.relationToBooker} · {locale === "en" ? "Room" : "Kamar"}:{" "}
                    {j.roomNumber || "TBA"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
