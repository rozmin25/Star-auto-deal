"use server";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth/guard";
import { ValidationError } from "@/lib/errors";
import { stripControl } from "@/lib/validation/sanitize";
import { fieldErrors } from "@/lib/validation/car";
import { businessInfoSchema, contactInfoSchema, homepageSchema, hoursSchema, socialLinksSchema } from "@/lib/validation/settings";
import { refreshAdmin, run } from "@/server/action-utils";
import type { FormState } from "@/server/actions/auth";
import type { z } from "zod";

// Settings is a single row (id = 1). Each form updates only its own fields.
async function save<S extends z.ZodTypeAny>(schema: S, raw: unknown, toData: (v: z.infer<S>) => Record<string, unknown>): Promise<FormState> {
  const res = await run(async () => {
    await assertAdmin({ adminOnly: true });
    const parsed = schema.safeParse(raw);
    if (!parsed.success) throw new ValidationError(fieldErrors(parsed.error));
    const data = toData(parsed.data);
    const defaults = { businessName: "Star Auto Deal", phone: "", whatsapp: "", email: "", address: "", instagramUrl: "https://www.instagram.com/star.autodeal/", openingHours: [] };
    await db.businessSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...defaults, ...data } });
    refreshAdmin();
    return {};
  });
  return res.ok ? { success: "Saved. The website now shows your changes." } : { error: res.error, fieldErrors: res.fieldErrors };
}

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? stripControl(fd.get(k) as string) : "");

export async function saveBusinessInfoAction(_p: FormState, fd: FormData) {
  return save(businessInfoSchema, { businessName: str(fd, "businessName"), address: str(fd, "address"), mapsUrl: str(fd, "mapsUrl") }, (v) => v);
}
export async function saveContactInfoAction(_p: FormState, fd: FormData) {
  return save(contactInfoSchema, { phone: str(fd, "phone"), whatsapp: str(fd, "whatsapp"), email: str(fd, "email") }, (v) => v);
}
export async function saveSocialLinksAction(_p: FormState, fd: FormData) {
  const labels = fd.getAll("extraLabel").map((v) => stripControl(String(v))), urls = fd.getAll("extraUrl").map((v) => stripControl(String(v)));
  const socialLinks = labels.map((label, i) => ({ label, url: urls[i] ?? "" })).filter((r) => r.label.trim() || r.url.trim());
  return save(socialLinksSchema, { instagramUrl: str(fd, "instagramUrl"), socialLinks }, (v) => v);
}
export async function saveHoursAction(_p: FormState, fd: FormData) {
  const labels = fd.getAll("hoursLabel").map((v) => stripControl(String(v))), values = fd.getAll("hoursValue").map((v) => stripControl(String(v)));
  const hours = labels.map((label, i) => ({ label, value: values[i] ?? "" })).filter((r) => r.value.trim());
  return save(hoursSchema, { hours }, (v) => ({ openingHours: v.hours }));
}
export async function saveHomepageAction(_p: FormState, fd: FormData) {
  return save(homepageSchema, {
    homepageHeadline: str(fd, "homepageHeadline"), homepageSubheadline: str(fd, "homepageSubheadline"), showSoldCars: fd.get("showSoldCars") === "on",
  }, (v) => v);
}
