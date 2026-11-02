import { db } from "@/lib/db";

// Invariant: the first image (sortOrder 0) is the primary image. Every change goes through here.
export async function applyImageOrder(carId: string, orderedIds: string[]) {
  await db.$transaction(
    orderedIds.map((id, i) => db.carImage.update({ where: { id }, data: { sortOrder: i, isPrimary: i === 0 } })),
  );
  void carId;
}

export async function currentImageIds(carId: string) {
  const rows = await db.carImage.findMany({ where: { carId }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true } });
  return rows.map((r) => r.id);
}
