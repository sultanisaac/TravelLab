import { NextResponse } from "next/server";
import { registerUser, RegisterInputSchema } from "@/server/auth/service";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = RegisterInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pendaftaran tidak valid." },
        { status: 400 },
      );
    }

    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
    const userAgent = request.headers.get("user-agent") || "";
    const { user } = await registerUser(parsed.data, { ip, userAgent, setCookie: true });

    return NextResponse.json(
      {
        ok: true,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        redirectPortal: "/portal",
      },
      { status: 201 },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "REGISTER_FAILED";
    if (msg === "EMAIL_EXISTS") {
      return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
    }
    if (msg === "RATE_LIMITED") {
      return NextResponse.json({ error: "Terlalu banyak permintaan." }, { status: 429 });
    }
    return NextResponse.json({ error: "Pendaftaran gagal." }, { status: 400 });
  }
}
