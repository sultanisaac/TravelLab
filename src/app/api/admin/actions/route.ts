import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { createStaffAccount } from "@/server/auth/service";
import { createSanitizedBackup } from "@/server/services/backup.service";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { usersRepo } from "@/server/repositories/users.repo";
import { seedDatabase } from "@/server/seed/run";
import { getRedis } from "@/server/redis";
import { resetSeedGuard } from "@/server/repositories/ensure-seeded";
import { RoleSchema } from "@/types/schemas";

const AdminActionSchema = z.object({
  action: z.enum([
    "set_fx",
    "create_promo",
    "toggle_promo",
    "create_staff",
    "toggle_user",
    "update_settings",
    "update_package_price",
    "create_departure",
    "trigger_backup",
    "reseed_demo",
  ]),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user, "manage", "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = AdminActionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid admin action" }, { status: 400 });

  const { action, payload } = parsed.data;
  const nowIso = new Date().toISOString();

  if (action === "set_fx") {
    const rate = Math.round(Number(payload.rate));
    if (!Number.isFinite(rate) || rate < 1000) {
      return NextResponse.json({ error: "Invalid FX rate" }, { status: 400 });
    }
    const prev = await paymentsRepo.getCurrentFx();
    const next = await paymentsRepo.setFxRate({
      rate,
      effectiveAt: nowIso,
      setBy: user.name,
      note: String(payload.note || ""),
    });
    await opsRepo.appendAudit({
      id: `audit-${nanoid(10)}`,
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: "fx.updated",
      entityType: "fx",
      entityId: "current",
      before: { rate: prev.rate },
      after: { rate: next.rate },
      note: next.note,
      timestamp: nowIso,
    });
    return NextResponse.json({ ok: true, fx: next });
  }

  if (action === "create_promo") {
    const promo = await paymentsRepo.savePromo({
      code: String(payload.code || "").toUpperCase(),
      description: {
        id: String(payload.descId || "Promo TravelLab"),
        en: String(payload.descEn || payload.descId || "TravelLab Promo"),
      },
      type: payload.type === "percent" ? "percent" : "fixed_idr",
      value: Math.max(1, Math.round(Number(payload.value) || 500000)),
      categories: [],
      minPax: Math.max(1, Math.round(Number(payload.minPax) || 1)),
      minDaysBeforeDeparture: Math.max(0, Math.round(Number(payload.minDays) || 0)),
      isReferral: Boolean(payload.isReferral),
      referralAgentName: payload.referralAgentName ? String(payload.referralAgentName) : undefined,
      commissionPercent: Number(payload.commissionPercent) || 0,
      usedCount: 0,
      active: true,
      createdAt: nowIso,
    });
    return NextResponse.json({ ok: true, promo });
  }

  if (action === "toggle_promo") {
    const existing = await paymentsRepo.findPromo(String(payload.code || ""));
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const updated = await paymentsRepo.savePromo({ ...existing, active: !existing.active });
    return NextResponse.json({ ok: true, promo: updated });
  }

  if (action === "create_staff") {
    const role = RoleSchema.parse(payload.role);
    const staff = await createStaffAccount({
      name: String(payload.name || ""),
      email: String(payload.email || ""),
      phone: String(payload.phone || "081200000000"),
      role,
      tempPassword: String(payload.password || "TravelLabStaff123!"),
    });
    return NextResponse.json({
      ok: true,
      staff: { id: staff.id, email: staff.email, role: staff.role },
    });
  }

  if (action === "toggle_user") {
    const target = await usersRepo.findById(String(payload.userId || ""));
    if (!target) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await usersRepo.saveUser({ ...target, active: !target.active, updatedAt: nowIso });
    return NextResponse.json({ ok: true });
  }

  if (action === "update_settings") {
    const current = await opsRepo.getSettings();
    const updated = await opsRepo.saveSettings({
      ...current,
      ppiuNumber: String(payload.ppiuNumber ?? current.ppiuNumber),
      pihkNumber: String(payload.pihkNumber ?? current.pihkNumber),
      whatsappNumber: String(payload.whatsappNumber ?? current.whatsappNumber),
      holdDurationMinutes: Number(payload.holdDurationMinutes ?? current.holdDurationMinutes),
      announcementBar: {
        id: String(payload.announcementId ?? current.announcementBar.id),
        en: String(payload.announcementEn ?? current.announcementBar.en),
      },
      announcementBarActive:
        payload.announcementBarActive !== undefined
          ? Boolean(payload.announcementBarActive)
          : current.announcementBarActive,
    });
    return NextResponse.json({ ok: true, settings: updated });
  }

  if (action === "update_package_price") {
    const pkg = await packagesRepo.findById(String(payload.packageId || ""));
    if (!pkg) return NextResponse.json({ error: "Package not found" }, { status: 404 });
    const prevQuad = pkg.pricing.quad;
    const nextQuad = Math.round(Number(payload.quad) || pkg.pricing.quad);
    const updated = await packagesRepo.save({
      ...pkg,
      pricing: {
        ...pkg.pricing,
        quad: nextQuad,
        triple: Math.round(Number(payload.triple) || pkg.pricing.triple),
        double: Math.round(Number(payload.double) || pkg.pricing.double),
      },
      active: payload.active !== undefined ? Boolean(payload.active) : pkg.active,
      updatedAt: nowIso,
    });
    await opsRepo.appendAudit({
      id: `audit-${nanoid(10)}`,
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: "package.price_updated",
      entityType: "package",
      entityId: pkg.id,
      before: { quad: prevQuad },
      after: { quad: nextQuad },
      timestamp: nowIso,
    });
    try {
      revalidateTag("packages");
    } catch {
      // ignore outside Next request cache
    }
    return NextResponse.json({ ok: true, package: updated });
  }

  if (action === "create_departure") {
    const pkg = await packagesRepo.findById(String(payload.packageId || ""));
    if (!pkg) return NextResponse.json({ error: "Package not found" }, { status: 404 });
    const depDate = new Date(String(payload.departureDate));
    const retDate = new Date(depDate.getTime() + pkg.durationDays * 86400000);
    const dep = await departuresRepo.save(
      {
        id: `dep-${nanoid(8)}`,
        packageId: pkg.id,
        departureDate: depDate.toISOString(),
        returnDate: retDate.toISOString(),
        flightNumberOutbound: String(payload.flightOut || `${pkg.airline.code} 820`),
        flightNumberReturn: String(payload.flightRet || `${pkg.airline.code} 821`),
        departureAirport: pkg.airline.departureAirport,
        meetingPoint: {
          id: "Bandara Soekarno-Hatta Terminal 3",
          en: "Soekarno-Hatta Airport Terminal 3",
        },
        quota: Math.max(5, Math.round(Number(payload.quota) || 45)),
        fullPaymentDeadlineDays: 45,
        documentDeadlineDays: 60,
        status: "open",
        waitlistEnabled: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      0,
    );
    return NextResponse.json({ ok: true, departure: dep });
  }

  if (action === "trigger_backup") {
    const meta = await createSanitizedBackup(user.name);
    return NextResponse.json({ ok: true, backup: meta });
  }

  if (action === "reseed_demo") {
    await getRedis().flushAll();
    resetSeedGuard();
    const res = await seedDatabase();
    return NextResponse.json({ ok: true, seeded: res });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
