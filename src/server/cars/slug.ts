import { db } from "@/lib/db";
import { slugify } from "@/lib/utils";

// e.g. 2022-toyota-fortuner-2-8-4x4; adds -2, -3 ... when taken. Slugs stay stable after creation so shared links keep working.
export async function generateUniqueSlug(c: { year: number; make: string; model: string; variant: string | null }) {
  const base = slugify([c.year, c.make, c.model, c.variant].filter(Boolean).join(" ")).slice(0, 80) || `car-${c.year}`;
  for (let n = 1; n < 200; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!(await db.car.findUnique({ where: { slug }, select: { id: true } }))) return slug;
  }
  return `${base}-${Date.now()}`;
}
