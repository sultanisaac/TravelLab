import { Redis } from "@upstash/redis";

export interface ZMember {
  member: string;
  score: number;
}

export interface RedisClient {
  readonly isInMemory: boolean;
  get<T = string>(key: string): Promise<T | null>;
  set(key: string, value: unknown, options?: { ex?: number; nx?: boolean }): Promise<string | null>;
  del(...keys: string[]): Promise<number>;
  exists(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  ttl(key: string): Promise<number>;
  incr(key: string): Promise<number>;
  hget<T = string>(key: string, field: string): Promise<T | null>;
  hgetall<T extends Record<string, unknown> = Record<string, string>>(
    key: string,
  ): Promise<T | null>;
  hset(key: string, map: Record<string, unknown>): Promise<number>;
  hincrby(key: string, field: string, increment: number): Promise<number>;
  sadd(key: string, ...members: string[]): Promise<number>;
  srem(key: string, ...members: string[]): Promise<number>;
  smembers(key: string): Promise<string[]>;
  sismember(key: string, member: string): Promise<number>;
  zadd(key: string, ...items: ZMember[]): Promise<number>;
  zrem(key: string, ...members: string[]): Promise<number>;
  zrange(key: string, start: number, stop: number, options?: { rev?: boolean }): Promise<string[]>;
  zrangeByScore(key: string, min: number, max: number): Promise<string[]>;
  zcard(key: string): Promise<number>;
  keys(pattern: string): Promise<string[]>;
  eval<T = unknown>(script: string, keys: string[], args: (string | number)[]): Promise<T>;
  flushAll(): Promise<void>;
  /** Synchronous atomic critical section for InMemoryRedis (mirrors single-threaded Redis Lua). */
  runSyncAtomic?<T>(fn: () => T): T;
}

interface StoreEntry {
  type: "string" | "hash" | "set" | "zset";
  value: unknown;
  expiresAt?: number; // epoch ms
}

/**
 * Full-featured in-memory Redis implementation for zero-config local development and unit testing.
 * Supports strings, hashes, sets, sorted sets, TTLs, SET NX, pattern keys, and atomic JS callbacks.
 */
export class InMemoryRedis implements RedisClient {
  readonly isInMemory = true;
  private store = new Map<string, StoreEntry>();

  private getEntry(key: string): StoreEntry | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt !== undefined && Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry;
  }

