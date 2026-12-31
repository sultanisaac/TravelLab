import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { checkRateLimit } from "@/server/ratelimit";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { DocumentTypeSchema } from "@/types/schemas";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

function detectMimeFromMagicBytes(buf: Buffer, fallbackMime: string): string | null {
  if (buf.length < 4) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  // PDF: %PDF
  if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) {
    return "application/pdf";
  }
  // Allow clean SVG for local demo/testing if explicitly image/svg+xml
  const head = buf.subarray(0, 64).toString("utf8").trim();
  if (fallbackMime === "image/svg+xml" && head.startsWith("<svg")) {
    return "image/svg+xml";
  }
  return null;
}

const UploadMetaSchema = z.object({
  jamaahId: z.string().min(1),
  bookingId: z.string().min(1),
  type: DocumentTypeSchema,
});

export async function POST(request: Request) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = await checkRateLimit({
    namespace: "doc-upload",
    identifier: user.id,
    limit: 30,
    windowSeconds: 900,
  });
  if (!rl.allowed) return NextResponse.json({ error: "Rate limited" }, { status: 429 });

  const formData = await request.formData().catch(() => null);
  if (!formData) return NextResponse.json({ error: "Invalid multipart form" }, { status: 400 });

  const file = formData.get("file");
  const metaParsed = UploadMetaSchema.safeParse({
    jamaahId: formData.get("jamaahId"),
    bookingId: formData.get("bookingId"),
    type: formData.get("type"),
  });
  if (!metaParsed.success || !(file instanceof File)) {
    return NextResponse.json({ error: "Missing file or metadata" }, { status: 400 });
  }

  const booking = await bookingsRepo.findBookingById(metaParsed.data.bookingId);
  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  const isStaff = user.role === "admin" || user.role === "documents";
  if (!isStaff && !can(user, "create", "document", { ownerId: booking.userId })) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const arrayBuf = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  if (buffer.length === 0 || buffer.length > MAX_BYTES) {
    return NextResponse.json(
      { error: "File size must be between 1 byte and 10 MB." },
      { status: 400 },
    );
  }

  const sniffedMime = detectMimeFromMagicBytes(buffer, file.type);
  if (!sniffedMime) {
    return NextResponse.json(
      { error: "Format file tidak didukung. Unggah JPG, PNG, atau PDF yang valid." },
      { status: 400 },
    );
  }

  const docId = `doc-${nanoid(12)}`;
  const nowIso = new Date().toISOString();
  let blobUrl = `local://${docId}`;
  let localDataBase64: string | undefined;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const ext =
      sniffedMime === "application/pdf" ? "pdf" : sniffedMime === "image/png" ? "png" : "jpg";
    const uploaded = await put(`private-docs/${nanoid(24)}.${ext}`, buffer, {
      access: "public", // served exclusively via authenticated /api/files/[docId] proxy under unguessable path
      contentType: sniffedMime,
    });
    blobUrl = uploaded.url;
  } else {
    localDataBase64 = buffer.toString("base64");
  }

  // Re-upload replaces previous rejected/uploaded record of same type for same jamaah or creates new
  const existingDocs = await bookingsRepo.listDocumentsByJamaah(metaParsed.data.jamaahId);
  const existingSameType = existingDocs.find((d) => d.type === metaParsed.data.type);

  const saved = await bookingsRepo.saveDocument({
    id: existingSameType?.id ?? docId,
    jamaahId: metaParsed.data.jamaahId,
    bookingId: booking.id,
    userId: booking.userId,
    type: metaParsed.data.type,
    fileName: file.name,
    mimeType: sniffedMime,
    fileSize: buffer.length,
    blobUrl,
    localDataBase64,
    status: "uploaded",
    rejectionReason: undefined,
    reviewerId: undefined,
    reviewerName: undefined,
    reviewedAt: undefined,
    uploadedAt: nowIso,
    updatedAt: nowIso,
  });

  return NextResponse.json(
    { ok: true, document: { ...saved, localDataBase64: undefined } },
    { status: 201 },
  );
}
