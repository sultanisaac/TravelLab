import type { Hold, SeatCount } from "@/types/schemas";
import { InMemoryRedis, type RedisClient } from "@/server/redis";

/**
 * Atomic Lua script: holds `count` seats if `quota - held - sold >= count`.
 * KEYS[1] = tl:seats:{departureId}
 * KEYS[2] = tl:hold:{holdId}
 * KEYS[3] = tl:holds:departure:{departureId}
 * ARGV[1] = count
 * ARGV[2] = holdJson
 * ARGV[3] = ttlSeconds
 * ARGV[4] = holdId
 * ARGV[5] = expiresAtMs
 * Returns: 1 on success, 0 if insufficient seats
 */
export const HOLD_SEATS_LUA = `
local seatsKey = KEYS[1]
local holdKey = KEYS[2]
local holdsZsetKey = KEYS[3]
local count = tonumber(ARGV[1])
local holdJson = ARGV[2]
local ttlSeconds = tonumber(ARGV[3])
local holdId = ARGV[4]
local expiresAtMs = tonumber(ARGV[5])

local quota = tonumber(redis.call('HGET', seatsKey, 'quota') or '0')
local held = tonumber(redis.call('HGET', seatsKey, 'held') or '0')
local sold = tonumber(redis.call('HGET', seatsKey, 'sold') or '0')

if (quota - held - sold) < count then
  return 0
end

redis.call('HINCRBY', seatsKey, 'held', count)
redis.call('SET', holdKey, holdJson, 'EX', ttlSeconds)
redis.call('ZADD', holdsZsetKey, expiresAtMs, holdId)
return 1
`;

/**
 * Atomic Lua script: convert an active hold from held -> sold.
 * KEYS[1] = tl:seats:{departureId}
 * KEYS[2] = tl:hold:{holdId}
 * KEYS[3] = tl:holds:departure:{departureId}
 * ARGV[1] = count
 * ARGV[2] = holdId
 * ARGV[3] = updatedHoldJson
 * Returns: 1 if converted from active hold, 2 if hold expired but seats still available & sold, 0 if no seats available
 */
export const CONVERT_HOLD_TO_SOLD_LUA = `
local seatsKey = KEYS[1]
local holdKey = KEYS[2]
local holdsZsetKey = KEYS[3]
local count = tonumber(ARGV[1])
local holdId = ARGV[2]
local updatedHoldJson = ARGV[3]

local quota = tonumber(redis.call('HGET', seatsKey, 'quota') or '0')
local held = tonumber(redis.call('HGET', seatsKey, 'held') or '0')
local sold = tonumber(redis.call('HGET', seatsKey, 'sold') or '0')

local isTracked = redis.call('ZSCORE', holdsZsetKey, holdId)
if isTracked then
  local newHeld = math.max(0, held - count)
  redis.call('HSET', seatsKey, 'held', newHeld)
  redis.call('HINCRBY', seatsKey, 'sold', count)
  redis.call('ZREM', holdsZsetKey, holdId)
  redis.call('SET', holdKey, updatedHoldJson, 'EX', 86400)
  return 1
end

-- Hold already expired/reconciled; check if seats are still available
if (quota - held - sold) >= count then
  redis.call('HINCRBY', seatsKey, 'sold', count)
  redis.call('SET', holdKey, updatedHoldJson, 'EX', 86400)
  return 2
end

return 0
`;

/**
 * Atomic Lua script: release an active hold (decrement held).
 * KEYS[1] = tl:seats:{departureId}
 * KEYS[2] = tl:hold:{holdId}
 * KEYS[3] = tl:holds:departure:{departureId}
 * ARGV[1] = count
 * ARGV[2] = holdId
 * Returns: 1 if released, 0 if already released/missing
 */
export const RELEASE_HOLD_LUA = `
local seatsKey = KEYS[1]
local holdKey = KEYS[2]
local holdsZsetKey = KEYS[3]
local count = tonumber(ARGV[1])
local holdId = ARGV[2]

local removed = redis.call('ZREM', holdsZsetKey, holdId)
if removed == 1 then
  local held = tonumber(redis.call('HGET', seatsKey, 'held') or '0')
  local newHeld = math.max(0, held - count)
  redis.call('HSET', seatsKey, 'held', newHeld)
  redis.call('DEL', holdKey)
  return 1
end
return 0
`;

