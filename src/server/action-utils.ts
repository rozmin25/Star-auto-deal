import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { AppError, ValidationError, toSafeError } from "@/lib/errors";
import type { FieldErrors } from "@/lib/validation/car";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string; fieldErrors?: FieldErrors };

// Runs an action body, converting thrown errors into customer-safe results (details only go to server logs).
export async function run<T extends object>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, ...(await fn()) };
  } catch (err) {
    if (err instanceof ValidationError) return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
    if (err instanceof AppError) return { ok: false, error: err.message };
    return { ok: false, error: toSafeError(err).message };
  }
}

export const isUniqueViolation = (err: unknown) => err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";

// Public pages render per request, so only the admin shell needs refreshing after a change.
export const refreshAdmin = () => revalidatePath("/admin", "layout");
