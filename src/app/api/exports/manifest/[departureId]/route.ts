import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { decryptSensitive } from "@/lib/crypto";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";

export async function GET(
  _request: Request,
  context: { params: Promise<{ departureId: string }> },
) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user, "export", "manifest")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { departureId } = await context.params;
  const dep = await departuresRepo.findById(departureId);
  if (!dep) return NextResponse.json({ error: "Departure not found" }, { status: 404 });

  const bookings = await bookingsRepo.listBookingsByDeparture(departureId);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Flight Manifest & Rooming");

  sheet.columns = [
    { header: "Booking Code", key: "code", width: 20 },
    { header: "Full Name (Passport)", key: "name", width: 28 },
    { header: "Gender", key: "gender", width: 10 },
    { header: "DOB", key: "dob", width: 14 },
    { header: "Passport No.", key: "passport", width: 16 },
    { header: "Passport Expiry", key: "expiry", width: 16 },
    { header: "Room No.", key: "room", width: 12 },
    { header: "Phone", key: "phone", width: 18 },
    { header: "Special Needs", key: "needs", width: 24 },
  ];

  for (const booking of bookings) {
    if (booking.status === "cancelled") continue;
    for (const jId of booking.jamaahIds) {
      const j = await bookingsRepo.findJamaahById(jId);
      if (!j) continue;
      sheet.addRow({
        code: booking.code,
        name: j.fullNamePassport,
        gender: j.gender,
        dob: j.dateOfBirth,
        passport: decryptSensitive(j.passportNumberEncrypted),
        expiry: j.passportExpiryDate || "",
        room: j.roomNumber || "TBA",
        phone: j.phone,
        needs: [
          j.specialNeeds.wheelchair ? "Wheelchair" : "",
          j.specialNeeds.elderly ? "Elderly" : "",
          j.specialNeeds.diet,
        ]
          .filter(Boolean)
          .join(", "),
      });
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="TravelLab-Manifest-${departureId}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
