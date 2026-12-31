import { cookies } from "next/headers";
import { usersRepo } from "@/server/repositories/users.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import type { User } from "@/types/schemas";

export const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "tl_session";

export async function getSessionUser(): Promise<User | null> {
  await ensureSeeded();
  const cookieStore = await cookies();
  const sid = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sid) return null;
  const session = await usersRepo.getSession(sid, true);
  if (!session) return null;
  const user = await usersRepo.findById(session.userId);
  if (!user || !user.active) return null;
  return user;
}
