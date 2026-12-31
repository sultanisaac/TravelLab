import { NextResponse } from "next/server";
import { logoutCurrentSession } from "@/server/auth/service";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const allDevices = Boolean((body as { allDevices?: boolean })?.allDevices);
  await logoutCurrentSession(allDevices);
  return NextResponse.json({ ok: true });
}
