import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { validatePromo } from "@/server/services/booking.service";
import { checkRateLimit } from "@/server/ratelimit";

const PromoCheckSchema = z.object({
  code: z.string().min(2),
  departureId: z.string().min(1),
  totalSeats: z.number().int().min(1),
  subtotalBase: z.number().int().min(0),
});

export async function POST(request: Request) {
  await ensureSeeded();
  const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
  const rl = await checkRateLimit({
    namespace: "promo-check",
    identifier: ip,
    limit: 30,
    windowSeconds: 300,
  });
  if (!rl.allowed) return NextResponse.json({ error: "Rate limited" }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = PromoCheckSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const dep = await departuresRepo.findById(parsed.data.departureId);
  if (!dep) return NextResponse.json({ error: "Departure not found" }, { status: 404 });
  const pkg = await packagesRepo.findById(dep.packageId);
  if (!pkg) return NextResponse.json({ error: "Package not found" }, { status: 404 });
  const fx = await paymentsRepo.getCurrentFx();

  const result = await validatePromo({
    code: parsed.data.code,
    pkg,
    departureDate: dep.departureDate,
    totalSeats: parsed.data.totalSeats,
    subtotalBase: parsed.data.subtotalBase,
    fxRate: fx.rate,
  });

  return NextResponse.json(result);
}
