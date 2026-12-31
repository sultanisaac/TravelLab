import { convertMoney } from "@/lib/money";
import type { PackageSummary } from "@/server/services/catalog.service";

export interface CompareHighlights {
  lowestQuadPriceSlug: string | null;
  closestMakkahHotelSlug: string | null;
  closestMadinahHotelSlug: string | null;
}

export function computeCompareHighlights(
  packages: PackageSummary[],
  fxRate: number,
): CompareHighlights {
  if (packages.length === 0) {
    return {
      lowestQuadPriceSlug: null,
      closestMakkahHotelSlug: null,
      closestMadinahHotelSlug: null,
    };
  }

  let lowestQuadPriceSlug: string | null = null;
  let minIdr = Infinity;
  let closestMakkahHotelSlug: string | null = null;
  let minMakkahDist = Infinity;
  let closestMadinahHotelSlug: string | null = null;
  let minMadinahDist = Infinity;

  for (const pkg of packages) {
    const idr = convertMoney(pkg.pricing.quad, pkg.baseCurrency, "IDR", fxRate);
    if (idr < minIdr) {
      minIdr = idr;
      lowestQuadPriceSlug = pkg.slug;
    }

    const makkah = pkg.hotels.find((h) => h.city.toLowerCase() === "makkah");
    if (makkah?.distanceMeters !== undefined && makkah.distanceMeters < minMakkahDist) {
      minMakkahDist = makkah.distanceMeters;
      closestMakkahHotelSlug = pkg.slug;
    }

    const madinah = pkg.hotels.find((h) => h.city.toLowerCase() === "madinah");
    if (madinah?.distanceMeters !== undefined && madinah.distanceMeters < minMadinahDist) {
      minMadinahDist = madinah.distanceMeters;
      closestMadinahHotelSlug = pkg.slug;
    }
  }

  return {
    lowestQuadPriceSlug,
    closestMakkahHotelSlug,
    closestMadinahHotelSlug,
  };
}

export function allValuesEqual(values: string[]): boolean {
  if (values.length <= 1) return true;
  const first = values[0];
  return values.every((v) => v === first);
}
