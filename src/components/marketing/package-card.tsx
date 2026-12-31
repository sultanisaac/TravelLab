"use client";

import React from "react";
import Image from "next/image";
import { Calendar, Plane, Scale, Check, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCompare } from "@/components/providers/app-providers";
import { PriceDisplay } from "@/components/shared/price-display";
import { SeatsLeftBar } from "@/components/marketing/seats-left-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText, cn } from "@/lib/utils";
import type { PackageSummary } from "@/server/services/catalog.service";

export function PackageCard({ pkg }: { pkg: PackageSummary }) {
  const locale = useLocale();
  const tCommon = useTranslations("common");
  const tNav = useTranslations("nav");
  const { hasSlug, toggleSlug, slugs } = useCompare();

  const isCompared = hasSlug(pkg.slug);
  const title = getLocalizedText(pkg.title, locale);
  const shortDesc = getLocalizedText(pkg.shortDescription, locale);
  const makkahHotel = pkg.hotels.find((h) => h.city === "Makkah") ?? pkg.hotels[0];
  const categoryLabel =
    pkg.category === "umrah"
      ? tNav("umrah")
      : pkg.category === "hajj"
        ? tNav("hajj")
        : tNav("halalTour");

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#DDE3EF] bg-white shadow-[0_4px_24px_rgba(29,45,74,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_48px_rgba(29,45,74,0.16)]">
      {/* Image header */}
      <div className="relative h-48 w-full overflow-hidden bg-[#1D2D4A]">
        <Image
          src={pkg.heroImage}
          alt={title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#121E32]/85 via-[#121E32]/20 to-transparent" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <Badge variant="gold">{categoryLabel}</Badge>
          {pkg.tags.slice(0, 2).map((tag) => (
            <Badge key={tag} variant="default" className="bg-[#121E32]/80 backdrop-blur-xs">
              {tag}
            </Badge>
          ))}
        </div>
        <button
          type="button"
          onClick={() => toggleSlug(pkg.slug)}
          disabled={!isCompared && slugs.length >= 4}
          data-testid={`compare-toggle-${pkg.slug}`}
          className={cn(
            "absolute top-3 right-3 inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold backdrop-blur-xs transition-colors",
            isCompared ? "bg-[#C8952A] text-white" : "bg-white/90 text-[#1D2D4A] hover:bg-white",
          )}
        >
          {isCompared ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
          <span>{isCompared ? tCommon("compareAdded") : tCommon("compareAdd")}</span>
        </button>

        <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between text-xs text-white">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-xs">
            <Calendar className="h-3.5 w-3.5 text-[#E8B44A]" />
            {pkg.durationDays} {tCommon("days")} / {pkg.durationNights} {tCommon("nights")}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-xs">
            <Star className="h-3.5 w-3.5 fill-[#E8B44A] text-[#E8B44A]" />
            {pkg.rating.toFixed(1)} ({pkg.reviewCount})
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <Link
          href={{ pathname: "/packages/[slug]", params: { slug: pkg.slug } }}
          className="group/title"
        >
          <h3 className="font-serif text-lg font-bold text-[#1D2D4A] transition-colors group-hover/title:text-[#C8952A]">
            {title}
          </h3>
          <div className="mt-1 h-0.5 w-0 bg-[#C8952A] transition-all duration-300 group-hover:w-16" />
        </Link>

        <p className="mt-2 line-clamp-2 text-sm text-[#64748B]">{shortDesc}</p>

        {/* Key Specs */}
        <div className="mt-4 space-y-2 text-xs text-[#1D2D4A]">
          <div className="flex items-center justify-between rounded-lg bg-[#F7F8FC] px-3 py-2">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Plane className="h-3.5 w-3.5 text-[#C8952A]" />
              {pkg.airline.name} ({pkg.airline.departureAirport})
            </span>
            <Badge
              variant={pkg.airline.isDirect ? "success" : "muted"}
              className="px-2 py-0.5 text-[11px]"
            >
              {pkg.airline.isDirect ? tCommon("directFlight") : tCommon("transitFlight")}
            </Badge>
          </div>
          {makkahHotel && (
            <div className="flex items-center justify-between rounded-lg bg-[#F7F8FC] px-3 py-2">
              <span className="truncate font-medium">
                {makkahHotel.name} ({makkahHotel.stars}*)
              </span>
              {makkahHotel.distanceMeters ? (
                <span className="shrink-0 font-semibold text-[#C8952A]">
                  {makkahHotel.distanceMeters}m
                </span>
              ) : null}
            </div>
          )}
        </div>

        {/* Next departure + seats */}
        {pkg.nextDeparture && (
          <div className="mt-4 space-y-2">
            <div className="text-xs text-[#64748B]">
              {locale === "en" ? "Next departure:" : "Berangkat terdekat:"}{" "}
              <span className="font-semibold text-[#1D2D4A]">
                {formatWibDate(pkg.nextDeparture.departureDate, locale)}
              </span>
            </div>
            <SeatsLeftBar
              quota={pkg.nextDeparture.seats.quota}
              available={pkg.nextDeparture.seats.available}
              status={pkg.nextDeparture.status}
              compact
            />
          </div>
        )}

        {/* Footer price + CTA */}
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-[#DDE3EF] pt-4">
          <div>
            <div className="text-[11px] tracking-wide text-[#64748B] uppercase">
              {tCommon("from")}
            </div>
            <PriceDisplay
              amount={pkg.minQuadPrice}
              baseCurrency={pkg.baseCurrency}
              className="text-xl text-[#1D2D4A]"
            />
            <span className="ml-1 text-xs text-[#64748B]">{tCommon("perPax")}</span>
          </div>
          <Button asChild variant="gold" size="sm">
            <Link href={{ pathname: "/packages/[slug]", params: { slug: pkg.slug } }}>
              {tCommon("viewDetails")}
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
