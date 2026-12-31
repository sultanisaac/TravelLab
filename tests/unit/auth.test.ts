import { describe, it, expect, beforeEach } from "vitest";
import { InMemoryRedis, setRedisForTests } from "@/server/redis";
import { resetInMemoryRateLimits } from "@/server/ratelimit";
import {
  loginUser,
  registerUser,
  requestPasswordReset,
  resetPasswordWithToken,
  verifyEmailWithToken,
} from "@/server/auth/service";
import { usersRepo } from "@/server/repositories/users.repo";

describe("auth service lifecycle (register, verify, login, reset + revoke)", () => {
  beforeEach(() => {
    setRedisForTests(new InMemoryRedis());
    resetInMemoryRateLimits();
  });

  it("registers, verifies email, logs in, and revokes all sessions on password reset", async () => {
    const { user, verifyToken, session } = await registerUser(
      {
        name: "Budi Test",
        email: "budi.test@example.com",
        phone: "081299998888",
        password: "Password123",
        locale: "id",
      },
      { setCookie: false },
    );

    expect(user.emailVerified).toBe(false);
    expect(await usersRepo.getSession(session.id, false)).not.toBeNull();

    const verified = await verifyEmailWithToken(verifyToken);
    expect(verified?.emailVerified).toBe(true);

    // Single-use verify token cannot be reused
    expect(await verifyEmailWithToken(verifyToken)).toBeNull();

    // Login succeeds
    const loginRes = await loginUser(
      { email: "budi.test@example.com", password: "Password123" },
      { setCookie: false },
    );
    expect(loginRes.user.id).toBe(user.id);

    // Password reset revokes all sessions
    const { token: resetToken } = await requestPasswordReset("budi.test@example.com", "id");
    expect(resetToken).not.toBeNull();
    const ok = await resetPasswordWithToken(resetToken!, "NewPassword456");
    expect(ok).toBe(true);

    // Old sessions revoked
    expect(await usersRepo.getSession(session.id, false)).toBeNull();
    expect(await usersRepo.getSession(loginRes.session.id, false)).toBeNull();

    // New password works, old fails
    await expect(
      loginUser({ email: "budi.test@example.com", password: "Password123" }, { setCookie: false }),
    ).rejects.toThrow("INVALID_CREDENTIALS");

    const loginNew = await loginUser(
      { email: "budi.test@example.com", password: "NewPassword456" },
      { setCookie: false },
    );
    expect(loginNew.user.id).toBe(user.id);
  });
});
