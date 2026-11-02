// Browser-side helpers for photo upload (client components only).
const MAX_EDGE = 2000;
const MAX_INPUT_BYTES = 30 * 1024 * 1024;
const TARGET_BYTES = 3.5 * 1024 * 1024; // server limit is 4 MB

// Downscales and re-encodes as JPEG. This keeps uploads small enough for hosting request limits
// and drops embedded metadata such as GPS location from phone photos.
export async function prepareImage(file: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error(`"${file.name}" is not a JPG, PNG or WebP image.`);
  }
  if (file.size > MAX_INPUT_BYTES) throw new Error(`"${file.name}" is too large (maximum 30 MB).`);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`"${file.name}" could not be read as an image.`);
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser cannot process images.");
  ctx.fillStyle = "#ffffff"; // transparent PNGs become white instead of black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (blob && blob.size <= TARGET_BYTES) return new File([blob], "photo.jpg", { type: "image/jpeg" });
  }
  throw new Error(`"${file.name}" is too large even after resizing.`);
}

export async function uploadCarImage(carId: string, file: File): Promise<{ id: string; url: string }> {
  const body = new FormData();
  body.set("file", file);
  const res = await fetch(`/api/admin/cars/${carId}/images`, { method: "POST", body });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; id?: string; url?: string; error?: string } | null;
  if (!res.ok || !json?.ok || !json.id || !json.url) throw new Error(json?.error ?? "Upload failed. Please try again.");
  return { id: json.id, url: json.url };
}
