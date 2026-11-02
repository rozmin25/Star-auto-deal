import { redirect } from "next/navigation";
import { AppError } from "@/lib/errors";
import { getCurrentUser, type SessionUser } from "@/lib/auth/session";

// For pages/layouts: send visitors without a valid session to the login page.
export async function requireAdminPage(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return user;
}

// For server actions and API routes: every one of them calls this first. Hiding buttons is not security.
export async function assertAdmin(opts: { adminOnly?: boolean } = {}): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AppError("Your session has expired. Please sign in again.", 401, "UNAUTHENTICATED");
  if (opts.adminOnly && user.role !== "ADMIN") throw new AppError("You do not have permission to do that.", 403, "FORBIDDEN");
  return user;
}

// Defence in depth for non-action POST endpoints: browsers always send Origin on cross-site POSTs.
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) throw new AppError("Request blocked.", 403, "BAD_ORIGIN");
}
