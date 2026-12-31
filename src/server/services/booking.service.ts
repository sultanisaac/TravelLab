import { addMonths, differenceInCalendarDays, differenceInCalendarMonths, subDays } from "date-fns";
import { nanoid } from "nanoid";
import { z } from "zod";
import { encryptSensitive } from "@/lib/crypto";
import { convertMoney, splitInstallments, type Currency } from "@/lib/money";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import type {
  Booking,
  BookingAddon,
  Departure,
  Hold,
  Invoice,
  Locale,
  Package,
  SeatCount,
} from "@/types/schemas";

export const AVAILABLE_ADDONS: Array<{
  code: string;
  label: { id: string; en: string };
  unitPriceIdr: number;
}> = [
  {
    code: "wheelchair",
    label: { id: "Layanan Pendamping Kursi Roda", en: "Dedicated Wheelchair Assistance" },
    unitPriceIdr: 1500000,
  },
  {
    code: "premium_kit",
    label: { id: "Upgrade Perlengkapan Kit Eksekutif", en: "Executive Travel Kit Upgrade" },
    unitPriceIdr: 850000,
  },
  {
    code: "insurance_plus",
    label: { id: "Asuransi Perjalanan Plus Medis VIP", en: "VIP Medical Travel Insurance Upgrade" },
    unitPriceIdr: 650000,
  },
  {
    code: "extra_night",
    label: {
      id: "Tambahan 1 Malam Hotel Transit Jakarta",
      en: "1 Extra Transit Hotel Night (Jakarta)",
    },
    unitPriceIdr: 1200000,
  },
];

export const RoomCountsSchema = z.object({
  quad: z.number().int().min(0).default(0),
  triple: z.number().int().min(0).default(0),
  double: z.number().int().min(0).default(0),
  single: z.number().int().min(0).default(0),
  childWithBed: z.number().int().min(0).default(0),
  childNoBed: z.number().int().min(0).default(0),
  infant: z.number().int().min(0).default(0),
});
export type RoomCounts = z.infer<typeof RoomCountsSchema>;

export function countTotalSeats(rc: RoomCounts): number {
  return rc.quad + rc.triple + rc.double + rc.single + rc.childWithBed + rc.childNoBed;
}

export function generateBookingCode(
  category: Package["category"],
  departureDateIso: string,
): string {
  const cat = category === "umrah" ? "UMR" : category === "hajj" ? "HAJ" : "HTR";
  const d = new Date(departureDateIso);
  const yy = String(d.getUTCFullYear()).slice(-2);
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const suffix = nanoid(4)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "X");
  return `TL-${cat}-${yy}${mm}-${suffix}`;
}

export async function createSeatHold(params: {
  departureId: string;
  roomCounts: RoomCounts;
  userId?: string;
  ttlSecondsOverride?: number;
}): Promise<{ hold: Hold; seats: SeatCount }> {
  await ensureSeeded();
  const dep = await departuresRepo.findById(params.departureId);
  if (!dep) throw new Error("DEPARTURE_NOT_FOUND");
  if (dep.status === "cancelled" || dep.status === "closed" || dep.status === "departed") {
    throw new Error("DEPARTURE_CLOSED");
  }

  const totalSeats = countTotalSeats(params.roomCounts);
  if (totalSeats < 1) throw new Error("INVALID_SEAT_COUNT");

  const settings = await opsRepo.getSettings();
  const ttlSeconds = params.ttlSecondsOverride ?? settings.holdDurationMinutes * 60;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);

  const hold: Hold = {
    id: `hold-${nanoid(12)}`,
    departureId: dep.id,
    seats: totalSeats,
    roomBreakdown: params.roomCounts,
    userId: params.userId,
    status: "active",
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };

  const ok = await departuresRepo.holdSeats(hold, ttlSeconds);
  if (!ok) {
    throw new Error("INSUFFICIENT_SEATS");
  }

  await opsRepo.incrFunnel("hold").catch(() => {});
  const seats = await departuresRepo.getSeats(dep.id);
  return { hold, seats };
}

