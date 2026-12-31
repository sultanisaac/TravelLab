import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { checkRateLimit } from "@/server/ratelimit";
import { createSeatHold, RoomCountsSchema } from "@/server/services/booking.service";

const HoldRequestSchema = z.object({
  departureId: z.string().min(1),
  roomCounts: RoomCountsSchema,
});

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
    const rl = await checkRateLimit({
      namespace: "seat-hold",
      identifier: ip,
      limit: 30,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan kunci kursi." },
        { status: 429 },
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = HoldRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Data kamar tidak valid." }, { status: 400 });
    }

    const user = await getSessionUser();
    const result = await createSeatHold({
      departureId: parsed.data.departureId,
      roomCounts: parsed.data.roomCounts,
      userId: user?.id,
    });

    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "HOLD_FAILED";
    if (msg === "INSUFFICIENT_SEATS") {
      return NextResponse.json(
        { error: "Maaf, sisa kursi tidak mencukupi untuk jumlah jamaah yang dipilih." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Gagal mengunci kursi." }, { status: 400 });
  }
}
