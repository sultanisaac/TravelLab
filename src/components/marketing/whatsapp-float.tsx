"use client";

import React from "react";
import { MessageCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { formatWhatsAppUrl } from "@/lib/utils";

export function WhatsAppFloat({ whatsappNumber }: { whatsappNumber: string }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const pathname = usePathname();

  const packageMatch = pathname.match(/^\/packages\/([^/]+)$/);
  const packageName =
    packageMatch && !["umrah", "hajj", "halal-tour"].includes(packageMatch[1] ?? "")
      ? packageMatch[1]?.replace(/-/g, " ")
      : null;

  const message =
    locale === "en"
      ? packageName
        ? `Assalamu'alaikum TravelLab, I would like to inquire about the ${packageName} package.`
        : "Assalamu'alaikum TravelLab, I would like a consultation about Umrah, Hajj, or Halal Tour packages."
      : packageName
        ? `Assalamu'alaikum TravelLab, saya ingin berkonsultasi mengenai paket ${packageName}.`
        : "Assalamu'alaikum TravelLab, saya ingin berkonsultasi mengenai paket Umroh, Haji, atau Tour Halal.";

  return (
    <a
      href={formatWhatsAppUrl(whatsappNumber, message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("whatsappConsult")}
      className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-[#1D2D4A] focus-visible:outline-none"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">{t("whatsappConsult")}</span>
    </a>
  );
}
