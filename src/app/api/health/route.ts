import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { toSafeError } from "@/lib/errors";
import { clientIp, hashKey, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Public liveness check (for uptime monitors). Reveals nothing beyond ok/error and is rate limited.
export async function GET() {
  try {
    if (!(await rateLimit(`health:${hashKey(await clientIp())}`, 120, 60_000))) {
      return NextResponse.json({ status: "rate_limited" }, { status: 429, headers: { "Retry-After": "60" } });
    }
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" });
  } catch (err) {
    const { status } = toSafeError(err);
    return NextResponse.json({ status: "error" }, { status });
  }
}
