import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { departuresRepo } from "@/server/repositories/departures.repo";

const WaitlistSchema = z.object({
  departureId: z.string().min(1),
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  seatsRequested: z.number().int().min(1).max(20).default(1),
});

export async function POST(request: Request) {
  await ensureSeeded();
  const body = await request.json().catch(() => null);
  const parsed = WaitlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data waitlist tidak valid." }, { status: 400 });
  }
  const dep = await departuresRepo.findById(parsed.data.departureId);
  if (!dep) return NextResponse.json({ error: "Keberangkatan tidak ditemukan." }, { status: 404 });

  const entry = await departuresRepo.addWaitlist({
    id: `wl-${nanoid(10)}`,
    departureId: dep.id,
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    seatsRequested: parsed.data.seatsRequested,
    createdAt: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true, entry }, { status: 201 });
}
