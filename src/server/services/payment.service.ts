import { nanoid } from "nanoid";
import { convertMoney, formatIdr, formatUsd, splitInstallments } from "@/lib/money";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { usersRepo } from "@/server/repositories/users.repo";
import { createXenditInvoice, fetchXenditInvoice } from "@/server/xendit/client";
import { renderEmailLayout, sendNotification } from "@/server/email/mailer";
import type { Booking, Invoice, Locale, User } from "@/types/schemas";

export async function initiatePaymentForInvoice(params: {
  invoiceId: string;
  user: User;
  locale: Locale;
}): Promise<{ invoice: Invoice; paymentUrl: string }> {
  await ensureSeeded();
  const invoice = await paymentsRepo.findInvoiceById(params.invoiceId);
  if (!invoice) throw new Error("INVOICE_NOT_FOUND");
  if (invoice.status === "paid") {
    throw new Error("INVOICE_ALREADY_PAID");
  }

  const booking = await bookingsRepo.findBookingById(invoice.bookingId);
  if (!booking) throw new Error("BOOKING_NOT_FOUND");

  // Lock latest FX rate when an installment transitions from scheduled -> pending
  let updatedInvoice = invoice;
  if (invoice.status === "scheduled" || !invoice.xenditId) {
    const fx = await paymentsRepo.getCurrentFx();
    const amountIdr =
      invoice.baseCurrency === "USD"
        ? convertMoney(invoice.baseAmount, "USD", "IDR", fx.rate)
        : invoice.baseAmount;

    updatedInvoice = {
      ...invoice,
      amountIdr,
      fxRate: fx.rate,
      fxRateDate: fx.effectiveAt,
      status: "pending",
      locale: params.locale,
      updatedAt: new Date().toISOString(),
    };
  }

  const xendit = await createXenditInvoice({
    invoice: updatedInvoice,
    booking,
    user: params.user,
    locale: params.locale,
  });

  const saved = await paymentsRepo.saveInvoice({
    ...updatedInvoice,
    xenditId: xendit.xenditId,
    xenditUrl: xendit.invoiceUrl,
    locale: params.locale,
    updatedAt: new Date().toISOString(),
  });

  return { invoice: saved, paymentUrl: xendit.invoiceUrl };
}

/**
 * Create a custom partial payment or full early-settlement invoice on demand.
 */
