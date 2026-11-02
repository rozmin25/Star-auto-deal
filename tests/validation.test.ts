import test from "node:test";
import assert from "node:assert/strict";
import { carSchema, carInputFromFormData, splitFeatures } from "@/lib/validation/car";
import { businessInfoSchema, changePasswordSchema, contactInfoSchema, socialLinksSchema, hoursSchema } from "@/lib/validation/settings";
import { clean, parseHours, parseSocialLinks, realNumber } from "@/lib/site-parse";

const valid = {
  make: "Toyota", model: "Fortuner", variant: "", year: "2022", price: "3500000", mileage: "21000", fuelType: "Diesel", transmission: "Automatic",
  bodyType: "SUV", engine: "", color: "White", registrationYear: "2022", owners: "1", insurance: "", description: "", location: "", availability: "AVAILABLE",
  featured: false, stockId: "", features: ["Sunroof"],
};

test("car: valid input parses; empty optional fields become null", () => {
  const r = carSchema.parse(valid);
  assert.equal(r.year, 2022); assert.equal(r.price, 3500000); assert.equal(r.variant, null); assert.equal(r.stockId, null);
});
test("car: rejects bad values with field-specific errors", () => {
  const bad = (patch: object) => carSchema.safeParse({ ...valid, ...patch });
  assert.equal(bad({ price: "0" }).success, false);
  assert.equal(bad({ price: "-5" }).success, false);
  assert.equal(bad({ price: "abc" }).success, false);
  assert.equal(bad({ year: "1850" }).success, false);
  assert.equal(bad({ year: "2999" }).success, false);
  assert.equal(bad({ mileage: "-1" }).success, false);
  assert.equal(bad({ fuelType: "Steam" }).success, false);
  assert.equal(bad({ availability: "HACKED" }).success, false);
  assert.equal(bad({ make: "   " }).success, false);
  assert.equal(bad({ make: "x".repeat(61) }).success, false);
  assert.equal(bad({ registrationYear: "2019" }).success, false); // before manufacture year
  assert.equal(bad({ owners: "0" }).success, false);
  assert.equal(bad({ price: "12.5" }).success, false);
});
test("car: unknown/mass-assignment fields are stripped", () => {
  const r = carSchema.parse({ ...valid, id: "evil", slug: "evil", isDemo: true, createdAt: "x" }) as Record<string, unknown>;
  for (const k of ["id", "slug", "isDemo", "createdAt"]) assert.equal(k in r, false);
});
test("car: FormData reader only reads whitelisted keys", () => {
  const fd = new FormData(); fd.set("make", "Kia"); fd.set("isDemo", "true"); fd.set("slug", "evil"); fd.set("featured", "on"); fd.set("features", "A\nb\n a ,C");
  const r = carInputFromFormData(fd) as Record<string, unknown>;
  assert.equal(r.make, "Kia"); assert.equal(r.featured, true); assert.equal("isDemo" in r, false); assert.equal("slug" in r, false);
  assert.deepEqual(r.features, ["A", "b", "C"]); // case-insensitive de-dup
});
test("features splitting", () => assert.deepEqual(splitFeatures(" a,\n\n b ,A"), ["a", "b"]));

test("settings: contact validation", () => {
  assert.equal(contactInfoSchema.safeParse({ phone: "+91 98765 43210", whatsapp: "+91 98765-43210", email: "A@B.com" }).success, true);
  assert.equal(contactInfoSchema.parse({ phone: "+91 98765 43210", whatsapp: "+91 98765-43210", email: "A@B.com" }).whatsapp, "919876543210");
  assert.equal(contactInfoSchema.parse({ phone: "+91 98765 43210", whatsapp: "9198765 43210", email: "A@B.com" }).email, "a@b.com");
  for (const phone of ["abc", "123", "<script>", "+1".padEnd(30, "1")]) assert.equal(contactInfoSchema.safeParse({ phone, whatsapp: "919876543210", email: "a@b.com" }).success, false, phone);
  assert.equal(contactInfoSchema.safeParse({ phone: "9876543210", whatsapp: "919876543210", email: "not-an-email" }).success, false);
});
test("settings: only https links allowed (blocks javascript: and http:)", () => {
  assert.equal(businessInfoSchema.safeParse({ businessName: "S", address: "A", mapsUrl: "javascript:alert(1)" }).success, false);
  assert.equal(businessInfoSchema.safeParse({ businessName: "S", address: "A", mapsUrl: "http://maps.example.com" }).success, false);
  assert.equal(businessInfoSchema.parse({ businessName: "S", address: "A", mapsUrl: "" }).mapsUrl, null);
  assert.equal(businessInfoSchema.safeParse({ businessName: "S", address: "A", mapsUrl: "https://maps.app.goo.gl/x" }).success, true);
  assert.equal(socialLinksSchema.safeParse({ instagramUrl: "https://evil.com/instagram.com", socialLinks: [] }).success, false);
  assert.equal(socialLinksSchema.safeParse({ instagramUrl: "https://www.instagram.com/star.autodeal/", socialLinks: [{ label: "FB", url: "javascript:x" }] }).success, false);
  assert.equal(socialLinksSchema.safeParse({ instagramUrl: "https://www.instagram.com/star.autodeal/", socialLinks: [{ label: "FB", url: "https://facebook.com/x" }] }).success, true);
  assert.equal(hoursSchema.safeParse({ hours: [{ label: "Monday", value: "x".repeat(61) }] }).success, false);
});
test("settings: password change rules", () => {
  const ok = { currentPassword: "old-password-123", newPassword: "a-much-longer-new-pass", confirmPassword: "a-much-longer-new-pass" };
  assert.equal(changePasswordSchema.safeParse(ok).success, true);
  assert.equal(changePasswordSchema.safeParse({ ...ok, newPassword: "short", confirmPassword: "short" }).success, false);
  assert.equal(changePasswordSchema.safeParse({ ...ok, confirmPassword: "different-different-1" }).success, false);
  assert.equal(changePasswordSchema.safeParse({ ...ok, newPassword: ok.currentPassword, confirmPassword: ok.currentPassword }).success, false);
});

test("site parsing: placeholders hidden, hours array + legacy object, social links https only", () => {
  assert.equal(clean("Placeholder address - update in admin"), null);
  assert.equal(realNumber("+00 00000 00000 (placeholder)"), null);
  assert.equal(realNumber("000000000000"), null);
  assert.equal(realNumber("+91 98765 43210"), "+91 98765 43210");
  assert.deepEqual(parseHours([{ label: "Monday", value: "10-7" }, { label: "", value: "Placeholder hours" }, { label: "Sunday", value: "" }]), [{ label: "Monday", value: "10-7" }]);
  assert.deepEqual(parseHours({ note: "Placeholder hours - update in admin" }), []);
  assert.deepEqual(parseHours({ Monday: "10-7" }), [{ label: "Monday", value: "10-7" }]);
  assert.deepEqual(parseHours(null), []);
  assert.deepEqual(parseSocialLinks([{ label: "FB", url: "https://f.com/x" }, { label: "Bad", url: "javascript:x" }, { label: "", url: "https://a.com" }]), [{ label: "FB", url: "https://f.com/x" }]);
});
