import { NextResponse } from "next/server";
import { decryptSensitive } from "@/lib/crypto";
import { getSessionUser } from "@/server/auth/session-read";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";

export async function GET() {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [bookings, jamaahList, savings] = await Promise.all([
    bookingsRepo.listBookingsByUser(user.id),
    bookingsRepo.listJamaahByUser(user.id),
    paymentsRepo.listSavingsByUser(user.id),
  ]);

  const invoicesPerBooking = await Promise.all(
    bookings.map((b) => paymentsRepo.listInvoicesByBooking(b.id)),
  );

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    lawReference: "UU PDP No. 27/2022",
    account: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      preferredLocale: user.preferredLocale,
      preferredCurrency: user.preferredCurrency,
      createdAt: user.createdAt,
    },
    travelers: jamaahList.map((j) => ({
      id: j.id,
      fullNamePassport: j.fullNamePassport,
      gender: j.gender,
      dateOfBirth: j.dateOfBirth,
      nik: decryptSensitive(j.nikEncrypted),
      passportNumber: decryptSensitive(j.passportNumberEncrypted),
      passportExpiryDate: j.passportExpiryDate,
      medicalNotes: decryptSensitive(j.specialNeeds.medicalNotesEncrypted),
    })),
    bookings,
    invoices: invoicesPerBooking.flat(),
    umrahSavings: savings,
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="TravelLab-PDP-Export-${user.id}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
