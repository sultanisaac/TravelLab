import { nanoid } from "nanoid";
import { timingSafeEqualStr } from "@/lib/crypto";
import type { Booking, Invoice, Locale, User } from "@/types/schemas";

const QRIS_MAX_IDR = 10_000_000;
const LOCAL_SIMULATOR_CALLBACK_TOKEN = "travellab-local-simulator-webhook-token";

export function isXenditSimulatorMode(): boolean {
  return !process.env.XENDIT_SECRET_KEY;
}

export function getExpectedWebhookToken(): string {
  return process.env.XENDIT_WEBHOOK_TOKEN || LOCAL_SIMULATOR_CALLBACK_TOKEN;
}

export function verifyXenditWebhookToken(headerToken: string | null): boolean {
  if (!headerToken) return false;
  const expected = getExpectedWebhookToken();
  return timingSafeEqualStr(headerToken, expected);
}

export function getAllowedPaymentMethods(amountIdr: number): string[] {
  const baseMethods = [
    "BCA",
    "BNI",
    "BRI",
    "MANDIRI",
    "PERMATA",
    "BSI",
    "OVO",
    "DANA",
    "SHOPEEPAY",
    "LINKAJA",
    "CREDIT_CARD",
  ];
  if (amountIdr <= QRIS_MAX_IDR) {
    return ["QRIS", ...baseMethods];
  }
  return baseMethods;
}

export async function createXenditInvoice(params: {
  invoice: Invoice;
  booking: Booking;
  user: User;
  locale: Locale;
}): Promise<{ xenditId: string; invoiceUrl: string; simulated: boolean }> {
  const { invoice, booking, user, locale } = params;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const successUrl = `${siteUrl}/${locale}/checkout/${booking.id}?paid=1&invoiceId=${invoice.id}`;
  const failureUrl = `${siteUrl}/${locale}/checkout/${booking.id}?failed=1&invoiceId=${invoice.id}`;

  if (isXenditSimulatorMode()) {
    const simId = invoice.xenditId || `sim_inv_${nanoid(12)}`;
    return {
      xenditId: simId,
      invoiceUrl: `/checkout-simulator/${invoice.id}`,
      simulated: true,
    };
  }

  const secretKey = process.env.XENDIT_SECRET_KEY!;
  const authHeader = `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
  const dueSeconds = Math.max(
    900,
    Math.min(
      60 * 60 * 24 * 30,
      Math.floor((new Date(invoice.dueAt).getTime() - Date.now()) / 1000),
    ),
  );

  const response = await fetch("https://api.xendit.co/v2/invoices", {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      external_id: invoice.id,
      amount: invoice.amountIdr,
      currency: "IDR",
      payer_email: user.email,
      description: `TravelLab ${booking.code} (${invoice.kind.toUpperCase()})`,
      invoice_duration: dueSeconds,
      success_redirect_url: successUrl,
      failure_redirect_url: failureUrl,
      payment_methods: getAllowedPaymentMethods(invoice.amountIdr),
      customer: {
        given_names: user.name,
        email: user.email,
        mobile_number: user.phone,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Xendit invoice creation failed: ${errText}`);
  }

  const data = (await response.json()) as { id: string; invoice_url: string };
  return {
    xenditId: data.id,
    invoiceUrl: data.invoice_url,
    simulated: false,
  };
}

export async function fetchXenditInvoice(xenditId: string): Promise<{
  status: string;
  paid_amount?: number;
  payment_method?: string;
  payment_channel?: string;
} | null> {
  if (isXenditSimulatorMode()) {
    return null;
  }
  const secretKey = process.env.XENDIT_SECRET_KEY!;
  const authHeader = `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
  const res = await fetch(`https://api.xendit.co/v2/invoices/${encodeURIComponent(xenditId)}`, {
    headers: { Authorization: authHeader },
  });
  if (!res.ok) return null;
  return (await res.json()) as {
    status: string;
    paid_amount?: number;
    payment_method?: string;
    payment_channel?: string;
  };
}
