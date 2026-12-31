import { NextResponse } from "next/server";
import JSZip from "jszip";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";

export async function GET(
  _request: Request,
  context: { params: Promise<{ departureId: string }> },
) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user, "export", "document")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { departureId } = await context.params;
  const bookings = await bookingsRepo.listBookingsByDeparture(departureId);
  const zip = new JSZip();

  for (const booking of bookings) {
    for (const jId of booking.jamaahIds) {
      const jamaah = await bookingsRepo.findJamaahById(jId);
      const docs = await bookingsRepo.listDocumentsByJamaah(jId);
      const folderName = (jamaah?.fullNamePassport || jId).replace(/[^A-Za-z0-9_-]/g, "_");
      for (const doc of docs) {
        if (doc.localDataBase64) {
          zip.file(
            `${folderName}/${doc.type}_${doc.fileName}`,
            Buffer.from(doc.localDataBase64, "base64"),
          );
        }
      }
    }
  }

  const zipBuf = await zip.generateAsync({ type: "nodebuffer" });
  return new NextResponse(new Uint8Array(zipBuf), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="TravelLab-Docs-${departureId}.zip"`,
      "Cache-Control": "private, no-store",
    },
  });
}
