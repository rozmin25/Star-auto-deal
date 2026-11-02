import { randomBytes } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ImageStorage } from "@/lib/images/storage";

// DEVELOPMENT ONLY. Files go to ./.local-uploads (git-ignored) and are served by /api/local-uploads/[file].
export const LOCAL_DIR = path.join(process.cwd(), ".local-uploads");
export const LOCAL_FILE_RE = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

export function localStorage(): ImageStorage {
  return {
    name: "local",
    async upload(image) {
      await mkdir(LOCAL_DIR, { recursive: true });
      const file = `${randomBytes(16).toString("hex")}.${image.ext === "jpeg" ? "jpg" : image.ext}`; // server-generated name
      await writeFile(path.join(LOCAL_DIR, file), image.buffer);
      return { url: `/api/local-uploads/${file}`, publicId: file };
    },
    async remove(publicId) {
      if (!LOCAL_FILE_RE.test(publicId)) return; // never build a path from an unvalidated value
      await rm(path.join(LOCAL_DIR, publicId), { force: true });
    },
  };
}
