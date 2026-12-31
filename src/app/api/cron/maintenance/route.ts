import { NextResponse } from "next/server";
import { verifyCronAuth } from "@/server/auth/cron-auth";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { sendNotification } from "@/server/email/mailer";

export async function GET(request: Request) {
  const denied = verifyCronAuth(request);
  if (denied) return denied;

  await ensureSeeded();
  const [departures, settings, invoices] = await Promise.all([
    departuresRepo.listAll(),
    opsRepo.getSettings(),
    paymentsRepo.listAllInvoices(),
  ]);

  const now = Date.now();
  const nowIso = new Date().toISOString();
  let holdsReleased = 0;
  let departuresUpdated = 0;
  let waitlistNotified = 0;
  let invoicesExpired = 0;

  for (const dep of departures) {
    holdsReleased += await departuresRepo.reconcileHolds(dep.id, now);
    const seats = await departuresRepo.getSeats(dep.id);

    let nextStatus = dep.status;
    const depMs = new Date(dep.departureDate).getTime();
    const retMs = new Date(dep.returnDate).getTime();

    if (dep.status !== "cancelled") {
      if (now > retMs) nextStatus = "completed";
      else if (now >= depMs) nextStatus = "departed";
      else if (dep.status !== "closed") {
        if (seats.available <= 0) nextStatus = "full";
        else if (seats.available <= settings.almostFullThreshold) nextStatus = "almost_full";
        else nextStatus = "open";
      }
    }

    if (nextStatus !== dep.status) {
      await departuresRepo.save({ ...dep, status: nextStatus, updatedAt: nowIso });
      departuresUpdated++;
    }

    // Promote waitlist if seats opened up
    if (seats.available > 0 && dep.waitlistEnabled) {
      const waitlist = await departuresRepo.listWaitlist(dep.id);
      for (const entry of waitlist) {
        if (!entry.notifiedAt && entry.seatsRequested <= seats.available) {
          await sendNotification({
            to: entry.email,
            locale: "id",
            subject: `Kursi Tersedia untuk Keberangkatan ${dep.id}`,
            text: `Halo ${entry.name}, kursi untuk keberangkatan ${dep.id} kini tersedia kembali (${seats.available} kursi).`,
            html: `<p>Halo ${entry.name}, kursi untuk keberangkatan ${dep.id} kini tersedia (${seats.available} kursi).</p>`,
          });
          await departuresRepo.addWaitlist({ ...entry, notifiedAt: nowIso });
          waitlistNotified++;
        }
      }
    }
  }

  // Expire stale pending DP invoices past dueAt
  for (const inv of invoices) {
    if (
      inv.status === "pending" &&
      inv.kind === "dp" &&
      new Date(inv.dueAt).getTime() < now - 3600000
    ) {
      await paymentsRepo.saveInvoice({ ...inv, status: "expired", updatedAt: nowIso });
      invoicesExpired++;
    }
  }

  return NextResponse.json({
    ok: true,
    job: "maintenance",
    holdsReleased,
    departuresUpdated,
    waitlistNotified,
    invoicesExpired,
  });
}
