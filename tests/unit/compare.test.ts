import { describe, it, expect } from "vitest";
import { allValuesEqual, computeCompareHighlights } from "@/lib/compare";
import { SEED_PACKAGES } from "@/server/seed/packages";
import type { PackageSummary } from "@/server/services/catalog.service";

function toSummary(idx: number): PackageSummary {
  const pkg = SEED_PACKAGES[idx]!;
  return {
    ...pkg,
    departures: [],
    nextDeparture: null,
    minQuadPrice: pkg.pricing.quad,
    maxHotelStars: 5,
  };
}

describe("comparison highlights and difference detection", () => {
  it("identifies lowest quad price and closest Makkah/Madinah hotels across IDR and USD", () => {
    const sample = [toSummary(0), toSummary(2), toSummary(4)]; // 31.5M, 38.9M, US$3350 (~54.6M)
    const hl = computeCompareHighlights(sample, 16300);
    expect(hl.lowestQuadPriceSlug).toBe("umroh-reguler-9-hari");
    expect(hl.closestMakkahHotelSlug).toBe("umroh-plus-turki-12-hari"); // Fairmont 50m vs Swissotel 80m
    expect(hl.closestMadinahHotelSlug).toBe("umroh-reguler-9-hari"); // Movenpick 50m
  });

  it("detects equal vs differing row values", () => {
    expect(allValuesEqual(["true", "true", "true"])).toBe(true);
    expect(allValuesEqual(["true", "false", "true"])).toBe(false);
  });
});
