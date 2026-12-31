import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { usersRepo } from "@/server/repositories/users.repo";

const LookupSchema = z.object({
  code: z.string().min(4),
  phone: z.string().min(6),
});

export async function POST(request: Request) {
  await ensureSeeded();
  const body = await request.json().catch(() => null);
  const parsed = LookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid code or phone" }, { status: 400 });
  }

  const booking = await bookingsRepo.findBookingByCode(parsed.data.code.trim());
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const user = await usersRepo.findById(booking.userId);
  const inputDigits = parsed.data.phone.replace(/\D/g, "").slice(-8);
  const userDigits = (user?.phone ?? "").replace(/\D/g, "").slice(-8);
  if (!inputDigits || inputDigits !== userDigits) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  // Return strictly limited public-safe status info
  return NextResponse.json({
    code: booking.code,
    packageTitle: booking.packageTitle,
    departureDate: booking.departureDate,
    status: booking.status,
    totalSeats: booking.totalSeats,
    baseCurrency: booking.baseCurrency,
    totalBase: booking.totalBase,
    paidBase: booking.paidBase,
  });
}
