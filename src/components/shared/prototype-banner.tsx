"use client";

import React from "react";
import { FlaskConical, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export function PrototypeBanner({ placement }: { placement: "top" | "footer" }) {
  const t = useTranslations("prototype");

  if (placement === "top") {
    return (
      <div
        role="status"
        data-testid="prototype-banner-top"
        className="border-b border-[#E8B44A]/60 bg-[#FDF8EF] px-3 py-1.5 text-center text-xs text-[#1D2D4A] sm:px-4"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#C8952A] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
            <FlaskConical className="h-3 w-3" />
            <span>{t("badge")}</span>
          </span>
          <span className="font-medium">{t("topMessage")}</span>
          <Link
            href="/login"
            className="inline-flex items-center gap-1 font-bold text-[#2E4A78] underline underline-offset-2 hover:text-[#C8952A]"
          >
            <span>{t("tryAccounts")}</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      role="note"
      data-testid="prototype-banner-footer"
      className="rounded-2xl border border-[#E8B44A]/40 bg-[#1D2D4A] p-4 text-white sm:p-5"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C8952A] text-white">
            <FlaskConical className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-[#E8B44A]/50 bg-[#C8952A]/25 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#E8B44A] uppercase">
                {t("badge")}
              </span>
              <span className="font-serif text-sm font-bold text-white">{t("footerTitle")}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{t("footerMessage")}</p>
          </div>
        </div>
        <Link
          href="/login"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#C8952A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B28322]"
        >
          <span>{t("tryAccounts")}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
