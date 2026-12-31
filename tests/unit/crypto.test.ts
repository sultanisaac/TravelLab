import { describe, it, expect } from "vitest";
import {
  decryptSensitive,
  encryptSensitive,
  maskSensitive,
  timingSafeEqualStr,
} from "@/lib/crypto";

describe("crypto utilities (AES-256-GCM & timing-safe compare)", () => {
  it("encrypts and decrypts NIK / passport numbers round-trip", () => {
    const nik = "3174011204780001";
    const encrypted = encryptSensitive(nik);
    expect(encrypted.startsWith("enc:v1:")).toBe(true);
    expect(encrypted).not.toContain(nik);
    expect(decryptSensitive(encrypted)).toBe(nik);
  });

  it("masks sensitive strings", () => {
    expect(maskSensitive("C8821450", 4)).toBe("****1450");
  });

  it("performs constant-time comparison", () => {
    expect(timingSafeEqualStr("secret-token-123", "secret-token-123")).toBe(true);
    expect(timingSafeEqualStr("secret-token-123", "secret-token-124")).toBe(false);
    expect(timingSafeEqualStr("short", "much-longer-string")).toBe(false);
  });
});
