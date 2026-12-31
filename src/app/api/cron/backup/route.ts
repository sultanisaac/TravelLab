import { NextResponse } from "next/server";
import { verifyCronAuth } from "@/server/auth/cron-auth";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { createSanitizedBackup } from "@/server/services/backup.service";

export async function GET(request: Request) {
  const denied = verifyCronAuth(request);
  if (denied) return denied;

  await ensureSeeded();
  const backup = await createSanitizedBackup("cron-daily");
  return NextResponse.json({ ok: true, job: "backup", backup });
}
