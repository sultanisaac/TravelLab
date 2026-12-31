import { getRedis } from "@/server/redis";
import { SessionSchema, UserSchema, type Session, type User } from "@/types/schemas";

const KEYS = {
  user: (id: string) => `tl:user:${id}`,
  userEmail: (email: string) => `tl:user:email:${email.toLowerCase().trim()}`,
  usersAll: "tl:users:all",
  session: (sid: string) => `tl:session:${sid}`,
  sessionsUser: (userId: string) => `tl:sessions:user:${userId}`,
  verifyToken: (token: string) => `tl:token:verify:${token}`,
  resetToken: (token: string) => `tl:token:reset:${token}`,
};

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days sliding

export const usersRepo = {
  async saveUser(user: User): Promise<User> {
    const validated = UserSchema.parse({
      ...user,
      email: user.email.toLowerCase().trim(),
    });
    const redis = getRedis();
    await redis.set(KEYS.user(validated.id), validated);
    await redis.set(KEYS.userEmail(validated.email), validated.id);
    await redis.sadd(KEYS.usersAll, validated.id);
    return validated;
  },

  async findById(id: string): Promise<User | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.user(id));
    if (!raw) return null;
    const parsed = UserSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async findByEmail(email: string): Promise<User | null> {
    const redis = getRedis();
    const id = await redis.get<string>(KEYS.userEmail(email));
    if (!id) return null;
    return this.findById(id);
  },

  async listAllUsers(): Promise<User[]> {
    const redis = getRedis();
    const ids = await redis.smembers(KEYS.usersAll);
    const items = await Promise.all(ids.map((id) => this.findById(id)));
    return items.filter((u): u is User => u !== null);
  },

  // Sessions
  async createSession(session: Session): Promise<Session> {
    const validated = SessionSchema.parse(session);
    const redis = getRedis();
    await redis.set(KEYS.session(validated.id), validated, { ex: SESSION_TTL_SECONDS });
    await redis.sadd(KEYS.sessionsUser(validated.userId), validated.id);
    return validated;
  },

  async getSession(sid: string, touch = true): Promise<Session | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.session(sid));
    if (!raw) return null;
    const parsed = SessionSchema.safeParse(raw);
    if (!parsed.success) return null;
    if (new Date(parsed.data.expiresAt).getTime() <= Date.now()) {
      await this.deleteSession(sid, parsed.data.userId);
      return null;
    }
    if (touch) {
      const updated: Session = {
        ...parsed.data,
        lastActiveAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString(),
      };
      await redis.set(KEYS.session(sid), updated, { ex: SESSION_TTL_SECONDS });
      return updated;
    }
    return parsed.data;
  },

  async deleteSession(sid: string, userId?: string): Promise<void> {
    const redis = getRedis();
    if (!userId) {
      const existing = await this.getSession(sid, false);
      userId = existing?.userId;
    }
    await redis.del(KEYS.session(sid));
    if (userId) {
      await redis.srem(KEYS.sessionsUser(userId), sid);
    }
  },

  async listUserSessions(userId: string): Promise<Session[]> {
    const redis = getRedis();
    const sids = await redis.smembers(KEYS.sessionsUser(userId));
    const sessions: Session[] = [];
    for (const sid of sids) {
      const session = await this.getSession(sid, false);
      if (session) {
        sessions.push(session);
      } else {
        await redis.srem(KEYS.sessionsUser(userId), sid);
      }
    }
    return sessions;
  },

  async revokeAllUserSessions(userId: string): Promise<void> {
    const redis = getRedis();
    const sids = await redis.smembers(KEYS.sessionsUser(userId));
    if (sids.length > 0) {
      await redis.del(...sids.map((s) => KEYS.session(s)));
      await redis.del(KEYS.sessionsUser(userId));
    }
  },

  // Tokens
  async createVerifyToken(token: string, userId: string): Promise<void> {
    const redis = getRedis();
    await redis.set(KEYS.verifyToken(token), userId, { ex: 60 * 60 * 24 }); // 24h
  },

  async consumeVerifyToken(token: string): Promise<string | null> {
    const redis = getRedis();
    const userId = await redis.get<string>(KEYS.verifyToken(token));
    if (!userId) return null;
    await redis.del(KEYS.verifyToken(token));
    return userId;
  },

  async createResetToken(token: string, userId: string): Promise<void> {
    const redis = getRedis();
    await redis.set(KEYS.resetToken(token), userId, { ex: 60 * 60 }); // 1h
  },

  async consumeResetToken(token: string): Promise<string | null> {
    const redis = getRedis();
    const userId = await redis.get<string>(KEYS.resetToken(token));
    if (!userId) return null;
    await redis.del(KEYS.resetToken(token));
    return userId;
  },
};
