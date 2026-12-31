import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { usersRepo } from "@/server/repositories/users.repo";
import { renderEmailLayout, sendNotification } from "@/server/email/mailer";
import { VisaStatusSchema } from "@/types/schemas";

const UpdateVisaSchema = z.object({
  jamaahId: z.string().min(1),
  departureId: z.string().min(1),
  bookingId: z.string().min(1),
  userId: z.string().min(1),
  status: VisaStatusSchema,
  visaNumber: z.string().optional(),
  notes: z.string().optional(),
  eVisaFileName: z.string().optional(),
  eVisaDataBase64: z.string().optional(),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user, "update", "visa")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = UpdateVisaSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid visa payload" }, { status: 400 });

  const d = parsed.data;
  const existing = await bookingsRepo.findVisa(d.jamaahId, d.departureId);
  const nowIso = new Date().toISOString();

  let eVisaDocId = existing?.eVisaDocId;
  if (d.status === "issued") {
    const pdfB64 =
      d.eVisaDataBase64 ||
      Buffer.from(`%PDF-1.4\n% TravelLab E-Visa ${d.visaNumber || d.jamaahId}\n%%EOF`).toString(
        "base64",
      );
    const docId = eVisaDocId || `doc-evisa-${nanoid(8)}`;
    await bookingsRepo.saveDocument({
      id: docId,
      jamaahId: d.jamaahId,
      bookingId: d.bookingId,
      userId: d.userId,
      type: "other",
      fileName: d.eVisaFileName || `e-visa-${d.visaNumber || d.jamaahId}.pdf`,
      mimeType: "application/pdf",
      fileSize: Buffer.from(pdfB64, "base64").length,
      blobUrl: `local://${docId}`,
      localDataBase64: pdfB64,
      status: "approved",
      reviewerId: user.id,
      reviewerName: user.name,
      reviewedAt: nowIso,
      uploadedAt: nowIso,
      updatedAt: nowIso,
    });
    eVisaDocId = docId;
  }

  const saved = await bookingsRepo.saveVisa({
    id: existing?.id ?? `visa-${nanoid(8)}`,
    jamaahId: d.jamaahId,
    departureId: d.departureId,
    bookingId: d.bookingId,
    userId: d.userId,
    status: d.status,
    visaNumber:
      d.visaNumber ??
      existing?.visaNumber ??
      (d.status === "issued" ? `KSA-${nanoid(8).toUpperCase()}` : undefined),
    eVisaDocId,
    submittedAt: d.status === "submitted" ? nowIso : existing?.submittedAt,
    issuedAt: d.status === "issued" ? nowIso : existing?.issuedAt,
    notes: d.notes ?? existing?.notes,
    updatedBy: user.name,
    updatedAt: nowIso,
  });

  await opsRepo.appendAudit({
    id: `audit-${nanoid(10)}`,
    actorId: user.id,
    actorName: user.name,
    actorRole: user.role,
    action: "visa.updated",
    entityType: "visa",
    entityId: saved.id,
    before: { status: existing?.status },
    after: { status: saved.status, visaNumber: saved.visaNumber },
    timestamp: nowIso,
  });

  if (d.status === "issued") {
    const owner = await usersRepo.findById(d.userId);
    if (owner) {
      const loc = owner.preferredLocale || "id";
      await sendNotification({
        to: owner.email,
        locale: loc,
        subject: loc === "en" ? "Your E-Visa Has Been Issued!" : "E-Visa Anda Telah Terbit!",
        text: `Visa ${saved.visaNumber} is ready to download in your Jamaah Portal.`,
        html: renderEmailLayout({
          title: loc === "en" ? "E-Visa Issued" : "E-Visa Terbit",
          greeting: `Assalamu'alaikum ${owner.name},`,
          bodyHtml: `<p>Alhamdulillah! Visa <strong>${saved.visaNumber}</strong> ${loc === "en" ? "has been issued and is available in your Jamaah Portal." : "telah terbit dan siap diunduh di Portal Jamaah."}</p>`,
          locale: loc,
        }),
      });
    }
  }

  return NextResponse.json({ ok: true, visa: saved });
}
