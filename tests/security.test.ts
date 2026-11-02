import test from "node:test";
import assert from "node:assert/strict";

process.env.DATABASE_URL = "postgresql://x:y@localhost:5432/z";
process.env.AUTH_SECRET = "test-secret-test-secret-test-secret-123456";

import { buildCsp, STATIC_SECURITY_HEADERS } from "@/lib/security/csp";
import { passwordProblem } from "@/lib/auth/password-policy";

test("CSP: production policy is strict", () => {
  const csp = buildCsp("NONCE123", { dev: false });
  assert.match(csp, /script-src 'self' 'nonce-NONCE123' 'strict-dynamic'/);
  assert.ok(!/script-src[^;]*unsafe-(inline|eval)/.test(csp), "no unsafe script sources in production");
  for (const d of ["object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", "default-src 'self'", "upgrade-insecure-requests"])
    assert.ok(csp.includes(d), `missing ${d}`);
  assert.ok(csp.includes("img-src 'self' data: blob: https://res.cloudinary.com"));
  assert.ok(!csp.includes("ws:"), "no websocket allowance in production");
});
test("CSP: dev adds only what the dev server needs; nonce differs per request", () => {
  const dev = buildCsp("A", { dev: true });
  assert.ok(dev.includes("'unsafe-eval'") && dev.includes("ws:") && !dev.includes("upgrade-insecure-requests"));
  assert.notEqual(buildCsp("A", { dev: false }), buildCsp("B", { dev: false }));
});
test("static security headers include clickjacking, sniffing, referrer and permissions policies", () => {
  const h = Object.fromEntries(STATIC_SECURITY_HEADERS.map((x) => [x.key, x.value]));
  assert.equal(h["X-Frame-Options"], "DENY"); assert.equal(h["X-Content-Type-Options"], "nosniff");
  assert.ok(h["Referrer-Policy"] && h["Permissions-Policy"].includes("camera=()") && h["Cross-Origin-Opener-Policy"] === "same-origin");
});

const ctx = { email: "owner.sharma@gmail.com", name: "Ramesh Kumar" };
test("password policy: accepts long, unique passphrases", () => {
  for (const pw of ["correct horse battery staple", "Tr0ub4dor&3-purple-lantern", "my-showroom-opens-at-ten-am", "a-brand-new-password-9", "my-showroom-password-2026-long"]) assert.equal(passwordProblem(pw, ctx), null, pw);
});
test("password policy: rejects short, common, repetitive, sequential and personal passwords", () => {
  const bad: [string, RegExp][] = [
    ["short1!", /at least 12/], ["Password12345!", /common/], ["password12345678", /common/], ["aaaaaaaaaaaaaa", /repetitive/], ["1234567890ab", /common|sequence/],
    ["StarAutoDeal2026!", /business name/], ["ownersharma-2026-xyz", /email/], ["rameshkumar-secret-1", /name/], ["x".repeat(129), /too long/],
    ["qwertyuiopasdf", /common|sequence/], ["abcdabcdabcdabcd", /repetitive|sequence/],
  ];
  for (const [pw, re] of bad) { const p = passwordProblem(pw, ctx); assert.ok(p && re.test(p), `${pw} -> ${p}`); }
});

import { hasControl, stripControl } from "@/lib/validation/sanitize";
import { parseFilters } from "@/lib/car-filters";
import { carInputFromFormData } from "@/lib/validation/car";

test("control characters: NUL and escapes are stripped; newlines/tabs kept", () => {
  assert.equal(stripControl("a\u0000b\u001bc\u007fd"), "abcd");
  assert.equal(stripControl("line1\nline2\r\n\tx"), "line1\nline2\r\n\tx");
  assert.equal(hasControl("ok"), false); assert.equal(hasControl("a\u0000"), true); assert.equal(hasControl("a\nb"), false);
});
test("control characters never survive filter parsing or the car form reader", () => {
  assert.equal(parseFilters({ q: "sw\u0000ift", make: "\u0000" }).q, "swift");
  assert.equal(parseFilters({ make: "\u0000" }).make, undefined);
  const fd = new FormData(); fd.set("make", "Ki\u0000a"); fd.set("description", "x\u0000y");
  const r = carInputFromFormData(fd) as Record<string, unknown>;
  assert.equal(r.make, "Kia"); assert.equal(r.description, "xy");
});

import { startupWarnings } from "@/lib/startup-checks";
test("startup checks: silent in development, thorough in production", () => {
  assert.deepEqual(startupWarnings({}, "development"), []);
  const good = { NEXT_PUBLIC_SITE_URL: "https://www.stardeal.in", AUTH_SECRET: "k3j2h4g5f6d7s8a9p0o1i2u3y4t5r6e7w8q9z", CLOUDINARY_CLOUD_NAME: "c", CLOUDINARY_API_KEY: "k", CLOUDINARY_API_SECRET: "s",
    EMAIL_API_KEY: "re_x", EMAIL_FROM: "A <a@b.com>", ADMIN_EMAIL: "a@b.com", DATABASE_URL: "postgresql://u:p@ep.neon.tech/db?sslmode=require" };
  assert.deepEqual(startupWarnings(good, "production"), []);
  const has = (env: Record<string, string | undefined>, re: RegExp) => startupWarnings(env, "production").some((m) => re.test(m));
  assert.ok(has({ ...good, NEXT_PUBLIC_SITE_URL: undefined }, /SITE_URL/)); assert.ok(has({ ...good, NEXT_PUBLIC_SITE_URL: "http://localhost:3000" }, /SITE_URL/)); assert.ok(has({ ...good, NEXT_PUBLIC_SITE_URL: "http://www.stardeal.in" }, /SITE_URL/));
  assert.ok(has({ ...good, AUTH_SECRET: "changeme-changeme-changeme-changeme" }, /AUTH_SECRET/)); assert.ok(has({ ...good, AUTH_SECRET: "short" }, /AUTH_SECRET/));
  assert.ok(has({ ...good, CLOUDINARY_API_SECRET: undefined }, /Cloudinary/)); assert.ok(has({ ...good, EMAIL_API_KEY: undefined }, /Email is not configured/));
  assert.ok(has({ ...good, EMAIL_API_BASE_URL: "http://x" }, /test-only/)); assert.ok(has({ ...good, DATABASE_URL: "postgresql://u:p@ep.neon.tech/db" }, /sslmode/));
  assert.ok(!has({ ...good, DATABASE_URL: "postgresql://u:p@localhost:5432/db" }, /sslmode/));
});