export async function createExtraPaymentInvoice(params: {
  bookingId: string;
  amountBase: number;
  user: User;
  locale: Locale;
}): Promise<{ invoice: Invoice; paymentUrl: string }> {
  await ensureSeeded();
  const booking = await bookingsRepo.findBookingById(params.bookingId);
  if (!booking) throw new Error("BOOKING_NOT_FOUND");
  const remaining = Math.max(0, booking.totalBase - booking.paidBase);
  if (remaining <= 0) throw new Error("BOOKING_ALREADY_PAID");

  const safeAmount = Math.min(remaining, Math.max(1, Math.round(params.amountBase)));
  const fx = await paymentsRepo.getCurrentFx();
  const amountIdr = convertMoney(safeAmount, booking.baseCurrency, "IDR", fx.rate);
  const nowIso = new Date().toISOString();
  const dueAt = new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString();

  const inv = await paymentsRepo.saveInvoice({
    id: `inv-${nanoid(10)}`,
    invoiceNumber: `INV-${new Date().getUTCFullYear()}-${nanoid(6).toUpperCase()}`,
    bookingId: booking.id,
    bookingCode: booking.code,
    userId: booking.userId,
    kind: safeAmount >= remaining ? "full" : "partial",
    baseCurrency: booking.baseCurrency,
    baseAmount: safeAmount,
    amountIdr,
    fxRate: fx.rate,
    fxRateDate: fx.effectiveAt,
    status: "pending",
    dueAt,
    locale: params.locale,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  return initiatePaymentForInvoice({
    invoiceId: inv.id,
    user: params.user,
    locale: params.locale,
  });
}

/**
 * Recalculates remaining unpaid scheduled installments when partial or full early payments arrive.
 */
export async function recalculateRemainingInstallments(booking: Booking): Promise<void> {
  const remaining = Math.max(0, booking.totalBase - booking.paidBase);
  const allInvoices = await paymentsRepo.listInvoicesByBooking(booking.id);
  const unpaidScheduled = allInvoices
    .filter(
      (i) =>
        i.kind === "installment" &&
        (i.status === "scheduled" || i.status === "pending" || i.status === "overdue"),
    )
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());

  if (unpaidScheduled.length === 0) return;

  if (remaining <= 0) {
    for (const inv of unpaidScheduled) {
      await paymentsRepo.saveInvoice({
        ...inv,
        status: "cancelled",
        updatedAt: new Date().toISOString(),
      });
    }
    return;
  }

  const fx = await paymentsRepo.getCurrentFx();
  const parts = splitInstallments(remaining, unpaidScheduled.length);
  for (let i = 0; i < unpaidScheduled.length; i++) {
    const inv = unpaidScheduled[i]!;
    const newBase = parts[i]!;
    await paymentsRepo.saveInvoice({
      ...inv,
      baseAmount: newBase,
      amountIdr: convertMoney(newBase, booking.baseCurrency, "IDR", fx.rate),
      updatedAt: new Date().toISOString(),
    });
  }
}

export interface WebhookProcessInput {
  eventKey: string;
  invoiceId?: string;
  xenditId?: string;
  status: "PAID" | "SETTLED" | "EXPIRED" | string;
  paidAmountIdr?: number;
  paymentMethod?: string;
  paymentChannel?: string;
  actor?: { id: string; name: string; role: User["role"] };
  note?: string;
}

/**
 * Core idempotent payment webhook processor.
 * Used by BOTH real Xendit webhooks (/api/webhooks/xendit), local simulator, and manual finance approval.
 */
export async function processPaymentEvent(input: WebhookProcessInput): Promise<{
  ok: boolean;
  duplicate?: boolean;
  status: string;
  invoice?: Invoice;
  booking?: Booking;
}> {
  await ensureSeeded();

  // 1. Event-level idempotency (7 days)
  const freshEvent = await paymentsRepo.markWebhookProcessed(input.eventKey);
  if (!freshEvent) {
    return { ok: true, duplicate: true, status: "duplicate_event" };
  }

  const invoice = input.invoiceId
    ? await paymentsRepo.findInvoiceById(input.invoiceId)
    : input.xenditId
      ? await paymentsRepo.findInvoiceByXenditId(input.xenditId)
      : null;

  if (!invoice) {
    return { ok: false, status: "invoice_not_found" };
  }

  const booking = await bookingsRepo.findBookingById(invoice.bookingId);
  if (!booking) {
    return { ok: false, status: "booking_not_found" };
  }

  const upperStatus = input.status.toUpperCase();
  const nowIso = new Date().toISOString();

  // Handle EXPIRED
  if (upperStatus === "EXPIRED") {
    if (invoice.status !== "paid") {
      const expiredInv = await paymentsRepo.saveInvoice({
        ...invoice,
        status: "expired",
        updatedAt: nowIso,
      });
      return { ok: true, status: "expired", invoice: expiredInv, booking };
    }
    return { ok: true, status: "already_paid", invoice, booking };
  }

  // Handle PAID / SETTLED
  if (upperStatus !== "PAID" && upperStatus !== "SETTLED") {
    return { ok: true, status: "ignored_status", invoice, booking };
  }

  // Verify paid amount matches invoice amount (allow small tolerance only if not specified)
  if (input.paidAmountIdr !== undefined && input.paidAmountIdr < invoice.amountIdr) {
    return { ok: false, status: "amount_mismatch", invoice, booking };
  }

  // 2. Invoice-level SET NX confirmation lock (prevents double-crediting even across different event keys)
  const lockAcquired = await paymentsRepo.acquirePaymentConfirmLock(invoice.id);
  if (!lockAcquired) {
    return { ok: true, duplicate: true, status: "already_confirmed", invoice, booking };
  }

  const beforeStatus = invoice.status;
  const paidInvoice = await paymentsRepo.saveInvoice({
    ...invoice,
    status: "paid",
    paidAt: nowIso,
    paymentMethod: input.paymentMethod || invoice.paymentMethod || "VIRTUAL_ACCOUNT",
    paymentChannel: input.paymentChannel || invoice.paymentChannel || "BCA",
    manualNote: input.note || invoice.manualNote,
    verifiedBy: input.actor?.name,
    updatedAt: nowIso,
  });

  // Update booking paid balances
  const newPaidBase = Math.min(booking.totalBase, booking.paidBase + paidInvoice.baseAmount);
  const newPaidIdr = booking.paidIdr + paidInvoice.amountIdr;
  let newBookingStatus = booking.status;

  // Convert seat hold to sold on DP or Full initial payment
  if (booking.status === "pending_dp" || booking.status === "held") {
    if (booking.holdId) {
      const hold = await departuresRepo.getHold(booking.holdId);
      const seatResult = hold
        ? await departuresRepo.convertHoldToSold(hold)
        : (await departuresRepo.sellDirectSeats(booking.departureId, booking.totalSeats))
          ? "sold_after_expiry"
          : "no_seats";

      if (seatResult === "no_seats") {
        // Payment arrived after hold expired and departure is now full -> flag needs_review (§8.3)
        newBookingStatus = "needs_review";
      } else {
        newBookingStatus = newPaidBase >= booking.totalBase ? "paid_in_full" : "confirmed";
      }
    } else {
      newBookingStatus = newPaidBase >= booking.totalBase ? "paid_in_full" : "confirmed";
    }
    await opsRepo.incrFunnel("dp").catch(() => {});
  } else if (newPaidBase >= booking.totalBase) {
    newBookingStatus = "paid_in_full";
    await opsRepo.incrFunnel("paid_in_full").catch(() => {});
  } else if (booking.status === "confirmed" || booking.status === "overdue") {
    newBookingStatus = "installment";
  }

  const updatedBooking = await bookingsRepo.saveBooking({
    ...booking,
    paidBase: newPaidBase,
    paidIdr: newPaidIdr,
    status: newBookingStatus,
    updatedAt: nowIso,
  });

  // Recalculate remaining installments if early/partial/full settlement occurred
  if (
    paidInvoice.kind === "partial" ||
    paidInvoice.kind === "full" ||
    newPaidBase >= updatedBooking.totalBase
  ) {
    await recalculateRemainingInstallments(updatedBooking);
  }

  // Update departure status (almost_full / full)
  const seats = await departuresRepo.getSeats(updatedBooking.departureId);
  const dep = await departuresRepo.findById(updatedBooking.departureId);
  const settings = await opsRepo.getSettings();
  if (
    dep &&
    dep.status !== "cancelled" &&
    dep.status !== "departed" &&
    dep.status !== "completed"
  ) {
    const nextDepStatus =
      seats.available <= 0
        ? "full"
        : seats.available <= settings.almostFullThreshold
          ? "almost_full"
          : "open";
    if (nextDepStatus !== dep.status) {
      await departuresRepo.save({ ...dep, status: nextDepStatus, updatedAt: nowIso });
    }
  }

  // Audit log entry
  await opsRepo.appendAudit({
    id: `audit-${nanoid(10)}`,
    actorId: input.actor?.id || "system-xendit",
    actorName: input.actor?.name || "Xendit Webhook",
    actorRole: input.actor?.role || "finance",
    action: "payment.confirmed",
    entityType: "invoice",
    entityId: paidInvoice.id,
    before: { status: beforeStatus, paidBase: booking.paidBase },
    after: {
      status: "paid",
      amountIdr: paidInvoice.amountIdr,
      paidBase: updatedBooking.paidBase,
      bookingStatus: updatedBooking.status,
    },
    note: input.note || `Confirmed via ${paidInvoice.paymentChannel || paidInvoice.paymentMethod}`,
    timestamp: nowIso,
  });

  // Send bilingual receipt email
  const owner = await usersRepo.findById(updatedBooking.userId);
  if (owner) {
    const loc = owner.preferredLocale || updatedBooking.bookingLocale || "id";
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const portalPath = loc === "en" ? "en/portal/documents" : "id/portal/dokumen";
    const baseFormatted =
      paidInvoice.baseCurrency === "USD"
        ? formatUsd(paidInvoice.baseAmount, { showCents: true })
        : formatIdr(paidInvoice.baseAmount);
    await sendNotification({
      to: owner.email,
      locale: loc,
      subject:
        loc === "en"
          ? `Payment Receipt ${paidInvoice.invoiceNumber} (${updatedBooking.code})`
          : `Kuitansi Pembayaran ${paidInvoice.invoiceNumber} (${updatedBooking.code})`,
      text: `Booking ${updatedBooking.code}: ${formatIdr(paidInvoice.amountIdr)} (${baseFormatted}) confirmed. Portal: ${siteUrl}/${portalPath}`,
      html: renderEmailLayout({
        title: loc === "en" ? "Payment Confirmed" : "Pembayaran Dikonfirmasi",
        greeting: `Assalamu'alaikum ${owner.name},`,
        bodyHtml:
          loc === "en"
            ? `<p>We have received your payment for booking <strong>${updatedBooking.code}</strong>.</p><p>Amount paid: <strong>${formatIdr(paidInvoice.amountIdr)}</strong> (${baseFormatted}, FX locked: ${formatIdr(paidInvoice.fxRate)}/USD).</p>`
            : `<p>Pembayaran Anda untuk kode booking <strong>${updatedBooking.code}</strong> telah kami terima.</p><p>Nominal dibayar: <strong>${formatIdr(paidInvoice.amountIdr)}</strong> (${baseFormatted}, kurs terkunci: ${formatIdr(paidInvoice.fxRate)}/USD).</p>`,
        ctaLabel: loc === "en" ? "Open Jamaah Portal" : "Buka Portal Jamaah",
        ctaUrl: `${siteUrl}/${portalPath}`,
        locale: loc,
      }),
    });
  }

  return { ok: true, status: "paid", invoice: paidInvoice, booking: updatedBooking };
}

export async function syncInvoiceFromXendit(invoiceId: string): Promise<{
  status: string;
  updated: boolean;
}> {
  await ensureSeeded();
  const invoice = await paymentsRepo.findInvoiceById(invoiceId);
  if (!invoice) throw new Error("INVOICE_NOT_FOUND");
  if (invoice.status === "paid") return { status: "paid", updated: false };
  if (!invoice.xenditId) return { status: invoice.status, updated: false };

  const remote = await fetchXenditInvoice(invoice.xenditId);
  if (!remote) return { status: invoice.status, updated: false };

  if (remote.status === "PAID" || remote.status === "SETTLED") {
    await processPaymentEvent({
      eventKey: `sync:${invoice.xenditId}:${remote.status}`,
      invoiceId: invoice.id,
      xenditId: invoice.xenditId,
      status: remote.status,
      paidAmountIdr: remote.paid_amount ?? invoice.amountIdr,
      paymentMethod: remote.payment_method,
      paymentChannel: remote.payment_channel,
    });
    return { status: "paid", updated: true };
  }
  return { status: remote.status.toLowerCase(), updated: false };
}
