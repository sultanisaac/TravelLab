import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { listUpcomingDepartures } from "@/server/services/catalog.service";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { SeatsLeftBar } from "@/components/marketing/seats-left-bar";
import { DepartureStatusButton } from "@/components/agency/ops-action-clients";
import { Badge } from "@/components/ui/badge";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export default async function AgencyDeparturesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  if (!can(user, "update", "departure")) {
    return (
      <div data-testid="forbidden-403" className="p-8 font-bold text-[#C0392B]">
        403 Forbidden
      </div>
    );
  }

  const departures = await listUpcomingDepartures();
  const waitlists = await Promise.all(departures.map((d) => departuresRepo.listWaitlist(d.id)));

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Departures & Waitlist Management" : "Kelola Keberangkatan & Waitlist"}
      </h1>
      <div className="space-y-4">
        {departures.map((d, idx) => (
          <div
            key={d.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DDE3EF] bg-white p-5"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-serif text-lg font-bold text-[#1D2D4A]">
                  {d.package ? getLocalizedText(d.package.title, locale) : d.packageId}
                </span>
                <Badge variant={d.status === "full" ? "danger" : "goldPale"}>{d.status}</Badge>
              </div>
              <div className="text-xs text-[#64748B]">
                {formatWibDate(d.departureDate, locale)} · {d.flightNumberOutbound} · Waitlist:{" "}
                {waitlists[idx]?.length ?? 0}
              </div>
            </div>
            <div className="w-52">
              <SeatsLeftBar
                quota={d.seats.quota}
                available={d.seats.available}
                status={d.status}
                compact
              />
            </div>
            <DepartureStatusButton departureId={d.id} currentStatus={d.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