  async get<T = string>(key: string): Promise<T | null> {
    const entry = this.getEntry(key);
    if (!entry || entry.type !== "string") return null;
    const raw = entry.value;
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw) as T;
      } catch {
        return raw as unknown as T;
      }
    }
    return raw as T;
  }

  async set(
    key: string,
    value: unknown,
    options?: { ex?: number; nx?: boolean },
  ): Promise<string | null> {
    const existing = this.getEntry(key);
    if (options?.nx && existing !== undefined) {
      return null;
    }
    const serialized = typeof value === "string" ? value : JSON.stringify(value);
    const expiresAt = options?.ex ? Date.now() + options.ex * 1000 : undefined;
    this.store.set(key, { type: "string", value: serialized, expiresAt });
    return "OK";
  }

  async del(...keys: string[]): Promise<number> {
    let count = 0;
    for (const key of keys) {
      if (this.store.delete(key)) count++;
    }
    return count;
  }

  async exists(key: string): Promise<number> {
    return this.getEntry(key) ? 1 : 0;
  }

  async expire(key: string, seconds: number): Promise<number> {
    const entry = this.getEntry(key);
    if (!entry) return 0;
    entry.expiresAt = Date.now() + seconds * 1000;
    return 1;
  }

  async ttl(key: string): Promise<number> {
    const entry = this.getEntry(key);
    if (!entry) return -2;
    if (entry.expiresAt === undefined) return -1;
    return Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000));
  }

  async incr(key: string): Promise<number> {
    const entry = this.getEntry(key);
    const current = entry && entry.type === "string" ? Number(entry.value) || 0 : 0;
    const next = current + 1;
    this.store.set(key, {
      type: "string",
      value: String(next),
      expiresAt: entry?.expiresAt,
    });
    return next;
  }

  async hget<T = string>(key: string, field: string): Promise<T | null> {
    const entry = this.getEntry(key);
    if (!entry || entry.type !== "hash") return null;
    const map = entry.value as Record<string, string>;
    if (!(field in map)) return null;
    const val = map[field] as string;
    const num = Number(val);
    if (!Number.isNaN(num) && val !== "") return num as unknown as T;
    return val as unknown as T;
  }

  async hgetall<T extends Record<string, unknown> = Record<string, string>>(
    key: string,
  ): Promise<T | null> {
    const entry = this.getEntry(key);
    if (!entry || entry.type !== "hash") return null;
    const map = entry.value as Record<string, string>;
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(map)) {
      const num = Number(v);
      result[k] = !Number.isNaN(num) && v !== "" ? num : v;
    }
    return result as T;
  }

  async hset(key: string, map: Record<string, unknown>): Promise<number> {
    const existing = this.getEntry(key);
    const target: Record<string, string> =
      existing && existing.type === "hash" ? (existing.value as Record<string, string>) : {};
    let added = 0;
    for (const [k, v] of Object.entries(map)) {
      if (!(k in target)) added++;
      target[k] = String(v);
    }
    this.store.set(key, { type: "hash", value: target, expiresAt: existing?.expiresAt });
    return added;
  }

  async hincrby(key: string, field: string, increment: number): Promise<number> {
    const existing = this.getEntry(key);
    const target: Record<string, string> =
      existing && existing.type === "hash" ? (existing.value as Record<string, string>) : {};
    const curr = Number(target[field] ?? 0);
    const next = curr + increment;
    target[field] = String(next);
    this.store.set(key, { type: "hash", value: target, expiresAt: existing?.expiresAt });
    return next;
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    const existing = this.getEntry(key);
    const set: Set<string> =
      existing && existing.type === "set" ? (existing.value as Set<string>) : new Set();
    let added = 0;
    for (const m of members) {
      if (!set.has(m)) {
        set.add(m);
        added++;
      }
    }
    this.store.set(key, { type: "set", value: set, expiresAt: existing?.expiresAt });
    return added;
  }

  async srem(key: string, ...members: string[]): Promise<number> {
    const existing = this.getEntry(key);
    if (!existing || existing.type !== "set") return 0;
    const set = existing.value as Set<string>;
    let removed = 0;
    for (const m of members) {
      if (set.delete(m)) removed++;
    }
    return removed;
  }

  async smembers(key: string): Promise<string[]> {
    const existing = this.getEntry(key);
    if (!existing || existing.type !== "set") return [];
    return Array.from(existing.value as Set<string>);
  }

  async sismember(key: string, member: string): Promise<number> {
    const existing = this.getEntry(key);
    if (!existing || existing.type !== "set") return 0;
    return (existing.value as Set<string>).has(member) ? 1 : 0;
  }

  async zadd(key: string, ...items: ZMember[]): Promise<number> {
    const existing = this.getEntry(key);
    const map: Map<string, number> =
      existing && existing.type === "zset" ? (existing.value as Map<string, number>) : new Map();
    let added = 0;
    for (const item of items) {
      if (!map.has(item.member)) added++;
      map.set(item.member, item.score);
    }
    this.store.set(key, { type: "zset", value: map, expiresAt: existing?.expiresAt });
    return added;
  }

  async zrem(key: string, ...members: string[]): Promise<number> {
    const existing = this.getEntry(key);
    if (!existing || existing.type !== "zset") return 0;
    const map = existing.value as Map<string, number>;
    let removed = 0;
    for (const m of members) {
      if (map.delete(m)) removed++;
    }
    return removed;
  }

  async zrange(
    key: string,
    start: number,
    stop: number,
    options?: { rev?: boolean },
  ): Promise<string[]> {
    const existing = this.getEntry(key);
    if (!existing || existing.type !== "zset") return [];
    const entries = Array.from((existing.value as Map<string, number>).entries()).sort((a, b) =>
      options?.rev ? b[1] - a[1] : a[1] - b[1],
    );
    const len = entries.length;
    const normStart = start < 0 ? Math.max(0, len + start) : start;
    const normStop = stop < 0 ? len + stop : stop;
    if (normStart > normStop || normStart >= len) return [];
    return entries.slice(normStart, normStop + 1).map(([member]) => member);
  }

  async zrangeByScore(key: string, min: number, max: number): Promise<string[]> {
    const existing = this.getEntry(key);
    if (!existing || existing.type !== "zset") return [];
    const entries = Array.from((existing.value as Map<string, number>).entries())
      .filter(([, score]) => score >= min && score <= max)
      .sort((a, b) => a[1] - b[1]);
    return entries.map(([member]) => member);
  }

  async zcard(key: string): Promise<number> {
    const existing = this.getEntry(key);
    if (!existing || existing.type !== "zset") return 0;
    return (existing.value as Map<string, number>).size;
  }

  async keys(pattern: string): Promise<string[]> {
    const regexStr =
      "^" +
      pattern
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*")
        .replace(/\?/g, ".") +
      "$";
    const regex = new RegExp(regexStr);
    const results: string[] = [];
    for (const key of this.store.keys()) {
      if (this.getEntry(key) && regex.test(key)) {
        results.push(key);
      }
    }
    return results;
  }

  async eval<T = unknown>(): Promise<T> {
    throw new Error("InMemoryRedis uses dedicated atomic helpers instead of Lua eval");
  }

  async flushAll(): Promise<void> {
    this.store.clear();
  }

  /** Synchronous seat-hold helper mirroring HOLD_SEATS_LUA without async interleaving. */
  holdSeatsSync(
    seatsKey: string,
    holdKey: string,
    shadowKey: string,
    holdsZsetKey: string,
    count: number,
    holdObj: unknown,
    ttlSeconds: number,
    holdId: string,
    expiresAtMs: number,
  ): boolean {
    const entry = this.getEntry(seatsKey);
    const map = entry && entry.type === "hash" ? (entry.value as Record<string, string>) : {};
    const quota = Number(map.quota ?? 0);
    const held = Number(map.held ?? 0);
    const sold = Number(map.sold ?? 0);
    if (quota - held - sold < count) {
      return false;
    }
    map.held = String(held + count);
    this.store.set(seatsKey, { type: "hash", value: map, expiresAt: entry?.expiresAt });

    const serialized = JSON.stringify(holdObj);
    const now = Date.now();
    this.store.set(holdKey, {
      type: "string",
      value: serialized,
      expiresAt: now + ttlSeconds * 1000,
    });
    this.store.set(shadowKey, {
      type: "string",
      value: serialized,
      expiresAt: now + (ttlSeconds + 86400) * 1000,
    });

    const zEntry = this.getEntry(holdsZsetKey);
    const zMap =
      zEntry && zEntry.type === "zset"
        ? (zEntry.value as Map<string, number>)
        : new Map<string, number>();
    zMap.set(holdId, expiresAtMs);
    this.store.set(holdsZsetKey, { type: "zset", value: zMap, expiresAt: zEntry?.expiresAt });
    return true;
  }

  sellDirectSeatsSync(seatsKey: string, count: number): boolean {
    const entry = this.getEntry(seatsKey);
    const map = entry && entry.type === "hash" ? (entry.value as Record<string, string>) : {};
    const quota = Number(map.quota ?? 0);
    const held = Number(map.held ?? 0);
    const sold = Number(map.sold ?? 0);
    if (quota - held - sold < count) return false;
    map.sold = String(sold + count);
    this.store.set(seatsKey, { type: "hash", value: map, expiresAt: entry?.expiresAt });
    return true;
  }
}

