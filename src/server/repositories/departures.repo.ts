import { getRedis } from "@/server/redis";
import {
  atomicConvertHoldToSold,
  atomicHoldSeats,
  atomicReleaseHold,
  atomicReleaseSoldSeats,
  atomicSellDirectSeats,
  getSeatCounts,
  reconcileExpiredHolds,
  seatKeys,
} from "@/server/lua/seats";
import {
  DepartureSchema,
  HoldSchema,
  WaitlistEntrySchema,
  type Departure,
  type Hold,
  type SeatCount,
  type WaitlistEntry,
} from "@/types/schemas";

const KEYS = {
  dep: (id: string) => `tl:departure:${id}`,
  byPkg: (pkgId: string) => `tl:departures:package:${pkgId}`,
  upcoming: "tl:departures:upcoming",
  waitlist: (depId: string) => `tl:waitlist:${depId}`,
  waitlistItem: (depId: string, id: string) => `tl:waitlist:item:${depId}:${id}`,
};

export const departuresRepo = {
  async save(dep: Departure, initialSold = 0): Promise<Departure> {
    const validated = DepartureSchema.parse(dep);
    const redis = getRedis();
    const score = new Date(validated.departureDate).getTime();
    await redis.set(KEYS.dep(validated.id), validated);
    await redis.zadd(KEYS.byPkg(validated.packageId), { member: validated.id, score });
    await redis.zadd(KEYS.upcoming, { member: validated.id, score });

    const sKey = seatKeys(validated.id).seats;
    const existingSeats = await redis.hgetall<{ quota?: number; held?: number; sold?: number }>(
      sKey,
    );
    if (!existingSeats || existingSeats.quota === undefined) {
      await redis.hset(sKey, { quota: validated.quota, held: 0, sold: initialSold });
    } else if (Number(existingSeats.quota) !== validated.quota) {
      await redis.hset(sKey, { quota: validated.quota });
    }
    return validated;
  },

  async findById(id: string): Promise<Departure | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.dep(id));
    if (!raw) return null;
    const parsed = DepartureSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async listByPackage(packageId: string): Promise<Departure[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.byPkg(packageId), 0, -1);
    const items = await Promise.all(ids.map((id) => this.findById(id)));
    return items.filter((d): d is Departure => d !== null);
  },

  async listAll(): Promise<Departure[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.upcoming, 0, -1);
    const items = await Promise.all(ids.map((id) => this.findById(id)));
    return items.filter((d): d is Departure => d !== null);
  },

  async delete(id: string): Promise<void> {
    const existing = await this.findById(id);
    if (!existing) return;
    const redis = getRedis();
    await redis.del(KEYS.dep(id), seatKeys(id).seats);
    await redis.zrem(KEYS.byPkg(existing.packageId), id);
    await redis.zrem(KEYS.upcoming, id);
  },

  async getSeats(departureId: string): Promise<SeatCount> {
    return getSeatCounts(getRedis(), departureId);
  },

  async reconcileHolds(departureId: string, nowMs?: number): Promise<number> {
    return reconcileExpiredHolds(getRedis(), departureId, nowMs);
  },

  async holdSeats(hold: Hold, ttlSeconds: number): Promise<boolean> {
    const validated = HoldSchema.parse(hold);
    return atomicHoldSeats(getRedis(), validated, ttlSeconds);
  },

  async getHold(holdId: string): Promise<Hold | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(`tl:hold:${holdId}`);
    if (!raw) return null;
    const parsed = HoldSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async updateHold(hold: Hold, ttlSeconds?: number): Promise<void> {
    const validated = HoldSchema.parse(hold);
    const redis = getRedis();
    const remaining =
      ttlSeconds ??
      Math.max(60, Math.ceil((new Date(validated.expiresAt).getTime() - Date.now()) / 1000));
    await redis.set(`tl:hold:${validated.id}`, validated, { ex: remaining });
  },

  async releaseHold(departureId: string, holdId: string, seats: number): Promise<boolean> {
    return atomicReleaseHold(getRedis(), departureId, holdId, seats);
  },

  async convertHoldToSold(hold: Hold): Promise<"converted" | "sold_after_expiry" | "no_seats"> {
    return atomicConvertHoldToSold(getRedis(), hold);
  },

  async sellDirectSeats(departureId: string, count: number): Promise<boolean> {
    return atomicSellDirectSeats(getRedis(), departureId, count);
  },

  async releaseSoldSeats(departureId: string, count: number): Promise<void> {
    await atomicReleaseSoldSeats(getRedis(), departureId, count);
  },

  async addWaitlist(entry: WaitlistEntry): Promise<WaitlistEntry> {
    const validated = WaitlistEntrySchema.parse(entry);
    const redis = getRedis();
    await redis.set(KEYS.waitlistItem(validated.departureId, validated.id), validated);
    await redis.zadd(KEYS.waitlist(validated.departureId), {
      member: validated.id,
      score: new Date(validated.createdAt).getTime(),
    });
    return validated;
  },

  async listWaitlist(departureId: string): Promise<WaitlistEntry[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.waitlist(departureId), 0, -1);
    const items = await Promise.all(
      ids.map(async (id) => {
        const raw = await redis.get<unknown>(KEYS.waitlistItem(departureId, id));
        const parsed = WaitlistEntrySchema.safeParse(raw);
        return parsed.success ? parsed.data : null;
      }),
    );
    return items.filter((w): w is WaitlistEntry => w !== null);
  },
};
