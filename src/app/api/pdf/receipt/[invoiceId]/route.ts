import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { generateReceiptPdfBuffer } from "@/server/pdf/receipt";

export async function GET(request: Request, context: { params: Promise<{ invoiceId: string }> }) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { invoiceId } = await context.params;
  const invoice = await paymentsRepo.findInvoiceById(invoiceId);
  if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

  if (!can(user, "read", "payment", { ownerId: invoice.userId })) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const booking = await bookingsRepo.findBookingById(invoice.bookingId);
  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  const [jamaahList, settings] = await Promise.all([
    Promise.all(booking.jamaahIds.map((id) => bookingsRepo.findJamaahById(id))),
    opsRepo.getSettings(),
  ]);

  const url = new URL(request.url);
  const locale = url.searchParams.get("locale") === "en" ? "en" : invoice.locale || "id";

  const pdfBuffer = await generateReceiptPdfBuffer({
    invoice,
    booking,
    jamaahList: jamaahList.filter((j): j is NonNullable<typeof j> => j !== null),
    settings,
    locale,
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoice.invoiceNumber}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
