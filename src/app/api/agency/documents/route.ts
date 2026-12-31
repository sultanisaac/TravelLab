import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { usersRepo } from "@/server/repositories/users.repo";
import { renderEmailLayout, sendNotification } from "@/server/email/mailer";

const ReviewDocSchema = z.object({
  docId: z.string().min(1),
  decision: z.enum(["approved", "rejected", "in_review"]),
  reason: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user, "approve", "document")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ReviewDocSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const doc = await bookingsRepo.findDocumentById(parsed.data.docId);
  if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });

  const nowIso = new Date().toISOString();
  const updated = await bookingsRepo.saveDocument({
    ...doc,
    status: parsed.data.decision,
    reviewerId: user.id,
    reviewerName: user.name,
    reviewedAt: nowIso,
    rejectionReason:
      parsed.data.decision === "rejected" ? parsed.data.reason || "Dokumen tidak jelas" : undefined,
    updatedAt: nowIso,
  });

  await opsRepo.appendAudit({
    id: `audit-${nanoid(10)}`,
    actorId: user.id,
    actorName: user.name,
    actorRole: user.role,
    action: `document.${parsed.data.decision}`,
    entityType: "document",
    entityId: doc.id,
    before: { status: doc.status },
    after: { status: updated.status, rejectionReason: updated.rejectionReason },
    note: parsed.data.reason,
    timestamp: nowIso,
  });

  // Notify jamaah via email
  const owner = await usersRepo.findById(doc.userId);
  if (owner) {
    const loc = owner.preferredLocale || "id";
    await sendNotification({
      to: owner.email,
      locale: loc,
      subject:
        loc === "en"
          ? `Document Update (${doc.type}): ${parsed.data.decision.toUpperCase()}`
          : `Pembaruan Dokumen (${doc.type}): ${parsed.data.decision.toUpperCase()}`,
      text: `Document ${doc.fileName} is now ${parsed.data.decision}. ${updated.rejectionReason ?? ""}`,
      html: renderEmailLayout({
        title: loc === "en" ? "Document Verification Update" : "Pembaruan Verifikasi Dokumen",
        greeting: `Assalamu'alaikum ${owner.name},`,
        bodyHtml:
          parsed.data.decision === "approved"
            ? `<p>${loc === "en" ? "Your document" : "Dokumen Anda"} <strong>${doc.fileName}</strong> ${loc === "en" ? "has been approved." : "telah disetujui."}</p>`
            : `<p>${loc === "en" ? "Your document" : "Dokumen Anda"} <strong>${doc.fileName}</strong> ${loc === "en" ? "needs re-upload. Reason:" : "perlu diunggah ulang. Alasan:"} <strong>${updated.rejectionReason}</strong></p>`,
        locale: loc,
      }),
    });
  }

  return NextResponse.json({ ok: true, document: { ...updated, localDataBase64: undefined } });
}
