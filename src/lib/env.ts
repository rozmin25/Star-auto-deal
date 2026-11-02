import { z } from "zod";

// Server-only environment validation. Import only from server code.
const schema = z.object({
  DATABASE_URL: z.string().min(1),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  // Optional override of the Cloudinary API host (used only to point automated tests at a mock server).
  CLOUDINARY_API_BASE_URL: z.string().url().optional(),
  EMAIL_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  // Optional override of the email API host (used only to point automated tests at a mock server).
  EMAIL_API_BASE_URL: z.string().url().optional(),
  ADMIN_EMAIL: z.string().email().optional(),
});

export function getEnv() {
  // Blank values (e.g. `ADMIN_EMAIL=` copied from .env.example) count as "not set".
  const present = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ""));
  const parsed = schema.safeParse(present);
  if (!parsed.success) {
    console.error("Invalid environment:", parsed.error.flatten().fieldErrors);
    throw new Error("Server misconfigured: invalid environment variables");
  }
  return parsed.data;
}
