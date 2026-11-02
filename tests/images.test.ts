import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createHash } from "node:crypto";
import type { AddressInfo } from "node:net";

process.env.DATABASE_URL = "postgresql://x:y@localhost:5432/z";
process.env.AUTH_SECRET = "test-secret-test-secret-test-secret-123456";

import { sniffImageKind, validateImageFile, MAX_UPLOAD_BYTES } from "@/lib/images/validate";
import { signParams, cloudinaryStorage } from "@/lib/images/cloudinary";

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(100)]);
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP"), Buffer.alloc(50)]);
const file = (buf: Buffer, name: string, type: string) => new File([new Uint8Array(buf)], name, { type });

test("sniffImageKind identifies real formats by content", () => {
  assert.equal(sniffImageKind(JPEG), "jpeg"); assert.equal(sniffImageKind(PNG), "png"); assert.equal(sniffImageKind(WEBP), "webp");
  assert.equal(sniffImageKind(Buffer.from("<?php echo 1; ?>")), null);
  assert.equal(sniffImageKind(Buffer.from("<svg onload=alert(1)></svg>")), null);
  assert.equal(sniffImageKind(Buffer.from("GIF89a....")), null);
  assert.equal(sniffImageKind(Buffer.alloc(0)), null);
});

test("validateImageFile accepts genuine jpg/png/webp", async () => {
  assert.equal((await validateImageFile(file(JPEG, "a.jpg", "image/jpeg"))).kind, "jpeg");
  assert.equal((await validateImageFile(file(JPEG, "A.JPEG", "image/jpeg"))).kind, "jpeg");
  assert.equal((await validateImageFile(file(PNG, "a.png", "image/png"))).kind, "png");
  assert.equal((await validateImageFile(file(WEBP, "a.webp", "image/webp"))).kind, "webp");
});

test("validateImageFile rejects spoofed, oversized, empty and disallowed files", async () => {
  const rejects = async (f: File, code: RegExp) => assert.rejects(validateImageFile(f), (e: Error) => code.test(e.message));
  await rejects(file(Buffer.from("<?php system($_GET[1]); ?>"), "shell.jpg", "image/jpeg"), /Only JPG, PNG and WebP/); // script renamed to .jpg
  await rejects(file(Buffer.from("<svg></svg>"), "x.svg", "image/svg+xml"), /Only JPG/);
  await rejects(file(JPEG, "a.png", "image/jpeg"), /does not match/);   // extension lies
  await rejects(file(JPEG, "a.jpg", "image/png"), /does not match/);    // MIME lies
  await rejects(file(JPEG, "a.exe", "image/jpeg"), /does not match/);
  await rejects(file(JPEG, "noext", "image/jpeg"), /does not match/);
  await rejects(file(Buffer.alloc(0), "a.jpg", "image/jpeg"), /empty/);
  await rejects(file(Buffer.concat([JPEG, Buffer.alloc(MAX_UPLOAD_BYTES)]), "big.jpg", "image/jpeg"), /too large/);
});

test("validateImageFile never uses the original filename (path traversal is irrelevant)", async () => {
  const v = await validateImageFile(file(JPEG, "../../../etc/passwd.jpg", "image/jpeg"));
  assert.equal(v.ext, "jpg"); assert.ok(!("name" in v));
});

test("Cloudinary signature matches the documented algorithm", () => {
  // SHA-1 of sorted params + secret. Worked example from Cloudinary's signature docs.
  const secret = "abcd";
  const sig = signParams({ public_id: "sample_image", timestamp: 1315060510, eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" }, secret);
  const manual = createHash("sha1").update("eager=w_400,h_300,c_pad|w_260,h_200,c_crop&public_id=sample_image&timestamp=1315060510abcd").digest("hex");
  assert.equal(sig, manual);
  assert.equal(sig, "bfd09f95f331f558cbd1320e67aa8d488770583e");
});

test("Cloudinary upload + delete send correctly signed requests (mock server)", async () => {
  const seen: { path: string; fields: Record<string, string>; fileType?: string; fileSize?: number }[] = [];
  const secret = "mock-secret";
  const server = http.createServer(async (req, res) => {
    const chunks: Buffer[] = []; for await (const c of req) chunks.push(c as Buffer);
    const form = await new Response(Buffer.concat(chunks), { headers: { "content-type": req.headers["content-type"] ?? "" } }).formData();
    const fields: Record<string, string> = {}; let fileType: string | undefined, fileSize: number | undefined;
    for (const [k, v] of form.entries()) { if (typeof v === "string") fields[k] = v; else { fileType = v.type; fileSize = v.size; } }
    seen.push({ path: req.url!, fields, fileType, fileSize });
    const { signature, api_key, ...signed } = fields;
    const expected = signParams(signed, secret);
    res.setHeader("content-type", "application/json");
    if (api_key !== "mock-key" || signature !== expected) { res.statusCode = 401; return res.end(JSON.stringify({ error: { message: "Invalid Signature" } })); }
    res.end(JSON.stringify(req.url!.endsWith("/upload") ? { secure_url: "https://res.cloudinary.com/demo/image/upload/v1/star-auto-deal/cars/abc.jpg", public_id: "star-auto-deal/cars/abc" } : { result: "ok" }));
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as AddressInfo).port;
  Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: "demo", CLOUDINARY_API_KEY: "mock-key", CLOUDINARY_API_SECRET: secret, CLOUDINARY_API_BASE_URL: `http://127.0.0.1:${port}` });
  try {
    const storage = cloudinaryStorage();
    const stored = await storage.upload({ buffer: JPEG, kind: "jpeg", contentType: "image/jpeg", ext: "jpg" }, "star-auto-deal/cars");
    assert.equal(stored.publicId, "star-auto-deal/cars/abc");
    assert.match(stored.url, /^https:\/\/res\.cloudinary\.com\//);
    assert.equal(seen[0].path, "/v1_1/demo/image/upload");
    assert.equal(seen[0].fields.folder, "star-auto-deal/cars");
    assert.equal(seen[0].fields.allowed_formats, "jpg,png,webp");
    assert.equal(seen[0].fileType, "image/jpeg"); assert.equal(seen[0].fileSize, JPEG.length);
    assert.ok(!JSON.stringify(seen[0].fields).includes(secret), "API secret must never be sent");

    await storage.remove("star-auto-deal/cars/abc");
    assert.equal(seen[1].path, "/v1_1/demo/image/destroy");
    assert.equal(seen[1].fields.public_id, "star-auto-deal/cars/abc");

    process.env.CLOUDINARY_API_SECRET = "wrong-secret"; // server rejects -> safe error, no secret/detail leaked
    await assert.rejects(cloudinaryStorage().upload({ buffer: JPEG, kind: "jpeg", contentType: "image/jpeg", ext: "jpg" }, "f"), (e: Error) => e.message === "The image could not be uploaded. Please try again.");
  } finally { server.close(); }
});
