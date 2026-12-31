import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { getRedisConfig } from "@/server/redis";

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

const memoryWindows = new Map<string, { count: number; resetAt: number }>();

export async function checkRateLimit(params: {
  namespace: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const { namespace, identifier, limit, windowSeconds } = params;
  const key = `${namespace}:${identifier}`;

  const upstashConfig = getRedisConfig();
  if (upstashConfig) {
    const redis = new Redis({ url: upstashConfig.url, token: upstashConfig.token });
    const limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
      prefix: `tl:rl:${namespace}`,
    });
    const res = await limiter.limit(identifier);
    return {
      allowed: res.success,
      remaining: res.remaining,
      resetAt: res.reset,
    };
  }

  // In-memory sliding window fallback for local zero-config mode
  const now = Date.now();
  const existing = memoryWindows.get(key);
  if (!existing || now >= existing.resetAt) {
    const resetAt = now + windowSeconds * 1000;
    memoryWindows.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export function resetInMemoryRateLimits(): void {
  memoryWindows.clear();
}
