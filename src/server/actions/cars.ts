"use server";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth/guard";
import { AppError, ValidationError } from "@/lib/errors";
import { AVAILABILITIES, carInputFromFormData, carSchema, fieldErrors } from "@/lib/validation/car";
import { getImageStorage } from "@/lib/images/storage";
import { generateUniqueSlug } from "@/server/cars/slug";
import { isUniqueViolation, refreshAdmin, run } from "@/server/action-utils";

async function removeFromStorage(publicIds: string[]) {
  if (publicIds.length === 0) return;
  try {
    const storage = getImageStorage();
    const results = await Promise.allSettled(publicIds.map((id) => storage.remove(id)));
    results.forEach((r) => r.status === "rejected" && console.error("[image-remove]", r.reason));
  } catch (err) {
    console.error("[image-remove]", err); // the car is already gone; orphaned files are only a storage-cleanup issue
  }
}

function parseCar(formData: FormData) {
  const parsed = carSchema.safeParse(carInputFromFormData(formData));
  if (!parsed.success) throw new ValidationError(fieldErrors(parsed.error));
  return parsed.data;
}

const stockIdTaken = () => new ValidationError({ stockId: "That Stock ID is already used by another car" });

export async function createCarAction(formData: FormData) {
  return run(async () => {
    await assertAdmin();
    const c = parseCar(formData);
    try {
      const { features, ...data } = c;
      const car = await db.car.create({
        data: { ...data, slug: await generateUniqueSlug(c), features: { create: features.map((feature) => ({ feature })) } },
        select: { id: true, slug: true },
      });
      refreshAdmin();
      return { id: car.id, slug: car.slug };
    } catch (err) {
      if (isUniqueViolation(err)) throw stockIdTaken();
      throw err;
    }
  });
}

export async function updateCarAction(id: string, formData: FormData) {
  return run(async () => {
    await assertAdmin();
    const c = parseCar(formData);
    const existing = await db.car.findUnique({ where: { id }, select: { id: true } });
    if (!existing) throw new AppError("That car no longer exists.", 404, "NOT_FOUND");
    try {
      const { features, ...data } = c;
      await db.$transaction([
        db.carFeature.deleteMany({ where: { carId: id } }),
        db.car.update({ where: { id }, data: { ...data, features: { create: features.map((feature) => ({ feature })) } } }),
      ]);
      refreshAdmin();
      return {};
    } catch (err) {
      if (isUniqueViolation(err)) throw stockIdTaken();
      throw err;
    }
  });
}

export async function setAvailabilityAction(id: string, availability: string) {
  return run(async () => {
    await assertAdmin();
    if (!(AVAILABILITIES as readonly string[]).includes(availability)) throw new AppError("Invalid status.", 400, "VALIDATION");
    await db.car.update({ where: { id }, data: { availability: availability as (typeof AVAILABILITIES)[number] } });
    refreshAdmin();
    return {};
  });
}

export async function toggleFeaturedAction(id: string) {
  return run(async () => {
    await assertAdmin();
    const car = await db.car.findUnique({ where: { id }, select: { featured: true } });
    if (!car) throw new AppError("That car no longer exists.", 404, "NOT_FOUND");
    await db.car.update({ where: { id }, data: { featured: !car.featured } });
    refreshAdmin();
    return {};
  });
}

export async function deleteCarAction(id: string) {
  return run(async () => {
    await assertAdmin();
    const car = await db.car.findUnique({ where: { id }, select: { images: { select: { publicId: true } } } });
    if (!car) throw new AppError("That car no longer exists.", 404, "NOT_FOUND");
    await db.car.delete({ where: { id } }); // images/features cascade; enquiries keep their record (carId set null)
    await removeFromStorage(car.images.map((i) => i.publicId));
    refreshAdmin();
    return {};
  });
}

export async function deleteDemoCarsAction() {
  return run(async () => {
    await assertAdmin();
    const demo = await db.car.findMany({ where: { isDemo: true }, select: { id: true, images: { select: { publicId: true } } } });
    await db.car.deleteMany({ where: { isDemo: true } });
    await removeFromStorage(demo.flatMap((c) => c.images.map((i) => i.publicId)));
    refreshAdmin();
    return { deleted: demo.length };
  });
}
