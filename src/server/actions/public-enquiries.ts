"use server";
import { after } from "next/server";
import { db } from "@/lib/db";
import { clientIp, hashKey, rateLimit } from "@/lib/rate-limit";
import { MIN_FILL_MS, enquirySchema, looksLikeSpam } from "@/lib/validation/enquiry";
import { fieldErrors } from "@/lib/validation/car";
import { notifyNewEnquiry } from "@/lib/email/notify";
import { toSafeError } from "@/lib/errors";
import { stripControl } from "@/lib/validation/sanitize";

export type PublicFormState =
  | undefined
  | { ok: true; message: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const OK = (name: string, type: string): PublicFormState => ({
  ok: true,
  message: type === "CALLBACK"
    ? `Thank you, ${name.split(" ")[0]}. We have your callback request and will call you soon.`
    : `Thank you, ${name.split(" ")[0]}. We have received your message and will get back to you soon.`,
});
const field = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? stripControl(fd.get(k) as string) : "");

// Public endpoint (contact form, "Enquire now", "Request callback"). No login, so it defends itself:
// strict validation, honeypot, minimum fill time, link-spam filter and database-backed rate limits.
export async function submitEnquiryAction(_prev: PublicFormState, fd: FormData): Promise<PublicFormState> {
  try {
    const parsed = enquirySchema.safeParse({
      type: field(fd, "type"), customerName: field(fd, "customerName"), phone: field(fd, "phone"), email: field(fd, "email"),
      message: field(fd, "message"), preferredContact: field(fd, "preferredContact") || "PHONE", carId: field(fd, "carId"), bestTime: field(fd, "bestTime"),
    });
    if (!parsed.success) return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    const v = parsed.data;

    // Bots get the same "success" answer as people, but nothing is stored (so they learn nothing).
    const filledMs = Date.now() - Number(field(fd, "startedAt"));
    if (field(fd, "website") !== "" || !(filledMs >= MIN_FILL_MS) || looksLikeSpam(v.message)) {
      console.warn("[enquiry] dropped as suspected spam");
      return OK(v.customerName, v.type);
    }

    const ip = hashKey(await clientIp());
    const allowed =
      (await rateLimit(`enq:ip:${ip}`, 5, 10 * 60_000)) &&          // 5 per 10 minutes per visitor
      (await rateLimit(`enq:phone:${hashKey(v.phone.replace(/\D/g, ""))}`, 3, 60 * 60_000)) && // 3 per hour per phone number
      (await rateLimit("enq:global", 200, 60 * 60_000));             // overall safety net
    if (!allowed) return { ok: false, error: "You have sent several messages recently. Please wait a little and try again, or call us." };

    let car: { id: string } | null = null;
    if (v.carId) {
      car = await db.car.findUnique({ where: { id: v.carId }, select: { id: true } });
      if (!car) return { ok: false, error: "Sorry, that car is no longer listed. Please use the contact page." };
    }

    const message = v.type === "CALLBACK"
      ? ["Callback requested.", v.bestTime ? `Best time to call: ${v.bestTime}.` : null, v.message || null].filter(Boolean).join(" ")
      : v.message;

    const saved = await db.enquiry.create({
      data: { type: v.type, carId: car?.id ?? null, customerName: v.customerName, phone: v.phone, email: v.email, message, preferredContact: v.preferredContact },
      select: { id: true },
    });
    // Saved first. The email is sent after the response, and its failure never affects the customer.
    after(() => notifyNewEnquiry(saved.id));
    return OK(v.customerName, v.type);
  } catch (err) {
    return { ok: false, error: toSafeError(err).message };
  }
}
