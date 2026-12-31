import { NextResponse } from "next/server";
import { z } from "zod";
import { requestPasswordReset } from "@/server/auth/service";

const Schema = z.object({
  email: z.string().email(),
  locale: z.enum(["id", "en"]).default("id"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }
    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
    await requestPasswordReset(parsed.data.email, parsed.data.locale, ip);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "RATE_LIMITED") {
      return NextResponse.json({ error: "Rate limited" }, { status: 429 });
    }
    return NextResponse.json({ ok: true });
  }
}