export async function releaseSeatHold(holdId: string): Promise<boolean> {
  await ensureSeeded();
  const hold = await departuresRepo.getHold(holdId);
  if (!hold) return false;
  return departuresRepo.releaseHold(hold.departureId, hold.id, hold.seats);
}

export async function validatePromo(params: {
  code: string;
  pkg: Package;
  departureDate: string;
  totalSeats: number;
  subtotalBase: number;
  fxRate: number;
}): Promise<{ valid: boolean; discountBase: number; reason?: string; code?: string }> {
  await ensureSeeded();
  const trimmed = params.code.trim().toUpperCase();
  if (!trimmed) return { valid: false, discountBase: 0, reason: "Kode kosong" };

  const promo = await paymentsRepo.findPromo(trimmed);
  if (!promo || !promo.active) {
    return {
      valid: false,
      discountBase: 0,
      reason: "Kode promo tidak ditemukan atau tidak aktif.",
    };
  }
  if (promo.expiresAt && new Date(promo.expiresAt).getTime() < Date.now()) {
    return { valid: false, discountBase: 0, reason: "Kode promo sudah kedaluwarsa." };
  }
  if (promo.maxUses && promo.usedCount >= promo.maxUses) {
    return { valid: false, discountBase: 0, reason: "Kuota kode promo sudah habis." };
  }
  if (promo.categories.length > 0 && !promo.categories.includes(params.pkg.category)) {
    return {
      valid: false,
      discountBase: 0,
      reason: "Kode promo tidak berlaku untuk kategori paket ini.",
    };
  }
  if (params.totalSeats < promo.minPax) {
    return {
      valid: false,
      discountBase: 0,
      reason: `Minimal ${promo.minPax} jamaah untuk menggunakan kode ini.`,
    };
  }
  const daysAway = differenceInCalendarDays(new Date(params.departureDate), new Date());
  if (promo.minDaysBeforeDeparture > 0 && daysAway < promo.minDaysBeforeDeparture) {
    return {
      valid: false,
      discountBase: 0,
      reason: `Berlaku untuk keberangkatan minimal ${promo.minDaysBeforeDeparture} hari ke depan.`,
    };
  }

  let discountBase = 0;
  if (promo.type === "percent") {
    discountBase = Math.round((params.subtotalBase * promo.value) / 100);
  } else {
    // fixed_idr -> convert to package base currency if USD
    discountBase = convertMoney(promo.value, "IDR", params.pkg.baseCurrency, params.fxRate);
  }
  discountBase = Math.min(discountBase, params.subtotalBase);

  return { valid: true, discountBase, code: promo.code };
}

export function computePricingSummary(params: {
  pkg: Package;
  departure: Departure;
  roomCounts: RoomCounts;
  selectedAddonCodes: string[];
  promoDiscountBase: number;
  paymentPlan: "dp_installment" | "full";
  fxRate: number;
}) {
  const { pkg, departure, roomCounts, selectedAddonCodes, promoDiscountBase, paymentPlan, fxRate } =
    params;
  const pricing = {
    ...pkg.pricing,
    ...(departure.priceOverride ?? {}),
  };

  const totalSeats = countTotalSeats(roomCounts);
  const roomSubtotal =
    roomCounts.quad * pricing.quad +
    roomCounts.triple * pricing.triple +
    roomCounts.double * pricing.double +
    roomCounts.single * (pricing.single ?? pricing.double) +
    roomCounts.childWithBed * pricing.childWithBed +
    roomCounts.childNoBed * pricing.childNoBed +
    roomCounts.infant * pricing.infant;

  const addons: BookingAddon[] = selectedAddonCodes
    .map((code) => AVAILABLE_ADDONS.find((a) => a.code === code))
    .filter((a): a is (typeof AVAILABLE_ADDONS)[number] => a !== undefined)
    .map((a) => {
      const unitBase = convertMoney(a.unitPriceIdr, "IDR", pkg.baseCurrency, fxRate);
      return {
        code: a.code,
        label: a.label,
        quantity: Math.max(1, totalSeats),
        unitPriceBase: unitBase,
        totalBase: unitBase * Math.max(1, totalSeats),
      };
    });

  const addonsTotal = addons.reduce((acc, a) => acc + a.totalBase, 0);
  const subtotalBase = roomSubtotal + addonsTotal;

  // Automatic group discount: 5% for 10+ jamaah (§9.2 & §10)
  const groupDiscountBase = totalSeats >= 10 ? Math.round(subtotalBase * 0.05) : 0;

  // Full payment discount if applicable
  const fullDiscountBase =
    paymentPlan === "full" && pkg.dpRule.fullPaymentDiscountPercent > 0
      ? Math.round((subtotalBase * pkg.dpRule.fullPaymentDiscountPercent) / 100)
      : 0;

  const totalDiscount = Math.min(
    subtotalBase,
    promoDiscountBase + groupDiscountBase + fullDiscountBase,
  );
  const totalBase = Math.max(0, subtotalBase - totalDiscount);

  const rawDp =
    pkg.dpRule.mode === "fixed_per_pax"
      ? pkg.dpRule.amount * Math.max(1, totalSeats)
      : Math.round((totalBase * pkg.dpRule.amount) / 100);
  const dpAmountBase = paymentPlan === "full" ? totalBase : Math.min(totalBase, rawDp);

  return {
    pricingSnapshot: pricing,
    totalSeats,
    addons,
    subtotalBase,
    groupDiscountBase,
    discountBase: promoDiscountBase + fullDiscountBase,
    totalBase,
    dpAmountBase,
  };
}

