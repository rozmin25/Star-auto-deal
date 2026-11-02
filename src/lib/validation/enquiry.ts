import { z } from "zod";

export const ENQUIRY_TYPES = ["ENQUIRY", "CALLBACK", "CONTACT"] as const;
export const CONTACT_METHODS = ["PHONE", "WHATSAPP", "EMAIL"] as const;
export const BEST_TIMES = ["", "Morning", "Afternoon", "Evening"] as const;
export const MIN_FILL_MS = 1500; // a human cannot complete the form faster than this

const noControlChars = (v: string) => !/[\u0000-\u001f\u007f]/.test(v);
const blankToNull = (v: string) => (v === "" ? null : v);

export const enquirySchema = z
  .object({
    type: z.enum(ENQUIRY_TYPES),
    customerName: z.string().trim().min(2, "Please enter your name").max(80, "Name is too long").refine(noControlChars, "Name contains invalid characters"),
    phone: z.string().trim().regex(/^\+?[0-9\s()-]+$/, "Enter a valid phone number")
      .refine((v) => { const n = v.replace(/\D/g, "").length; return n >= 8 && n <= 15; }, "Enter a valid phone number (8-15 digits)"),
    email: z.string().trim().toLowerCase().max(254, "Email is too long").transform(blankToNull).pipe(z.string().email("Enter a valid email address").nullable()),
    message: z.string().trim().max(2000, "Message is too long (max 2000 characters)"),
    preferredContact: z.enum(CONTACT_METHODS).default("PHONE"),
    carId: z.string().trim().max(40).transform(blankToNull),
    bestTime: z.enum(BEST_TIMES).default(""),
  })
  .superRefine((v, ctx) => {
    if (v.type !== "CALLBACK" && v.message.length < 5) ctx.addIssue({ code: "custom", path: ["message"], message: "Please write a short message" });
    if (v.preferredContact === "EMAIL" && !v.email) ctx.addIssue({ code: "custom", path: ["email"], message: "Enter your email address, or choose another contact method" });
  });

export type EnquiryInput = z.infer<typeof enquirySchema>;

// Link-heavy messages are the classic spam signature.
export const looksLikeSpam = (message: string) => (message.match(/https?:\/\/|www\./gi) ?? []).length > 2;
