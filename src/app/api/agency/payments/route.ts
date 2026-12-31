import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { processPaymentEvent, syncInvoiceFromXendit } from "@/server/services/payment.service";

const PaymentActionSchema = z.object({
  action: z.enum(["approve_manual", "record_refund", "sync_xendit"]),
  invoiceId: z.string().min(1),
  note: z.string().max(500).default(""),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user, "approve", "payment")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = PaymentActionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const { action, invoiceId, note } = parsed.data;
  const inv = await paymentsRepo.findInvoiceById(invoiceId);
  if (!inv) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

  if (action === "sync_xendit") {
    const res = await syncInvoiceFromXendit(inv.id);
    return NextResponse.json({ ok: true, ...res });
  }

  if (action === "approve_manual") {
    const res = await processPaymentEvent({
      eventKey: `manual:${inv.id}:${Date.now()}`,
      invoiceId: inv.id,
      status: "PAID",
      paidAmountIdr: inv.amountIdr,
      paymentMethod: "MANUAL_TRANSFER",
      paymentChannel: "BANK_TRANSFER",
      actor: { id: user.id, name: user.name, role: user.role },
      note: note || "Verified manually by Finance",
    });
    return NextResponse.json({ ok: res.ok, status: res.status });
  }

  // Record refund
  const nowIso = new Date().toISOString();
  await paymentsRepo.saveInvoice({
    ...inv,
    status: "refunded",
    manualNote: note || "Refund processed by Finance",
    verifiedBy: user.name,
    updatedAt: nowIso,
  });
  const booking = await bookingsRepo.findBookingById(inv.bookingId);
  if (booking) {
    await bookingsRepo.saveBooking({
      ...booking,
      status: "refunded",
      updatedAt: nowIso,
    });
  }
  await opsRepo.appendAudit({
    id: `audit-${nanoid(10)}`,
    actorId: user.id,
    actorName: user.name,
    actorRole: user.role,
    action: "payment.refunded",
    entityType: "invoice",
    entityId: inv.id,
    before: { status: inv.status },
    after: { status: "refunded" },
    note,
    timestamp: nowIso,
  });

  return NextResponse.json({ ok: true, status: "refunded" });
}
