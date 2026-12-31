"use client";

import React, { useEffect, useState } from "react";
import { Menu, X, Compass, User as UserIcon, Scale } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { CurrencyToggle } from "@/components/shared/currency-toggle";
import { PrototypeBanner } from "@/components/shared/prototype-banner";
import { useCompare } from "@/components/providers/app-providers";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/schemas";

interface NavUser {
  id: string;
  name: string;
  role: Role;
}

export function Navbar({
  announcementText,
  user,
}: {
  announcementText?: string | null;
  user?: NavUser | null;
}) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const { slugs } = useCompare();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isHome = pathname === "/";
  const useLightHeader = isHome && !scrolled && !mobileOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const portalHref =
    user?.role === "admin" ? "/admin" : user && user.role !== "jamaah" ? "/agency" : "/portal";

  const portalLabel =
    user?.role === "admin"
      ? t("adminPortal")
      : user && user.role !== "jamaah"
        ? t("agencyPortal")
        : t("jamaahPortal");

  return (
    <header className="sticky top-0 z-40 w-full">
      <PrototypeBanner placement="top" />
      {announcementText && (
        <div className="bg-[#121E32] px-4 py-2 text-center text-xs font-medium text-[#FDF8EF]">
          <span className="mr-2 inline-block rounded-full bg-[#C8952A] px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
            {locale === "en" ? "PROMO" : "INFO"}
          </span>
          {announcementText}
        </div>
      )}
      <nav
        aria-label="Primary navigation"
        className={cn(
          "border-b transition-all duration-300",
          useLightHeader
            ? "border-white/10 bg-[#1D2D4A]/90 text-white backdrop-blur-md"
            : "border-[#DDE3EF] bg-white/88 text-[#1D2D4A] shadow-xs backdrop-blur-md",
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C8952A] text-white shadow-xs">
              <Compass className="h-5 w-5" />
            </span>
            <div className="min-w-0 leading-tight">
              <span
                className={cn(
                  "block truncate font-serif text-lg font-bold tracking-tight sm:text-xl",
                  useLightHeader ? "text-white" : "text-[#1D2D4A]",
                )}
              >
                TravelLab
              </span>
              <span
                className={cn(
                  "hidden text-[10px] font-semibold tracking-widest uppercase sm:block",
                  useLightHeader ? "text-[#E8B44A]" : "text-[#C8952A]",
                )}
              >
                Umrah · Hajj · Halal
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <div className="hidden items-center gap-1 text-sm font-medium lg:flex">
            <Link
              href="/packages/umrah"
              className={cn(
                "rounded-full px-3.5 py-2 transition-colors",
                useLightHeader ? "hover:bg-white/10" : "hover:bg-[#F0F2F7]",
              )}
            >
              {t("umrah")}
            </Link>
            <Link
              href="/packages/hajj"
              className={cn(
                "rounded-full px-3.5 py-2 transition-colors",
                useLightHeader ? "hover:bg-white/10" : "hover:bg-[#F0F2F7]",
              )}
            >
              {t("hajj")}
            </Link>
            <Link
              href="/packages/halal-tour"
              className={cn(
                "rounded-full px-3.5 py-2 transition-colors",
                useLightHeader ? "hover:bg-white/10" : "hover:bg-[#F0F2F7]",
              )}
            >
              {t("halalTour")}
            </Link>
            <Link
              href="/departures"
              className={cn(
                "rounded-full px-3.5 py-2 transition-colors",
                useLightHeader ? "hover:bg-white/10" : "hover:bg-[#F0F2F7]",
              )}
            >
              {t("departures")}
            </Link>
            <Link
              href="/compare"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 transition-colors",
                useLightHeader ? "hover:bg-white/10" : "hover:bg-[#F0F2F7]",
              )}
            >
              <Scale className="h-3.5 w-3.5" />
              <span>{t("compare")}</span>
              {slugs.length > 0 && (
                <span className="rounded-full bg-[#C8952A] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {slugs.length}
                </span>
              )}
            </Link>
            <Link
              href="/manasik"
              className={cn(
                "rounded-full px-3.5 py-2 transition-colors",
                useLightHeader ? "hover:bg-white/10" : "hover:bg-[#F0F2F7]",
              )}
            >
              {t("manasik")}
            </Link>
            <Link
              href="/about"
              className={cn(
                "rounded-full px-3.5 py-2 transition-colors",
                useLightHeader ? "hover:bg-white/10" : "hover:bg-[#F0F2F7]",
              )}
            >
              {t("about")}
            </Link>
          </div>

          {/* Right Controls (single toggle pair for both mobile & desktop) */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <CurrencyToggle light={useLightHeader} />
            <LanguageToggle light={useLightHeader} />
            <div className="hidden items-center md:flex">
              {user ? (
                <Button asChild variant="gold" size="sm">
                  <Link href={portalHref}>
                    <UserIcon className="h-3.5 w-3.5" />
                    <span>{portalLabel}</span>
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="gold" size="sm">
                  <Link href="/login">{t("login")}</Link>
                </Button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className={cn(
                "flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl md:hidden",
                useLightHeader
                  ? "text-white hover:bg-white/10"
                  : "text-[#1D2D4A] hover:bg-[#F0F2F7]",
              )}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-[#DDE3EF] bg-white px-4 py-4 text-[#1D2D4A] md:hidden">
            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              <Link
                href="/packages"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F7F8FC] px-3 py-2.5"
              >
                {t("packages")}
              </Link>
              <Link
                href="/packages/umrah"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F7F8FC] px-3 py-2.5"
              >
                {t("umrah")}
              </Link>
              <Link
                href="/packages/hajj"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F7F8FC] px-3 py-2.5"
              >
                {t("hajj")}
              </Link>
              <Link
                href="/packages/halal-tour"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F7F8FC] px-3 py-2.5"
              >
                {t("halalTour")}
              </Link>
              <Link
                href="/departures"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F7F8FC] px-3 py-2.5"
              >
                {t("departures")}
              </Link>
              <Link
                href="/compare"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F7F8FC] px-3 py-2.5"
              >
                {t("compare")} ({slugs.length})
              </Link>
              <Link
                href="/umrah-savings"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F7F8FC] px-3 py-2.5"
              >
                {t("savings")}
              </Link>
              <Link
                href="/manasik"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F7F8FC] px-3 py-2.5"
              >
                {t("manasik")}
              </Link>
              <Link
                href="/check-booking"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F7F8FC] px-3 py-2.5"
              >
                {t("checkBooking")}
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F7F8FC] px-3 py-2.5"
              >
                {t("contact")}
              </Link>
            </div>
            <div className="mt-4 flex gap-2">
              {user ? (
                <Button asChild variant="gold" className="w-full">
                  <Link href={portalHref} onClick={() => setMobileOpen(false)}>
                    {portalLabel}
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="outline" className="flex-1">
                    <Link href="/login" onClick={() => setMobileOpen(false)}>
                      {t("login")}
                    </Link>
                  </Button>
                  <Button asChild variant="gold" className="flex-1">
                    <Link href="/register" onClick={() => setMobileOpen(false)}>
                      {t("register")}
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
