import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { ManasikCheckinButton } from "@/components/agency/ops-action-clients";
import { Badge } from "@/components/ui/badge";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export default async function AgencyManasikPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  if (!can(user, "update", "manasik")) {
    return (
      <div data-testid="forbidden-403" className="p-8 font-bold text-[#C0392B]">
        403 Forbidden
      </div>
    );
  }

  const [sessions, jamaahList] = await Promise.all([
    opsRepo.listManasik(),
    bookingsRepo.listAllJamaah(),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Manasik Sessions & QR Attendance" : "Sesi Manasik & Absensi QR"}
      </h1>
      {sessions.map((m) => (
        <div key={m.id} className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
                {getLocalizedText(m.title, locale)}
              </h2>
              <div className="text-xs text-[#64748B]">
                {formatWibDate(m.scheduledAt, locale, true)} ·{" "}
                {getLocalizedText(m.location, locale)}
              </div>
            </div>
            <Badge variant="gold">Attended: {m.attendeeIds.length}</Badge>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {jamaahList.map((j) => {
              const present = m.attendeeIds.includes(j.id);
              return (
                <div
                  key={j.id}
                  className="flex items-center justify-between rounded-xl bg-[#F7F8FC] p-3 text-sm"
                >
                  <span className="font-medium text-[#1D2D4A]">{j.fullNamePassport}</span>
                  {present ? (
                    <Badge variant="success">Present</Badge>
                  ) : (
                    <ManasikCheckinButton manasikId={m.id} jamaahId={j.id} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
