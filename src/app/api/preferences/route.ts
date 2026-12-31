import { NextResponse } from "next/server";
import { z } from "zod";
import { CURRENCY_COOKIE_NAME } from "@/lib/money";
import { cookies } from "next/headers";
import { usersRepo } from "@/server/repositories/users.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";

const PrefSchema = z.object({
  locale: z.enum(["id", "en"]).optional(),
  currency: z.enum(["IDR", "USD"]).optional(),
  elderlyMode: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = await request.json();
    const parsed = PrefSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid preferences" }, { status: 400 });
    }

    const cookieStore = await cookies();
    const response = NextResponse.json({ ok: true });

    if (parsed.data.locale) {
      response.cookies.set("NEXT_LOCALE", parsed.data.locale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }
    if (parsed.data.currency) {
      response.cookies.set(CURRENCY_COOKIE_NAME, parsed.data.currency, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }

    // If user has an active session, persist preference to their profile as well
    const sessionCookieName = process.env.SESSION_COOKIE_NAME || "tl_session";
    const sid = cookieStore.get(sessionCookieName)?.value;
    if (sid) {
      const session = await usersRepo.getSession(sid, false);
      if (session) {
        const user = await usersRepo.findById(session.userId);
        if (user) {
          await usersRepo.saveUser({
            ...user,
            preferredLocale: parsed.data.locale ?? user.preferredLocale,
            preferredCurrency: parsed.data.currency ?? user.preferredCurrency,
            elderlyMode: parsed.data.elderlyMode ?? user.elderlyMode,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }

    return response;
  } catch {
    return NextResponse.json({ error: "Failed to save preferences" }, { status: 500 });
  }
}
