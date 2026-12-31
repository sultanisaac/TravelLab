import { describe, it, expect, beforeEach } from "vitest";
import { InMemoryRedis, setRedisForTests } from "@/server/redis";
import { seedDatabase } from "@/server/seed/run";
import { GET as maintenanceGet } from "@/app/api/cron/maintenance/route";
import { GET as paymentRemindersGet } from "@/app/api/cron/payment-reminders/route";
import { GET as docRemindersGet } from "@/app/api/cron/document-reminders/route";
import { GET as tripRemindersGet } from "@/app/api/cron/trip-reminders/route";
import { GET as backupGet } from "@/app/api/cron/backup/route";

const CRON_ROUTES = [
  { name: "maintenance", handler: maintenanceGet },
  { name: "payment-reminders", handler: paymentRemindersGet },
  { name: "document-reminders", handler: docRemindersGet },
  { name: "trip-reminders", handler: tripRemindersGet },
  { name: "backup", handler: backupGet },
];

describe("Phase 9 cron routes auth & execution", () => {
  beforeEach(async () => {
    process.env.CRON_SECRET = "unit-test-cron-secret";
    setRedisForTests(new InMemoryRedis());
    globalThis.__tlSeedPromise = Promise.resolve();
    await seedDatabase();
  });

  for (const route of CRON_ROUTES) {
    it(`/api/cron/${route.name} returns 401 without secret and { ok: true } with valid Bearer secret`, async () => {
      const unauthReq = new Request(`http://localhost:3000/api/cron/${route.name}`);
      const unauthRes = await route.handler(unauthReq);
      expect(unauthRes.status).toBe(401);

      const wrongReq = new Request(`http://localhost:3000/api/cron/${route.name}`, {
        headers: { Authorization: "Bearer wrong-secret" },
      });
      const wrongRes = await route.handler(wrongReq);
      expect(wrongRes.status).toBe(401);

      const okReq = new Request(`http://localhost:3000/api/cron/${route.name}`, {
        headers: { Authorization: "Bearer unit-test-cron-secret" },
      });
      const okRes = await route.handler(okReq);
      expect(okRes.status).toBe(200);
      const body = (await okRes.json()) as { ok: boolean };
      expect(body.ok).toBe(true);
    });
  }
});
