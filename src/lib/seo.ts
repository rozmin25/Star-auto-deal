import type { Metadata } from "next";
import { CURRENCY, SITE_NAME, SITE_URL } from "@/lib/config";

export const absoluteUrl = (path: string) => `${SITE_URL.replace(/\/$/, "")}${path === "/" ? "" : path}`;
export const DEFAULT_OG_IMAGE = "/opengraph-image";

// Shortens text for meta descriptions on a word boundary.
export function truncate(text: string, max = 158) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40))}\u2026`;
}

// Complete metadata for a page. Next.js replaces (not merges) a child's openGraph, so each page states it fully.
export function pageMetadata(o: { title?: string; absoluteTitle?: string; description: string; path: string; image?: { url: string; alt: string }; noindex?: boolean }): Metadata {
  const description = truncate(o.description);
  const url = absoluteUrl(o.path);
  const shown = o.absoluteTitle ?? (o.title ? `${o.title} | ${SITE_NAME}` : SITE_NAME);
  const image = o.image ?? { url: DEFAULT_OG_IMAGE, alt: `${SITE_NAME} - pre-owned cars` };
  return {
    ...(o.absoluteTitle ? { title: { absolute: o.absoluteTitle } } : o.title ? { title: o.title } : {}),
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: SITE_NAME, title: shown, description, url, images: [{ url: image.url, alt: image.alt }] },
    twitter: { card: "summary_large_image", title: shown, description, images: [image.url] },
    ...(o.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

// JSON placed inside <script type="application/ld+json">: "<" is escaped so data can never close the tag.
export const serializeJsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

type DealerInfo = { name: string; phone: string | null; email: string | null; address: string | null; instagramUrl: string; socialLinks: { url: string }[] };

// Only facts the dealership actually entered are included (placeholders are already filtered out upstream).
export function dealerJsonLd(site: DealerInfo) {
  return {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    name: site.name,
    url: absoluteUrl("/"),
    image: absoluteUrl(DEFAULT_OG_IMAGE),
    ...(site.phone ? { telephone: site.phone } : {}),
    ...(site.email ? { email: site.email } : {}),
    ...(site.address ? { address: { "@type": "PostalAddress", streetAddress: site.address } } : {}),
    sameAs: [site.instagramUrl, ...site.socialLinks.map((l) => l.url)],
  };
}

export const websiteJsonLd = (name: string) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name,
  url: absoluteUrl("/"),
  potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl("/cars")}?q={search_term_string}` }, "query-input": "required name=search_term_string" },
});

export const breadcrumbJsonLd = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
});

const AVAILABILITY = { AVAILABLE: "https://schema.org/InStock", RESERVED: "https://schema.org/LimitedAvailability", SOLD: "https://schema.org/SoldOut" } as const;

export type CarLd = {
  slug: string; title: string; make: string; model: string; year: number; price: number; mileage: number; fuelType: string; transmission: string; bodyType: string;
  color: string | null; engine: string | null; owners: number | null; description: string | null; stockId: string | null; availability: keyof typeof AVAILABILITY; images: string[];
};

export function carJsonLd(c: CarLd, dealerName: string) {
  const url = absoluteUrl(`/cars/${c.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Car",
    name: c.title,
    url,
    brand: { "@type": "Brand", name: c.make },
    model: c.model,
    vehicleModelDate: String(c.year),
    bodyType: c.bodyType,
    fuelType: c.fuelType,
    vehicleTransmission: c.transmission,
    mileageFromOdometer: { "@type": "QuantitativeValue", value: c.mileage, unitCode: "KMT" },
    ...(c.images.length ? { image: c.images.map((i) => (i.startsWith("http") ? i : absoluteUrl(i))) } : {}),
    ...(c.description ? { description: truncate(c.description, 300) } : {}),
    ...(c.color ? { color: c.color } : {}),
    ...(c.engine ? { vehicleEngine: { "@type": "EngineSpecification", name: c.engine } } : {}),
    ...(c.owners ? { numberOfPreviousOwners: c.owners } : {}),
    ...(c.stockId ? { sku: c.stockId } : {}),
    offers: { "@type": "Offer", url, price: c.price, priceCurrency: CURRENCY, availability: AVAILABILITY[c.availability], itemCondition: "https://schema.org/UsedCondition", seller: { "@type": "AutoDealer", name: dealerName } },
  };
}

export const faqJsonLd = (items: { question: string; answer: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
});
