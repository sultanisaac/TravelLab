import { NextResponse } from "next/server";
import { timingSafeEqualStr } from "@/lib/crypto";

/**
 * Protects /api/cron/* routes with Authorization: Bearer ${CRON_SECRET}.
 * Returns 500 if CRON_SECRET is missing in production, 401 if header is missing/invalid,
 * or null when authorized.
 */
export function verifyCronAuth(request: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "CRON_SECRET is not configured in production" },
        { status: 500 },
      );
    }
    // Even in dev/test, require Authorization header matching local fallback or reject with 401
    const header = request.headers.get("authorization") || "";
    if (!header.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const localSecret = "dev-cron-secret";
    const provided = header.slice("Bearer ".length).trim();
    if (!timingSafeEqualStr(provided, localSecret)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return null;
  }

  const header = request.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const provided = header.slice("Bearer ".length).trim();
  if (!timingSafeEqualStr(provided, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
