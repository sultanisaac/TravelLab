import { describe, it, expect } from "vitest";
import {
  convertMoney,
  formatDisplayMoney,
  formatIdr,
  formatUsd,
  splitInstallments,
} from "@/lib/money";

describe("money utilities (integer math)", () => {
  it("formats IDR with dot separators and no decimals", () => {
    expect(formatIdr(35500000)).toBe("Rp 35.500.000");
    expect(formatIdr(0)).toBe("Rp 0");
    expect(formatIdr(-500000)).toBe("-Rp 500.000");
  });

  it("formats USD whole dollars on marketing and 2 decimals on invoices", () => {
    expect(formatUsd(215000)).toBe("US$ 2,150");
    expect(formatUsd(215045)).toBe("US$ 2,150");
    expect(formatUsd(215045, { showCents: true })).toBe("US$ 2,150.45");
    expect(formatUsd(1550000, { showCents: true })).toBe("US$ 15,500.00");
  });

  it("converts between IDR and USD cents using integer FX rate", () => {
    // US$ 5,000.00 (500,000 cents) * 16,300 = Rp 81,500,000
    expect(convertMoney(500000, "USD", "IDR", 16300)).toBe(81500000);
    // Rp 16,300,000 / 16,300 = US$ 1,000.00 (100,000 cents)
    expect(convertMoney(16300000, "IDR", "USD", 16300)).toBe(100000);
  });

  it("marks converted display money with approximation symbol", () => {
    const same = formatDisplayMoney({
      amount: 31500000,
      baseCurrency: "IDR",
      displayCurrency: "IDR",
      fxRate: 16300,
    });
    expect(same.converted).toBe(false);
    expect(same.formatted).toBe("Rp 31.500.000");

    const converted = formatDisplayMoney({
      amount: 31500000,
      baseCurrency: "IDR",
      displayCurrency: "USD",
      fxRate: 16300,
    });
    expect(converted.converted).toBe(true);
    expect(converted.formatted.startsWith("≈ US$ ")).toBe(true);
  });

  it("splits installments cleanly with remainder on the LAST installment", () => {
    const parts = splitInstallments(10000000, 3);
    expect(parts).toEqual([3333333, 3333333, 3333334]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(10000000);

    const exact = splitInstallments(12000000, 4);
    expect(exact).toEqual([3000000, 3000000, 3000000, 3000000]);
  });
});
