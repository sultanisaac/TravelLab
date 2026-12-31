import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { registerUser } from "@/server/auth/service";
import { finalizeBookingFromHold, JamaahInputSchema } from "@/server/services/booking.service";

const CreateBookingSchema = z.object({
  holdId: z.string().min(4),
  jamaahInputs: z.array(JamaahInputSchema).min(1),
  selectedAddonCodes: z.array(z.string()).default([]),
  promoCode: z.string().optional(),
  referralCode: z.string().optional(),
  paymentPlan: z.enum(["dp_installment", "full"]).default("dp_installment"),
  locale: z.enum(["id", "en"]).default("id"),
  pdpConsent: z.boolean(),
  termsConsent: z.boolean(),
  guestRegistration: z
    .object({
      name: z.string().min(2),
      email: z.string().email(),
      phone: z.string().min(8),
      password: z.string().min(8),
    })
    .optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = CreateBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pemesanan tidak valid." },
        { status: 400 },
      );
    }

    let user = await getSessionUser();
    if (!user) {
      if (!parsed.data.guestRegistration) {
        return NextResponse.json(
          { error: "Silakan masuk atau lengkapi pendaftaran akun terlebih dahulu." },
          { status: 401 },
        );
      }
      const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
      const userAgent = request.headers.get("user-agent") || "";
      const reg = await registerUser(
        {
          ...parsed.data.guestRegistration,
          locale: parsed.data.locale,
        },
        { ip, userAgent, setCookie: true },
      );
      user = reg.user;
    }

    const result = await finalizeBookingFromHold({
      holdId: parsed.data.holdId,
      userId: user.id,
      jamaahInputs: parsed.data.jamaahInputs,
      selectedAddonCodes: parsed.data.selectedAddonCodes,
      promoCode: parsed.data.promoCode,
      referralCode: parsed.data.referralCode,
      paymentPlan: parsed.data.paymentPlan,
      locale: parsed.data.locale,
      pdpConsent: parsed.data.pdpConsent,
      termsConsent: parsed.data.termsConsent,
    });

    return NextResponse.json(
      {
        ok: true,
        bookingId: result.booking.id,
        bookingCode: result.booking.code,
        initialInvoiceId: result.initialInvoice.id,
      },
      { status: 201 },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "BOOKING_FAILED";
    if (msg === "HOLD_EXPIRED") {
      return NextResponse.json(
        { error: "Waktu penguncian kursi telah berakhir. Silakan ulangi pemilihan kursi." },
        { status: 410 },
      );
    }
    if (msg === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan masuk dengan akun Anda." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
