import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getSessionUser } from "@/server/auth/session-read";
import { usersRepo } from "@/server/repositories/users.repo";
import { opsRepo } from "@/server/repositories/ops.repo";

export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const nowIso = new Date().toISOString();
  await usersRepo.saveUser({
    ...user,
    deletionRequestedAt: nowIso,
    updatedAt: nowIso,
  });

  await opsRepo.appendAudit({
    id: `audit-${nanoid(10)}`,
    actorId: user.id,
    actorName: user.name,
    actorRole: user.role,
    action: "pdp.deletion_requested",
    entityType: "user",
    entityId: user.id,
    note: "User requested UU PDP personal data deletion",
    timestamp: nowIso,
  });

  return NextResponse.json({ ok: true, requestedAt: nowIso });
}
