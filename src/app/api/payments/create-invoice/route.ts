import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import {
  createExtraPaymentInvoice,
  initiatePaymentForInvoice,
} from "@/server/services/payment.service";

const Schema = z.object({
  invoiceId: z.string().optional(),
  bookingId: z.string().optional(),
  customAmountBase: z.number().int().positive().optional(),
  locale: z.enum(["id", "en"]).default("id"),
});

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json().catch(() => null);
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    if (parsed.data.invoiceId) {
      const inv = await paymentsRepo.findInvoiceById(parsed.data.invoiceId);
      if (!inv) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
      if (!can(user, "create", "payment", { ownerId: inv.userId })) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const res = await initiatePaymentForInvoice({
        invoiceId: inv.id,
        user,
        locale: parsed.data.locale,
      });
      return NextResponse.json({ ok: true, ...res });
    }

    if (parsed.data.bookingId && parsed.data.customAmountBase) {
      const booking = await bookingsRepo.findBookingById(parsed.data.bookingId);
      if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
      if (!can(user, "create", "payment", { ownerId: booking.userId })) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const res = await createExtraPaymentInvoice({
        bookingId: booking.id,
        amountBase: parsed.data.customAmountBase,
        user,
        locale: parsed.data.locale,
      });
      return NextResponse.json({ ok: true, ...res });
    }

    return NextResponse.json(
      { error: "Provide invoiceId or bookingId + customAmountBase" },
      { status: 400 },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "PAYMENT_INIT_FAILED";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
