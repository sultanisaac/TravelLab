import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { paymentsRepo } from "@/server/repositories/payments.repo";

const DepositSchema = z.object({
  amountIdr: z.number().int().min(100000).max(100000000),
  note: z.string().max(200).default("Setoran Tabungan Umroh"),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = DepositSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Nominal minimal Rp 100.000" }, { status: 400 });

  const entry = await paymentsRepo.addSavingsEntry({
    id: `sav-${nanoid(10)}`,
    userId: user.id,
    amountIdr: parsed.data.amountIdr,
    kind: "deposit",
    note: parsed.data.note,
    createdAt: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true, entry }, { status: 201 });
}
