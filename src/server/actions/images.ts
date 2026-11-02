"use server";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth/guard";
import { AppError } from "@/lib/errors";
import { getImageStorage } from "@/lib/images/storage";
import { applyImageOrder, currentImageIds } from "@/server/images/order";
import { refreshAdmin, run } from "@/server/action-utils";

async function findImage(imageId: string) {
  const img = await db.carImage.findUnique({ where: { id: imageId } });
  if (!img) throw new AppError("That photo no longer exists.", 404, "NOT_FOUND");
  return img;
}

export async function deleteImageAction(imageId: string) {
  return run(async () => {
    await assertAdmin();
    const img = await findImage(imageId);
    await db.carImage.delete({ where: { id: imageId } });
    await applyImageOrder(img.carId, await currentImageIds(img.carId)); // closes the gap; promotes a new primary if needed
    try { await getImageStorage().remove(img.publicId); } catch (err) { console.error("[image-remove]", err); }
    refreshAdmin();
    return {};
  });
}

export async function makePrimaryImageAction(imageId: string) {
  return run(async () => {
    await assertAdmin();
    const img = await findImage(imageId);
    const ids = await currentImageIds(img.carId);
    await applyImageOrder(img.carId, [imageId, ...ids.filter((i) => i !== imageId)]);
    refreshAdmin();
    return {};
  });
}

export async function moveImageAction(imageId: string, direction: "earlier" | "later") {
  return run(async () => {
    await assertAdmin();
    if (direction !== "earlier" && direction !== "later") throw new AppError("Invalid move.", 400, "VALIDATION");
    const img = await findImage(imageId);
    const ids = await currentImageIds(img.carId);
    const from = ids.indexOf(imageId);
    const to = direction === "earlier" ? from - 1 : from + 1;
    if (to < 0 || to >= ids.length) return {};
    [ids[from], ids[to]] = [ids[to], ids[from]];
    await applyImageOrder(img.carId, ids);
    refreshAdmin();
    return {};
  });
}
