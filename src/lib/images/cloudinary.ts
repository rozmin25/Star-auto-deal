import { createHash } from "node:crypto";
import { AppError } from "@/lib/errors";
import { getEnv } from "@/lib/env";
import type { ImageStorage } from "@/lib/images/storage";

// Cloudinary signature: SHA-1 of the sorted "key=value&..." params (excluding file, api_key,
// resource_type) with the API secret appended. https://cloudinary.com/documentation/authentication_signatures
export function signParams(params: Record<string, string | number>, secret: string) {
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return createHash("sha1").update(toSign + secret).digest("hex");
}

function creds() {
  const e = getEnv();
  return {
    cloud: e.CLOUDINARY_CLOUD_NAME!, key: e.CLOUDINARY_API_KEY!, secret: e.CLOUDINARY_API_SECRET!,
    base: (e.CLOUDINARY_API_BASE_URL ?? "https://api.cloudinary.com").replace(/\/$/, ""),
  };
}

export function cloudinaryStorage(): ImageStorage {
  return {
    name: "cloudinary",

    async upload(image, folder) {
      const c = creds();
      const timestamp = Math.floor(Date.now() / 1000);
      // Server-side uploads only: the API secret never reaches the browser.
      const signed = { folder, timestamp, allowed_formats: "jpg,png,webp" };
      const form = new FormData();
      form.set("file", new Blob([new Uint8Array(image.buffer)], { type: image.contentType }), `upload.${image.ext}`);
      form.set("api_key", c.key);
      for (const [k, v] of Object.entries(signed)) form.set(k, String(v));
      form.set("signature", signParams(signed, c.secret));

      const res = await fetch(`${c.base}/v1_1/${c.cloud}/image/upload`, { method: "POST", body: form });
      const body = (await res.json().catch(() => null)) as { secure_url?: string; public_id?: string; error?: { message?: string } } | null;
      if (!res.ok || !body?.secure_url || !body.public_id) {
        console.error("[cloudinary-upload]", res.status, body?.error?.message); // detail stays in server logs
        throw new AppError("The image could not be uploaded. Please try again.", 502, "UPLOAD_FAILED");
      }
      return { url: body.secure_url, publicId: body.public_id };
    },

    async remove(publicId) {
      const c = creds();
      const signed = { public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };
      const form = new URLSearchParams({ ...Object.fromEntries(Object.entries(signed).map(([k, v]) => [k, String(v)])), api_key: c.key, signature: signParams(signed, c.secret) });
      const res = await fetch(`${c.base}/v1_1/${c.cloud}/image/destroy`, { method: "POST", body: form });
      if (!res.ok) throw new Error(`Cloudinary destroy failed (${res.status})`);
    },
  };
}
