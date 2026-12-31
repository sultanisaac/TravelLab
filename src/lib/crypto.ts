import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function getEncryptionKey(): Buffer {
  const raw = process.env.DATA_ENCRYPTION_KEY;
  if (raw) {
    const decoded = Buffer.from(raw, "base64");
    if (decoded.length === 32) return decoded;
    return crypto.createHash("sha256").update(raw).digest();
  }
  // Deterministic local fallback key when env var is empty (zero-config local mode)
  const fallbackSeed = process.env.AUTH_SECRET || "travellab-local-dev-encryption-key-v1";
  return crypto.createHash("sha256").update(fallbackSeed).digest();
}

/**
 * Encrypt sensitive fields (NIK, passport number, medical notes) using AES-256-GCM.
 * Returns prefixed string "enc:v1:<iv>:<tag>:<ciphertext>" (base64 segments).
 */
export function encryptSensitive(plaintext: string): string {
  if (!plaintext) return "";
  if (plaintext.startsWith("enc:v1:")) return plaintext;
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

/**
 * Decrypt AES-256-GCM ciphertext produced by encryptSensitive.
 */
export function decryptSensitive(value: string): string {
  if (!value) return "";
  if (!value.startsWith("enc:v1:")) return value;
  const parts = value.split(":");
  if (parts.length !== 5) return "";
  const ivB64 = parts[2];
  const tagB64 = parts[3];
  const dataB64 = parts[4];
  if (!ivB64 || !tagB64 || !dataB64) return "";
  try {
    const key = getEncryptionKey();
    const iv = Buffer.from(ivB64, "base64");
    const tag = Buffer.from(tagB64, "base64");
    const encrypted = Buffer.from(dataB64, "base64");
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    return "";
  }
}

/**
 * Constant-time string comparison for webhook tokens and cron secrets.
 */
export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    // Run dummy compare to keep timing consistent
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Generate a cryptographically random hex token (default 32 bytes = 64 hex chars).
 */
export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

/**
 * Mask a sensitive value for safe display (e.g. NIK or passport number).
 */
export function maskSensitive(value: string, visibleEnd = 4): string {
  if (!value) return "";
  if (value.length <= visibleEnd) return "*".repeat(value.length);
  return `${"*".repeat(value.length - visibleEnd)}${value.slice(-visibleEnd)}`;
}
