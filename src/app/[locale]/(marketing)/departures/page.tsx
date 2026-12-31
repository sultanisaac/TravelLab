import React from "react";
import { Calendar } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { listUpcomingDepartures } from "@/server/services/catalog.service";
import { PriceDisplay } from "@/components/shared/price-display";
import { SeatsLeftBar } from "@/components/marketing/seats-left-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatHijriDate, formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export default async function DeparturesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [tNav, tCommon, departures] = await Promise.all([
    getTranslations("nav"),
    getTranslations("common"),
    listUpcomingDepartures(),
  ]);

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">
            {tNav("departures")}
          </h1>
          <p className="mt-2 text-[#64748B]">
            {locale === "en"
              ? "Live schedule of all upcoming Umrah, Hajj, and Halal Tour departures with real-time seat availability."
              : "Jadwal lengkap seluruh keberangkatan Umroh, Haji, dan Tour Halal dengan sisa kursi real-time."}
          </p>
        </div>

        <div className="space-y-4">
          {departures.map((dep) => (
            <div
              key={dep.id}
              className="flex flex-col justify-between gap-5 rounded-2xl border border-[#DDE3EF] bg-white p-5 shadow-xs lg:flex-row lg:items-center"
            >
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="gold">
                    {dep.package?.category === "umrah"
                      ? tNav("umrah")
                      : dep.package?.category === "hajj"
                        ? tNav("hajj")
                        : tNav("halalTour")}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D2D4A]">
                    <Calendar className="h-3.5 w-3.5 text-[#C8952A]" />
                    {formatWibDate(dep.departureDate, locale)} -{" "}
                    {formatWibDate(dep.returnDate, locale)}
                  </span>
                  <span className="text-xs font-medium text-[#C8952A]">
                    ({formatHijriDate(dep.departureDate, locale)})
                  </span>
                </div>
                <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
                  {dep.package ? (
                    <Link
                      href={{ pathname: "/packages/[slug]", params: { slug: dep.package.slug } }}
                      className="hover:text-[#C8952A]"
                    >
                      {getLocalizedText(dep.package.title, locale)}
                    </Link>
                  ) : (
                    dep.packageId
                  )}
                </h2>
                <div className="text-xs text-[#64748B]">
                  {dep.package?.airline.name} · {dep.flightNumberOutbound} · {dep.departureAirport}
                </div>
              </div>

              <div className="lg:w-52">
                <SeatsLeftBar
                  quota={dep.seats.quota}
                  available={dep.seats.available}
                  status={dep.status}
                />
              </div>

              <div className="flex shrink-0 items-center justify-between gap-4 lg:justify-end">
                {dep.package && (
                  <div className="text-right">
                    <div className="text-[11px] text-[#64748B]">{tCommon("from")}</div>
                    <PriceDisplay
                      amount={dep.priceOverride?.quad ?? dep.package.pricing.quad}
                      baseCurrency={dep.package.baseCurrency}
                      className="text-lg text-[#1D2D4A]"
                    />
                  </div>
                )}
                <Button asChild variant={dep.seats.available > 0 ? "gold" : "outline"} size="sm">
                  <Link href={{ pathname: "/book/[departureId]", params: { departureId: dep.id } }}>
                    {dep.seats.available > 0 ? tCommon("bookNow") : tCommon("waitlist")}
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
