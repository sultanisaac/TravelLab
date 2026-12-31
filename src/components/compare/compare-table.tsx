"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, X, Copy, Share2, Star, Plus, Sparkles, Plane, ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useCompare, useCurrency } from "@/components/providers/app-providers";
import { PriceDisplay } from "@/components/shared/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form-controls";
import { allValuesEqual, computeCompareHighlights } from "@/lib/compare";
import { formatWibDate } from "@/lib/dates";
import { splitInstallments } from "@/lib/money";
import { cn, formatWhatsAppUrl, getLocalizedText } from "@/lib/utils";
import type { PackageSummary } from "@/server/services/catalog.service";

export function CompareTable({
  allPackages,
  initialSlugs,
  whatsappNumber,
}: {
  allPackages: PackageSummary[];
  initialSlugs: string[];
  whatsappNumber: string;
}) {
  const locale = useLocale();
  const t = useTranslations("compare");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const { fxRate } = useCurrency();
  const { slugs: contextSlugs, addSlug, removeSlug } = useCompare();

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    initialSlugs.length > 0 ? initialSlugs.slice(0, 4) : [],
  );
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [copied, setCopied] = useState(false);
  const [addSelection, setAddSelection] = useState("");

  // If URL had no ?p= param, pull from localStorage compare context on mount
  useEffect(() => {
    if (initialSlugs.length === 0 && contextSlugs.length > 0) {
      setSelectedSlugs(contextSlugs.slice(0, 4));
      router.replace({ pathname: "/compare", query: { p: contextSlugs.slice(0, 4).join(",") } });
    }
  }, [initialSlugs.length, contextSlugs, router]);

  const updateSlugs = (next: string[]) => {
    const clean = next.slice(0, 4);
    setSelectedSlugs(clean);
    if (clean.length > 0) {
      router.replace({ pathname: "/compare", query: { p: clean.join(",") } });
    } else {
      router.replace("/compare");
    }
  };

  const handleAdd = (slug: string) => {
    if (!slug || selectedSlugs.includes(slug) || selectedSlugs.length >= 4) return;
    addSlug(slug);
    updateSlugs([...selectedSlugs, slug]);
    setAddSelection("");
  };

  const handleRemove = (slug: string) => {
    removeSlug(slug);
    updateSlugs(selectedSlugs.filter((s) => s !== slug));
  };

  const packages = useMemo(
    () =>
      selectedSlugs
        .map((s) => allPackages.find((p) => p.slug === s))
        .filter((p): p is PackageSummary => p !== undefined),
    [selectedSlugs, allPackages],
  );

  const availableToAdd = useMemo(
    () => allPackages.filter((p) => !selectedSlugs.includes(p.slug)),
    [allPackages, selectedSlugs],
  );

  const highlights = useMemo(() => computeCompareHighlights(packages, fxRate), [packages, fxRate]);

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const whatsappShareUrl = useMemo(() => {
    const names = packages.map((p) => getLocalizedText(p.title, locale)).join(", ");
    const msg =
      locale === "en"
        ? `Assalamu'alaikum TravelLab, I am comparing these packages: ${names}. Could you help me choose?`
        : `Assalamu'alaikum TravelLab, saya sedang membandingkan paket: ${names}. Mohon bantuannya memilih yang terbaik.`;
    return formatWhatsAppUrl(whatsappNumber, msg);
  }, [packages, locale, whatsappNumber]);

  const inclusionKeys: Array<{
    key: keyof PackageSummary["inclusionFlags"];
    label: { id: string; en: string };
  }> = [
    { key: "visa", label: { id: "Visa Resmi", en: "Official Visa" } },
    { key: "ticket", label: { id: "Tiket Pesawat PP", en: "Round-Trip Flight" } },
    { key: "hotel", label: { id: "Hotel Akomodasi", en: "Hotel Accommodation" } },
    { key: "meals", label: { id: "Makan Fullboard", en: "Fullboard Meals" } },
    { key: "muthawwif", label: { id: "Muthawwif / Pembimbing", en: "Muthawwif / Guide" } },
    {
      key: "haramainTrain",
      label: { id: "Kereta Cepat Haramain", en: "Haramain High-Speed Rail" },
    },
    { key: "cityTour", label: { id: "City Tour & Ziarah", en: "City Tour & Ziarah" } },
    { key: "zamzam", label: { id: "Air Zamzam 5L", en: "5L Zamzam Water" } },
    { key: "kit", label: { id: "Perlengkapan Kit", en: "Travel Kit" } },
    { key: "insurance", label: { id: "Asuransi Perjalanan", en: "Travel Insurance" } },
  ];

  const shouldHideRow = (values: string[]) => differencesOnly && allValuesEqual(values);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DDE3EF] bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          {selectedSlugs.length < 4 && (
            <div className="flex items-center gap-2">
              <Select
                value={addSelection}
                onChange={(e) => setAddSelection(e.target.value)}
                aria-label="Add package to comparison"
                className="w-60"
              >
                <option value="">
                  {locale === "en" ? "+ Add package (max 4)" : "+ Tambah paket (maks 4)"}
                </option>
                {availableToAdd.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {getLocalizedText(p.title, locale)}
                  </option>
                ))}
              </Select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleAdd(addSelection)}
                disabled={!addSelection}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          )}

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#1D2D4A]">
            <input
              type="checkbox"
              checked={differencesOnly}
              onChange={(e) => setDifferencesOnly(e.target.checked)}
              data-testid="differences-only-toggle"
              className="h-4 w-4 accent-[#C8952A]"
            />
            <span>{t("differencesOnly")}</span>
          </label>
        </div>

        {packages.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={copyShareLink}>
              <Copy className="h-4 w-4" />
              <span>{copied ? t("linkCopied") : t("shareLink")}</span>
            </Button>
            <Button asChild variant="success" size="sm">
              <a href={whatsappShareUrl} target="_blank" rel="noopener noreferrer">
                <Share2 className="h-4 w-4" />
                <span>{t("sendWhatsapp")}</span>
              </a>
            </Button>
          </div>
        )}
      </div>

      {/* Empty State */}
      {packages.length === 0 ? (
        <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-12 text-center">
          <h2 className="font-serif text-2xl font-bold text-[#1D2D4A]">{t("emptyTitle")}</h2>
          <p className="mx-auto max-w-md text-sm text-[#64748B]">{t("emptyDesc")}</p>
          <Button asChild variant="gold">
            <Link href="/packages">{locale === "en" ? "Browse Packages" : "Jelajahi Paket"}</Link>
          </Button>
        </div>
      ) : (
        /* Accessible Comparison Table */
        <div className="overflow-x-auto rounded-2xl border border-[#DDE3EF] bg-white shadow-sm">
          <table
            className="w-full min-w-[680px] border-collapse text-sm"
            data-testid="compare-table"
          >
            <thead className="sticky top-0 z-10 bg-[#1D2D4A] text-white">
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-20 w-48 bg-[#1D2D4A] p-4 text-left font-serif text-base font-bold"
                >
                  {locale === "en" ? "Specification" : "Spesifikasi"}
                </th>
                {packages.map((pkg) => (
                  <th
                    key={pkg.id}
                    scope="col"
                    className="min-w-[220px] border-l border-white/10 p-4 text-left align-top"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-serif text-base leading-snug font-bold">
                          {getLocalizedText(pkg.title, locale)}
                        </div>
                        <div className="mt-1 text-xs text-[#E8B44A]">
                          {pkg.durationDays} {tCommon("days")} · {pkg.baseCurrency}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemove(pkg.slug)}
                        aria-label={`Remove ${pkg.slug}`}
                        className="cursor-pointer rounded-full p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE3EF]">
              {/* Price Quad */}
              {!shouldHideRow(packages.map((p) => `${p.baseCurrency}-${p.pricing.quad}`)) && (
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-[#F7F8FC] p-4 text-left font-semibold text-[#1D2D4A]"
                  >
                    {t("rows.priceQuad")}
                  </th>
                  {packages.map((pkg) => {
                    const isBest = highlights.lowestQuadPriceSlug === pkg.slug;
                    return (
                      <td
                        key={pkg.id}
                        className={cn(
                          "border-l border-[#DDE3EF] p-4",
                          isBest && "bg-[#FDF8EF] ring-1 ring-[#E8B44A]/60 ring-inset",
                        )}
                      >
                        {isBest && (
                          <Badge variant="gold" className="mb-1.5 text-[10px]">
                            <Sparkles className="h-3 w-3" /> {t("bestValue")}
                          </Badge>
                        )}
                        <PriceDisplay
                          amount={pkg.pricing.quad}
                          baseCurrency={pkg.baseCurrency}
                          className="block text-lg text-[#1D2D4A]"
                        />
                      </td>
                    );
                  })}
                </tr>
              )}

              {/* Price Triple */}
              {!shouldHideRow(packages.map((p) => `${p.baseCurrency}-${p.pricing.triple}`)) && (
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-[#F7F8FC] p-4 text-left font-semibold text-[#1D2D4A]"
                  >
                    {t("rows.priceTriple")}
                  </th>
                  {packages.map((pkg) => (
                    <td key={pkg.id} className="border-l border-[#DDE3EF] p-4">
                      <PriceDisplay
                        amount={pkg.pricing.triple}
                        baseCurrency={pkg.baseCurrency}
                        className="text-[#1D2D4A]"
                      />
                    </td>
                  ))}
                </tr>
              )}

              {/* Price Double */}
              {!shouldHideRow(packages.map((p) => `${p.baseCurrency}-${p.pricing.double}`)) && (
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-[#F7F8FC] p-4 text-left font-semibold text-[#1D2D4A]"
                  >
                    {t("rows.priceDouble")}
                  </th>
                  {packages.map((pkg) => (
                    <td key={pkg.id} className="border-l border-[#DDE3EF] p-4">
                      <PriceDisplay
                        amount={pkg.pricing.double}
                        baseCurrency={pkg.baseCurrency}
                        className="text-[#1D2D4A]"
                      />
                    </td>
                  ))}
                </tr>
              )}

              {/* DP & Installment */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 bg-[#F7F8FC] p-4 text-left font-semibold text-[#1D2D4A]"
                >
                  {t("rows.dpAmount")} / {t("rows.installmentEst")}
                </th>
                {packages.map((pkg) => {
                  const dp =
                    pkg.dpRule.mode === "fixed_per_pax"
                      ? pkg.dpRule.amount
                      : Math.round((pkg.pricing.quad * pkg.dpRule.amount) / 100);
                  const monthly = splitInstallments(Math.max(0, pkg.pricing.quad - dp), 6)[0] ?? 0;
                  return (
                    <td key={pkg.id} className="space-y-1 border-l border-[#DDE3EF] p-4">
                      <div>
                        <span className="text-xs text-[#64748B]">DP: </span>
                        <PriceDisplay
                          amount={dp}
                          baseCurrency={pkg.baseCurrency}
                          className="text-sm text-[#1D2D4A]"
                        />
                      </div>
                      <div className="text-xs text-[#64748B]">
                        {locale === "en" ? "Installment ~" : "Cicilan mulai "}
                        <PriceDisplay
                          amount={monthly}
                          baseCurrency={pkg.baseCurrency}
                          className="text-xs text-[#C8952A]"
                        />
                        {locale === "en" ? " /mo (6x)" : " /bln (6x)"}
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Duration */}
              {!shouldHideRow(packages.map((p) => String(p.durationDays))) && (
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-[#F7F8FC] p-4 text-left font-semibold text-[#1D2D4A]"
                  >
                    {t("rows.duration")}
                  </th>
                  {packages.map((pkg) => (
                    <td key={pkg.id} className="border-l border-[#DDE3EF] p-4">
                      {pkg.durationDays} {tCommon("days")} / {pkg.durationNights}{" "}
                      {tCommon("nights")}
                    </td>
                  ))}
                </tr>
              )}

              {/* Airline */}
              {!shouldHideRow(packages.map((p) => `${p.airline.name}-${p.airline.isDirect}`)) && (
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-[#F7F8FC] p-4 text-left font-semibold text-[#1D2D4A]"
                  >
                    {t("rows.airline")}
                  </th>
                  {packages.map((pkg) => (
                    <td
                      key={pkg.id}
                      className={cn(
                        "border-l border-[#DDE3EF] p-4",
                        pkg.airline.isDirect && "bg-[#FDF8EF]/60",
                      )}
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-[#1D2D4A]">
                        <Plane className="h-4 w-4 text-[#C8952A]" />
                        <span>{pkg.airline.name}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-[#64748B]">
                        <Badge
                          variant={pkg.airline.isDirect ? "success" : "muted"}
                          className="text-[10px]"
                        >
                          {pkg.airline.isDirect ? t("direct") : tCommon("transitFlight")}
                        </Badge>
                        <span>
                          {pkg.airline.departureAirport} · {pkg.airline.baggageKg}kg
                        </span>
                      </div>
                    </td>
                  ))}
                </tr>
              )}

              {/* Next Departure */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 bg-[#F7F8FC] p-4 text-left font-semibold text-[#1D2D4A]"
                >
                  {t("rows.nextDeparture")}
                </th>
                {packages.map((pkg) => (
                  <td key={pkg.id} className="border-l border-[#DDE3EF] p-4">
                    {pkg.nextDeparture ? (
                      <div>
                        <div className="font-semibold text-[#1D2D4A]">
                          {formatWibDate(pkg.nextDeparture.departureDate, locale)}
                        </div>
                        <div className="text-xs text-[#1E8449]">
                          {tCommon("seatsLeft", { count: pkg.nextDeparture.seats.available })}
                        </div>
                      </div>
                    ) : (
                      "-"
                    )}
                  </td>
                ))}
              </tr>

              {/* Makkah Hotel */}
              {!shouldHideRow(
                packages.map((p) => p.hotels.find((h) => h.city === "Makkah")?.name ?? "-"),
              ) && (
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-[#F7F8FC] p-4 text-left font-semibold text-[#1D2D4A]"
                  >
                    {t("rows.makkahHotel")}
                  </th>
                  {packages.map((pkg) => {
                    const h = pkg.hotels.find((x) => x.city === "Makkah");
                    const isClosest = highlights.closestMakkahHotelSlug === pkg.slug;
                    return (
                      <td
                        key={pkg.id}
                        className={cn(
                          "border-l border-[#DDE3EF] p-4",
                          isClosest && "bg-[#FDF8EF] ring-1 ring-[#E8B44A]/60 ring-inset",
                        )}
                      >
                        {h ? (
                          <div>
                            {isClosest && (
                              <Badge variant="gold" className="mb-1 text-[10px]">
                                {t("closestHotel")}
                              </Badge>
                            )}
                            <div className="font-semibold text-[#1D2D4A]">{h.name}</div>
                            <div className="text-xs text-[#64748B]">
                              {h.stars}* · {h.distanceMeters}m · {h.nights}N
                            </div>
                          </div>
                        ) : (
                          "-"
                        )}
                      </td>
                    );
                  })}
                </tr>
              )}

              {/* Madinah Hotel */}
              {!shouldHideRow(
                packages.map((p) => p.hotels.find((h) => h.city === "Madinah")?.name ?? "-"),
              ) && (
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 bg-[#F7F8FC] p-4 text-left font-semibold text-[#1D2D4A]"
                  >
                    {t("rows.madinahHotel")}
                  </th>
                  {packages.map((pkg) => {
                    const h = pkg.hotels.find((x) => x.city === "Madinah");
                    const isClosest = highlights.closestMadinahHotelSlug === pkg.slug;
                    return (
                      <td
                        key={pkg.id}
                        className={cn(
                          "border-l border-[#DDE3EF] p-4",
                          isClosest && "bg-[#FDF8EF] ring-1 ring-[#E8B44A]/60 ring-inset",
                        )}
                      >
                        {h ? (
                          <div>
                            {isClosest && (
                              <Badge variant="gold" className="mb-1 text-[10px]">
                                {t("closestHotel")}
                              </Badge>
                            )}
                            <div className="font-semibold text-[#1D2D4A]">{h.name}</div>
                            <div className="text-xs text-[#64748B]">
                              {h.stars}* · {h.distanceMeters}m · {h.nights}N
                            </div>
                          </div>
                        ) : (
                          "-"
                        )}
                      </td>
                    );
                  })}
                </tr>
              )}

              {/* Inclusions */}
              {inclusionKeys.map((inc) => {
                const vals = packages.map((p) => String(p.inclusionFlags[inc.key]));
                if (shouldHideRow(vals)) return null;
                return (
                  <tr key={inc.key}>
                    <th
                      scope="row"
                      className="sticky left-0 bg-[#F7F8FC] px-4 py-3 text-left text-xs font-medium text-[#1D2D4A]"
                    >
                      {getLocalizedText(inc.label, locale)}
                    </th>
                    {packages.map((pkg) => {
                      const yes = pkg.inclusionFlags[inc.key];
                      return (
                        <td key={pkg.id} className="border-l border-[#DDE3EF] px-4 py-3">
                          {yes ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1E8449]/15 text-[#1E8449]">
                              <Check className="h-4 w-4" />
                            </span>
                          ) : (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F0F2F7] text-[#64748B]">
                              <X className="h-4 w-4" />
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {/* Rating */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 bg-[#F7F8FC] p-4 text-left font-semibold text-[#1D2D4A]"
                >
                  {t("rows.rating")}
                </th>
                {packages.map((pkg) => (
                  <td key={pkg.id} className="border-l border-[#DDE3EF] p-4">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#1D2D4A]">
                      <Star className="h-4 w-4 fill-[#C8952A] text-[#C8952A]" />
                      {pkg.rating.toFixed(1)} ({pkg.reviewCount})
                    </span>
                  </td>
                ))}
              </tr>

              {/* Action CTA row */}
              <tr className="bg-[#F7F8FC]">
                <th
                  scope="row"
                  className="sticky left-0 bg-[#F7F8FC] p-4 text-left font-semibold text-[#1D2D4A]"
                >
                  {tCommon("chooseDeparture")}
                </th>
                {packages.map((pkg) => {
                  const openDep =
                    pkg.departures.find((d) => d.seats.available > 0) ?? pkg.nextDeparture;
                  return (
                    <td key={pkg.id} className="border-l border-[#DDE3EF] p-4">
                      {openDep ? (
                        <Button asChild variant="gold" size="sm" className="w-full">
                          <Link
                            href={{
                              pathname: "/book/[departureId]",
                              params: { departureId: openDep.id },
                            }}
                            data-testid={`compare-book-${pkg.slug}`}
                          >
                            <span>{tCommon("chooseDeparture")}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      ) : (
                        <Button asChild variant="outline" size="sm" className="w-full">
                          <Link href={{ pathname: "/packages/[slug]", params: { slug: pkg.slug } }}>
                            {tCommon("viewDetails")}
                          </Link>
                        </Button>
                      )}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