/**
 * Atomic Lua script: direct seat sale (e.g. manual booking by staff) or transfer.
 */
export const SELL_DIRECT_SEATS_LUA = `
local seatsKey = KEYS[1]
local count = tonumber(ARGV[1])
local quota = tonumber(redis.call('HGET', seatsKey, 'quota') or '0')
local held = tonumber(redis.call('HGET', seatsKey, 'held') or '0')
local sold = tonumber(redis.call('HGET', seatsKey, 'sold') or '0')
if (quota - held - sold) < count then
  return 0
end
redis.call('HINCRBY', seatsKey, 'sold', count)
return 1
`;

export const RELEASE_SOLD_SEATS_LUA = `
local seatsKey = KEYS[1]
local count = tonumber(ARGV[1])
local sold = tonumber(redis.call('HGET', seatsKey, 'sold') or '0')
local newSold = math.max(0, sold - count)
redis.call('HSET', seatsKey, 'sold', newSold)
return 1
`;

export function seatKeys(departureId: string) {
  return {
    seats: `tl:seats:${departureId}`,
    holdsZset: `tl:holds:departure:${departureId}`,
    holdMeta: (holdId: string) => `tl:hold:${holdId}`,
    holdShadow: (holdId: string) => `tl:hold:shadow:${holdId}`,
  };
}

/**
 * Reconcile expired holds for a departure. Called lazily on reads and by maintenance cron.
 */
export async function reconcileExpiredHolds(
  redis: RedisClient,
  departureId: string,
  nowMs: number = Date.now(),
): Promise<number> {
  const keys = seatKeys(departureId);
  const expiredHoldIds = await redis.zrangeByScore(keys.holdsZset, 0, nowMs);
  if (expiredHoldIds.length === 0) return 0;

  let releasedTotal = 0;
  for (const holdId of expiredHoldIds) {
    // Check shadow key or main hold key for seat count (main hold key may already be TTL-evicted)
    const hold =
      (await redis.get<Hold>(keys.holdMeta(holdId))) ||
      (await redis.get<Hold>(keys.holdShadow(holdId)));
    const seatCount = hold?.seats ?? 1;

    if (redis.isInMemory) {
      const removed = await redis.zrem(keys.holdsZset, holdId);
      if (removed === 1) {
        const currentHeld = (await redis.hget<number>(keys.seats, "held")) ?? 0;
        await redis.hset(keys.seats, { held: Math.max(0, currentHeld - seatCount) });
        await redis.del(keys.holdMeta(holdId), keys.holdShadow(holdId));
        releasedTotal += seatCount;
      }
    } else {
      const released = await redis.eval<number>(
        RELEASE_HOLD_LUA,
        [keys.seats, keys.holdMeta(holdId), keys.holdsZset],
        [seatCount, holdId],
      );
      if (released === 1) {
        await redis.del(keys.holdShadow(holdId));
        releasedTotal += seatCount;
      }
    }
  }
  return releasedTotal;
}

export async function getSeatCounts(redis: RedisClient, departureId: string): Promise<SeatCount> {
  await reconcileExpiredHolds(redis, departureId);
  const keys = seatKeys(departureId);
  const raw = await redis.hgetall<{ quota?: number; held?: number; sold?: number }>(keys.seats);
  const quota = Number(raw?.quota ?? 0);
  const held = Number(raw?.held ?? 0);
  const sold = Number(raw?.sold ?? 0);
  const available = Math.max(0, quota - held - sold);
  return { quota, held, sold, available };
}

export async function atomicHoldSeats(
  redis: RedisClient,
  hold: Hold,
  ttlSeconds: number,
): Promise<boolean> {
  await reconcileExpiredHolds(redis, hold.departureId);
  const keys = seatKeys(hold.departureId);
  const expiresAtMs = new Date(hold.expiresAt).getTime();

  if (redis instanceof InMemoryRedis) {
    return redis.holdSeatsSync(
      keys.seats,
      keys.holdMeta(hold.id),
      keys.holdShadow(hold.id),
      keys.holdsZset,
      hold.seats,
      hold,
      ttlSeconds,
      hold.id,
      expiresAtMs,
    );
  }

  const res = await redis.eval<number>(
    HOLD_SEATS_LUA,
    [keys.seats, keys.holdMeta(hold.id), keys.holdsZset],
    [hold.seats, JSON.stringify(hold), ttlSeconds, hold.id, expiresAtMs],
  );
  if (res === 1) {
    await redis.set(keys.holdShadow(hold.id), hold, { ex: ttlSeconds + 86400 });
    return true;
  }
  return false;
}

