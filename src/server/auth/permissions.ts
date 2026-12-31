import type { Role, User } from "@/types/schemas";

export type Action = "read" | "create" | "update" | "delete" | "approve" | "export" | "manage";

export type Resource =
  | "portal"
  | "agency"
  | "admin"
  | "booking"
  | "departure"
  | "jamaah"
  | "document"
  | "visa"
  | "payment"
  | "manifest"
  | "manasik"
  | "kit"
  | "tour_leader"
  | "lead"
  | "package"
  | "fx"
  | "promo"
  | "staff"
  | "cms"
  | "settings"
  | "audit"
  | "backup";

export interface ResourceContext {
  ownerId?: string;
  departureId?: string;
}

const ROLE_MATRIX: Record<Role, Partial<Record<Resource, Action[]>>> = {
  jamaah: {
    portal: ["read", "update"],
    booking: ["read", "create"],
    jamaah: ["read", "create", "update"],
    document: ["read", "create"],
    visa: ["read"],
    payment: ["read", "create"],
    manasik: ["read"],
    kit: ["read"],
  },
  cs: {
    agency: ["read"],
    departure: ["read", "update"],
    booking: ["read", "create", "update"],
    jamaah: ["read", "create", "update"],
    manifest: ["read", "update", "export"],
    manasik: ["read", "create", "update"],
    kit: ["read", "update"],
    lead: ["read", "create", "update"],
  },
  documents: {
    agency: ["read"],
    departure: ["read"],
    jamaah: ["read"],
    document: ["read", "approve", "export"],
    visa: ["read", "create", "update"],
    manifest: ["read", "export"],
  },
  finance: {
    agency: ["read"],
    departure: ["read"],
    booking: ["read"],
    payment: ["read", "create", "update", "approve", "export"],
  },
  tour_leader: {
    agency: ["read"],
    departure: ["read"],
    jamaah: ["read"],
    manasik: ["read", "update"],
    tour_leader: ["read", "create", "update"],
  },
  admin: {
    portal: ["read", "create", "update", "delete", "approve", "export", "manage"],
    agency: ["read", "create", "update", "delete", "approve", "export", "manage"],
    admin: ["read", "create", "update", "delete", "approve", "export", "manage"],
    booking: ["read", "create", "update", "delete", "approve", "export", "manage"],
    departure: ["read", "create", "update", "delete", "approve", "export", "manage"],
    jamaah: ["read", "create", "update", "delete", "approve", "export", "manage"],
    document: ["read", "create", "update", "delete", "approve", "export", "manage"],
    visa: ["read", "create", "update", "delete", "approve", "export", "manage"],
    payment: ["read", "create", "update", "delete", "approve", "export", "manage"],
    manifest: ["read", "create", "update", "delete", "approve", "export", "manage"],
    manasik: ["read", "create", "update", "delete", "approve", "export", "manage"],
    kit: ["read", "create", "update", "delete", "approve", "export", "manage"],
    tour_leader: ["read", "create", "update", "delete", "approve", "export", "manage"],
    lead: ["read", "create", "update", "delete", "approve", "export", "manage"],
    package: ["read", "create", "update", "delete", "approve", "export", "manage"],
    fx: ["read", "create", "update", "manage"],
    promo: ["read", "create", "update", "delete", "manage"],
    staff: ["read", "create", "update", "delete", "manage"],
    cms: ["read", "create", "update", "delete", "manage"],
    settings: ["read", "update", "manage"],
    audit: ["read", "export"],
    backup: ["read", "create", "manage"],
  },
};

export function can(
  user: Pick<User, "id" | "role" | "assignedDepartureIds"> | null | undefined,
  action: Action,
  resource: Resource,
  context?: ResourceContext,
): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;

  const allowedActions = ROLE_MATRIX[user.role]?.[resource];
  if (!allowedActions || !allowedActions.includes(action)) {
    return false;
  }

  // Row-level ownership for jamaah
  if (user.role === "jamaah" && context?.ownerId) {
    if (context.ownerId !== user.id) {
      return false;
    }
  }

  // Tour leader scoped strictly to assigned departures when departureId is provided
  if (user.role === "tour_leader" && context?.departureId) {
    if (!user.assignedDepartureIds.includes(context.departureId)) {
      return false;
    }
  }

  return true;
}

export function isStaffRole(role: Role): boolean {
  return role !== "jamaah";
}

export function defaultPortalForRole(role: Role): "/portal" | "/agency" | "/admin" {
  if (role === "admin") return "/admin";
  if (role === "jamaah") return "/portal";
  return "/agency";
}
