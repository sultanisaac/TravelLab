import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { KitStatusSelect } from "@/components/agency/ops-action-clients";

export default async function AgencyKitPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  if (!can(user, "update", "kit")) {
    return (
      <div data-testid="forbidden-403" className="p-8 font-bold text-[#C0392B]">
        403 Forbidden
      </div>
    );
  }

  const jamaahList = await bookingsRepo.listAllJamaah();
  const rows = await Promise.all(
    jamaahList.map(async (j) => ({ j, kit: await bookingsRepo.findKit(j.id) })),
  );

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Kit Inventory & Distribution" : "Distribusi Perlengkapan Jamaah"}
      </h1>
      <div className="space-y-3">
        {rows.map(({ j, kit }) => (
          <div
            key={j.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DDE3EF] bg-white p-4"
          >
            <div>
              <div className="font-semibold text-[#1D2D4A]">{j.fullNamePassport}</div>
              <div className="text-xs text-[#64748B]">Size: {j.clothingSize}</div>
            </div>
            {kit && <KitStatusSelect jamaahId={j.id} current={kit.status} />}
          </div>
        ))}
      </div>
    </div>
  );
}
