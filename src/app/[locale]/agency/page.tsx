import React from "react";
import { setRequestLocale } from "next-intl/server";
import { listUpcomingDepartures } from "@/server/services/catalog.service";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { Badge } from "@/components/ui/badge";
import { SeatsLeftBar } from "@/components/marketing/seats-left-bar";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export default async function AgencyDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [departures, pendingDocs, invoices, leads] = await Promise.all([
    listUpcomingDepartures(),
    bookingsRepo.listPendingDocumentsQueue(),
    paymentsRepo.listAllInvoices(),
    opsRepo.listLeads(),
  ]);

  const overdueInvoices = invoices.filter((i) => i.status === "overdue");
  const pendingManual = invoices.filter((i) => i.status === "pending_verification");
  const newLeads = leads.filter((l) => l.status === "new");

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Agency Operations Dashboard" : "Dasbor Operasional Agensi"}
      </h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
          <div className="text-xs text-[#64748B]">
            {locale === "en" ? "Docs Pending Review" : "Dokumen Menunggu Review"}
          </div>
          <div className="mt-1 font-serif text-3xl font-bold text-[#C8952A] tabular-nums">
            {pendingDocs.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
          <div className="text-xs text-[#64748B]">
            {locale === "en" ? "Overdue Installments" : "Cicilan Jatuh Tempo"}
          </div>
          <div className="mt-1 font-serif text-3xl font-bold text-[#C0392B] tabular-nums">
            {overdueInvoices.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
          <div className="text-xs text-[#64748B]">
            {locale === "en" ? "Manual Transfers to Verify" : "Transfer Manual Perlu Cek"}
          </div>
          <div className="mt-1 font-serif text-3xl font-bold text-[#2E4A78] tabular-nums">
            {pendingManual.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
          <div className="text-xs text-[#64748B]">
            {locale === "en" ? "New Leads" : "Prospek Baru"}
          </div>
          <div className="mt-1 font-serif text-3xl font-bold text-[#1E8449] tabular-nums">
            {newLeads.length}
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6">
        <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
          {locale === "en"
            ? "Upcoming Departures Capacity"
            : "Kapasitas Kursi Keberangkatan Terdekat"}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {departures.slice(0, 6).map((d) => (
            <div
              key={d.id}
              className="space-y-2 rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="truncate text-sm font-semibold text-[#1D2D4A]">
                  {d.package ? getLocalizedText(d.package.title, locale) : d.packageId}
                </div>
                <Badge
                  variant={
                    d.status === "full"
                      ? "danger"
                      : d.status === "almost_full"
                        ? "warning"
                        : "success"
                  }
                >
                  {d.status}
                </Badge>
              </div>
              <div className="text-xs text-[#64748B]">
                {formatWibDate(d.departureDate, locale)} · {d.flightNumberOutbound}
              </div>
              <SeatsLeftBar
                quota={d.seats.quota}
                available={d.seats.available}
                status={d.status}
                compact
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
