import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { hasControl } from "@/lib/validation/sanitize";
import { PAGE_SIZE } from "@/lib/config";
import type { CarFilters } from "@/lib/car-filters";

const cardSelect = {
  id: true, slug: true, make: true, model: true, variant: true, year: true, price: true, mileage: true,
  fuelType: true, transmission: true, bodyType: true, availability: true, featured: true, isDemo: true,
  images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1, select: { imageUrl: true } },
} satisfies Prisma.CarSelect;

export type CarCardData = Prisma.CarGetPayload<{ select: typeof cardSelect }>;

function buildWhere(f: CarFilters, showSold: boolean): Prisma.CarWhereInput {
  const and: Prisma.CarWhereInput[] = [];
  // The dealership decides (Admin > Homepage settings) whether sold cars stay in the public inventory.
  if (!showSold) and.push({ availability: { not: "SOLD" } });
  else if (f.availability && f.availability !== "ALL") and.push({ availability: f.availability });
  if (f.make) and.push({ make: { equals: f.make, mode: "insensitive" } });
  if (f.model) and.push({ model: { equals: f.model, mode: "insensitive" } });
  if (f.location) and.push({ location: { equals: f.location, mode: "insensitive" } });
  if (f.maxMileage !== undefined) and.push({ mileage: { lte: f.maxMileage } });
  if (f.bodyType) and.push({ bodyType: { equals: f.bodyType, mode: "insensitive" } });
  if (f.fuelType) and.push({ fuelType: { equals: f.fuelType, mode: "insensitive" } });
  if (f.transmission) and.push({ transmission: { equals: f.transmission, mode: "insensitive" } });
  if (f.minPrice !== undefined) and.push({ price: { gte: f.minPrice } });
  if (f.maxPrice !== undefined) and.push({ price: { lte: f.maxPrice } });
  if (f.minYear !== undefined) and.push({ year: { gte: f.minYear } });
  if (f.maxYear !== undefined) and.push({ year: { lte: f.maxYear } });
  if (f.q) {
    // Every word the customer typed must match something about the car, so "honda city" or "diesel suv" work.
    for (const term of f.q.split(/\s+/).filter(Boolean).slice(0, 6)) {
      and.push({ OR: [
        { make: { contains: term, mode: "insensitive" } },
        { model: { contains: term, mode: "insensitive" } },
        { variant: { contains: term, mode: "insensitive" } },
        { bodyType: { contains: term, mode: "insensitive" } },
        { fuelType: { contains: term, mode: "insensitive" } },
        { color: { contains: term, mode: "insensitive" } },
        { location: { contains: term, mode: "insensitive" } },
      ] });
    }
  }
  return { AND: and };
}

// Every ordering ends in a unique tiebreaker so pagination never repeats or skips cars.
const orderings: Record<string, Prisma.CarOrderByWithRelationInput[]> = {
  recent: [{ createdAt: "desc" }, { id: "asc" }],
  "price-asc": [{ price: "asc" }, { id: "asc" }],
  "price-desc": [{ price: "desc" }, { id: "asc" }],
  newest: [{ year: "desc" }, { id: "asc" }],
  oldest: [{ year: "asc" }, { id: "asc" }],
};

export async function listCars(f: CarFilters, showSold: boolean) {
  const where = buildWhere(f, showSold);
  const page = f.page ?? 1;
  const [total, items] = await Promise.all([
    db.car.count({ where }),
    db.car.findMany({
      where, select: cardSelect, orderBy: orderings[f.sort ?? "recent"],
      skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
    }),
  ]);
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export const getFeaturedCars = (take = 6) =>
  db.car.findMany({
    where: { featured: true, availability: { not: "SOLD" } },
    select: cardSelect, orderBy: { createdAt: "desc" }, take,
  });

export const getCarBySlug = cache((slug: string) =>
  hasControl(slug) ? Promise.resolve(null) : db.car.findUnique({
    where: { slug },
    include: { images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] }, features: { orderBy: { feature: "asc" } } },
  }),
);

// Values for the filter dropdowns, read with SQL GROUP BY so PostgreSQL does the work (cost does not grow with stock size).
export async function getFilterOptions(showSold: boolean) {
  const where: Prisma.CarWhereInput = showSold ? {} : { availability: { not: "SOLD" } };
  const clean = (v: (string | null)[]) => v.filter((x): x is string => !!x);
  const [makes, models, bodyTypes, fuelTypes, transmissions, locations] = await Promise.all([
    db.car.groupBy({ by: ["make"], where, orderBy: { make: "asc" } }),
    db.car.groupBy({ by: ["model"], where, orderBy: { model: "asc" } }),
    db.car.groupBy({ by: ["bodyType"], where, orderBy: { bodyType: "asc" } }),
    db.car.groupBy({ by: ["fuelType"], where, orderBy: { fuelType: "asc" } }),
    db.car.groupBy({ by: ["transmission"], where, orderBy: { transmission: "asc" } }),
    db.car.groupBy({ by: ["location"], where: { ...where, location: { not: null } }, orderBy: { location: "asc" } }),
  ]);
  return {
    makes: clean(makes.map((r) => r.make)), models: clean(models.map((r) => r.model)), bodyTypes: clean(bodyTypes.map((r) => r.bodyType)),
    fuelTypes: clean(fuelTypes.map((r) => r.fuelType)), transmissions: clean(transmissions.map((r) => r.transmission)), locations: clean(locations.map((r) => r.location)),
  };
}
