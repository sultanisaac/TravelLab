"use client";

import React from "react";
import { useLocale } from "next-intl";
import { usePathname, buildLocalizedUrl } from "@/i18n/navigation";
import { type Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

function FlagIndonesia({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={cn("h-3.5 w-5 rounded-[2px] border border-black/10", className)}
      aria-hidden="true"
    >
      <rect width="24" height="8" fill="#CE1126" />
      <rect y="8" width="24" height="8" fill="#FFFFFF" />
    </svg>
  );
}

function FlagUnitedKingdom({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={cn("h-3.5 w-5 rounded-[2px] border border-black/10", className)}
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#012169" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#FFFFFF" strokeWidth="3" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#C8102E" strokeWidth="1.5" />
      <path d="M12 0 V16 M0 8 H24" stroke="#FFFFFF" strokeWidth="5" />
      <path d="M12 0 V16 M0 8 H24" stroke="#C8102E" strokeWidth="3" />
    </svg>
  );
}

export function LanguageToggle({ light = false }: { light?: boolean }) {
  const locale = useLocale() as Locale;
  const internalPathname = usePathname();

  const switchTo = (nextLocale: Locale) => {
    if (nextLocale === locale) return;
    // Set NEXT_LOCALE cookie explicitly for 1 year
    document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    // Best-effort persist to user profile
    fetch("/api/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: nextLocale }),
    }).catch(() => {});

    const currentSearch =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search) : undefined;
    const browserPath = typeof window !== "undefined" ? window.location.pathname : undefined;
    const targetUrl = buildLocalizedUrl(internalPathname, nextLocale, currentSearch, browserPath);
    window.location.assign(targetUrl);
  };

  return (
    <div
      role="group"
      aria-label="Language switcher"
      data-testid="language-toggle"
      className={cn(
        "inline-flex items-center rounded-full border p-0.5 text-xs font-semibold",
        light
          ? "border-white/25 bg-white/10 text-white"
          : "border-[#DDE3EF] bg-[#F0F2F7] text-[#1D2D4A]",
      )}
    >
      <button
        type="button"
        onClick={() => switchTo("id")}
        aria-pressed={locale === "id"}
        data-testid="lang-id"
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-1.5 transition-colors sm:px-2.5",
          locale === "id"
            ? "bg-[#1D2D4A] text-white shadow-xs"
            : light
              ? "text-white/80 hover:text-white"
              : "text-[#64748B] hover:text-[#1D2D4A]",
        )}
      >
        <FlagIndonesia className="hidden sm:block" />
        <span>ID</span>
      </button>
      <button
        type="button"
        onClick={() => switchTo("en")}
        aria-pressed={locale === "en"}
        data-testid="lang-en"
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-1.5 transition-colors sm:px-2.5",
          locale === "en"
            ? "bg-[#1D2D4A] text-white shadow-xs"
            : light
              ? "text-white/80 hover:text-white"
              : "text-[#64748B] hover:text-[#1D2D4A]",
        )}
      >
        <FlagUnitedKingdom className="hidden sm:block" />
        <span>EN</span>
      </button>
    </div>
  );
}
