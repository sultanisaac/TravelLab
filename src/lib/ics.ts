import type { Booking, Departure } from "@/types/schemas";

function formatIcsUtc(iso: string): string {
  const d = new Date(iso);
  return d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\n/g, "\\n");
}

export function generateBookingIcs(booking: Booking, departure: Departure): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TravelLab//Umrah Hajj Platform//ID",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:dep-${booking.id}@travellab.id`,
    `DTSTAMP:${formatIcsUtc(new Date().toISOString())}`,
    `DTSTART:${formatIcsUtc(departure.departureDate)}`,
    `DTEND:${formatIcsUtc(departure.returnDate)}`,
    `SUMMARY:${escapeIcs(`TravelLab: ${booking.packageTitle.id} (${booking.code})`)}`,
    `LOCATION:${escapeIcs(departure.meetingPoint.id)}`,
    `DESCRIPTION:${escapeIcs(`Flight ${departure.flightNumberOutbound} / ${departure.flightNumberReturn}. Booking Code: ${booking.code}`)}`,
    "END:VEVENT",
  ];

  if (departure.manasikDate) {
    const manasikEnd = new Date(
      new Date(departure.manasikDate).getTime() + 1000 * 60 * 60 * 3,
    ).toISOString();
    lines.push(
      "BEGIN:VEVENT",
      `UID:manasik-${booking.id}@travellab.id`,
      `DTSTAMP:${formatIcsUtc(new Date().toISOString())}`,
      `DTSTART:${formatIcsUtc(departure.manasikDate)}`,
      `DTEND:${formatIcsUtc(manasikEnd)}`,
      `SUMMARY:${escapeIcs(`Manasik TravelLab (${booking.code})`)}`,
      `LOCATION:${escapeIcs(departure.manasikLocation?.id || "TravelLab Auditorium")}`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
