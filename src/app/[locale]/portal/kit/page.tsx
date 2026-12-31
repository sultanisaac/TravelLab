import React from "react";
import { Briefcase, CheckCircle2 } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { Badge } from "@/components/ui/badge";
import { formatWibDate } from "@/lib/dates";

export default async function PortalKitPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  const jamaahList = await bookingsRepo.listJamaahByUser(user.id);
  const kits = await Promise.all(
    jamaahList.map(async (j) => ({
      jamaah: j,
      kit: await bookingsRepo.findKit(j.id),
    })),
  );

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Travel Kit Status" : "Status Perlengkapan Umroh / Haji"}
      </h1>
      <div className="grid gap-4 md:grid-cols-2">
        {kits.map(({ jamaah, kit }) => (
          <div
            key={jamaah.id}
            className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-serif text-lg font-bold text-[#1D2D4A]">
                <Briefcase className="h-4 w-4 text-[#C8952A]" />
                <span>{jamaah.fullNamePassport}</span>
              </div>
              <Badge
                variant={
                  kit?.status === "collected"
                    ? "success"
                    : kit?.status === "ready"
                      ? "gold"
                      : "muted"
                }
              >
                {kit?.status ?? "pending"}
              </Badge>
            </div>
            <ul className="space-y-1.5 text-xs text-[#1A1A2E]">
              {(
                kit?.items ?? ["Koper 24 inch", "Kain Ihram / Mukena", "Buku Doa", "Seragam Batik"]
              ).map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1E8449]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {kit?.pickupDate && (
              <div className="text-xs text-[#64748B]">
                {locale === "en" ? "Pickup date:" : "Jadwal ambil:"}{" "}
                {formatWibDate(kit.pickupDate, locale)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
