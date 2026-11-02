import { db } from "@/lib/db";
import { clientIp, hashKey, rateLimit } from "@/lib/rate-limit";
import { securityLog } from "@/lib/security/log";

const WINDOW = 15 * 60_000;

// Brute-force protection for sign-in. Three counters so neither a single machine nor one targeted account can
// be hammered: per visitor, per visitor+account, and per account overall. Only hashes are stored.
export async function loginGate(email: string | null) {
  const ip = hashKey(await clientIp());
  const pairKey = email ? `login:pair:${hashKey(`${ip}|${email}`)}` : null;
  const ok =
    (await rateLimit(`login:ip:${ip}`, 20, WINDOW)) &&
    (pairKey ? await rateLimit(pairKey, 5, WINDOW) : true) &&
    (email ? await rateLimit(`login:email:${hashKey(email)}`, 30, WINDOW) : true);
  if (!ok) securityLog("login_blocked", { ip, ...(email ? { account: hashKey(email) } : {}) });
  return { allowed: ok, ip, clearSuccess: async () => { if (pairKey) await db.rateLimit.deleteMany({ where: { key: pairKey } }); } };
}
