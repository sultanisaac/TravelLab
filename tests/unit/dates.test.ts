import { describe, it, expect } from "vitest";
import {
  formatAstDateTime,
  formatHijriDate,
  formatWibDate,
  isPassportValidForDeparture,
} from "@/lib/dates";

describe("date utilities (WIB, AST, Hijri, passport validity)", () => {
  it("formats WIB and AST dates", () => {
    const iso = "2027-02-15T10:00:00.000Z";
    expect(formatWibDate(iso, "id", true)).toContain("WIB");
    expect(formatAstDateTime(iso, "en")).toContain("AST");
  });

  it("formats Hijri dates using islamic-umalqura", () => {
    const hijri = formatHijriDate("2027-02-15T00:00:00.000Z", "id");
    expect(hijri.length).toBeGreaterThan(5);
  });

  it("validates passport expiry >= 8 months after departure", () => {
    expect(isPassportValidForDeparture("2027-12-01", "2027-02-01", 8)).toBe(true);
    expect(isPassportValidForDeparture("2027-08-01", "2027-02-01", 8)).toBe(false);
  });
});
