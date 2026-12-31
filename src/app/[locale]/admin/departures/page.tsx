import React from "react";
import { setRequestLocale } from "next-intl/server";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { listUpcomingDepartures } from "@/server/services/catalog.service";
import { CreateDepartureForm } from "@/components/admin/admin-clients";
import { formatWibDate } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";

export default async function AdminDeparturesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [packages, departures] = await Promise.all([
    packagesRepo.listAll(),
    listUpcomingDepartures(),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Departures & Quotas" : "Kelola Jadwal & Kuota Keberangkatan"}
      </h1>
      <CreateDepartureForm packages={packages} />
      <div className="space-y-2.5">
        {departures.map((d) => (
          <div
            key={d.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE3EF] bg-white p-4 text-sm"
          >
            <div>
              <span className="font-semibold text-[#1D2D4A]">
                {d.package?.title.id ?? d.packageId}
              </span>
              <span className="ml-2 text-xs text-[#64748B]">
                {formatWibDate(d.departureDate, locale)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs">
                Sold {d.seats.sold} / Held {d.seats.held} / Quota {d.seats.quota}
              </span>
              <Badge variant="goldPale">{d.status}</Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
