import React from "react";
import { Compass, Download, Hotel, PhoneCall, Plane, Users } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatHijriDate, formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export default async function PortalTripPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  const bookings = await bookingsRepo.listBookingsByUser(user.id);
  const activeBooking = bookings.find((b) => b.status !== "cancelled") ?? bookings[0];

  if (!activeBooking) {
    return (
      <div className="rounded-2xl border border-[#DDE3EF] bg-white p-8 text-center text-[#64748B]">
        {locale === "en" ? "No upcoming trip assigned yet." : "Belum ada jadwal keberangkatan."}
      </div>
    );
  }

  const [departure, pkg, settings, rooms, jamaahList] = await Promise.all([
    departuresRepo.findById(activeBooking.departureId),
    packagesRepo.findById(activeBooking.packageId),
    opsRepo.getSettings(),
    bookingsRepo.listRoomsByDeparture(activeBooking.departureId),
    Promise.all(activeBooking.jamaahIds.map((id) => bookingsRepo.findJamaahById(id))),
  ]);

  if (!departure || !pkg) return null;

  const validJamaah = jamaahList.filter((j): j is NonNullable<typeof j> => j !== null);
  const firstRoom = rooms.find((r) =>
    r.jamaahIds.some((id) => activeBooking.jamaahIds.includes(id)),
  );
  const roommateFirstNames = firstRoom
    ? (
        await Promise.all(
          firstRoom.jamaahIds.map(async (id) => {
            const j = await bookingsRepo.findJamaahById(id);
            return j ? j.fullNamePassport.split(" ")[0] : null;
          }),
        )
      ).filter(Boolean)
    : [];

  // Prayer times reference for Makkah & Madinah (AST UTC+3)
  const prayerTimes = [
    { name: "Subuh / Fajr", makkah: "05:32 AST", madinah: "05:38 AST" },
    { name: "Dzuhur / Dhuhr", makkah: "12:24 AST", madinah: "12:26 AST" },
    { name: "Ashar / Asr", makkah: "15:28 AST", madinah: "15:24 AST" },
    { name: "Maghrib", makkah: "17:51 AST", madinah: "17:48 AST" },
    { name: "Isya / Isha", makkah: "19:21 AST", madinah: "19:18 AST" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
            {locale === "en" ? "Trip Info & Itinerary" : "Informasi Keberangkatan & Itinerary"}
          </h1>
          <p className="text-sm text-[#64748B]">
            {formatWibDate(departure.departureDate, locale)} (
            {formatHijriDate(departure.departureDate, locale)})
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {validJamaah.map((j) => (
            <Button key={j.id} asChild variant="gold" size="sm">
              <a href={`/api/pdf/eid/${j.id}`}>
                <Download className="h-4 w-4" />
                <span>E-ID ({j.fullNamePassport.split(" ")[0]})</span>
              </a>
            </Button>
          ))}
        </div>
      </div>

      {/* Flight, Rooming, Tour Leader */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2 rounded-2xl border border-[#DDE3EF] bg-white p-5 text-sm">
          <div className="flex items-center gap-2 font-serif font-bold text-[#1D2D4A]">
            <Plane className="h-4 w-4 text-[#C8952A]" />
            <span>{locale === "en" ? "Flight & Meeting Point" : "Penerbangan & Titik Kumpul"}</span>
          </div>
          <div className="font-semibold text-[#1D2D4A]">
            {pkg.airline.name} · {departure.flightNumberOutbound} / {departure.flightNumberReturn}
          </div>
          <p className="text-xs text-[#64748B]">
            {getLocalizedText(departure.meetingPoint, locale)}
          </p>
        </div>

        <div className="space-y-2 rounded-2xl border border-[#DDE3EF] bg-white p-5 text-sm">
          <div className="flex items-center gap-2 font-serif font-bold text-[#1D2D4A]">
            <Users className="h-4 w-4 text-[#C8952A]" />
            <span>{locale === "en" ? "Room Assignment" : "Penempatan Kamar"}</span>
          </div>
          <div className="font-semibold text-[#1D2D4A]">
            {firstRoom ? `Room ${firstRoom.roomNo} (${firstRoom.roomType})` : "TBA"}
          </div>
          <p className="text-xs text-[#64748B]">
            {roommateFirstNames.length > 0
              ? `${locale === "en" ? "Roommates:" : "Teman sekamar:"} ${roommateFirstNames.join(", ")}`
              : locale === "en"
                ? "Roommates will be finalized prior to departure."
                : "Pembagian kamar akan diumumkan sebelum keberangkatan."}
          </p>
        </div>

        <div className="space-y-2 rounded-2xl border border-[#DDE3EF] bg-white p-5 text-sm">
          <div className="flex items-center gap-2 font-serif font-bold text-[#1D2D4A]">
            <PhoneCall className="h-4 w-4 text-[#C8952A]" />
            <span>Tour Leader & Emergency</span>
          </div>
          <div className="font-semibold text-[#1D2D4A]">
            {departure.tourLeaderName || "Ustadz Hasan Basri"}
          </div>
          <div className="font-mono text-xs text-[#C8952A]">
            {departure.tourLeaderPhone || settings.phone}
          </div>
          {settings.emergencyContacts.map((ec) => (
            <div key={ec.phone} className="text-[11px] text-[#64748B]">
              {getLocalizedText(ec.label, locale)}: <span className="font-mono">{ec.phone}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Hotels & Prayer Times / Qibla Widget */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-6">
          <div className="flex items-center gap-2 font-serif text-lg font-bold text-[#1D2D4A]">
            <Hotel className="h-5 w-5 text-[#C8952A]" />
            <span>{locale === "en" ? "Hotels" : "Daftar Hotel"}</span>
          </div>
          {pkg.hotels.map((h) => (
            <div key={h.name} className="rounded-xl bg-[#F7F8FC] p-3.5 text-sm">
              <div className="font-semibold text-[#1D2D4A]">
                {h.city}: {h.name} ({h.stars}*)
              </div>
              <div className="text-xs text-[#64748B]">
                {h.nights} {locale === "en" ? "nights" : "malam"}
                {h.distanceMeters ? ` · ${h.distanceMeters}m` : ""}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-[#1D2D4A] p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-serif text-lg font-bold text-[#E8B44A]">
              <Compass className="h-5 w-5" />
              <span>
                {locale === "en"
                  ? "Prayer Times (Makkah & Madinah)"
                  : "Jadwal Shalat Makkah & Madinah"}
              </span>
            </div>
            <Badge variant="gold">Qibla 295° NW (ID)</Badge>
          </div>
          <div className="space-y-2 text-xs">
            {prayerTimes.map((pt) => (
              <div
                key={pt.name}
                className="flex items-center justify-between rounded-lg bg-white/10 px-3 py-2"
              >
                <span className="font-semibold">{pt.name}</span>
                <span className="text-slate-200 tabular-nums">
                  Makkah {pt.makkah} · Madinah {pt.madinah}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Itinerary */}
      <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6">
        <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">Itinerary</h2>
        <ol className="space-y-3 border-l-2 border-[#C8952A]/40 pl-5">
          {pkg.itinerary.map((d) => (
            <li key={d.day} className="text-sm">
              <div className="font-semibold text-[#1D2D4A]">
                Day {d.day} ({d.city}): {getLocalizedText(d.title, locale)}
              </div>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {getLocalizedText(d.description, locale)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
