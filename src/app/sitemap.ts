import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/seo";
import { getSiteInfo } from "@/lib/site";

export const dynamic = "force-dynamic";

const STATIC: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/cars", priority: 0.9, changeFrequency: "daily" },
  { path: "/about", priority: 0.4, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = STATIC.map((p) => ({ url: absoluteUrl(p.path), priority: p.priority, changeFrequency: p.changeFrequency }));
  try {
    const { showSoldCars } = await getSiteInfo();
    // Sample cars are never listed. Sold cars are listed only while the dealership keeps them visible.
    const cars = await db.car.findMany({
      where: { isDemo: false, ...(showSoldCars ? {} : { availability: { not: "SOLD" } }) },
      select: { slug: true, updatedAt: true, availability: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } } },
      orderBy: { updatedAt: "desc" },
      take: 5000,
    });
    return [
      ...pages,
      ...cars.map((c) => ({
        url: absoluteUrl(`/cars/${c.slug}`), lastModified: c.updatedAt, changeFrequency: "weekly" as const, priority: c.availability === "SOLD" ? 0.3 : 0.8,
        ...(c.images[0] ? { images: [c.images[0].imageUrl.startsWith("http") ? c.images[0].imageUrl : absoluteUrl(c.images[0].imageUrl)] } : {}),
      })),
    ];
  } catch (err) {
    console.error("[sitemap]", err);
    return pages;
  }
}