class UpstashRedisAdapter implements RedisClient {
  readonly isInMemory = false;
  constructor(private client: Redis) {}

  async get<T = string>(key: string): Promise<T | null> {
    return (await this.client.get<T>(key)) ?? null;
  }

  async set(
    key: string,
    value: unknown,
    options?: { ex?: number; nx?: boolean },
  ): Promise<string | null> {
    const payload = typeof value === "string" ? value : JSON.stringify(value);
    if (options?.ex && options?.nx) {
      return (await this.client.set(key, payload, { ex: options.ex, nx: true })) as string | null;
    }
    if (options?.ex) {
      return (await this.client.set(key, payload, { ex: options.ex })) as string | null;
    }
    if (options?.nx) {
      return (await this.client.set(key, payload, { nx: true })) as string | null;
    }
    return (await this.client.set(key, payload)) as string | null;
  }

  async del(...keys: string[]): Promise<number> {
    if (keys.length === 0) return 0;
    return await this.client.del(...keys);
  }

  async exists(key: string): Promise<number> {
    return await this.client.exists(key);
  }

  async expire(key: string, seconds: number): Promise<number> {
    return await this.client.expire(key, seconds);
  }

  async ttl(key: string): Promise<number> {
    return await this.client.ttl(key);
  }

  async incr(key: string): Promise<number> {
    return await this.client.incr(key);
  }

