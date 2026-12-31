import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Plane,
  Star,
  ShieldCheck,
  FileText,
  Clock,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getPackageDetailBySlug } from "@/server/services/catalog.service";
import { opsRepo } from "@/server/repositories/ops.repo";
import { PriceDisplay } from "@/components/shared/price-display";
import { SeatsLeftBar } from "@/components/marketing/seats-left-bar";
import { HotelDistanceBadge, LicenseBadge } from "@/components/marketing/badges";
import { CompareButtonClient } from "@/components/compare/compare-button-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatHijriDate, formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const pkg = await getPackageDetailBySlug(slug);
  if (!pkg) return { title: "Package Not Found" };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const title = getLocalizedText(pkg.title, locale);
  const description = getLocalizedText(pkg.shortDescription, locale);
  return {
    title,
    description,
    alternates: {
      canonical: `${siteUrl}/${locale === "en" ? "en/packages" : "id/paket"}/${slug}`,
      languages: {
        "id-ID": `${siteUrl}/id/paket/${slug}`,
        en: `${siteUrl}/en/packages/${slug}`,
      },
    },
    openGraph: {
      title,
      description,
      images: [`${siteUrl}/api/og?slug=${encodeURIComponent(slug)}&locale=${locale}`],
    },
  };
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const [pkg, settings, reviews, tPkg, tCommon, tHome] = await Promise.all([
    getPackageDetailBySlug(slug),
    opsRepo.getSettings(),
    opsRepo.listReviews({ approvedOnly: true, packageSlug: slug }),
    getTranslations("packages"),
    getTranslations("common"),
    getTranslations("home"),
  ]);

  if (!pkg) notFound();

  const title = getLocalizedText(pkg.title, locale);
  const longDesc = getLocalizedText(pkg.longDescription, locale);
  const firstOpenDep =
    pkg.departures.find((d) => d.seats.available > 0) ?? pkg.departures[0] ?? null;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    description: longDesc,
    offers: {
      "@type": "Offer",
      priceCurrency: pkg.baseCurrency,
      price:
        pkg.baseCurrency === "USD" ? (pkg.pricing.quad / 100).toFixed(2) : String(pkg.pricing.quad),
      availability:
        firstOpenDep && firstOpenDep.seats.available > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/SoldOut",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: pkg.rating,
      reviewCount: Math.max(1, pkg.reviewCount),
    },
  };

  return (
    <div className="bg-[#F7F8FC] pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      {/* Hero Banner */}
      <section className="relative bg-[#121E32] text-white">
        <div className="absolute inset-0">
          <Image
            src={pkg.heroImage}
            alt={title}
            fill
            className="object-cover opacity-50"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121E32] via-[#121E32]/65 to-[#121E32]/40" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {pkg.tags.map((tag) => (
                <Badge key={tag} variant="gold">
                  {tag}
                </Badge>
              ))}
              <Badge variant="default" className="bg-white/15">
                {pkg.durationDays} {tCommon("days")} / {pkg.durationNights} {tCommon("nights")}
              </Badge>
            </div>
            <CompareButtonClient slug={pkg.slug} />
          </div>

          <h1 className="max-w-4xl font-serif text-3xl leading-tight font-bold sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-3xl leading-relaxed text-slate-200">{longDesc}</p>

          <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-slate-200">
            <span className="inline-flex items-center gap-1.5">
              <Plane className="h-4 w-4 text-[#E8B44A]" />
              {pkg.airline.name} ({pkg.airline.departureAirport}) ·{" "}
              {pkg.airline.isDirect ? tCommon("directFlight") : tCommon("transitFlight")} ·{" "}
              {pkg.airline.baggageKg}kg
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Star className="h-4 w-4 fill-[#E8B44A] text-[#E8B44A]" />
              {pkg.rating.toFixed(1)} ({pkg.reviewCount})
            </span>
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Booking Card */}
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Left 2 Columns */}
          <div className="space-y-8 lg:col-span-2">
            {/* License + 5 Pasti */}
            <div className="space-y-3 rounded-2xl border border-[#E8B44A]/50 bg-[#FDF8EF] p-5">
              <LicenseBadge ppiuNumber={settings.ppiuNumber} pihkNumber={settings.pihkNumber} />
              <div className="grid gap-2 pt-1 text-xs text-[#1D2D4A] sm:grid-cols-2">
                {[
                  tHome("fivePasti1"),
                  tHome("fivePasti2"),
                  tHome("fivePasti3"),
                  tHome("fivePasti4"),
                  tHome("fivePasti5"),
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2 font-medium">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#C8952A]" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Room-type Pricing Table */}
            <section className="rounded-2xl border border-[#DDE3EF] bg-white p-6">
              <h2 className="mb-4 font-serif text-2xl font-bold text-[#1D2D4A]">
                {locale === "en" ? "Room-Type Pricing" : "Pilihan Harga Tipe Kamar"}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {(
                  [
                    { key: "quad", label: tPkg("roomQuad"), price: pkg.pricing.quad },
                    { key: "triple", label: tPkg("roomTriple"), price: pkg.pricing.triple },
                    { key: "double", label: tPkg("roomDouble"), price: pkg.pricing.double },
                    pkg.pricing.single
                      ? { key: "single", label: tPkg("roomSingle"), price: pkg.pricing.single }
                      : null,
                  ].filter(Boolean) as Array<{ key: string; label: string; price: number }>
                ).map((r) => (
                  <div
                    key={r.key}
                    className="rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-4 text-center"
                  >
                    <div className="text-xs font-semibold text-[#64748B]">{r.label}</div>
                    <PriceDisplay
                      amount={r.price}
                      baseCurrency={pkg.baseCurrency}
                      className="mt-1 block text-lg text-[#1D2D4A]"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Departures */}
            <section id="departures" className="rounded-2xl border border-[#DDE3EF] bg-white p-6">
              <h2 className="mb-4 font-serif text-2xl font-bold text-[#1D2D4A]">
                {tPkg("departures")}
              </h2>
              <div className="space-y-4">
                {pkg.departures.map((dep) => (
                  <div
                    key={dep.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-semibold text-[#1D2D4A]">
                        <Calendar className="h-4 w-4 text-[#C8952A]" />
                        <span>
                          {formatWibDate(dep.departureDate, locale)} -{" "}
                          {formatWibDate(dep.returnDate, locale)}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-[#C8952A]">
                        {formatHijriDate(dep.departureDate, locale)}
                      </div>
                      <div className="text-xs text-[#64748B]">
                        {dep.flightNumberOutbound} / {dep.flightNumberReturn} ·{" "}
                        {dep.departureAirport}
                      </div>
                    </div>

                    <div className="sm:w-44">
                      <SeatsLeftBar
                        quota={dep.seats.quota}
                        available={dep.seats.available}
                        status={dep.status}
                        compact
                      />
                    </div>

                    <div className="shrink-0">
                      <Button
                        asChild
                        variant={dep.seats.available > 0 ? "gold" : "outline"}
                        size="sm"
                      >
                        <Link
                          href={{
                            pathname: "/book/[departureId]",
                            params: { departureId: dep.id },
                          }}
                          data-testid={`book-dep-${dep.id}`}
                        >
                          {dep.seats.available > 0 ? tCommon("bookNow") : tCommon("waitlist")}
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Hotels */}
            <section className="rounded-2xl border border-[#DDE3EF] bg-white p-6">
              <h2 className="mb-4 font-serif text-2xl font-bold text-[#1D2D4A]">
                {tPkg("hotels")}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {pkg.hotels.map((h) => (
                  <HotelDistanceBadge key={`${h.city}-${h.name}`} hotel={h} />
                ))}
              </div>
            </section>

            {/* Itinerary Timeline */}
            <section className="rounded-2xl border border-[#DDE3EF] bg-white p-6">
              <h2 className="mb-5 font-serif text-2xl font-bold text-[#1D2D4A]">
                {tPkg("itinerary")}
              </h2>
              <ol className="relative space-y-6 border-l-2 border-[#C8952A]/40 pl-6">
                {pkg.itinerary.map((day) => (
                  <li key={day.day} className="relative">
                    <span className="absolute -left-[33px] flex h-6 w-6 items-center justify-center rounded-full bg-[#1D2D4A] text-[11px] font-bold text-[#E8B44A] ring-4 ring-white">
                      {day.day}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-base font-bold text-[#1D2D4A]">
                        {getLocalizedText(day.title, locale)}
                      </h3>
                      <Badge variant="muted">{day.city}</Badge>
                      {day.isSaudiDay && (
                        <Badge variant="goldPale" className="text-[10px]">
                          <Clock className="h-3 w-3" /> AST (UTC+3)
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
                      {getLocalizedText(day.description, locale)}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            {/* Inclusions & Exclusions */}
            <section className="grid gap-6 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#DDE3EF] bg-white p-6">
                <h2 className="mb-4 font-serif text-xl font-bold text-[#1D2D4A]">
                  {tPkg("inclusions")}
                </h2>
                <ul className="space-y-2.5 text-sm text-[#1A1A2E]">
                  {pkg.inclusions.map((inc, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1E8449]" />
                      <span>{getLocalizedText(inc, locale)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-[#DDE3EF] bg-white p-6">
                <h2 className="mb-4 font-serif text-xl font-bold text-[#1D2D4A]">
                  {tPkg("exclusions")}
                </h2>
                <ul className="space-y-2.5 text-sm text-[#64748B]">
                  {pkg.exclusions.map((exc, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C0392B]" />
                      <span>{getLocalizedText(exc, locale)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Document Checklist & Cancellation Policy */}
            <section className="grid gap-6 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#DDE3EF] bg-white p-6">
                <h2 className="mb-4 font-serif text-xl font-bold text-[#1D2D4A]">
                  {tPkg("documentChecklist")}
                </h2>
                <ul className="space-y-2.5 text-sm">
                  {pkg.documentChecklist.map((doc) => (
                    <li key={doc.type} className="flex items-start gap-2">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#C8952A]" />
                      <div>
                        <span className="font-medium text-[#1D2D4A]">
                          {getLocalizedText(doc.label, locale)}
                        </span>
                        {doc.required && (
                          <span className="ml-1.5 text-[11px] font-semibold text-[#C0392B]">*</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-[#DDE3EF] bg-white p-6">
                <h2 className="mb-4 font-serif text-xl font-bold text-[#1D2D4A]">
                  {tPkg("cancellationPolicy")}
                </h2>
                <ul className="space-y-2.5 text-sm text-[#64748B]">
                  {pkg.cancellationPolicy.map((tier, idx) => (
                    <li key={idx} className="rounded-xl bg-[#F7F8FC] p-3">
                      {getLocalizedText(tier.description, locale)}
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Reviews */}
            {reviews.length > 0 && (
              <section className="rounded-2xl border border-[#DDE3EF] bg-white p-6">
                <h2 className="mb-4 font-serif text-2xl font-bold text-[#1D2D4A]">
                  {locale === "en" ? "Verified Pilgrim Reviews" : "Ulasan Jamaah Terverifikasi"}
                </h2>
                <div className="space-y-4">
                  {reviews.map((r) => (
                    <div key={r.id} className="rounded-xl bg-[#F7F8FC] p-4">
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-semibold text-[#1D2D4A]">
                          {r.authorName} ·{" "}
                          <span className="font-normal text-[#64748B]">{r.authorCity}</span>
                        </div>
                        <div className="flex text-[#C8952A]">
                          {Array.from({ length: r.rating }).map((_, idx) => (
                            <Star key={idx} className="h-3.5 w-3.5 fill-[#C8952A]" />
                          ))}
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-[#1A1A2E]">
                        {getLocalizedText(r.comment, locale)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Sticky Booking Card */}
          <aside className="lg:col-span-1">
            <div className="sticky top-24 space-y-5 rounded-2xl border border-[#DDE3EF] bg-white p-6 shadow-[0_4px_24px_rgba(29,45,74,0.1)]">
              <div>
                <div className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">
                  {tCommon("from")} (Quad)
                </div>
                <PriceDisplay
                  amount={pkg.minQuadPrice}
                  baseCurrency={pkg.baseCurrency}
                  className="mt-1 block text-3xl text-[#1D2D4A]"
                  showFxHint
                />
                <div className="mt-1 text-xs text-[#64748B]">
                  {locale === "en" ? "Down Payment (DP) from:" : "Uang Muka (DP) mulai:"}{" "}
                  <PriceDisplay
                    amount={
                      pkg.dpRule.mode === "fixed_per_pax"
                        ? pkg.dpRule.amount
                        : Math.round((pkg.pricing.quad * pkg.dpRule.amount) / 100)
                    }
                    baseCurrency={pkg.baseCurrency}
                    className="text-sm text-[#C8952A]"
                  />
                </div>
              </div>

              {firstOpenDep && (
                <div className="space-y-2.5 rounded-xl bg-[#F7F8FC] p-4">
                  <div className="text-xs font-semibold text-[#64748B]">
                    {locale === "en" ? "Nearest Available Departure" : "Keberangkatan Terdekat"}
                  </div>
                  <div className="text-sm font-semibold text-[#1D2D4A]">
                    {formatWibDate(firstOpenDep.departureDate, locale)}
                  </div>
                  <div className="text-xs text-[#C8952A]">
                    {formatHijriDate(firstOpenDep.departureDate, locale)}
                  </div>
                  <SeatsLeftBar
                    quota={firstOpenDep.seats.quota}
                    available={firstOpenDep.seats.available}
                    status={firstOpenDep.status}
                    compact
                  />
                </div>
              )}

              {firstOpenDep && (
                <Button asChild variant="gold" size="lg" className="w-full">
                  <Link
                    href={{
                      pathname: "/book/[departureId]",
                      params: { departureId: firstOpenDep.id },
                    }}
                  >
                    {tCommon("bookNow")}
                  </Link>
                </Button>
              )}

              <Button asChild variant="outline" className="w-full">
                <a href="#departures">{tCommon("chooseDeparture")}</a>
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
