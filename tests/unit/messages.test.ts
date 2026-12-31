import { describe, it, expect } from "vitest";
import idMessages from "../../messages/id.json";
import enMessages from "../../messages/en.json";

function collectKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

function collectValues(obj: Record<string, unknown>): string[] {
  const vals: string[] = [];
  for (const v of Object.values(obj)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      vals.push(...collectValues(v as Record<string, unknown>));
    } else if (typeof v === "string") {
      vals.push(v);
    }
  }
  return vals;
}

describe("i18n message files", () => {
  it("id.json and en.json have identical key sets", () => {
    const idKeys = collectKeys(idMessages);
    const enKeys = collectKeys(enMessages);
    expect(idKeys).toEqual(enKeys);
  });

  it("contains no em dashes in UI copy (§3.3)", () => {
    const allValues = [...collectValues(idMessages), ...collectValues(enMessages)];
    for (const val of allValues) {
      expect(val).not.toContain("\u2014");
    }
  });
});
