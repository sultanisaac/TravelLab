import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { cookies } from "next/headers";
import { z } from "zod";
import { randomToken } from "@/lib/crypto";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { usersRepo } from "@/server/repositories/users.repo";
import { checkRateLimit } from "@/server/ratelimit";
import { renderEmailLayout, sendNotification } from "@/server/email/mailer";
import { SESSION_COOKIE_NAME } from "./session-read";
import type { Locale, Role, Session, User } from "@/types/schemas";

const BCRYPT_COST = 12;
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export const PasswordSchema = z
  .string()
  .min(8, "Password minimal 8 karakter")
  .regex(/[A-Za-z]/, "Password harus mengandung huruf")
  .regex(/[0-9]/, "Password harus mengandung angka");

export const RegisterInputSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(8).max(25),
  password: PasswordSchema,
  locale: z.enum(["id", "en"]).default("id"),
});

export const LoginInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionAndCookie(params: {
  user: User;
  userAgent?: string;
  ip?: string;
  setCookie?: boolean;
}): Promise<Session> {
  const sid = randomToken(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000);
  const session: Session = {
    id: sid,
    userId: params.user.id,
    role: params.user.role,
    userAgent: params.userAgent ?? "",
    ip: params.ip ?? "",
    createdAt: now.toISOString(),
    lastActiveAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };

  await usersRepo.createSession(session);

  if (params.setCookie !== false) {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, sid, {
      httpOnly: true,
      secure:
        process.env.NODE_ENV === "production" &&
        !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://127.0.0.1") &&
        !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://localhost"),
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
  }
  return session;
}

export async function registerUser(
  rawInput: z.infer<typeof RegisterInputSchema>,
  meta?: { ip?: string; userAgent?: string; setCookie?: boolean },
): Promise<{ user: User; verifyToken: string; session: Session }> {
  await ensureSeeded();
  const input = RegisterInputSchema.parse(rawInput);

  const rl = await checkRateLimit({
    namespace: "register",
    identifier: meta?.ip || input.email,
    limit: 10,
    windowSeconds: 900,
  });
  if (!rl.allowed) {
    throw new Error("RATE_LIMITED");
  }

  const existing = await usersRepo.findByEmail(input.email);
  if (existing) {
    throw new Error("EMAIL_EXISTS");
  }

  const now = new Date().toISOString();
  const passwordHash = await hashPassword(input.password);
  const user: User = await usersRepo.saveUser({
    id: `user-${nanoid(10)}`,
    name: input.name.trim(),
    email: input.email.toLowerCase().trim(),
    phone: input.phone.trim(),
    passwordHash,
    role: "jamaah",
    emailVerified: false,
    mustChangePassword: false,
    preferredLocale: input.locale,
    preferredCurrency: input.locale === "en" ? "USD" : "IDR",
    elderlyMode: false,
    assignedDepartureIds: [],
    active: true,
    createdAt: now,
    updatedAt: now,
  });

  const verifyToken = randomToken(24);
  await usersRepo.createVerifyToken(verifyToken, user.id);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const verifyPath = input.locale === "en" ? "en/verify-email" : "id/verifikasi-email";
  const verifyUrl = `${siteUrl}/${verifyPath}?token=${verifyToken}`;

  await sendNotification({
    to: user.email,
    locale: input.locale,
    subject:
      input.locale === "en" ? "Verify your TravelLab account" : "Verifikasi Akun TravelLab Anda",
    text: `${input.locale === "en" ? "Verify your email:" : "Verifikasi email Anda:"} ${verifyUrl}`,
    html: renderEmailLayout({
      title: input.locale === "en" ? "Verify Your Email" : "Verifikasi Email Anda",
      greeting: `Assalamu'alaikum ${user.name},`,
      bodyHtml:
        input.locale === "en"
          ? "<p>Thank you for registering with TravelLab. Please click the button below to verify your email address (valid for 24 hours).</p>"
          : "<p>Terima kasih telah mendaftar di TravelLab. Silakan klik tombol di bawah ini untuk memverifikasi alamat email Anda (berlaku 24 jam).</p>",
      ctaLabel: input.locale === "en" ? "Verify Email" : "Verifikasi Email",
      ctaUrl: verifyUrl,
      locale: input.locale,
    }),
  });

  const session = await createSessionAndCookie({
    user,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    setCookie: meta?.setCookie,
  });

  return { user, verifyToken, session };
}

export async function loginUser(
  rawInput: z.infer<typeof LoginInputSchema>,
  meta?: { ip?: string; userAgent?: string; setCookie?: boolean },
): Promise<{ user: User; session: Session }> {
  await ensureSeeded();
  const input = LoginInputSchema.parse(rawInput);

  const rl = await checkRateLimit({
    namespace: "login",
    identifier: `${meta?.ip || "local"}:${input.email.toLowerCase()}`,
    limit: 5,
    windowSeconds: 900,
  });
  if (!rl.allowed) {
    throw new Error("RATE_LIMITED");
  }

  const user = await usersRepo.findByEmail(input.email);
  if (!user || !user.active) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const session = await createSessionAndCookie({
    user,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    setCookie: meta?.setCookie,
  });

  return { user, session };
}

export async function logoutCurrentSession(allDevices = false): Promise<void> {
  const cookieStore = await cookies();
  const sid = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (sid) {
    const session = await usersRepo.getSession(sid, false);
    if (session && allDevices) {
      await usersRepo.revokeAllUserSessions(session.userId);
    } else {
      await usersRepo.deleteSession(sid, session?.userId);
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function verifyEmailWithToken(token: string): Promise<User | null> {
  await ensureSeeded();
  const userId = await usersRepo.consumeVerifyToken(token);
  if (!userId) return null;
  const user = await usersRepo.findById(userId);
  if (!user) return null;
  return usersRepo.saveUser({
    ...user,
    emailVerified: true,
    updatedAt: new Date().toISOString(),
  });
}

export async function requestPasswordReset(
  email: string,
  locale: Locale = "id",
  ip = "local",
): Promise<{ token: string | null }> {
  await ensureSeeded();
  const rl = await checkRateLimit({
    namespace: "reset",
    identifier: `${ip}:${email.toLowerCase()}`,
    limit: 5,
    windowSeconds: 900,
  });
  if (!rl.allowed) {
    throw new Error("RATE_LIMITED");
  }

  const user = await usersRepo.findByEmail(email);
  if (!user) {
    // Do not reveal account existence
    return { token: null };
  }

  const token = randomToken(24);
  await usersRepo.createResetToken(token, user.id);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const resetUrl = `${siteUrl}/${locale}/reset-password?token=${token}`;

  await sendNotification({
    to: user.email,
    locale: user.preferredLocale,
    subject:
      user.preferredLocale === "en"
        ? "Reset your TravelLab password"
        : "Atur Ulang Kata Sandi TravelLab",
    text: `${user.preferredLocale === "en" ? "Reset link (1h):" : "Tautan reset (1 jam):"} ${resetUrl}`,
    html: renderEmailLayout({
      title: user.preferredLocale === "en" ? "Password Reset" : "Atur Ulang Kata Sandi",
      greeting: `Assalamu'alaikum ${user.name},`,
      bodyHtml:
        user.preferredLocale === "en"
          ? "<p>Click below to set a new password. This link expires in 1 hour and will sign you out of all devices.</p>"
          : "<p>Klik tombol di bawah untuk membuat kata sandi baru. Tautan berlaku 1 jam dan akan mengeluarkan semua sesi aktif Anda.</p>",
      ctaLabel: user.preferredLocale === "en" ? "Reset Password" : "Atur Ulang Kata Sandi",
      ctaUrl: resetUrl,
      locale: user.preferredLocale,
    }),
  });

  return { token };
}

export async function resetPasswordWithToken(token: string, newPassword: string): Promise<boolean> {
  await ensureSeeded();
  PasswordSchema.parse(newPassword);
  const userId = await usersRepo.consumeResetToken(token);
  if (!userId) return false;
  const user = await usersRepo.findById(userId);
  if (!user) return false;
  const passwordHash = await hashPassword(newPassword);
  await usersRepo.saveUser({
    ...user,
    passwordHash,
    mustChangePassword: false,
    updatedAt: new Date().toISOString(),
  });
  // Revoke all sessions on password reset (§7)
  await usersRepo.revokeAllUserSessions(user.id);
  return true;
}

export async function createStaffAccount(params: {
  name: string;
  email: string;
  phone: string;
  role: Role;
  tempPassword: string;
  assignedDepartureIds?: string[];
}): Promise<User> {
  await ensureSeeded();
  PasswordSchema.parse(params.tempPassword);
  const existing = await usersRepo.findByEmail(params.email);
  if (existing) throw new Error("EMAIL_EXISTS");
  const now = new Date().toISOString();
  const passwordHash = await hashPassword(params.tempPassword);
  return usersRepo.saveUser({
    id: `user-staff-${nanoid(8)}`,
    name: params.name.trim(),
    email: params.email.toLowerCase().trim(),
    phone: params.phone.trim(),
    passwordHash,
    role: params.role,
    emailVerified: true,
    mustChangePassword: true,
    preferredLocale: "id",
    preferredCurrency: "IDR",
    elderlyMode: false,
    assignedDepartureIds: params.assignedDepartureIds ?? [],
    active: true,
    createdAt: now,
    updatedAt: now,
  });
}