export async function atomicReleaseHold(
  redis: RedisClient,
  departureId: string,
  holdId: string,
  seats: number,
): Promise<boolean> {
  const keys = seatKeys(departureId);
  if (redis.isInMemory) {
    const removed = await redis.zrem(keys.holdsZset, holdId);
    if (removed === 1) {
      const held = Number((await redis.hget<number>(keys.seats, "held")) ?? 0);
      await redis.hset(keys.seats, { held: Math.max(0, held - seats) });
      await redis.del(keys.holdMeta(holdId), keys.holdShadow(holdId));
      return true;
    }
    return false;
  }
  const res = await redis.eval<number>(
    RELEASE_HOLD_LUA,
    [keys.seats, keys.holdMeta(holdId), keys.holdsZset],
    [seats, holdId],
  );
  await redis.del(keys.holdShadow(holdId));
  return res === 1;
}

export async function atomicConvertHoldToSold(
  redis: RedisClient,
  hold: Hold,
): Promise<"converted" | "sold_after_expiry" | "no_seats"> {
  await reconcileExpiredHolds(redis, hold.departureId);
  const keys = seatKeys(hold.departureId);
  const updatedHold: Hold = { ...hold, status: "converted" };

  if (redis.isInMemory) {
    const removed = await redis.zrem(keys.holdsZset, hold.id);
    const raw = await redis.hgetall<{ quota?: number; held?: number; sold?: number }>(keys.seats);
    const quota = Number(raw?.quota ?? 0);
    const held = Number(raw?.held ?? 0);
    const sold = Number(raw?.sold ?? 0);

    if (removed === 1) {
      await redis.hset(keys.seats, {
        held: Math.max(0, held - hold.seats),
        sold: sold + hold.seats,
      });
      await redis.set(keys.holdMeta(hold.id), updatedHold, { ex: 86400 });
      await redis.del(keys.holdShadow(hold.id));
      return "converted";
    }

    if (quota - held - sold >= hold.seats) {
      await redis.hset(keys.seats, { sold: sold + hold.seats });
      await redis.set(keys.holdMeta(hold.id), updatedHold, { ex: 86400 });
      await redis.del(keys.holdShadow(hold.id));
      return "sold_after_expiry";
    }

    return "no_seats";
  }

  const res = await redis.eval<number>(
    CONVERT_HOLD_TO_SOLD_LUA,
    [keys.seats, keys.holdMeta(hold.id), keys.holdsZset],
    [hold.seats, hold.id, JSON.stringify(updatedHold)],
  );
  await redis.del(keys.holdShadow(hold.id));
  if (res === 1) return "converted";
  if (res === 2) return "sold_after_expiry";
  return "no_seats";
}

export async function atomicSellDirectSeats(
  redis: RedisClient,
  departureId: string,
  count: number,
): Promise<boolean> {
  await reconcileExpiredHolds(redis, departureId);
  const keys = seatKeys(departureId);
  if (redis instanceof InMemoryRedis) {
    return redis.sellDirectSeatsSync(keys.seats, count);
  }
  const res = await redis.eval<number>(SELL_DIRECT_SEATS_LUA, [keys.seats], [count]);
  return res === 1;
}

export async function atomicReleaseSoldSeats(
  redis: RedisClient,
  departureId: string,
  count: number,
): Promise<void> {
  const keys = seatKeys(departureId);
  if (redis.isInMemory) {
    const sold = Number((await redis.hget<number>(keys.seats, "sold")) ?? 0);
    await redis.hset(keys.seats, { sold: Math.max(0, sold - count) });
    return;
  }
  await redis.eval<number>(RELEASE_SOLD_SEATS_LUA, [keys.seats], [count]);
}
