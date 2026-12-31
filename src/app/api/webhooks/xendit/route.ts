import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyXenditWebhookToken } from "@/server/xendit/client";
import { processPaymentEvent } from "@/server/services/payment.service";

const XenditWebhookSchema = z.object({
  id: z.string().min(1),
  external_id: z.string().min(1),
  status: z.string().min(1),
  amount: z.number().optional(),
  paid_amount: z.number().optional(),
  payment_method: z.string().optional(),
  payment_channel: z.string().optional(),
  updated: z.string().optional(),
});

export async function POST(request: Request) {
  const token = request.headers.get("x-callback-token");
  if (!verifyXenditWebhookToken(token)) {
    return NextResponse.json({ error: "Invalid callback token" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = XenditWebhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }

  const payload = parsed.data;
  const eventKey = `xendit:${payload.id}:${payload.status}:${payload.updated ?? "v1"}`;

  const result = await processPaymentEvent({
    eventKey,
    invoiceId: payload.external_id,
    xenditId: payload.id,
    status: payload.status,
    paidAmountIdr: payload.paid_amount ?? payload.amount,
    paymentMethod: payload.payment_method,
    paymentChannel: payload.payment_channel,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.status }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    status: result.status,
    duplicate: result.duplicate ?? false,
  });
}
