import fs from "fs";
import path from "path";
import { seedDatabase } from "../src/server/seed/run";
import { getRedisConfig } from "../src/server/redis";

// Load .env.local or .env automatically when running `pnpm seed`
for (const fileName of [".env.local", ".env"]) {
  const fullPath = path.resolve(process.cwd(), fileName);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key] && val) {
        process.env[key] = val;
      }
    }
  }
}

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
