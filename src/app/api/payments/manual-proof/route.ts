import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";

const Schema = z.object({
  invoiceId: z.string().min(1),
  fileName: z.string().min(1),
  mimeType: z.string().min(3),
  dataBase64: z.string().min(8),
  note: z.string().max(500).default(""),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid proof upload" }, { status: 400 });

  const inv = await paymentsRepo.findInvoiceById(parsed.data.invoiceId);
  if (!inv) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  if (!can(user, "create", "payment", { ownerId: inv.userId })) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const nowIso = new Date().toISOString();
  const docId = `doc-proof-${nanoid(8)}`;
  await bookingsRepo.saveDocument({
    id: docId,
    jamaahId: `booking-${inv.bookingId}`,
    bookingId: inv.bookingId,
    userId: inv.userId,
    type: "other",
    fileName: parsed.data.fileName,
    mimeType: parsed.data.mimeType,
    fileSize: Buffer.from(parsed.data.dataBase64, "base64").length,
    blobUrl: `local://${docId}`,
    localDataBase64: parsed.data.dataBase64,
    status: "uploaded",
    uploadedAt: nowIso,
    updatedAt: nowIso,
  });

  const updated = await paymentsRepo.saveInvoice({
    ...inv,
    status: "pending_verification",
    paymentMethod: "MANUAL_TRANSFER",
    manualProofDocId: docId,
    manualNote: parsed.data.note,
    updatedAt: nowIso,
  });

  return NextResponse.json({ ok: true, invoice: updated });
}
