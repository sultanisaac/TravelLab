"use client";

import React from "react";
import { MapPin, Star, ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { getLocalizedText } from "@/lib/utils";
import type { Hotel } from "@/types/schemas";

export function HotelDistanceBadge({ hotel }: { hotel: Hotel }) {
  const locale = useLocale();
  const t = useTranslations("packages");
  const landmark = hotel.distanceLandmark ? getLocalizedText(hotel.distanceLandmark, locale) : null;

  return (
    <div className="flex items-start gap-2 rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] px-3 py-2 text-xs">
      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C8952A]" />
      <div className="min-w-0">
        <div className="flex items-center gap-1 font-semibold text-[#1D2D4A]">
          <span className="truncate">{hotel.name}</span>
          <span className="inline-flex shrink-0 items-center text-[#C8952A]">
            <Star className="h-3 w-3 fill-[#C8952A]" />
            {hotel.stars}
          </span>
        </div>
        <div className="text-[#64748B]">
          {hotel.city}
          {hotel.distanceMeters && landmark
            ? ` · ${t("distanceTo", { meters: hotel.distanceMeters, landmark })}`
            : ` · ${hotel.nights}N`}
        </div>
      </div>
    </div>
  );
}

export function LicenseBadge({
  ppiuNumber,
  pihkNumber,
}: {
  ppiuNumber: string;
  pihkNumber: string;
}) {
  const t = useTranslations("common");
  return (
    <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#E8B44A]/50 bg-[#FDF8EF] px-4 py-1.5 text-xs font-semibold text-[#1D2D4A]">
      <ShieldCheck className="h-4 w-4 text-[#C8952A]" />
      <span>{t("verifiedKemenag")}</span>
      <span className="text-[#64748B]">·</span>
      <span>PPIU {ppiuNumber}</span>
      <span className="text-[#64748B]">·</span>
      <span>PIHK {pihkNumber}</span>
    </div>
  );
}
