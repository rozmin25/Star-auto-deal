import type { EnquiryStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { hasControl } from "@/lib/validation/sanitize";
import { imageStorageStatus } from "@/lib/images/storage";
import { emailConfigured } from "@/lib/email/resend";
import { clean, realNumber } from "@/lib/site-parse";

export const ADMIN_PAGE_SIZE = 15;

export async function getDashboard() {
  const [total, available, sold, featured, newEnquiries, followUps, demo, recent, settings] = await Promise.all([
    db.car.count(),
    db.car.count({ where: { availability: "AVAILABLE" } }),
    db.car.count({ where: { availability: "SOLD" } }),
    db.car.count({ where: { featured: true } }),
    db.enquiry.count({ where: { status: "NEW" } }),
    db.enquiry.count({ where: { status: "FOLLOW_UP" } }),
    db.car.count({ where: { isDemo: true } }),
    db.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { car: { select: { make: true, model: true, year: true } } } }),
    db.businessSettings.findUnique({ where: { id: 1 } }),
  ]);
  // Things the owner still needs to do before the site is really "theirs".
  const todo: { text: string; href: string }[] = [];
  if (!realNumber(settings?.phone)) todo.push({ text: "Add your real phone number", href: "/admin/settings/contact" });
  if (!realNumber(settings?.whatsapp)) todo.push({ text: "Add your WhatsApp number", href: "/admin/settings/contact" });
  if (!clean(settings?.email) || /example\.com$/i.test(settings?.email ?? "")) todo.push({ text: "Add your email address", href: "/admin/settings/contact" });
  if (!clean(settings?.address)) todo.push({ text: "Add your showroom address", href: "/admin/settings/business" });
  if (!settings || !Array.isArray(settings.openingHours) || settings.openingHours.length === 0) todo.push({ text: "Set your business hours", href: "/admin/settings/hours" });
  if (demo > 0) todo.push({ text: `Remove the ${demo} demo car${demo === 1 ? "" : "s"} once real cars are added`, href: "/admin/cars" });
  if (!emailConfigured()) todo.push({ text: "Email notifications are not set up yet (enquiries are still saved here)", href: "/admin" });
  if (imageStorageStatus() === "missing") todo.push({ text: "Photo storage is not configured (Cloudinary settings missing)", href: "/admin" });
  return { total, available, sold, featured, newEnquiries, followUps, recent, todo, storage: imageStorageStatus() };
}

export async function listAdminCars(opts: { q?: string; status?: string; page: number }) {
  const where: Prisma.CarWhereInput = {
    ...(opts.status && ["AVAILABLE", "RESERVED", "SOLD"].includes(opts.status) ? { availability: opts.status as "AVAILABLE" } : {}),
    ...(opts.q ? { OR: [
      { make: { contains: opts.q, mode: "insensitive" } }, { model: { contains: opts.q, mode: "insensitive" } },
      { variant: { contains: opts.q, mode: "insensitive" } }, { stockId: { contains: opts.q, mode: "insensitive" } },
    ] } : {}),
  };
  const [total, items, demo] = await Promise.all([
    db.car.count({ where }),
    db.car.findMany({
      where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (opts.page - 1) * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE,
      select: { id: true, slug: true, make: true, model: true, variant: true, year: true, price: true, availability: true, featured: true, isDemo: true, stockId: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } } },
    }),
    db.car.count({ where: { isDemo: true } }),
  ]);
  return { total, items, demo, pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) };
}

export const getAdminCar = (id: string) =>
  hasControl(id) ? Promise.resolve(null) : db.car.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } }, features: { orderBy: { feature: "asc" } } } });

export async function listEnquiries(opts: { status?: string; page: number }) {
  const valid = ["NEW", "CONTACTED", "FOLLOW_UP", "CLOSED"];
  const where: Prisma.EnquiryWhereInput = opts.status && valid.includes(opts.status) ? { status: opts.status as EnquiryStatus } : {};
  const [total, items] = await Promise.all([
    db.enquiry.count({ where }),
    db.enquiry.findMany({
      where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (opts.page - 1) * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE,
      include: { car: { select: { slug: true, make: true, model: true, year: true } } },
    }),
  ]);
  return { total, items, pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) };
}

export const getSettingsRow = () => db.businessSettings.findUnique({ where: { id: 1 } });
