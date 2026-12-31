import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { syncInvoiceFromXendit } from "@/server/services/payment.service";

const Schema = z.object({ invoiceId: z.string().min(1) });

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const inv = await paymentsRepo.findInvoiceById(parsed.data.invoiceId);
  if (!inv) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!can(user, "read", "payment", { ownerId: inv.userId })) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const res = await syncInvoiceFromXendit(inv.id);
  return NextResponse.json({ ok: true, ...res });
}