export interface PlannedInstallment {
  installmentNumber: number;
  totalInstallments: number;
  dueAt: string;
  baseAmount: number;
  amountIdr: number;
}

/**
 * Computes monthly installment schedule from month after DP until full payment deadline (H-45).
 * Integer math only; remainder absorbed by LAST installment (§9.3).
 */
export function buildInstallmentSchedule(params: {
  totalBase: number;
  dpAmountBase: number;
  baseCurrency: Currency;
  departureDateIso: string;
  fullPaymentDeadlineDays: number;
  maxInstallments: number;
  fxRate: number;
  now?: Date;
}): PlannedInstallment[] {
  const remaining = Math.max(0, Math.round(params.totalBase - params.dpAmountBase));
  if (remaining <= 0) return [];

  const now = params.now ?? new Date();
  const depDate = new Date(params.departureDateIso);
  const deadline = subDays(depDate, params.fullPaymentDeadlineDays);

  const monthsAvailable = Math.max(1, differenceInCalendarMonths(deadline, now));
  const count = Math.max(1, Math.min(params.maxInstallments, monthsAvailable));
  const parts = splitInstallments(remaining, count);

  return parts.map((baseAmount, idx) => {
    const candidate = addMonths(now, idx + 1);
    const dueDate = idx === count - 1 || candidate > deadline ? deadline : candidate;
    const safeDue = dueDate < now ? addMonths(now, 0) : dueDate;
    return {
      installmentNumber: idx + 1,
      totalInstallments: count,
      dueAt: safeDue.toISOString(),
      baseAmount,
      amountIdr: convertMoney(baseAmount, params.baseCurrency, "IDR", params.fxRate),
    };
  });
}

export const JamaahInputSchema = z.object({
  fullNamePassport: z.string().min(2).max(150),
  gender: z.enum(["male", "female"]),
  dateOfBirth: z.string().min(4),
  nik: z.string().default(""),
  passportNumber: z.string().default(""),
  passportExpiryDate: z.string().optional(),
  phone: z.string().default(""),
  relationToBooker: z.string().default("self"),
  mahramName: z.string().optional(),
  emergencyContactName: z.string().default(""),
  emergencyContactPhone: z.string().default(""),
  clothingSize: z.enum(["S", "M", "L", "XL", "XXL", "XXXL"]).default("L"),
  wheelchair: z.boolean().default(false),
  elderly: z.boolean().default(false),
  diet: z.string().default(""),
  medicalNotes: z.string().default(""),
});

