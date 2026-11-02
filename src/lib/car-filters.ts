import { z } from "zod";

// "recent" = most recently added to the site; "newest"/"oldest" = by model year.
export const SORTS = ["recent", "price-asc", "price-desc", "newest", "oldest"] as const;
export const SORT_LABELS: Record<(typeof SORTS)[number], string> = {
  recent: "Recently added", "price-asc": "Price: low to high", "price-desc": "Price: high to low",
  newest: "Newest model year", oldest: "Oldest model year",
};
export const AVAILABILITY_FILTERS = ["AVAILABLE", "RESERVED", "SOLD", "ALL"] as const;

import { stripControl } from "@/lib/validation/sanitize";

const blank = (v: unknown) => {
  if (typeof v === "string") { const clean = stripControl(v); return clean === "" ? undefined : clean; }
  return v === null ? undefined : v;
};
const text = z.preprocess(blank, z.string().trim().max(60).optional());
const int = (min: number, max: number) => z.preprocess(blank, z.coerce.number().int().min(min).max(max).optional());

const schema = z.object({
  q: text, make: text, model: text, bodyType: text, fuelType: text, transmission: text, location: text,
  maxMileage: int(0, 10_000_000),
  availability: z.preprocess(blank, z.enum(AVAILABILITY_FILTERS).optional()),
  minPrice: int(0, 1_000_000_000), maxPrice: int(0, 1_000_000_000),
  minYear: int(1990, 2100), maxYear: int(1990, 2100),
  sort: z.preprocess(blank, z.enum(SORTS).optional()),
  page: int(1, 500),
});

export type CarFilters = z.infer<typeof schema>;
type Raw = Record<string, string | string[] | undefined>;

// Untrusted URL input: take the first value of each key; drop only the invalid keys instead of erroring.
export function parseFilters(raw: Raw): CarFilters {
  const flat = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const r = schema.safeParse(flat);
  if (r.success) return r.data;
  const bad = new Set(r.error.issues.map((i) => String(i.path[0])));
  return schema.parse(Object.fromEntries(Object.entries(flat).filter(([k]) => !bad.has(k))));
}

export function filtersToQuery(f: CarFilters, overrides: Partial<Record<keyof CarFilters, string | number | undefined>> = {}) {
  const p = new URLSearchParams();
  const merged = { ...f, ...overrides } as Record<string, unknown>;
  for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== "" && v !== null) p.set(k, String(v));
  return p.toString();
}
