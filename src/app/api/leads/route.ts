import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { opsRepo } from "@/server/repositories/ops.repo";

const CreateLeadSchema = z.object({
  source: z
    .enum(["contact", "calculator", "whatsapp", "badal", "corporate", "savings"])
    .default("contact"),
  name: z.string().min(2).max(120),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().min(6).max(30),
  packageSlug: z.string().optional(),
  message: z.string().max(2000).default(""),
});

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = await request.json();
    const parsed = CreateLeadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid inquiry data", issues: parsed.error.issues },
        { status: 400 },
      );
    }
    const now = new Date().toISOString();
    const lead = await opsRepo.saveLead({
      id: `lead-${nanoid(10)}`,
      source: parsed.data.source,
      name: parsed.data.name,
      email: parsed.data.email || "",
      phone: parsed.data.phone,
      packageSlug: parsed.data.packageSlug,
      message: parsed.data.message,
      status: "new",
      notes: "",
      createdAt: now,
      updatedAt: now,
    });
    return NextResponse.json({ ok: true, id: lead.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit inquiry" }, { status: 500 });
  }
}
