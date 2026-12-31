import { NextResponse } from "next/server";
import { verifyEmailWithToken } from "@/server/auth/service";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const token = (body as { token?: string } | null)?.token;
  if (!token) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 });
  }
  const user = await verifyEmailWithToken(token);
  if (!user) {
    return NextResponse.json(
      { error: "Token tidak valid atau sudah kedaluwarsa." },
      { status: 400 },
    );
  }
  return NextResponse.json({ ok: true, email: user.email });
}
