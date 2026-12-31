import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth/session-read";
import { usersRepo } from "@/server/repositories/users.repo";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  const sessions = await usersRepo.listUserSessions(user.id);
  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      emailVerified: user.emailVerified,
      mustChangePassword: user.mustChangePassword,
      preferredLocale: user.preferredLocale,
      preferredCurrency: user.preferredCurrency,
      elderlyMode: user.elderlyMode,
    },
    activeSessions: sessions.length,
  });
}
