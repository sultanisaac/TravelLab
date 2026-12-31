import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { generateEidCardPdfBuffer } from "@/server/pdf/eid-card";

export async function GET(_request: Request, context: { params: Promise<{ jamaahId: string }> }) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { jamaahId } = await context.params;
  const jamaah = await bookingsRepo.findJamaahById(jamaahId);
  if (!jamaah) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!can(user, "read", "jamaah", { ownerId: jamaah.userId })) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const booking = jamaah.bookingId ? await bookingsRepo.findBookingById(jamaah.bookingId) : null;
  if (!booking) return NextResponse.json({ error: "No booking linked" }, { status: 404 });

  const [departure, pkg, settings] = await Promise.all([
    departuresRepo.findById(booking.departureId),
    packagesRepo.findById(booking.packageId),
    opsRepo.getSettings(),
  ]);
  if (!departure || !pkg) return NextResponse.json({ error: "Trip not found" }, { status: 404 });

  const buf = await generateEidCardPdfBuffer({ jamaah, booking, departure, pkg, settings });
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="TravelLab-EID-${jamaah.fullNamePassport.replace(/\s+/g, "-")}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
