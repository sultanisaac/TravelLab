import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { encryptSensitive } from "@/lib/crypto";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";

const UpsertJamaahSchema = z.object({
  id: z.string().optional(),
  fullNamePassport: z.string().min(2),
  gender: z.enum(["male", "female"]),
  dateOfBirth: z.string().min(4),
  nik: z.string().optional(),
  passportNumber: z.string().optional(),
  passportIssueDate: z.string().optional(),
  passportExpiryDate: z.string().optional(),
  passportIssuePlace: z.string().optional(),
  phone: z.string().default(""),
  relationToBooker: z.string().default("family"),
  mahramName: z.string().optional(),
  emergencyContactName: z.string().default(""),
  emergencyContactPhone: z.string().default(""),
  clothingSize: z.enum(["S", "M", "L", "XL", "XXL", "XXXL"]).default("L"),
  wheelchair: z.boolean().default(false),
  elderly: z.boolean().default(false),
  diet: z.string().default(""),
  medicalNotes: z.string().optional(),
});

export async function POST(request: Request) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = UpsertJamaahSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid jamaah data" }, { status: 400 });

  const d = parsed.data;
  const existing = d.id ? await bookingsRepo.findJamaahById(d.id) : null;
  if (existing && !can(user, "update", "jamaah", { ownerId: existing.userId })) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const nowIso = new Date().toISOString();
  const saved = await bookingsRepo.saveJamaah({
    id: existing?.id ?? `jam-${nanoid(10)}`,
    userId: existing?.userId ?? user.id,
    bookingId: existing?.bookingId,
    fullNamePassport: d.fullNamePassport.trim().toUpperCase(),
    gender: d.gender,
    dateOfBirth: d.dateOfBirth,
    nikEncrypted: d.nik ? encryptSensitive(d.nik.trim()) : (existing?.nikEncrypted ?? ""),
    passportNumberEncrypted: d.passportNumber
      ? encryptSensitive(d.passportNumber.trim().toUpperCase())
      : (existing?.passportNumberEncrypted ?? ""),
    passportIssueDate: d.passportIssueDate ?? existing?.passportIssueDate,
    passportExpiryDate: d.passportExpiryDate ?? existing?.passportExpiryDate,
    passportIssuePlace: d.passportIssuePlace ?? existing?.passportIssuePlace,
    phone: d.phone,
    relationToBooker: d.relationToBooker,
    mahramName: d.mahramName,
    emergencyContactName: d.emergencyContactName,
    emergencyContactPhone: d.emergencyContactPhone,
    clothingSize: d.clothingSize,
    specialNeeds: {
      wheelchair: d.wheelchair,
      elderly: d.elderly,
      diet: d.diet,
      medicalNotesEncrypted: d.medicalNotes
        ? encryptSensitive(d.medicalNotes.trim())
        : (existing?.specialNeeds.medicalNotesEncrypted ?? ""),
    },
    tags: existing?.tags ?? [],
    staffNotes: existing?.staffNotes ?? "",
    roomNumber: existing?.roomNumber,
    passportHandoverStatus: existing?.passportHandoverStatus ?? "with_jamaah",
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
  });

  return NextResponse.json({ ok: true, jamaah: saved });
}
