"use client";

import React, { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { PackageCard } from "@/components/marketing/package-card";
import { useCurrency } from "@/components/providers/app-providers";
import { convertMoney } from "@/lib/money";
import { Input, Select } from "@/components/ui/form-controls";
import { Button } from "@/components/ui/button";
import type { PackageSummary } from "@/server/services/catalog.service";
import type { PackageCategory } from "@/types/schemas";

export function PackageCatalogView({
  packages,
  fixedCategory,
  initialQuery,
}: {
  packages: PackageSummary[];
  fixedCategory?: PackageCategory;
  initialQuery?: {
    category?: string;
    month?: string;
    city?: string;
    budget?: string;
  };
}) {
  const locale = useLocale();
  const t = useTranslations("packages");
  const tCommon = useTranslations("common");
  const tNav = useTranslations("nav");
  const { fxRate } = useCurrency();

  const [category, setCategory] = useState(fixedCategory ?? initialQuery?.category ?? "");
  const [month, setMonth] = useState(initialQuery?.month ?? "");
  const [city, setCity] = useState(initialQuery?.city ?? "");
  const [budget, setBudget] = useState(initialQuery?.budget ?? "");
  const [airline, setAirline] = useState("");
  const [baseCurrency, setBaseCurrency] = useState("");
  const [minStars, setMinStars] = useState("");
  const [duration, setDuration] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recommended");

  const airlines = useMemo(
    () => Array.from(new Set(packages.map((p) => p.airline.name))).sort(),
    [packages],
  );

  const filtered = useMemo(() => {
    let list = [...packages];
    if (category) list = list.filter((p) => p.category === category);
    if (month)
      list = list.filter((p) => p.departures.some((d) => d.departureDate.startsWith(month)));
    if (city) list = list.filter((p) => p.airline.departureAirport === city);
    if (airline) list = list.filter((p) => p.airline.name === airline);
    if (baseCurrency) list = list.filter((p) => p.baseCurrency === baseCurrency);
    if (minStars) list = list.filter((p) => p.maxHotelStars >= Number(minStars));
    if (duration === "short") list = list.filter((p) => p.durationDays <= 9);
    if (duration === "medium")
      list = list.filter((p) => p.durationDays >= 10 && p.durationDays <= 14);
    if (duration === "long") list = list.filter((p) => p.durationDays >= 15);
    if (budget) {
      const maxIdr = Number(budget);
      list = list.filter(
        (p) => convertMoney(p.minQuadPrice, p.baseCurrency, "IDR", fxRate) <= maxIdr,
      );
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.id.toLowerCase().includes(q) ||
          p.title.en.toLowerCase().includes(q) ||
          p.cities.some((c) => c.toLowerCase().includes(q)),
      );
    }

    list.sort((a, b) => {
      if (sort === "price_asc") {
        return (
          convertMoney(a.minQuadPrice, a.baseCurrency, "IDR", fxRate) -
          convertMoney(b.minQuadPrice, b.baseCurrency, "IDR", fxRate)
        );
      }
      if (sort === "price_desc") {
        return (
          convertMoney(b.minQuadPrice, b.baseCurrency, "IDR", fxRate) -
          convertMoney(a.minQuadPrice, a.baseCurrency, "IDR", fxRate)
        );
      }
      if (sort === "duration_asc") return a.durationDays - b.durationDays;
      return a.sortOrder - b.sortOrder;
    });
    return list;
  }, [
    packages,
    category,
    month,
    city,
    airline,
    baseCurrency,
    minStars,
    duration,
    budget,
    search,
    sort,
    fxRate,
  ]);

  const resetFilters = () => {
    if (!fixedCategory) setCategory("");
    setMonth("");
    setCity("");
    setBudget("");
    setAirline("");
    setBaseCurrency("");
    setMinStars("");
    setDuration("");
    setSearch("");
    setSort("recommended");
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#DDE3EF] bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#1D2D4A]">
            <SlidersHorizontal className="h-4 w-4 text-[#C8952A]" />
            <span>
              {tCommon("filter")} ({filtered.length})
            </span>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
            {tCommon("reset")}
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
          <Input
            placeholder={locale === "en" ? "Search package or city..." : "Cari paket atau kota..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {!fixedCategory && (
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label={t("filterCategory")}
            >
              <option value="">
                {t("filterCategory")}: {tCommon("all")}
              </option>
              <option value="umrah">{tNav("umrah")}</option>
              <option value="hajj">{tNav("hajj")}</option>
              <option value="halal-tour">{tNav("halalTour")}</option>
            </Select>
          )}

          <Select
            value={airline}
            onChange={(e) => setAirline(e.target.value)}
            aria-label={t("filterAirline")}
          >
            <option value="">
              {t("filterAirline")}: {tCommon("all")}
            </option>
            {airlines.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>

          <Select
            value={baseCurrency}
            onChange={(e) => setBaseCurrency(e.target.value)}
            aria-label={t("filterCurrency")}
          >
            <option value="">
              {t("filterCurrency")}: {tCommon("all")}
            </option>
            <option value="IDR">IDR</option>
            <option value="USD">USD</option>
          </Select>

          <Select
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            aria-label={t("filterDuration")}
          >
            <option value="">
              {t("filterDuration")}: {tCommon("all")}
            </option>
            <option value="short">{locale === "en" ? "Up to 9 days" : "Hingga 9 hari"}</option>
            <option value="medium">
              {locale === "en" ? "10 to 14 days" : "10 hingga 14 hari"}
            </option>
            <option value="long">{locale === "en" ? "15+ days" : "15+ hari"}</option>
          </Select>

          <Select
            value={minStars}
            onChange={(e) => setMinStars(e.target.value)}
            aria-label={t("filterStars")}
          >
            <option value="">
              {t("filterStars")}: {tCommon("all")}
            </option>
            <option value="5">5 Star</option>
            <option value="4">4+ Star</option>
          </Select>

          <Select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-label={t("filterCity")}
          >
            <option value="">
              {t("filterCity")}: {tCommon("all")}
            </option>
            <option value="CGK">CGK (Jakarta)</option>
            <option value="SUB">SUB (Surabaya)</option>
          </Select>

          <Input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            aria-label="Departure month"
          />

          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t("sortBy")}>
            <option value="recommended">{t("sortRecommended")}</option>
            <option value="price_asc">{t("sortPriceLow")}</option>
            <option value="price_desc">{t("sortPriceHigh")}</option>
            <option value="duration_asc">{t("sortDuration")}</option>
          </Select>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-12 text-center text-[#64748B]">
          {tCommon("noResults")}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg} />
          ))}
        </div>
      )}
    </div>
  );
}
