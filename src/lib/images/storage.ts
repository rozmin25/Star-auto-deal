import { AppError } from "@/lib/errors";
import { getEnv } from "@/lib/env";
import { cloudinaryStorage } from "@/lib/images/cloudinary";
import { localStorage } from "@/lib/images/local";
import type { ValidatedImage } from "@/lib/images/validate";

export type StoredImage = { url: string; publicId: string };

// Provider interface: the rest of the app only talks to this, so another host can be swapped in.
export interface ImageStorage {
  name: "cloudinary" | "local";
  upload(image: ValidatedImage, folder: string): Promise<StoredImage>;
  remove(publicId: string): Promise<void>;
}

export function cloudinaryConfigured() {
  const e = getEnv();
  return Boolean(e.CLOUDINARY_CLOUD_NAME && e.CLOUDINARY_API_KEY && e.CLOUDINARY_API_SECRET);
}

// Cloudinary when configured. The local-disk fallback exists for development only and refuses to
// run in production (serverless hosts have no persistent disk).
export function getImageStorage(): ImageStorage {
  if (cloudinaryConfigured()) return cloudinaryStorage();
  if (process.env.NODE_ENV !== "production") return localStorage();
  throw new AppError("Image storage is not configured. Add the Cloudinary settings.", 503, "STORAGE_NOT_CONFIGURED");
}

export const imageStorageStatus = (): "cloudinary" | "local-dev" | "missing" =>
  cloudinaryConfigured() ? "cloudinary" : process.env.NODE_ENV !== "production" ? "local-dev" : "missing";
