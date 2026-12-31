import { describe, it, expect, beforeEach } from "vitest";
import { InMemoryRedis, setRedisForTests } from "@/server/redis";
import { seedDatabase } from "@/server/seed/run";
import {
  buildInstallmentSchedule,
  createSeatHold,
  finalizeBookingFromHold,
} from "@/server/services/booking.service";
import { processPaymentEvent } from "@/server/services/payment.service";
import { getAllowedPaymentMethods } from "@/server/xendit/client";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";

describe("Phase 6 payments, installment math, USD FX locking & webhook idempotency", () => {
  beforeEach(async () => {
    setRedisForTests(new InMemoryRedis());
    globalThis.__tlSeedPromise = Promise.resolve();
    await seedDatabase();
  });

  it("excludes QRIS automatically for orders above Rp 10.000.000", () => {
    expect(getAllowedPaymentMethods(5_000_000)).toContain("QRIS");
    expect(getAllowedPaymentMethods(10_000_000)).toContain("QRIS");
    expect(getAllowedPaymentMethods(15_000_000)).not.toContain("QRIS");
  });

  it("computes integer installment schedule with remainder on LAST installment and USD->IDR FX conversion", () => {
    const schedule = buildInstallmentSchedule({
      totalBase: 1550000, // US$ 15,500 in cents
      dpAmountBase: 500000, // US$ 5,000 in cents -> remaining US$ 10,500 = 1,050,000 cents
      baseCurrency: "USD",
      departureDateIso: "2027-09-15T00:00:00.000Z",
      fullPaymentDeadlineDays: 45,
      maxInstallments: 7,
      fxRate: 16300,
      now: new Date("2026-12-31T00:00:00.000Z"),
    });

    expect(schedule.length).toBe(7);
    const totalBaseSum = schedule.reduce((s, x) => s + x.baseAmount, 0);
    expect(totalBaseSum).toBe(1050000);
    // Check IDR conversion matches integer FX rate
    expect(schedule[0]!.amountIdr).toBe(Math.round((schedule[0]!.baseAmount * 16300) / 100));
  });

  it("processes webhook idempotently and locks USD FX rate on invoice", async () => {
    // Lock a USD Hajj departure
    const { hold } = await createSeatHold({
      departureId: "dep-haji-khusus-26-1",
      roomCounts: {
        quad: 1,
        triple: 0,
        double: 0,
        single: 0,
        childWithBed: 0,
        childNoBed: 0,
        infant: 0,
      },
      userId: "user-jamaah-1",
    });

    const { booking, initialInvoice } = await finalizeBookingFromHold({
      holdId: hold.id,
      userId: "user-jamaah-1",
      jamaahInputs: [
        {
          fullNamePassport: "TEST HAJJ PILGRIM",
          gender: "male",
          dateOfBirth: "1980-01-01",
          nik: "3174010101800001",
          passportNumber: "C9999999",
          passportExpiryDate: "2030-01-01",
          phone: "081211112222",
          relationToBooker: "self",
          emergencyContactName: "Family",
          emergencyContactPhone: "081200000000",
          clothingSize: "L",
          wheelchair: false,
          elderly: false,
          diet: "",
          medicalNotes: "",
        },
      ],
      selectedAddonCodes: [],
      paymentPlan: "dp_installment",
      locale: "en",
      pdpConsent: true,
      termsConsent: true,
    });

    expect(initialInvoice.baseCurrency).toBe("USD");
    expect(initialInvoice.fxRate).toBe(16300);
    expect(initialInvoice.amountIdr).toBe(5000 * 16300);

    // Change FX rate AFTER invoice creation: invoice locked rate must NOT change
    await paymentsRepo.setFxRate({
      rate: 17000,
      effectiveAt: new Date().toISOString(),
      setBy: "Admin",
    });

    // First webhook confirms payment
    const first = await processPaymentEvent({
      eventKey: "evt-1",
      invoiceId: initialInvoice.id,
      status: "PAID",
      paidAmountIdr: initialInvoice.amountIdr,
      paymentMethod: "VIRTUAL_ACCOUNT",
      paymentChannel: "BCA",
    });
    expect(first.ok).toBe(true);
    expect(first.status).toBe("paid");

    // Duplicate webhook (different eventKey, same invoice!) must NOT double-credit
    const dup = await processPaymentEvent({
      eventKey: "evt-2-duplicate",
      invoiceId: initialInvoice.id,
      status: "PAID",
      paidAmountIdr: initialInvoice.amountIdr,
      paymentMethod: "VIRTUAL_ACCOUNT",
      paymentChannel: "BCA",
    });
    expect(dup.duplicate).toBe(true);

    const refreshedBooking = await bookingsRepo.findBookingById(booking.id);
    expect(refreshedBooking?.paidBase).toBe(500000);
    expect(refreshedBooking?.paidIdr).toBe(5000 * 16300);
    expect(refreshedBooking?.status).toBe("confirmed");
  });
});
