export type Currency = "IDR" | "USD";

export const CURRENCY_COOKIE_NAME = "TL_CURRENCY";
export const DEFAULT_FX_RATE = 16300; // 1 USD = Rp 16.300

/**
 * Convert an integer amount from its base currency to the target currency.
 * - IDR is stored in whole rupiah (integer).
 * - USD is stored in cents (integer, e.g. 215000 = US$ 2,150.00).
 * - fxRate is IDR per 1 USD (integer, e.g. 16300).
 */
export function convertMoney(
  amount: number,
  fromCurrency: Currency,
  toCurrency: Currency,
  fxRate: number,
): number {
  if (!Number.isFinite(amount)) return 0;
  const safeAmount = Math.round(amount);
  if (fromCurrency === toCurrency) return safeAmount;
  const safeRate = Math.max(1, Math.round(fxRate));

  if (fromCurrency === "USD" && toCurrency === "IDR") {
    // USD cents -> IDR rupiah: round(cents * fxRate / 100)
    return Math.round((safeAmount * safeRate) / 100);
  }
  // IDR rupiah -> USD cents: round(idr * 100 / fxRate)
  return Math.round((safeAmount * 100) / safeRate);
}

/**
 * Format IDR integer (rupiah) as "Rp 35.500.000" (dot thousand separators, no decimals).
 */
export function formatIdr(rupiah: number): string {
  const negative = rupiah < 0;
  const abs = Math.round(Math.abs(rupiah));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}Rp ${formatted}`;
}

/**
 * Format USD integer (cents) as:
 * - marketing mode (showCents = false): "US$ 2,150" (rounded to whole dollars)
 * - invoice mode (showCents = true): "US$ 2,150.00" (2 decimals)
 */
export function formatUsd(cents: number, options?: { showCents?: boolean }): string {
  const showCents = options?.showCents ?? false;
  const negative = cents < 0;
  const absCents = Math.round(Math.abs(cents));

  if (!showCents) {
    const wholeDollars = Math.round(absCents / 100);
    const formatted = wholeDollars.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return `${negative ? "-" : ""}US$ ${formatted}`;
  }

  const dollars = Math.floor(absCents / 100);
  const remCents = absCents % 100;
  const formattedDollars = dollars.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const paddedCents = remCents.toString().padStart(2, "0");
  return `${negative ? "-" : ""}US$ ${formattedDollars}.${paddedCents}`;
}

/**
 * Format a money amount in a target display currency, optionally converting from baseCurrency.
 * Returns formatted string plus whether it was converted (so UI can show "≈" and FX tooltip).
 */
export function formatDisplayMoney(params: {
  amount: number;
  baseCurrency: Currency;
  displayCurrency: Currency;
  fxRate: number;
  invoiceMode?: boolean;
}): {
  formatted: string;
  converted: boolean;
  displayAmount: number;
  idrAmount: number;
} {
  const { amount, baseCurrency, displayCurrency, fxRate, invoiceMode = false } = params;
  const converted = baseCurrency !== displayCurrency;
  const displayAmount = convertMoney(amount, baseCurrency, displayCurrency, fxRate);
  const idrAmount = convertMoney(amount, baseCurrency, "IDR", fxRate);

  const raw =
    displayCurrency === "IDR"
      ? formatIdr(displayAmount)
      : formatUsd(displayAmount, { showCents: invoiceMode });

  return {
    formatted: converted ? `≈ ${raw}` : raw,
    converted,
    displayAmount,
    idrAmount,
  };
}

/**
 * Split a total integer amount into N equal installments, with any remainder absorbed by the LAST installment.
 * Guarantees sum(installments) === total.
 */
export function splitInstallments(total: number, count: number): number[] {
  const safeTotal = Math.max(0, Math.round(total));
  const safeCount = Math.max(1, Math.floor(count));
  if (safeTotal === 0) return Array.from({ length: safeCount }, () => 0);

  const base = Math.floor(safeTotal / safeCount);
  const remainder = safeTotal - base * safeCount;
  const parts = Array.from({ length: safeCount }, () => base);
  parts[safeCount - 1] = base + remainder;
  return parts;
}

/**
 * Format a locked FX rate description for tooltips and receipts.
 */
export function formatFxTooltip(fxRate: number, effectiveAt: string, locale: string): string {
  const formattedRate = formatIdr(fxRate);
  const dateLabel = effectiveAt.slice(0, 10);
  return locale === "en"
    ? `Rate 1 USD = ${formattedRate} (effective ${dateLabel})`
    : `Kurs 1 USD = ${formattedRate} (berlaku ${dateLabel})`;
}
