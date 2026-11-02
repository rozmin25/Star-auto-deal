// Pure function (unit-tested): what is wrong or missing in a production deployment's environment?
type Env = Record<string, string | undefined>;

export function startupWarnings(env: Env, nodeEnv: string | undefined): string[] {
  if (nodeEnv !== "production") return [];
  const w: string[] = [];
  const site = env.NEXT_PUBLIC_SITE_URL;
  if (!site || /localhost|127\.0\.0\.1/.test(site) || !site.startsWith("https://"))
    w.push("NEXT_PUBLIC_SITE_URL is not your public https address. Canonical links, share previews, the sitemap and emails will be wrong. Set it and rebuild.");
  if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32 || /change.?me|secret|password|example|xxxx/i.test(env.AUTH_SECRET))
    w.push("AUTH_SECRET looks weak or like a placeholder. Use a random value: openssl rand -base64 48.");
  if (!(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET))
    w.push("Cloudinary is not configured: photo uploads will be refused until CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET are set.");
  if (!(env.EMAIL_API_KEY && env.EMAIL_FROM)) w.push("Email is not configured: enquiries are saved but no notification emails are sent (set EMAIL_API_KEY and EMAIL_FROM).");
  if (!env.ADMIN_EMAIL) w.push("ADMIN_EMAIL is not set: enquiry emails need the business email in Admin > Contact information.");
  if (env.CLOUDINARY_API_BASE_URL || env.EMAIL_API_BASE_URL) w.push("CLOUDINARY_API_BASE_URL / EMAIL_API_BASE_URL are test-only overrides and must not be set in production.");
  const db = env.DATABASE_URL ?? "";
  if (db && !/localhost|127\.0\.0\.1/.test(db) && !/sslmode=(require|verify)/.test(db) && !/ssl=true/.test(db))
    w.push("DATABASE_URL points to a remote database without sslmode=require. Add ?sslmode=require so the connection is encrypted.");
  return w;
}
