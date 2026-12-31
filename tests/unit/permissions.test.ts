import { describe, it, expect } from "vitest";
import { can, defaultPortalForRole } from "@/server/auth/permissions";

describe("RBAC permissions helper can()", () => {
  const jamaahA = { id: "u-a", role: "jamaah" as const, assignedDepartureIds: [] };
  const cs = { id: "u-cs", role: "cs" as const, assignedDepartureIds: [] };
  const docs = { id: "u-doc", role: "documents" as const, assignedDepartureIds: [] };
  const finance = { id: "u-fin", role: "finance" as const, assignedDepartureIds: [] };
  const tl = { id: "u-tl", role: "tour_leader" as const, assignedDepartureIds: ["dep-1"] };
  const admin = { id: "u-adm", role: "admin" as const, assignedDepartureIds: [] };

  it("enforces row-level ownership for jamaah", () => {
    expect(can(jamaahA, "read", "booking", { ownerId: "u-a" })).toBe(true);
    expect(can(jamaahA, "read", "booking", { ownerId: "u-b" })).toBe(false);
    expect(can(jamaahA, "read", "document", { ownerId: "u-b" })).toBe(false);
    expect(can(jamaahA, "read", "agency")).toBe(false);
    expect(can(jamaahA, "read", "admin")).toBe(false);
  });

  it("scopes each staff role strictly to its operational domain", () => {
    expect(can(cs, "read", "agency")).toBe(true);
    expect(can(cs, "update", "booking")).toBe(true);
    expect(can(cs, "approve", "document")).toBe(false);
    expect(can(cs, "approve", "payment")).toBe(false);
    expect(can(cs, "read", "admin")).toBe(false);

    expect(can(docs, "approve", "document")).toBe(true);
    expect(can(docs, "update", "visa")).toBe(true);
    expect(can(docs, "approve", "payment")).toBe(false);

    expect(can(finance, "approve", "payment")).toBe(true);
    expect(can(finance, "export", "payment")).toBe(true);
    expect(can(finance, "approve", "document")).toBe(false);
    expect(can(finance, "read", "admin")).toBe(false);
  });

  it("scopes tour_leader strictly to assigned departures", () => {
    expect(can(tl, "read", "departure", { departureId: "dep-1" })).toBe(true);
    expect(can(tl, "read", "departure", { departureId: "dep-2" })).toBe(false);
    expect(can(tl, "create", "tour_leader", { departureId: "dep-1" })).toBe(true);
    expect(can(tl, "create", "tour_leader", { departureId: "dep-99" })).toBe(false);
  });

  it("grants admin full access everywhere", () => {
    expect(can(admin, "manage", "admin")).toBe(true);
    expect(can(admin, "manage", "fx")).toBe(true);
    expect(can(admin, "approve", "document")).toBe(true);
    expect(can(admin, "approve", "payment")).toBe(true);
    expect(can(null, "read", "portal")).toBe(false);
  });

  it("maps default portals by role", () => {
    expect(defaultPortalForRole("jamaah")).toBe("/portal");
    expect(defaultPortalForRole("cs")).toBe("/agency");
    expect(defaultPortalForRole("admin")).toBe("/admin");
  });
});
