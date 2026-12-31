import { NextResponse } from "next/server";
import { verifyCronAuth } from "@/server/auth/cron-auth";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { usersRepo } from "@/server/repositories/users.repo";
import { sendNotification } from "@/server/email/mailer";
import { daysUntil } from "@/lib/dates";

export async function GET(request: Request) {
  const denied = verifyCronAuth(request);
  if (denied) return denied;

  await ensureSeeded();
  const [bookings, manasikSessions] = await Promise.all([
    bookingsRepo.listAllBookings(),
    opsRepo.listManasik(),
  ]);

  let tripRemindersSent = 0;

  for (const b of bookings) {
    if (b.status === "cancelled" || b.status === "pending_dp") continue;
    const daysLeft = daysUntil(b.departureDate);
    if (daysLeft === 7 || daysLeft === 1) {
      const owner = await usersRepo.findById(b.userId);
      if (owner) {
        await sendNotification({
          to: owner.email,
          locale: owner.preferredLocale,
          subject:
            owner.preferredLocale === "en"
              ? `Departure H-${daysLeft} Checklist (${b.code})`
              : `Checklist Keberangkatan H-${daysLeft} (${b.code})`,
          text: `Your departure (${b.code}) is in ${daysLeft} day(s). Check your itinerary and E-ID card in the Jamaah Portal.`,
          html: `<p>Your departure (${b.code}) is in ${daysLeft} day(s). Check your itinerary and E-ID card in the Jamaah Portal.</p>`,
        });
        tripRemindersSent++;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    job: "trip-reminders",
    upcomingManasikCount: manasikSessions.length,
    tripRemindersSent,
  });
}
