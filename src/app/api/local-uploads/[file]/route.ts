import { readFile } from "node:fs/promises";
import path from "node:path";
import { LOCAL_DIR, LOCAL_FILE_RE } from "@/lib/images/local";

// Development-only file server for the local image provider. 404s in production.
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (process.env.NODE_ENV === "production" || !LOCAL_FILE_RE.test(file)) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(path.join(LOCAL_DIR, file));
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": TYPES[file.split(".")[1]], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
