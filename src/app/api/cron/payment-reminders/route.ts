import { NextResponse } from "next/server";
import { differenceInCalendarDays } from "date-fns";
import { verifyCronAuth } from "@/server/auth/cron-auth";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { usersRepo } from "@/server/repositories/users.repo";
import { sendNotification } from "@/server/email/mailer";
import { formatIdr } from "@/lib/money";

export async function GET(request: Request) {
  const denied = verifyCronAuth(request);
  if (denied) return denied;

  await ensureSeeded();
  const [invoices, settings] = await Promise.all([
    paymentsRepo.listAllInvoices(),
    opsRepo.getSettings(),
  ]);

  const now = new Date();
  const nowIso = now.toISOString();
  let activated = 0;
  let remindersSent = 0;
  let overdueFlagged = 0;

  for (const inv of invoices) {
    if (inv.status !== "scheduled" && inv.status !== "pending" && inv.status !== "overdue") {
      continue;
    }
    const daysToDue = differenceInCalendarDays(new Date(inv.dueAt), now);

    // Activate scheduled installment 7 days before due date
    if (inv.status === "scheduled" && daysToDue <= 7) {
      await paymentsRepo.saveInvoice({ ...inv, status: "pending", updatedAt: nowIso });
      activated++;
    }

    // Send reminders at H-7, H-3, H-1, due day (0), and +3 days overdue
    if ([7, 3, 1, 0, -3].includes(daysToDue)) {
      const owner = await usersRepo.findById(inv.userId);
      if (owner) {
        await sendNotification({
          to: owner.email,
          locale: owner.preferredLocale,
          subject:
            owner.preferredLocale === "en"
              ? `Installment Reminder: ${inv.invoiceNumber}`
              : `Pengingat Cicilan: ${inv.invoiceNumber}`,
          text: `Invoice ${inv.invoiceNumber} (${formatIdr(inv.amountIdr)}) due ${inv.dueAt.slice(0, 10)}.`,
          html: `<p>Invoice ${inv.invoiceNumber} (${formatIdr(inv.amountIdr)}) due ${inv.dueAt.slice(0, 10)}.</p>`,
        });
        remindersSent++;
      }
    }

    // Flag overdue bookings after grace period (no automatic cancellation)
    if (daysToDue < -settings.overdueGraceDays && inv.status !== "overdue") {
      await paymentsRepo.saveInvoice({ ...inv, status: "overdue", updatedAt: nowIso });
      const booking = await bookingsRepo.findBookingById(inv.bookingId);
      if (booking && booking.status !== "cancelled" && booking.status !== "overdue") {
        await bookingsRepo.saveBooking({ ...booking, status: "overdue", updatedAt: nowIso });
        overdueFlagged++;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    job: "payment-reminders",
    activated,
    remindersSent,
    overdueFlagged,
  });
}
