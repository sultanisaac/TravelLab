import { NextResponse } from "next/server";
import { verifyCronAuth } from "@/server/auth/cron-auth";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { usersRepo } from "@/server/repositories/users.repo";
import { sendNotification } from "@/server/email/mailer";
import { daysUntil, isPassportValidForDeparture } from "@/lib/dates";

export async function GET(request: Request) {
  const denied = verifyCronAuth(request);
  if (denied) return denied;

  await ensureSeeded();
  const [bookings, queue] = await Promise.all([
    bookingsRepo.listAllBookings(),
    bookingsRepo.listPendingDocumentsQueue(),
  ]);

  let remindersSent = 0;
  let passportWarnings = 0;

  for (const b of bookings) {
    if (b.status === "cancelled" || b.status === "completed") continue;
    const daysLeft = daysUntil(b.departureDate);
    if (daysLeft > 75 || daysLeft < 0) continue;

    const owner = await usersRepo.findById(b.userId);
    if (!owner) continue;

    for (const jId of b.jamaahIds) {
      const [j, docs] = await Promise.all([
        bookingsRepo.findJamaahById(jId),
        bookingsRepo.listDocumentsByJamaah(jId),
      ]);
      if (!j) continue;

      if (
        j.passportExpiryDate &&
        !isPassportValidForDeparture(j.passportExpiryDate, b.departureDate, 8)
      ) {
        passportWarnings++;
      }
      const hasApprovedPassport = docs.some(
        (d) => d.type === "passport" && d.status === "approved",
      );
      if (!hasApprovedPassport) {
        await sendNotification({
          to: owner.email,
          locale: owner.preferredLocale,
          subject:
            owner.preferredLocale === "en"
              ? `Document Reminder for ${j.fullNamePassport}`
              : `Pengingat Kelengkapan Dokumen ${j.fullNamePassport}`,
          text: `Please upload required travel documents in your TravelLab Jamaah Portal before H-60.`,
          html: `<p>Please upload required travel documents for ${j.fullNamePassport} in your TravelLab Jamaah Portal.</p>`,
        });
        remindersSent++;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    job: "document-reminders",
    pendingReviewQueue: queue.length,
    remindersSent,
    passportWarnings,
  });
}
