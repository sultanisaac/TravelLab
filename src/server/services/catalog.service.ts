import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { convertMoney } from "@/lib/money";
import type { Departure, Package, PackageCategory, SeatCount } from "@/types/schemas";

export interface DepartureWithSeats extends Departure {
  seats: SeatCount;
  package?: Package;
}

export interface PackageSummary extends Package {
  departures: DepartureWithSeats[];
  nextDeparture: DepartureWithSeats | null;
  minQuadPrice: number;
  maxHotelStars: number;
}

export interface PackageFilterParams {
  category?: PackageCategory;
  month?: string; // YYYY-MM
  maxBudgetIdr?: number;
  airline?: string;
  departureAirport?: string;
  minStars?: number;
  durationRange?: "short" | "medium" | "long"; // <=9, 10-14, 15+
  baseCurrency?: "IDR" | "USD";
  search?: string;
  sort?: "recommended" | "price_asc" | "price_desc" | "duration_asc";
}

export async function listEnrichedPackages(
  filters?: PackageFilterParams,
): Promise<PackageSummary[]> {
  await ensureSeeded();
  const [packages, fx] = await Promise.all([
    packagesRepo.listAll({ activeOnly: true, category: filters?.category }),
    paymentsRepo.getCurrentFx(),
  ]);

  const nowMs = Date.now();
  const enriched = await Promise.all(
    packages.map(async (pkg) => {
      const deps = await departuresRepo.listByPackage(pkg.id);
      const depsWithSeats: DepartureWithSeats[] = await Promise.all(
        deps.map(async (dep) => ({
          ...dep,
          seats: await departuresRepo.getSeats(dep.id),
        })),
      );
      const upcoming = depsWithSeats
        .filter((d) => new Date(d.departureDate).getTime() >= nowMs && d.status !== "cancelled")
        .sort((a, b) => new Date(a.departureDate).getTime() - new Date(b.departureDate).getTime());

      const nextDeparture = upcoming[0] ?? depsWithSeats[0] ?? null;
      const minQuadPrice = nextDeparture?.priceOverride?.quad ?? pkg.pricing.quad;
      const maxHotelStars = pkg.hotels.reduce((max, h) => Math.max(max, h.stars), 0);

      return {
        ...pkg,
        departures: upcoming,
        nextDeparture,
        minQuadPrice,
        maxHotelStars,
      };
    }),
  );

  let filtered = enriched;

  if (filters?.month) {
    filtered = filtered.filter((p) =>
      p.departures.some((d) => d.departureDate.startsWith(filters.month!)),
    );
  }
  if (filters?.airline) {
    filtered = filtered.filter(
      (p) => p.airline.name.toLowerCase() === filters.airline!.toLowerCase(),
    );
  }
  if (filters?.departureAirport) {
    filtered = filtered.filter(
      (p) => p.airline.departureAirport.toUpperCase() === filters.departureAirport!.toUpperCase(),
    );
  }
  if (filters?.minStars) {
    filtered = filtered.filter((p) => p.maxHotelStars >= filters.minStars!);
  }
  if (filters?.baseCurrency) {
    filtered = filtered.filter((p) => p.baseCurrency === filters.baseCurrency);
  }
  if (filters?.durationRange) {
    filtered = filtered.filter((p) => {
      if (filters.durationRange === "short") return p.durationDays <= 9;
      if (filters.durationRange === "medium") return p.durationDays >= 10 && p.durationDays <= 14;
      return p.durationDays >= 15;
    });
  }
  if (filters?.maxBudgetIdr) {
    filtered = filtered.filter((p) => {
      const idrPrice = convertMoney(p.minQuadPrice, p.baseCurrency, "IDR", fx.rate);
      return idrPrice <= filters.maxBudgetIdr!;
    });
  }
  if (filters?.search) {
    const q = filters.search.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.title.id.toLowerCase().includes(q) ||
        p.title.en.toLowerCase().includes(q) ||
        p.cities.some((c) => c.toLowerCase().includes(q)) ||
        p.airline.name.toLowerCase().includes(q),
    );
  }

  const sort = filters?.sort ?? "recommended";
  filtered.sort((a, b) => {
    if (sort === "price_asc") {
      return (
        convertMoney(a.minQuadPrice, a.baseCurrency, "IDR", fx.rate) -
        convertMoney(b.minQuadPrice, b.baseCurrency, "IDR", fx.rate)
      );
    }
    if (sort === "price_desc") {
      return (
        convertMoney(b.minQuadPrice, b.baseCurrency, "IDR", fx.rate) -
        convertMoney(a.minQuadPrice, a.baseCurrency, "IDR", fx.rate)
      );
    }
    if (sort === "duration_asc") {
      return a.durationDays - b.durationDays;
    }
    return a.sortOrder - b.sortOrder;
  });

  return filtered;
}

export async function getPackageDetailBySlug(slug: string): Promise<PackageSummary | null> {
  await ensureSeeded();
  const pkg = await packagesRepo.findBySlug(slug);
  if (!pkg) return null;
  await opsRepo.incrFunnel("view").catch(() => {});
  const deps = await departuresRepo.listByPackage(pkg.id);
  const depsWithSeats: DepartureWithSeats[] = await Promise.all(
    deps.map(async (dep) => ({
      ...dep,
      seats: await departuresRepo.getSeats(dep.id),
    })),
  );
  const upcoming = depsWithSeats
    .filter((d) => d.status !== "cancelled")
    .sort((a, b) => new Date(a.departureDate).getTime() - new Date(b.departureDate).getTime());

  return {
    ...pkg,
    departures: upcoming,
    nextDeparture: upcoming[0] ?? null,
    minQuadPrice: upcoming[0]?.priceOverride?.quad ?? pkg.pricing.quad,
    maxHotelStars: pkg.hotels.reduce((max, h) => Math.max(max, h.stars), 0),
  };
}

export async function listUpcomingDepartures(): Promise<DepartureWithSeats[]> {
  await ensureSeeded();
  const [deps, packages] = await Promise.all([
    departuresRepo.listAll(),
    packagesRepo.listAll({ activeOnly: true }),
  ]);
  const pkgMap = new Map(packages.map((p) => [p.id, p]));
  const nowMs = Date.now();

  const results = await Promise.all(
    deps
      .filter((d) => new Date(d.departureDate).getTime() >= nowMs && d.status !== "cancelled")
      .map(async (dep) => ({
        ...dep,
        seats: await departuresRepo.getSeats(dep.id),
        package: pkgMap.get(dep.packageId),
      })),
  );

  return results
    .filter((d) => d.package !== undefined)
    .sort((a, b) => new Date(a.departureDate).getTime() - new Date(b.departureDate).getTime());
}
