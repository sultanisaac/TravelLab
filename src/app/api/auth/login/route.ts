import { NextResponse } from "next/server";
import { loginUser, LoginInputSchema } from "@/server/auth/service";
import { defaultPortalForRole } from "@/server/auth/permissions";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = LoginInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Email dan kata sandi wajib diisi." }, { status: 400 });
    }

    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
    const userAgent = request.headers.get("user-agent") || "";
    const { user } = await loginUser(parsed.data, { ip, userAgent, setCookie: true });

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
      redirectPortal: defaultPortalForRole(user.role),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "LOGIN_FAILED";
    if (msg === "RATE_LIMITED") {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit." },
        { status: 429 },
      );
    }
    return NextResponse.json({ error: "Email atau kata sandi tidak valid." }, { status: 401 });
  }
}
