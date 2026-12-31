import { NextResponse } from "next/server";
import { releaseSeatHold } from "@/server/services/booking.service";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";

export async function GET(_request: Request, context: { params: Promise<{ holdId: string }> }) {
  await ensureSeeded();
  const { holdId } = await context.params;
  const hold = await departuresRepo.getHold(holdId);
  if (!hold) return NextResponse.json({ error: "Hold not found" }, { status: 404 });
  return NextResponse.json({ hold });
}

export async function DELETE(_request: Request, context: { params: Promise<{ holdId: string }> }) {
  const { holdId } = await context.params;
  const released = await releaseSeatHold(holdId);
  return NextResponse.json({ ok: true, released });
}
