import { describe, it, expect, beforeEach } from "vitest";
import { InMemoryRedis, setRedisForTests } from "@/server/redis";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { SEED_PACKAGES } from "@/server/seed/packages";
import { createSeatHold } from "@/server/services/booking.service";

describe("atomic seat holds concurrency & expiry (zero overbooking)", () => {
  beforeEach(async () => {
    const mem = new InMemoryRedis();
    setRedisForTests(mem);
    // Avoid auto-seed overwriting our controlled test departure
    globalThis.__tlSeedPromise = Promise.resolve();

    await packagesRepo.save(SEED_PACKAGES[0]!);
    await departuresRepo.save(
      {
        id: "dep-concurrency-test",
        packageId: SEED_PACKAGES[0]!.id,
        departureDate: "2027-06-01T00:00:00.000Z",
        returnDate: "2027-06-10T00:00:00.000Z",
        flightNumberOutbound: "SV 816",
        flightNumberReturn: "SV 817",
        departureAirport: "CGK",
        meetingPoint: { id: "CGK T3", en: "CGK T3" },
        quota: 10,
        fullPaymentDeadlineDays: 45,
        documentDeadlineDays: 60,
        status: "open",
        waitlistEnabled: true,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
      0,
    );
  });

  it("handles 50 parallel holds on 10 seats so EXACTLY 10 succeed", async () => {
    const attempts = Array.from({ length: 50 }, (_, idx) =>
      createSeatHold({
        departureId: "dep-concurrency-test",
        roomCounts: {
          quad: 1,
          triple: 0,
          double: 0,
          single: 0,
          childWithBed: 0,
          childNoBed: 0,
          infant: 0,
        },
        userId: `u-${idx}`,
      })
        .then(() => true)
        .catch(() => false),
    );

    const results = await Promise.all(attempts);
    const succeeded = results.filter(Boolean).length;
    expect(succeeded).toBe(10);

    const seats = await departuresRepo.getSeats("dep-concurrency-test");
    expect(seats.held).toBe(10);
    expect(seats.sold).toBe(0);
    expect(seats.available).toBe(0);
  });

  it("releases expired holds back to available seats on reconciliation", async () => {
    const { hold } = await createSeatHold({
      departureId: "dep-concurrency-test",
      roomCounts: {
        quad: 4,
        triple: 0,
        double: 0,
        single: 0,
        childWithBed: 0,
        childNoBed: 0,
        infant: 0,
      },
      ttlSecondsOverride: 60,
    });

    let seats = await departuresRepo.getSeats("dep-concurrency-test");
    expect(seats.held).toBe(4);
    expect(seats.available).toBe(6);

    // Simulate time past expiry
    const futureMs = new Date(hold.expiresAt).getTime() + 5000;
    const released = await departuresRepo.reconcileHolds("dep-concurrency-test", futureMs);
    expect(released).toBe(4);

    seats = await departuresRepo.getSeats("dep-concurrency-test");
    expect(seats.held).toBe(0);
    expect(seats.available).toBe(10);
  });

  it("converts active hold to sold atomically", async () => {
    const { hold } = await createSeatHold({
      departureId: "dep-concurrency-test",
      roomCounts: {
        quad: 3,
        triple: 0,
        double: 0,
        single: 0,
        childWithBed: 0,
        childNoBed: 0,
        infant: 0,
      },
    });

    const outcome = await departuresRepo.convertHoldToSold(hold);
    expect(outcome).toBe("converted");

    const seats = await departuresRepo.getSeats("dep-concurrency-test");
    expect(seats.held).toBe(0);
    expect(seats.sold).toBe(3);
    expect(seats.available).toBe(7);
  });
});
