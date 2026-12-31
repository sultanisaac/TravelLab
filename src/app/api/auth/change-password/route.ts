import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { hashPassword, PasswordSchema, verifyPassword } from "@/server/auth/service";
import { usersRepo } from "@/server/repositories/users.repo";

const ChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: PasswordSchema,
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const parsed = ChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 },
    );
  }
  const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "Kata sandi saat ini tidak sesuai." }, { status: 400 });
  }
  const passwordHash = await hashPassword(parsed.data.newPassword);
  await usersRepo.saveUser({
    ...user,
    passwordHash,
    mustChangePassword: false,
    updatedAt: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true });
}
