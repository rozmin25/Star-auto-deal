import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { SITE_URL } from "@/lib/config";
import { carTitle, formatPrice } from "@/lib/format";
import { clean } from "@/lib/site-parse";
import { buildEnquiryEmail } from "@/lib/email/templates";
import { emailConfigured, sendEmail } from "@/lib/email/resend";

// Tells the dealership about a stored enquiry. Never throws: the enquiry is already saved, so an email
// problem must not affect the customer. Failures are logged and visible in the admin (no "email sent" mark).
export async function notifyNewEnquiry(enquiryId: string) {
  try {
    if (!emailConfigured()) { console.warn("[email] not configured; enquiry saved without notification"); return; }
    const [enq, settings] = await Promise.all([
      db.enquiry.findUnique({ where: { id: enquiryId }, include: { car: true } }),
      db.businessSettings.findUnique({ where: { id: 1 } }),
    ]);
    if (!enq) return;
    const settingsEmail = clean(settings?.email);
    const to = (settingsEmail && !/example\.com$/i.test(settingsEmail) ? settingsEmail : null) ?? getEnv().ADMIN_EMAIL;
    if (!to) { console.warn("[email] no recipient configured (set the business email in Admin > Contact information)"); return; }

    const mail = buildEnquiryEmail({
      type: enq.type, customerName: enq.customerName, phone: enq.phone, email: enq.email, preferredContact: enq.preferredContact, message: enq.message,
      businessName: clean(settings?.businessName) ?? "Star Auto Deal", adminUrl: `${SITE_URL}/admin/enquiries`,
      car: enq.car ? { title: carTitle(enq.car), price: formatPrice(enq.car.price), url: `${SITE_URL}/cars/${enq.car.slug}`, stockId: enq.car.stockId } : null,
    });
    await sendEmail({ to, ...mail, replyTo: enq.email });
    await db.enquiry.update({ where: { id: enq.id }, data: { emailSentAt: new Date() } });
  } catch (err) {
    console.error("[email] notification failed", err);
  }
}
