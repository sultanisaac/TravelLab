import { put } from "@vercel/blob";
import { nanoid } from "nanoid";
import { getRedis } from "@/server/redis";
import { opsRepo } from "@/server/repositories/ops.repo";
import type { BackupMeta } from "@/types/schemas";

/**
 * Creates a sanitized JSON snapshot of Redis data:
 * - Excludes all session keys (tl:session:*, tl:sessions:*)
 * - Excludes verification/reset tokens (tl:token:*)
 * - Strips passwordHash from tl:user:* entries
 * - Sensitive jamaah fields (nikEncrypted, passportNumberEncrypted, medicalNotesEncrypted) stay AES-256-GCM encrypted
 */
export async function createSanitizedBackup(createdBy: string): Promise<BackupMeta> {
  const redis = getRedis();
  const keys = await redis.keys("tl:*");
  const snapshot: Record<string, unknown> = {};

  for (const key of keys) {
    if (
      key.startsWith("tl:session:") ||
      key.startsWith("tl:sessions:") ||
      key.startsWith("tl:token:")
    ) {
      continue;
    }
    const val = await redis.get<unknown>(key).catch(() => null);
    if (val === null) continue;

    if (
      key.startsWith("tl:user:") &&
      !key.startsWith("tl:user:email:") &&
      typeof val === "object"
    ) {
      const sanitized = { ...(val as Record<string, unknown>) };
      delete sanitized.passwordHash;
      snapshot[key] = sanitized;
    } else {
      snapshot[key] = val;
    }
  }

  const json = JSON.stringify({
    version: 1,
    createdAt: new Date().toISOString(),
    createdBy,
    data: snapshot,
  });
  const bytes = Buffer.byteLength(json, "utf8");
  const backupId = `bkp-${nanoid(10)}`;
  let blobUrl: string | undefined;
  let storage: BackupMeta["storage"] = "local_memory";

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const uploaded = await put(`backups/${backupId}.json`, json, {
      access: "public",
      contentType: "application/json",
    });
    blobUrl = uploaded.url;
    storage = "vercel_blob";
  }

  const meta: BackupMeta = {
    id: backupId,
    createdAt: new Date().toISOString(),
    createdBy,
    keyCount: Object.keys(snapshot).length,
    sizeBytes: bytes,
    blobUrl,
    storage,
  };

  await opsRepo.saveBackupMeta(meta);
  return meta;
}
