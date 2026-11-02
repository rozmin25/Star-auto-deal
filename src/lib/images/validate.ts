import { AppError } from "@/lib/errors";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB per image (browser resizes larger photos first)
export const MAX_IMAGES_PER_CAR = 20;
const ALLOWED = {
  jpeg: { mimes: ["image/jpeg"], exts: ["jpg", "jpeg"] },
  png: { mimes: ["image/png"], exts: ["png"] },
  webp: { mimes: ["image/webp"], exts: ["webp"] },
} as const;
export type ImageKind = keyof typeof ALLOWED;

// Identify the real format from the file's first bytes; the browser-supplied type and filename are not trusted.
export function sniffImageKind(b: Uint8Array): ImageKind | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return "png";
  if (b.length >= 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

export type ValidatedImage = { buffer: Buffer; kind: ImageKind; contentType: string; ext: string };

// Checks size, extension, declared MIME type and actual content. The original filename is only
// inspected for its extension and is never stored or used in any path.
export async function validateImageFile(file: File): Promise<ValidatedImage> {
  if (file.size === 0) throw new AppError("That file is empty.", 400, "UPLOAD_EMPTY");
  if (file.size > MAX_UPLOAD_BYTES) throw new AppError("That image is too large (maximum 4 MB).", 413, "UPLOAD_TOO_LARGE");

  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());
  const kind = sniffImageKind(buffer);
  if (!kind) throw new AppError("Only JPG, PNG and WebP images are allowed.", 415, "UPLOAD_TYPE");

  const rule = ALLOWED[kind];
  const extOk = (rule.exts as readonly string[]).includes(ext);
  const mimeOk = (rule.mimes as readonly string[]).includes(file.type);
  if (!extOk || !mimeOk) throw new AppError("The file type does not match its contents.", 415, "UPLOAD_MISMATCH");

  return { buffer, kind, contentType: rule.mimes[0], ext: rule.exts[0] };
}
