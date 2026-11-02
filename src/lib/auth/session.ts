import { createHmac, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";

const isProd = process.env.NODE_ENV === "production";
// "__Host-" pins the cookie to this exact host over HTTPS (production only; it requires Secure).
export const SESSION_COOKIE = isProd ? "__Host-sad_session" : "sad_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days, absolute
export const SESSION_IDLE_MS = 12 * 60 * 60 * 1000; // signed out after 12 hours without activity
const TOUCH_EVERY_MS = 5 * 60 * 1000;

// Only an HMAC of the token is stored, so a database leak does not yield usable session cookies.
export const hashToken = (token: string) => createHmac("sha256", getEnv().AUTH_SECRET).update(token).digest("hex");

export type SessionUser = { id: string; name: string; email: string; role: "ADMIN" | "STAFF"; sessionId: string };

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.session.create({ data: { userId, tokenHash: hashToken(token), expiresAt } });
  // Opportunistic cleanup of expired sessions.
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, secure: isProd, sameSite: "lax", path: "/", expires: expiresAt,
  });
}

// Cached per request so layouts, pages and actions can all ask without extra queries.
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 200) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { id: true, name: true, email: true, role: true } } },
  });
  if (!session) return null;
  const now = Date.now();
  if (session.expiresAt.getTime() <= now || now - session.lastUsedAt.getTime() > SESSION_IDLE_MS) {
    await db.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  if (now - session.lastUsedAt.getTime() > TOUCH_EVERY_MS) {
    await db.session.update({ where: { id: session.id }, data: { lastUsedAt: new Date(now) } }).catch(() => undefined);
  }
  return { ...session.user, sessionId: session.id };
});

export async function destroyCurrentSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}

// After a password change, sign out every other device.
export const destroyOtherSessions = (userId: string, keepSessionId: string) =>
  db.session.deleteMany({ where: { userId, id: { not: keepSessionId } } });
