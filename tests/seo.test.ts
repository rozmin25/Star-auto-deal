import test from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_SITE_URL = "https://www.stardeal.example";
// require (not import) so the env var above is set before the module reads it.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { absoluteUrl, breadcrumbJsonLd, carJsonLd, dealerJsonLd, pageMetadata, serializeJsonLd, truncate, websiteJsonLd } = require("@/lib/seo") as typeof import("@/lib/seo");

test("absoluteUrl builds canonical URLs without double slashes", () => {
  assert.equal(absoluteUrl("/"), "https://www.stardeal.example");
  assert.equal(absoluteUrl("/cars/x"), "https://www.stardeal.example/cars/x");
});
test("truncate cuts on a word boundary and never exceeds the limit", () => {
  const t = truncate("word ".repeat(100), 100); assert.ok(t.length <= 100 && t.endsWith("\u2026") && !t.includes("wor\u2026"));
  assert.equal(truncate("short text"), "short text");
});
test("pageMetadata: complete OG + Twitter + canonical; noindex optional", () => {
  const m = pageMetadata({ title: "About", description: "About the dealership.", path: "/about" });
  assert.equal(m.alternates?.canonical, "https://www.stardeal.example/about");
  const og = m.openGraph as { title: string; url: string; images: { url: string }[]; type: string };
  assert.equal(og.title, "About | Star Auto Deal"); assert.equal(og.url, "https://www.stardeal.example/about"); assert.equal(og.type, "website"); assert.equal(og.images[0].url, "/opengraph-image");
  assert.equal((m.twitter as { card: string }).card, "summary_large_image");
  assert.equal(m.robots, undefined);
  assert.deepEqual(pageMetadata({ description: "d", path: "/cars", noindex: true }).robots, { index: false, follow: true });
  assert.deepEqual(pageMetadata({ absoluteTitle: "Home page title", description: "d", path: "/" }).title, { absolute: "Home page title" });
});
test("JSON-LD serialisation cannot break out of the script tag", () => {
  const s = serializeJsonLd({ a: "</script><script>alert(1)</script>", b: "\u2028" });
  assert.ok(!s.includes("<") && !s.includes("\u2028")); assert.equal(JSON.parse(s).a, "</script><script>alert(1)</script>");
});
const car = { slug: "2022-toyota-fortuner", title: "2022 Toyota Fortuner", make: "Toyota", model: "Fortuner", year: 2022, price: 3500000, mileage: 21000, fuelType: "Diesel", transmission: "Automatic", bodyType: "SUV",
  color: "White", engine: "2.8L", owners: 1, description: "Well kept.", stockId: "ST-1", availability: "AVAILABLE" as const, images: ["https://res.cloudinary.com/x/a.jpg", "/api/local-uploads/b.jpg"] };
test("Car JSON-LD has price, currency, availability, mileage, absolute image URLs", () => {
  const j = carJsonLd(car, "Star Auto Deal") as Record<string, any>;
  assert.equal(j["@type"], "Car"); assert.equal(j.offers.price, 3500000); assert.equal(j.offers.priceCurrency, "INR");
  assert.equal(j.offers.availability, "https://schema.org/InStock"); assert.equal(j.mileageFromOdometer.value, 21000); assert.equal(j.mileageFromOdometer.unitCode, "KMT");
  assert.deepEqual(j.image, ["https://res.cloudinary.com/x/a.jpg", "https://www.stardeal.example/api/local-uploads/b.jpg"]);
  assert.equal(j.url, "https://www.stardeal.example/cars/2022-toyota-fortuner"); assert.equal(j.sku, "ST-1");
});
test("Car JSON-LD: sold/reserved states and omission of unknown fields", () => {
  assert.equal((carJsonLd({ ...car, availability: "SOLD" }, "S") as any).offers.availability, "https://schema.org/SoldOut");
  assert.equal((carJsonLd({ ...car, availability: "RESERVED" }, "S") as any).offers.availability, "https://schema.org/LimitedAvailability");
  const bare = carJsonLd({ ...car, color: null, engine: null, owners: null, description: null, stockId: null, images: [] }, "S") as Record<string, unknown>;
  for (const k of ["color", "vehicleEngine", "numberOfPreviousOwners", "description", "sku", "image"]) assert.equal(k in bare, false, k);
});
test("dealer JSON-LD only contains facts that were provided", () => {
  const d = dealerJsonLd({ name: "Star Auto Deal", phone: null, email: null, address: null, instagramUrl: "https://www.instagram.com/star.autodeal/", socialLinks: [{ url: "https://facebook.com/x" }] }) as Record<string, unknown>;
  assert.equal(d["@type"], "AutoDealer"); for (const k of ["telephone", "email", "address"]) assert.equal(k in d, false, k);
  assert.deepEqual(d.sameAs, ["https://www.instagram.com/star.autodeal/", "https://facebook.com/x"]);
  assert.equal((dealerJsonLd({ name: "S", phone: "+91 98765 43210", email: "a@b.com", address: "12 Road", instagramUrl: "https://i/", socialLinks: [] }) as any).address.streetAddress, "12 Road");
});
test("breadcrumb + website JSON-LD", () => {
  const b = breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Cars", path: "/cars" }]) as any;
  assert.equal(b.itemListElement[1].position, 2); assert.equal(b.itemListElement[1].item, "https://www.stardeal.example/cars");
  assert.match((websiteJsonLd("S") as any).potentialAction.target.urlTemplate, /\/cars\?q=\{search_term_string\}$/);
});
