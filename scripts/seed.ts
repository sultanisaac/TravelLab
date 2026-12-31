import { seedDatabase } from "../src/server/seed/run";
import { getRedisConfig } from "../src/server/redis";

async function main() {
  const cfg = getRedisConfig();
  console.log(
    cfg
      ? `Seeding Upstash Redis (${cfg.url})...`
      : "No Redis env vars set. Running seed against in-memory store (verify mode)...",
  );
  const result = await seedDatabase();
  console.log(
    `Seed complete: ${result.packages} packages, ${result.departures} departures, ${result.users} users.`,
  );
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
