import { z } from "zod";
import { AppError } from "@/lib/errors";

export const phoneSchema = z.string().trim().regex(/^\+?[0-9\s-]{7,15}$/, "Enter a valid phone number");
export const emailSchema = z.string().trim().toLowerCase().email().max(254);

// Validate untrusted input on the server; throws a customer-safe error.
export function parseInput<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (!r.success) throw new AppError(r.error.issues[0]?.message ?? "Invalid input", 400, "VALIDATION");
  return r.data;
}
