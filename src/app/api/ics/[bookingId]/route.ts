import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { generateBookingIcs } from "@/lib/ics";

export async function GET(_request: Request, context: { params: Promise<{ bookingId: string }> }) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { bookingId } = await context.params;
  const booking = await bookingsRepo.findBookingById(bookingId);
  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  if (
    !can(user, "read", "booking", { ownerId: booking.userId, departureId: booking.departureId })
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const departure = await departuresRepo.findById(booking.departureId);
  if (!departure) return NextResponse.json({ error: "Departure not found" }, { status: 404 });

  const ics = generateBookingIcs(booking, departure);
  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="TravelLab-${booking.code}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
