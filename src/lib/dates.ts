import { format, differenceInCalendarDays, addDays, addMonths, subDays, isBefore } from "date-fns";
import { toZonedTime } from "date-fns-tz";

export const WIB_TZ = "Asia/Jakarta";
export const AST_TZ = "Asia/Riyadh";

/**
 * Format a UTC ISO date string in Asia/Jakarta (WIB).
 */
export function formatWibDate(
  isoDate: string | Date,
  locale: string = "id",
  includeTime = false,
): string {
  const date = typeof isoDate === "string" ? new Date(isoDate) : isoDate;
  if (Number.isNaN(date.getTime())) return "";
  const zoned = toZonedTime(date, WIB_TZ);
  const dtf = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  });
  const base = dtf.format(zoned);
  return includeTime ? `${base} WIB` : base;
}

/**
 * Format a UTC ISO date string in Asia/Riyadh (AST) for Saudi itinerary days.
 */
export function formatAstDateTime(isoDate: string | Date, locale: string = "id"): string {
  const date = typeof isoDate === "string" ? new Date(isoDate) : isoDate;
  if (Number.isNaN(date.getTime())) return "";
  const zoned = toZonedTime(date, AST_TZ);
  const dtf = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${dtf.format(zoned)} AST`;
}

/**
 * Format a Gregorian date into Hijri (Umm al-Qura) calendar string.
 */
export function formatHijriDate(isoDate: string | Date, locale: string = "id"): string {
  const date = typeof isoDate === "string" ? new Date(isoDate) : isoDate;
  if (Number.isNaN(date.getTime())) return "";
  try {
    const dtf = new Intl.DateTimeFormat(
      locale === "en" ? "en-u-ca-islamic-umalqura" : "id-ID-u-ca-islamic-umalqura",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      },
    );
    return dtf.format(date);
  } catch {
    const fallback = new Intl.DateTimeFormat("en-u-ca-islamic", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    return fallback.format(date);
  }
}

export function formatIsoDateOnly(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function daysUntil(targetIso: string, now: Date = new Date()): number {
  const target = new Date(targetIso);
  return differenceInCalendarDays(target, now);
}

/**
 * Check if a passport expiry date meets required validity months after departure date (default 8 months).
 */
export function isPassportValidForDeparture(
  passportExpiryIso: string,
  departureDateIso: string,
  minMonthsAfterDeparture = 8,
): boolean {
  const expiry = new Date(passportExpiryIso);
  const departure = new Date(departureDateIso);
  if (Number.isNaN(expiry.getTime()) || Number.isNaN(departure.getTime())) return false;
  const requiredMinDate = addMonths(departure, minMonthsAfterDeparture);
  return !isBefore(expiry, requiredMinDate);
}

export function computeDeadlineDate(departureDateIso: string, daysBefore: number): string {
  const dep = new Date(departureDateIso);
  return subDays(dep, daysBefore).toISOString();
}

export function addDaysIso(isoDate: string, days: number): string {
  return addDays(new Date(isoDate), days).toISOString();
}

export function addMonthsIso(isoDate: string, months: number): string {
  return addMonths(new Date(isoDate), months).toISOString();
}