  async hget<T = string>(key: string, field: string): Promise<T | null> {
    return (await this.client.hget<T>(key, field)) ?? null;
  }

  async hgetall<T extends Record<string, unknown> = Record<string, string>>(
    key: string,
  ): Promise<T | null> {
    return (await this.client.hgetall<T>(key)) ?? null;
  }

  async hset(key: string, map: Record<string, unknown>): Promise<number> {
    return await this.client.hset(key, map);
  }

  async hincrby(key: string, field: string, increment: number): Promise<number> {
    return await this.client.hincrby(key, field, increment);
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    if (members.length === 0) return 0;
    return await this.client.sadd(key, members[0]!, ...members.slice(1));
  }

  async srem(key: string, ...members: string[]): Promise<number> {
    if (members.length === 0) return 0;
    return await this.client.srem(key, members[0]!, ...members.slice(1));
  }

  async smembers(key: string): Promise<string[]> {
    return await this.client.smembers(key);
  }

  async sismember(key: string, member: string): Promise<number> {
    return await this.client.sismember(key, member);
  }

  async zadd(key: string, ...items: ZMember[]): Promise<number> {
    if (items.length === 0) return 0;
    const first = items[0]!;
    const rest = items.slice(1);
    return (await this.client.zadd(key, first, ...rest)) ?? 0;
  }

  async zrem(key: string, ...members: string[]): Promise<number> {
    if (members.length === 0) return 0;
    return await this.client.zrem(key, ...members);
  }

  async zrange(
    key: string,
    start: number,
    stop: number,
    options?: { rev?: boolean },
  ): Promise<string[]> {
    if (options?.rev) {
      return await this.client.zrange<string[]>(key, start, stop, { rev: true });
    }
    return await this.client.zrange<string[]>(key, start, stop);
  }

  async zrangeByScore(key: string, min: number, max: number): Promise<string[]> {
    return await this.client.zrange<string[]>(key, min, max, { byScore: true });
  }

  async zcard(key: string): Promise<number> {
    return await this.client.zcard(key);
  }

  async keys(pattern: string): Promise<string[]> {
    return await this.client.keys(pattern);
  }

  async eval<T = unknown>(script: string, keys: string[], args: (string | number)[]): Promise<T> {
    return (await this.client.eval(script, keys, args)) as T;
  }

  async flushAll(): Promise<void> {
    await this.client.flushall();
  }
}

declare global {
  var __tlRedisClient: RedisClient | undefined;
  var __tlSeedPromise: Promise<void> | undefined;
}

export function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return { url, token };
  }
  return null;
}

export function getRedis(): RedisClient {
  if (globalThis.__tlRedisClient) {
    return globalThis.__tlRedisClient;
  }

  const config = getRedisConfig();
  if (config) {
    const upstash = new Redis({ url: config.url, token: config.token });
    globalThis.__tlRedisClient = new UpstashRedisAdapter(upstash);
  } else {
    globalThis.__tlRedisClient = new InMemoryRedis();
  }

  return globalThis.__tlRedisClient;
}

export function setRedisForTests(client: RedisClient): void {
  globalThis.__tlRedisClient = client;
  globalThis.__tlSeedPromise = undefined;
}
