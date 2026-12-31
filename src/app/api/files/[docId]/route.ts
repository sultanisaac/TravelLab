import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getSessionUser } from "@/server/auth/session-read";
import { can, isStaffRole } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { opsRepo } from "@/server/repositories/ops.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";

export async function GET(_request: Request, context: { params: Promise<{ docId: string }> }) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { docId } = await context.params;
  const doc = await bookingsRepo.findDocumentById(docId);
  if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });

  const allowed =
    user.role === "admin" ||
    user.role === "documents" ||
    user.role === "finance" ||
    can(user, "read", "document", { ownerId: doc.userId });

  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Log every staff document view in the audit log (§11)
  if (isStaffRole(user.role)) {
    await opsRepo.appendAudit({
      id: `audit-${nanoid(10)}`,
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: "document.viewed",
      entityType: "document",
      entityId: doc.id,
      note: `Staff accessed private document ${doc.fileName}`,
      timestamp: new Date().toISOString(),
    });
  }

  let dataBuffer: Buffer;
  if (doc.localDataBase64) {
    dataBuffer = Buffer.from(doc.localDataBase64, "base64");
  } else if (doc.blobUrl.startsWith("http")) {
    const res = await fetch(doc.blobUrl);
    if (!res.ok) return NextResponse.json({ error: "Blob unavailable" }, { status: 502 });
    dataBuffer = Buffer.from(await res.arrayBuffer());
  } else {
    return NextResponse.json({ error: "File data missing" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(dataBuffer), {
    status: 200,
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": `inline; filename="${doc.fileName.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
