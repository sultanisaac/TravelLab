import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";

export async function GET(_request: Request, context: { params: Promise<{ bookingId: string }> }) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { bookingId } = await context.params;
  const booking = await bookingsRepo.findBookingById(bookingId);
  if (!booking) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const allowed = can(user, "read", "booking", {
    ownerId: booking.userId,
    departureId: booking.departureId,
  });
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [invoices, jamaahList] = await Promise.all([
    paymentsRepo.listInvoicesByBooking(booking.id),
    Promise.all(booking.jamaahIds.map((id) => bookingsRepo.findJamaahById(id))),
  ]);

  return NextResponse.json({
    booking,
    invoices,
    jamaah: jamaahList.filter(Boolean),
  });
}