export async function finalizeBookingFromHold(params: {
  holdId: string;
  userId: string;
  jamaahInputs: z.infer<typeof JamaahInputSchema>[];
  selectedAddonCodes: string[];
  promoCode?: string;
  referralCode?: string;
  paymentPlan: "dp_installment" | "full";
  locale: Locale;
  pdpConsent: boolean;
  termsConsent: boolean;
}): Promise<{ booking: Booking; initialInvoice: Invoice; allInvoices: Invoice[] }> {
  await ensureSeeded();
  if (!params.pdpConsent || !params.termsConsent) {
    throw new Error("CONSENT_REQUIRED");
  }

  const hold = await departuresRepo.getHold(params.holdId);
  if (!hold || hold.status !== "active") {
    throw new Error("HOLD_EXPIRED");
  }
  if (new Date(hold.expiresAt).getTime() <= Date.now()) {
    throw new Error("HOLD_EXPIRED");
  }

  const dep = await departuresRepo.findById(hold.departureId);
  if (!dep) throw new Error("DEPARTURE_NOT_FOUND");
  const pkg = await packagesRepo.findById(dep.packageId);
  if (!pkg) throw new Error("PACKAGE_NOT_FOUND");

  const fx = await paymentsRepo.getCurrentFx();
  const roomCounts = RoomCountsSchema.parse(hold.roomBreakdown);
  const totalSeats = countTotalSeats(roomCounts);

  // Calculate base subtotal first for promo validation
  const baseSummary = computePricingSummary({
    pkg,
    departure: dep,
    roomCounts,
    selectedAddonCodes: params.selectedAddonCodes,
    promoDiscountBase: 0,
    paymentPlan: params.paymentPlan,
    fxRate: fx.rate,
  });

  let promoDiscountBase = 0;
  let appliedPromoCode: string | undefined;
  if (params.promoCode?.trim()) {
    const check = await validatePromo({
      code: params.promoCode,
      pkg,
      departureDate: dep.departureDate,
      totalSeats,
      subtotalBase: baseSummary.subtotalBase,
      fxRate: fx.rate,
    });
    if (check.valid) {
      promoDiscountBase = check.discountBase;
      appliedPromoCode = check.code;
      const existingPromo = await paymentsRepo.findPromo(check.code!);
      if (existingPromo) {
        await paymentsRepo.savePromo({
          ...existingPromo,
          usedCount: existingPromo.usedCount + 1,
        });
      }
    }
  }

  const summary = computePricingSummary({
    pkg,
    departure: dep,
    roomCounts,
    selectedAddonCodes: params.selectedAddonCodes,
    promoDiscountBase,
    paymentPlan: params.paymentPlan,
    fxRate: fx.rate,
  });

  const nowIso = new Date().toISOString();
  const bookingId = `bkg-${nanoid(10)}`;
  const code = generateBookingCode(pkg.category, dep.departureDate);

  // Save Jamaah records with AES-256-GCM encryption for NIK, passport number, medical notes
  const jamaahIds: string[] = [];
  for (const rawJ of params.jamaahInputs) {
    const j = JamaahInputSchema.parse(rawJ);
    const jamaahId = `jam-${nanoid(10)}`;
    jamaahIds.push(jamaahId);
    await bookingsRepo.saveJamaah({
      id: jamaahId,
      userId: params.userId,
      bookingId,
      fullNamePassport: j.fullNamePassport.trim().toUpperCase(),
      gender: j.gender,
      dateOfBirth: j.dateOfBirth,
      nikEncrypted: encryptSensitive(j.nik.trim()),
      passportNumberEncrypted: encryptSensitive(j.passportNumber.trim().toUpperCase()),
      passportExpiryDate: j.passportExpiryDate || undefined,
      phone: j.phone.trim(),
      relationToBooker: j.relationToBooker,
      mahramName: j.mahramName || undefined,
      emergencyContactName: j.emergencyContactName.trim(),
      emergencyContactPhone: j.emergencyContactPhone.trim(),
      clothingSize: j.clothingSize,
      specialNeeds: {
        wheelchair: j.wheelchair,
        elderly: j.elderly,
        diet: j.diet,
        medicalNotesEncrypted: encryptSensitive(j.medicalNotes.trim()),
      },
      tags: [],
      staffNotes: "",
      passportHandoverStatus: "with_jamaah",
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    await bookingsRepo.saveVisa({
      id: `visa-${nanoid(8)}`,
      jamaahId,
      departureId: dep.id,
      bookingId,
      userId: params.userId,
      status: "waiting_documents",
      updatedAt: nowIso,
    });

    await bookingsRepo.saveKit({
      jamaahId,
      bookingId,
      departureId: dep.id,
      status: "pending",
      items: ["Koper 24 inch", "Kain Ihram / Mukena", "Buku Doa", "Seragam Batik"],
      notes: "",
      updatedAt: nowIso,
    });
  }

  const booking = await bookingsRepo.saveBooking({
    id: bookingId,
    code,
    userId: params.userId,
    packageId: pkg.id,
    packageSlug: pkg.slug,
    packageTitle: pkg.title,
    departureId: dep.id,
    departureDate: dep.departureDate,
    returnDate: dep.returnDate,
    holdId: hold.id,
    status: "pending_dp",
    baseCurrency: pkg.baseCurrency,
    roomCounts,
    totalSeats,
    pricingSnapshot: summary.pricingSnapshot,
    addons: summary.addons,
    promoCode: appliedPromoCode,
    referralCode: params.referralCode?.trim() || undefined,
    subtotalBase: summary.subtotalBase,
    discountBase: summary.discountBase,
    groupDiscountBase: summary.groupDiscountBase,
    totalBase: summary.totalBase,
    dpAmountBase: summary.dpAmountBase,
    paidBase: 0,
    paidIdr: 0,
    paymentPlan: params.paymentPlan,
    jamaahIds,
    pdpConsentAt: nowIso,
    termsAcceptedAt: nowIso,
    bookingLocale: params.locale,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  // Link bookingId onto hold
  await departuresRepo.updateHold({ ...hold, bookingId, userId: params.userId });

  // Create initial DP (or full) invoice with locked FX rate
  const initialAmountIdr = convertMoney(summary.dpAmountBase, pkg.baseCurrency, "IDR", fx.rate);
  const initialInvoice = await paymentsRepo.saveInvoice({
    id: `inv-${nanoid(10)}`,
    invoiceNumber: `INV-${new Date().getUTCFullYear()}-${nanoid(6).toUpperCase()}`,
    bookingId: booking.id,
    bookingCode: booking.code,
    userId: params.userId,
    kind: params.paymentPlan === "full" ? "full" : "dp",
    baseCurrency: pkg.baseCurrency,
    baseAmount: summary.dpAmountBase,
    amountIdr: initialAmountIdr,
    fxRate: fx.rate,
    fxRateDate: fx.effectiveAt,
    status: "pending",
    dueAt: hold.expiresAt,
    locale: params.locale,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const allInvoices: Invoice[] = [initialInvoice];

  // Create scheduled installment invoices if DP plan
  if (params.paymentPlan === "dp_installment" && summary.totalBase > summary.dpAmountBase) {
    const plan = buildInstallmentSchedule({
      totalBase: summary.totalBase,
      dpAmountBase: summary.dpAmountBase,
      baseCurrency: pkg.baseCurrency,
      departureDateIso: dep.departureDate,
      fullPaymentDeadlineDays: dep.fullPaymentDeadlineDays,
      maxInstallments: pkg.dpRule.maxInstallments,
      fxRate: fx.rate,
    });

    for (const item of plan) {
      const instInv = await paymentsRepo.saveInvoice({
        id: `inv-${nanoid(10)}`,
        invoiceNumber: `INV-${new Date().getUTCFullYear()}-${nanoid(6).toUpperCase()}`,
        bookingId: booking.id,
        bookingCode: booking.code,
        userId: params.userId,
        kind: "installment",
        installmentNumber: item.installmentNumber,
        totalInstallments: item.totalInstallments,
        baseCurrency: pkg.baseCurrency,
        baseAmount: item.baseAmount,
        amountIdr: item.amountIdr,
        fxRate: fx.rate,
        fxRateDate: fx.effectiveAt,
        status: "scheduled",
        dueAt: item.dueAt,
        locale: params.locale,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      allInvoices.push(instInv);
    }
  }

  return { booking, initialInvoice, allInvoices };
}
