import React from "react";
import { Calendar, Video, BookOpen } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSessionUser } from "@/server/auth/session-read";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export default async function PortalManasikPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  const [bookings, sessions] = await Promise.all([
    bookingsRepo.listBookingsByUser(user.id),
    opsRepo.listManasik(),
  ]);
  const depIds = new Set(bookings.map((b) => b.departureId));
  const mySessions = sessions.filter((s) => depIds.has(s.departureId));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
          {locale === "en" ? "Manasik Schedule & Materials" : "Jadwal & Materi Manasik"}
        </h1>
        <Button asChild variant="outline" size="sm">
          <Link href="/manasik">
            <BookOpen className="h-4 w-4" />
            <span>{locale === "en" ? "Prayer Library" : "Panduan Doa"}</span>
          </Link>
        </Button>
      </div>

      <div className="space-y-4">
        {(mySessions.length > 0 ? mySessions : sessions).map((m) => (
          <div key={m.id} className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
                {getLocalizedText(m.title, locale)}
              </h2>
              <Badge variant="goldPale">{m.mode}</Badge>
            </div>
            <div className="flex items-center gap-2 text-sm text-[#64748B]">
              <Calendar className="h-4 w-4 text-[#C8952A]" />
              <span>{formatWibDate(m.scheduledAt, locale, true)}</span>
            </div>
            <p className="text-sm text-[#1A1A2E]">{getLocalizedText(m.location, locale)}</p>
            {m.meetingLink && (
              <a
                href={m.meetingLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E4A78] hover:underline"
              >
                <Video className="h-4 w-4" /> {m.meetingLink}
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
