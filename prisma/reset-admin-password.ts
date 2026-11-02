// Emergency password reset for an admin who is locked out (there is no "forgot password" email flow on purpose).
// Usage:  ADMIN_EMAIL=owner@yourdomain.com NEW_ADMIN_PASSWORD='a long passphrase' npm run admin:reset-password
// Run it from a machine that has DATABASE_URL set to the production database. It signs the user out everywhere.
import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import { passwordProblem } from "../src/lib/auth/password-policy";

const db = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.NEW_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set ADMIN_EMAIL and NEW_ADMIN_PASSWORD, then run again.");
  const user = await db.user.findUnique({ where: { email } });
  if (!user) throw new Error(`No user with the email ${email}.`);
  const problem = passwordProblem(password, { email, name: user.name });
  if (problem) throw new Error(`NEW_ADMIN_PASSWORD rejected: ${problem}.`);
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hash(password) } });
  const { count } = await db.session.deleteMany({ where: { userId: user.id } });
  // Also lift any sign-in lockout so the owner can get in straight away.
  await db.rateLimit.deleteMany({ where: { key: { startsWith: "login:" } } });
  console.log(`Password updated for ${email}. ${count} active session(s) were signed out and sign-in lockouts were cleared.`);
}

main()
  .catch((err) => { console.error(err instanceof Error ? err.message : err); process.exitCode = 1; })
  .finally(() => db.$disconnect());
