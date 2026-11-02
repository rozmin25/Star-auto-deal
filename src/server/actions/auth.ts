"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth/guard";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { loginGate } from "@/lib/auth/login-limits";
import { passwordProblem } from "@/lib/auth/password-policy";
import { hashKey, rateLimit } from "@/lib/rate-limit";
import { securityLog } from "@/lib/security/log";
import { createSession, destroyCurrentSession, destroyOtherSessions } from "@/lib/auth/session";
import { changePasswordSchema, loginSchema } from "@/lib/validation/settings";
import { fieldErrors } from "@/lib/validation/car";
import { ValidationError } from "@/lib/errors";
import { run } from "@/server/action-utils";

export type FormState = { error?: string; fieldErrors?: Record<string, string>; success?: string } | undefined;

const TOO_MANY = "Too many sign-in attempts. Please wait 15 minutes and try again.";

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  const generic = "Incorrect email or password.";
  const gate = await loginGate(parsed.success ? parsed.data.email : null);
  if (!gate.allowed) return { error: TOO_MANY };
  if (!parsed.success) return { error: generic };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const ok = await verifyPassword(user?.passwordHash ?? null, parsed.data.password);
  if (!user || !ok) {
    securityLog("login_failed", { ip: gate.ip, account: hashKey(parsed.data.email) });
    return { error: generic }; // same message either way: no account enumeration
  }

  await gate.clearSuccess();
  await createSession(user.id); // a brand-new random token on every sign-in (no session fixation)
  redirect("/admin");
}

export async function logoutAction() {
  await destroyCurrentSession();
  redirect("/admin/login");
}

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const res = await run(async () => {
    const me = await assertAdmin();
    if (!(await rateLimit(`pwchange:${me.id}`, 5, 15 * 60_000))) {
      securityLog("password_change_blocked", { account: hashKey(me.email) });
      throw new ValidationError({}, "Too many attempts. Please wait 15 minutes and try again.");
    }
    const parsed = changePasswordSchema.safeParse({
      currentPassword: formData.get("currentPassword"), newPassword: formData.get("newPassword"), confirmPassword: formData.get("confirmPassword"),
    });
    if (!parsed.success) throw new ValidationError(fieldErrors(parsed.error));

    const weak = passwordProblem(parsed.data.newPassword, { email: me.email, name: me.name });
    if (weak) throw new ValidationError({ newPassword: weak });

    const user = await db.user.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
    if (!(await verifyPassword(user?.passwordHash ?? null, parsed.data.currentPassword))) {
      throw new ValidationError({ currentPassword: "Current password is incorrect" });
    }
    await db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(parsed.data.newPassword) } });
    securityLog("password_changed", { account: hashKey(me.email) });
    await destroyOtherSessions(me.id, me.sessionId); // other devices must sign in again
    return {};
  });
  return res.ok ? { success: "Password changed. Other devices have been signed out." } : { error: res.error, fieldErrors: res.fieldErrors };
}
