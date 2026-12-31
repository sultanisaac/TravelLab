import { NextResponse } from "next/server";
import { z } from "zod";
import { PasswordSchema, resetPasswordWithToken } from "@/server/auth/service";

const Schema = z.object({
  token: z.string().min(8),
  password: PasswordSchema,
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid password" },
      { status: 400 },
    );
  }
  const ok = await resetPasswordWithToken(parsed.data.token, parsed.data.password);
  if (!ok) {
    return NextResponse.json(
      { error: "Token tidak valid atau sudah kedaluwarsa." },
      { status: 400 },
    );
  }
  return NextResponse.json({ ok: true });
}
