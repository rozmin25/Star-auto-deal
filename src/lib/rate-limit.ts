import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";

// Fixed-window counter stored in PostgreSQL (one atomic statement, safe under concurrent requests).
// Returns true while the caller is still within the limit.
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const resetAt = new Date(Date.now() + windowMs);
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "RateLimit"."resetAt" <= now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= now() THEN ${resetAt} ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  if (Math.random() < 0.02) void db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 86_400_000) } } }).catch(() => undefined);
  return Number(rows[0]?.count ?? 1) <= limit;
}

// Keyed hash so raw IPs / phone numbers are never written to the database.
export const hashKey = (value: string) => createHmac("sha256", getEnv().AUTH_SECRET).update(value).digest("hex").slice(0, 32);

// Hosting proxies (Vercel etc.) put the client address first in x-forwarded-for.
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
