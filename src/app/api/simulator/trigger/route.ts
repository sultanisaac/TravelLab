import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { isXenditSimulatorMode } from "@/server/xendit/client";
import { processPaymentEvent } from "@/server/services/payment.service";

const SimTriggerSchema = z.object({
  invoiceId: z.string().min(1),
  action: z.enum(["qris", "bca_va", "expired"]),
});

export async function POST(request: Request) {
  if (!isXenditSimulatorMode()) {
    return NextResponse.json(
      { error: "Simulator disabled when Xendit key is set" },
      { status: 403 },
    );
  }
  await ensureSeeded();

  const body = await request.json().catch(() => null);
  const parsed = SimTriggerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid simulator request" }, { status: 400 });
  }

  const invoice = await paymentsRepo.findInvoiceById(parsed.data.invoiceId);
  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const isExpired = parsed.data.action === "expired";
  const paymentMethod = parsed.data.action === "qris" ? "QR_CODE" : "VIRTUAL_ACCOUNT";
  const paymentChannel = parsed.data.action === "qris" ? "QRIS" : "BCA";

  const result = await processPaymentEvent({
    eventKey: `sim:${invoice.id}:${parsed.data.action}:${Date.now()}`,
    invoiceId: invoice.id,
    xenditId: invoice.xenditId || `sim_${invoice.id}`,
    status: isExpired ? "EXPIRED" : "PAID",
    paidAmountIdr: isExpired ? undefined : invoice.amountIdr,
    paymentMethod,
    paymentChannel,
    note: `Simulated via Local Xendit Simulator (${paymentChannel})`,
  });

  const targetLocale = invoice.locale || "id";
  const redirectUrl = isExpired
    ? `/${targetLocale}/checkout/${invoice.bookingId}?failed=1&invoiceId=${invoice.id}`
    : `/${targetLocale}/checkout/${invoice.bookingId}?paid=1&invoiceId=${invoice.id}`;

  return NextResponse.json({ ok: result.ok, status: result.status, redirectUrl });
}
