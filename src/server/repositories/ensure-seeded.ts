import { getRedis } from "@/server/redis";
import { seedDatabase } from "@/server/seed/run";

/**
 * Ensures demo data is automatically seeded in local in-memory mode (zero-config mode),
 * and also auto-seeds an empty Redis instance on first boot if no packages exist yet.
 */
export async function ensureSeeded(): Promise<void> {
  const redis = getRedis();
  if (!globalThis.__tlSeedPromise) {
    globalThis.__tlSeedPromise = (async () => {
      const count = await redis.zcard("tl:packages:all");
      if (count === 0) {
        await seedDatabase();
      }
    })();
  }
  await globalThis.__tlSeedPromise;
}

export function resetSeedGuard(): void {
  globalThis.__tlSeedPromise = undefined;
}
