import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { assertAdmin, assertSameOrigin } from "@/lib/auth/guard";
import { AppError, toSafeError } from "@/lib/errors";
import { getImageStorage } from "@/lib/images/storage";
import { MAX_IMAGES_PER_CAR, MAX_UPLOAD_BYTES, validateImageFile } from "@/lib/images/validate";

export const runtime = "nodejs";

// POST multipart/form-data { file }: adds one photo to a car (the browser sends photos one at a time).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    await assertAdmin();

    // Reject oversized bodies before reading them.
    const len = Number(req.headers.get("content-length") ?? "0");
    if (len > MAX_UPLOAD_BYTES + 64 * 1024) throw new AppError("That image is too large (maximum 4 MB).", 413, "UPLOAD_TOO_LARGE");

    const { id } = await params;
    const car = await db.car.findUnique({ where: { id }, select: { id: true, _count: { select: { images: true } } } });
    if (!car) throw new AppError("That car no longer exists.", 404, "NOT_FOUND");
    if (car._count.images >= MAX_IMAGES_PER_CAR) throw new AppError(`A car can have at most ${MAX_IMAGES_PER_CAR} photos.`, 400, "UPLOAD_LIMIT");

    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw new AppError("No image was received.", 400, "UPLOAD_MISSING");

    const image = await validateImageFile(file);
    const stored = await getImageStorage().upload(image, "star-auto-deal/cars");

    try {
      const last = await db.carImage.aggregate({ where: { carId: id }, _max: { sortOrder: true }, _count: true });
      const row = await db.carImage.create({
        data: { carId: id, imageUrl: stored.url, publicId: stored.publicId, sortOrder: (last._max.sortOrder ?? -1) + 1, isPrimary: last._count === 0 },
        select: { id: true, imageUrl: true },
      });
      return NextResponse.json({ ok: true, id: row.id, url: row.imageUrl });
    } catch (err) {
      await getImageStorage().remove(stored.publicId).catch(() => undefined); // don't leave an orphan if the DB write failed
      throw err;
    }
  } catch (err) {
    const { message, status } = toSafeError(err);
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
