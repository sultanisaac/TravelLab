import { NextResponse } from "next/server";
import { differenceInCalendarDays } from "date-fns";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { packagesRepo } from "@/server/repositories/packages.repo";

const BookingManageSchema = z.object({
  action: z.enum([
    "cancel",
    "transfer",
    "update_departure_status",
    "save_room",
    "update_kit",
    "update_lead",
    "post_announcement",
    "checkin_manasik",
  ]),
  bookingId: z.string().optional(),
  targetDepartureId: z.string().optional(),
  departureId: z.string().optional(),
  status: z.string().optional(),
  reason: z.string().optional(),
  roomNo: z.string().optional(),
  roomType: z.enum(["quad", "triple", "double", "single"]).optional(),
  genderPolicy: z.enum(["male", "female", "family"]).optional(),
  jamaahIds: z.array(z.string()).optional(),
  jamaahId: z.string().optional(),
  leadId: z.string().optional(),
  manasikId: z.string().optional(),
  titleId: z.string().optional(),
  titleEn: z.string().optional(),
  bodyId: z.string().optional(),
  bodyEn: z.string().optional(),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = BookingManageSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const d = parsed.data;
  const nowIso = new Date().toISOString();

  if (d.action === "cancel" && d.bookingId) {
    if (!can(user, "update", "booking"))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const booking = await bookingsRepo.findBookingById(d.bookingId);
    if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const pkg = await packagesRepo.findById(booking.packageId);

    // Compute refundable amount per policy tier (§9.6)
    const daysBefore = Math.max(
      0,
      differenceInCalendarDays(new Date(booking.departureDate), new Date()),
    );
    const tier = pkg?.cancellationPolicy.find(
      (t) =>
        daysBefore >= t.daysBeforeMin &&
        (t.daysBeforeMax === undefined || daysBefore <= t.daysBeforeMax),
    );
    let refundBase = booking.paidBase;
    if (tier) {
      if (tier.forfeitDp) {
        refundBase = Math.max(0, booking.paidBase - booking.dpAmountBase);
      } else {
        refundBase = Math.max(
          0,
          Math.round((booking.paidBase * tier.refundPercent) / 100) - tier.adminFeeBase,
        );
      }
    }

    await departuresRepo.releaseSoldSeats(booking.departureId, booking.totalSeats);
    const updated = await bookingsRepo.saveBooking({
      ...booking,
      status: "cancelled",
      cancellationReason: d.reason || "Cancelled by staff",
      refundAmountBase: refundBase,
      updatedAt: nowIso,
    });

    await opsRepo.appendAudit({
      id: `audit-${nanoid(10)}`,
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: "booking.cancelled",
      entityType: "booking",
      entityId: booking.id,
      before: { status: booking.status },
      after: { status: "cancelled", refundAmountBase: refundBase },
      note: d.reason,
      timestamp: nowIso,
    });
    return NextResponse.json({ ok: true, booking: updated, refundAmountBase: refundBase });
  }

  if (d.action === "transfer" && d.bookingId && d.targetDepartureId) {
    if (!can(user, "update", "booking"))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const booking = await bookingsRepo.findBookingById(d.bookingId);
    const targetDep = await departuresRepo.findById(d.targetDepartureId);
    if (!booking || !targetDep) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const soldOk = await departuresRepo.sellDirectSeats(targetDep.id, booking.totalSeats);
    if (!soldOk)
      return NextResponse.json(
        { error: "Target departure does not have enough seats" },
        { status: 409 },
      );

    await departuresRepo.releaseSoldSeats(booking.departureId, booking.totalSeats);
    await bookingsRepo.moveBookingDeparture(booking.id, booking.departureId, targetDep.id);
    const updated = await bookingsRepo.saveBooking({
      ...booking,
      departureId: targetDep.id,
      departureDate: targetDep.departureDate,
      returnDate: targetDep.returnDate,
      updatedAt: nowIso,
    });

    await opsRepo.appendAudit({
      id: `audit-${nanoid(10)}`,
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: "booking.transferred",
      entityType: "booking",
      entityId: booking.id,
      before: { departureId: booking.departureId },
      after: { departureId: targetDep.id },
      timestamp: nowIso,
    });
    return NextResponse.json({ ok: true, booking: updated });
  }

  if (d.action === "update_departure_status" && d.departureId && d.status) {
    if (!can(user, "update", "departure"))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const dep = await departuresRepo.findById(d.departureId);
    if (!dep) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const updated = await departuresRepo.save({
      ...dep,
      status: d.status as typeof dep.status,
      updatedAt: nowIso,
    });
    return NextResponse.json({ ok: true, departure: updated });
  }

  if (d.action === "save_room" && d.departureId && d.roomNo) {
    if (!can(user, "update", "manifest"))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const room = await bookingsRepo.saveRoom({
      departureId: d.departureId,
      roomNo: d.roomNo,
      roomType: d.roomType ?? "quad",
      genderPolicy: d.genderPolicy ?? "family",
      jamaahIds: d.jamaahIds ?? [],
      updatedAt: nowIso,
    });
    for (const jId of room.jamaahIds) {
      const j = await bookingsRepo.findJamaahById(jId);
      if (j) await bookingsRepo.saveJamaah({ ...j, roomNumber: room.roomNo, updatedAt: nowIso });
    }
    return NextResponse.json({ ok: true, room });
  }

  if (d.action === "update_kit" && d.jamaahId && d.status) {
    if (!can(user, "update", "kit"))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const kit = await bookingsRepo.findKit(d.jamaahId);
    if (!kit) return NextResponse.json({ error: "Kit not found" }, { status: 404 });
    const updated = await bookingsRepo.saveKit({
      ...kit,
      status: d.status as typeof kit.status,
      collectedAt: d.status === "collected" ? nowIso : kit.collectedAt,
      updatedAt: nowIso,
    });
    return NextResponse.json({ ok: true, kit: updated });
  }

  if (d.action === "update_lead" && d.leadId && d.status) {
    if (!can(user, "update", "lead"))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const lead = await opsRepo.findLeadById(d.leadId);
    if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    const updated = await opsRepo.saveLead({
      ...lead,
      status: d.status as typeof lead.status,
      assignedTo: user.name,
      notes: d.reason ?? lead.notes,
      updatedAt: nowIso,
    });
    return NextResponse.json({ ok: true, lead: updated });
  }

  if (d.action === "post_announcement" && d.departureId && d.titleId && d.bodyId) {
    if (!can(user, "create", "tour_leader", { departureId: d.departureId })) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const ann = await opsRepo.saveAnnouncement({
      id: `ann-${nanoid(8)}`,
      departureId: d.departureId,
      title: { id: d.titleId, en: d.titleEn || d.titleId },
      body: { id: d.bodyId, en: d.bodyEn || d.bodyId },
      authorName: user.name,
      createdAt: nowIso,
    });
    return NextResponse.json({ ok: true, announcement: ann });
  }

  if (d.action === "checkin_manasik" && d.manasikId && d.jamaahId) {
    if (!can(user, "update", "manasik"))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const m = await opsRepo.findManasikById(d.manasikId);
    if (!m) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const nextIds = Array.from(new Set([...m.attendeeIds, d.jamaahId]));
    const updated = await opsRepo.saveManasik({ ...m, attendeeIds: nextIds });
    return NextResponse.json({ ok: true, manasik: updated });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
