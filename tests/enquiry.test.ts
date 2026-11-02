import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";

process.env.DATABASE_URL = "postgresql://x:y@localhost:5432/z";
process.env.AUTH_SECRET = "test-secret-test-secret-test-secret-123456";

import { enquirySchema, looksLikeSpam } from "@/lib/validation/enquiry";
import { buildEnquiryEmail, esc, oneLine } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/resend";

const base = { type: "ENQUIRY", customerName: "Asha Rao", phone: "+91 98765 43210", email: "", message: "Is it available?", preferredContact: "PHONE", carId: "", bestTime: "" };
const ok = (patch: object = {}) => enquirySchema.safeParse({ ...base, ...patch });

test("enquiry: valid input; blank email/carId become null; email lower-cased", () => {
  const r = ok().data!;
  assert.equal(r.email, null); assert.equal(r.carId, null);
  assert.equal(ok({ email: " Asha@Example.COM " }).data!.email, "asha@example.com");
});
test("enquiry: rejects bad names, phones, emails and messages", () => {
  for (const patch of [{ customerName: "A" }, { customerName: "x".repeat(81) }, { customerName: "Bad\r\nBcc: x@y.z" }, { phone: "abc" }, { phone: "123" },
    { phone: "+1".padEnd(40, "1") }, { phone: "9876<script>" }, { email: "nope" }, { message: "hi" }, { message: "x".repeat(2001) }, { type: "HACK" }, { preferredContact: "PIGEON" }])
    assert.equal(ok(patch).success, false, JSON.stringify(patch));
});
test("enquiry: choosing email contact requires an email address", () => {
  assert.equal(ok({ preferredContact: "EMAIL" }).success, false);
  assert.equal(ok({ preferredContact: "EMAIL", email: "a@b.com" }).success, true);
});
test("enquiry: callback needs no message; contact/enquiry do", () => {
  assert.equal(ok({ type: "CALLBACK", message: "" }).success, true);
  assert.equal(ok({ type: "CONTACT", message: "" }).success, false);
  assert.equal(ok({ type: "CALLBACK", message: "", bestTime: "Evening" }).success, true);
  assert.equal(ok({ type: "CALLBACK", message: "", bestTime: "Midnight" }).success, false);
});
test("enquiry: unknown fields are stripped (no mass assignment)", () => {
  const r = enquirySchema.parse({ ...base, status: "CLOSED", id: "x", emailSentAt: "2020-01-01" }) as Record<string, unknown>;
  for (const k of ["status", "id", "emailSentAt"]) assert.equal(k in r, false);
});
test("spam heuristic: many links flagged, normal messages not", () => {
  assert.equal(looksLikeSpam("Buy now http://a.com http://b.com https://c.com"), true);
  assert.equal(looksLikeSpam("see www.a.com www.b.com www.c.com"), true);
  assert.equal(looksLikeSpam("Is the SUV at https://site.com/cars/x still available?"), false);
});

const data = {
  type: "ENQUIRY" as const, customerName: `<img src=x onerror=alert(1)> "Bob"`, phone: "+91 90000 11111", email: "bob@x.com", preferredContact: "WHATSAPP",
  message: `<script>alert(1)</script>\nSecond line & more`, businessName: "Star Auto Deal", adminUrl: "http://localhost:3000/admin/enquiries",
  car: { title: "2022 Toyota Fortuner", price: "₹35,00,000", url: "http://localhost:3000/cars/2022-toyota-fortuner", stockId: "ST-9" },
};
test("email: contains customer, vehicle (name, price, URL) and message", () => {
  const m = buildEnquiryEmail(data);
  for (const t of ["+91 90000 11111", "bob@x.com", "2022 Toyota Fortuner", "₹35,00,000", "http://localhost:3000/cars/2022-toyota-fortuner", "ST-9", "Second line"]) {
    assert.ok(m.html.includes(esc(t)) || m.html.includes(t), `html missing ${t}`);
    assert.ok(m.text.includes(t), `text missing ${t}`);
  }
});
test("email: HTML from customers is escaped everywhere", () => {
  const m = buildEnquiryEmail(data);
  assert.ok(!m.html.includes("<script>") && !m.html.includes("<img src=x"));
  assert.ok(m.html.includes("&lt;script&gt;alert(1)&lt;/script&gt;") && m.html.includes("&lt;img src=x onerror=alert(1)&gt;"));
});
test("email: subject can never contain line breaks (header injection)", () => {
  const evil = buildEnquiryEmail({ ...data, car: null, customerName: "Eve\r\nBcc: attacker@evil.com\nSubject: hacked" });
  assert.ok(!/[\r\n]/.test(evil.subject), JSON.stringify(evil.subject));
  assert.equal(oneLine("a\r\nb\u2028c"), "a b c");
  assert.ok(oneLine("x".repeat(500)).length <= 120);
});
test("email: no-car (contact form) message has no vehicle section", () => {
  const m = buildEnquiryEmail({ ...data, type: "CONTACT", car: null });
  assert.ok(!m.html.includes("Vehicle") && m.subject.startsWith("New contact form message from"));
});

test("sendEmail posts the right request to the provider and surfaces failures", async () => {
  const seen: { auth?: string; body?: Record<string, unknown>; url?: string }[] = [];
  let fail = false;
  const server = http.createServer(async (req, res) => {
    const chunks: Buffer[] = []; for await (const c of req) chunks.push(c as Buffer);
    seen.push({ auth: req.headers.authorization, url: req.url, body: JSON.parse(Buffer.concat(chunks).toString()) });
    res.statusCode = fail ? 422 : 200; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(fail ? { message: "domain not verified" } : { id: "1" }));
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  Object.assign(process.env, { EMAIL_API_KEY: "re_test_123", EMAIL_FROM: "Star Auto Deal <enquiries@example.com>", EMAIL_API_BASE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}` });
  try {
    await sendEmail({ to: "owner@dealer.com", subject: "S", html: "<p>h</p>", text: "t", replyTo: "cust@x.com" });
    assert.equal(seen[0].url, "/emails"); assert.equal(seen[0].auth, "Bearer re_test_123");
    assert.deepEqual(seen[0].body, { from: "Star Auto Deal <enquiries@example.com>", to: ["owner@dealer.com"], subject: "S", html: "<p>h</p>", text: "t", reply_to: "cust@x.com" });
    fail = true;
    await assert.rejects(sendEmail({ to: "o@d.com", subject: "S", html: "h", text: "t" }), /422/);
    delete process.env.EMAIL_API_KEY;
    await assert.rejects(sendEmail({ to: "o@d.com", subject: "S", html: "h", text: "t" }), /not configured/);
  } finally { server.close(); }
});
