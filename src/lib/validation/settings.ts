import { z } from "zod";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/auth/password";

const digitsOnly = (v: string) => v.replace(/\D/g, "");
const httpsUrl = (label: string) =>
  z.string().trim().max(500, `${label} is too long`).refine((v) => {
    try { return new URL(v).protocol === "https:"; } catch { return false; }
  }, `${label} must be a full link starting with https://`);

export const businessInfoSchema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(100),
  address: z.string().trim().min(1, "Address is required").max(300),
  mapsUrl: z.string().trim().max(500).transform((v) => (v === "" ? null : v)).pipe(httpsUrl("Google Maps link").nullable()),
});

export const contactInfoSchema = z.object({
  phone: z.string().trim().regex(/^\+?[0-9\s()-]+$/, "Phone can only contain digits, spaces, + ( ) -")
    .refine((v) => { const n = digitsOnly(v).length; return n >= 8 && n <= 15; }, "Enter a valid phone number (8-15 digits)"),
  // Stored as digits only with the country code, which is what wa.me links need (e.g. 919876543210).
  whatsapp: z.string().trim().regex(/^\+?[0-9\s()-]+$/, "WhatsApp number can only contain digits")
    .refine((v) => { const n = digitsOnly(v).length; return n >= 8 && n <= 15; }, "Enter the WhatsApp number with country code (8-15 digits)")
    .transform(digitsOnly),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
});

export const socialLinksSchema = z.object({
  instagramUrl: httpsUrl("Instagram link").refine((v) => /(^|\.)instagram\.com$/i.test(new URL(v).hostname), "Instagram link must be on instagram.com"),
  socialLinks: z.array(z.object({ label: z.string().trim().min(1, "Give each extra link a name").max(30), url: httpsUrl("Link") })).max(8, "Maximum 8 extra links"),
});

export const hoursSchema = z.object({
  hours: z.array(z.object({ label: z.string().trim().max(30), value: z.string().trim().max(60, "Hours text is too long") })).max(12),
});

export const homepageSchema = z.object({
  homepageHeadline: z.string().trim().max(120, "Headline is too long (max 120)").transform((v) => (v === "" ? null : v)),
  homepageSubheadline: z.string().trim().max(300, "Description is too long (max 300)").transform((v) => (v === "" ? null : v)),
  showSoldCars: z.boolean(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(PASSWORD_MAX),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(PASSWORD_MAX),
    newPassword: z.string().min(PASSWORD_MIN, `New password must be at least ${PASSWORD_MIN} characters`).max(PASSWORD_MAX, "New password is too long"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: "The new passwords do not match", path: ["confirmPassword"] })
  .refine((v) => v.newPassword !== v.currentPassword, { message: "Choose a password different from the current one", path: ["newPassword"] });

export const enquiryStatusSchema = z.enum(["NEW", "CONTACTED", "FOLLOW_UP", "CLOSED"]);
