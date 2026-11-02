import { z } from "zod";
import { stripControl } from "@/lib/validation/sanitize";

export const FUEL_TYPES = ["Petrol", "Diesel", "CNG", "LPG", "Electric", "Hybrid"] as const;
export const TRANSMISSIONS = ["Manual", "Automatic", "AMT", "CVT", "DCT"] as const;
export const BODY_TYPES = ["SUV", "Sedan", "Hatchback", "Luxury", "Coupe", "Convertible", "MUV", "Pickup", "Wagon", "Van"] as const;
export const AVAILABILITIES = ["AVAILABLE", "RESERVED", "SOLD"] as const;

const thisYear = new Date().getFullYear();
const text = (max: number, label: string) => z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);
// Optional text: empty -> null.
const optText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} is too long`).transform((v) => (v === "" ? null : v)).nullable();
const intField = (label: string, min: number, max: number) =>
  z.coerce.number({ invalid_type_error: `${label} must be a number` }).int(`${label} must be a whole number`).min(min, `${label} must be at least ${min}`).max(max, `${label} must be at most ${max}`);
const optInt = (label: string, min: number, max: number) =>
  z.preprocess((v) => (v === "" || v === null || v === undefined ? null : v), intField(label, min, max).nullable());

// Whitelist of fields an admin may set. Anything else in the request (id, slug, isDemo, ...) is dropped.
export const carSchema = z
  .object({
    make: text(60, "Make"),
    model: text(60, "Model"),
    variant: optText(80, "Variant"),
    year: intField("Year", 1980, thisYear + 1),
    price: intField("Price", 1, 1_000_000_000),
    mileage: intField("Mileage", 0, 2_000_000),
    fuelType: z.enum(FUEL_TYPES, { errorMap: () => ({ message: "Choose a fuel type" }) }),
    transmission: z.enum(TRANSMISSIONS, { errorMap: () => ({ message: "Choose a transmission" }) }),
    bodyType: z.enum(BODY_TYPES, { errorMap: () => ({ message: "Choose a body type" }) }),
    engine: optText(80, "Engine"),
    color: optText(40, "Colour"),
    registrationYear: optInt("Registration year", 1980, thisYear + 1),
    owners: optInt("Number of owners", 1, 20),
    insurance: optText(80, "Insurance"),
    description: optText(5000, "Description"),
    location: optText(100, "Location"),
    availability: z.enum(AVAILABILITIES),
    featured: z.boolean(),
    stockId: optText(40, "Stock ID"),
    features: z.array(z.string().trim().min(1).max(60, "A feature is too long (max 60 characters)")).max(40, "Too many features (max 40)"),
  })
  .refine((c) => c.registrationYear === null || c.registrationYear >= c.year, {
    message: "Registration year cannot be earlier than the manufacturing year",
    path: ["registrationYear"],
  });

export type CarInput = z.infer<typeof carSchema>;

// One feature per line (or comma separated); case-insensitive de-duplication.
export function splitFeatures(raw: string): string[] {
  const seen = new Set<string>();
  return raw.split(/[\n,]/).map((s) => s.trim()).filter((s) => {
    const k = s.toLowerCase();
    if (!s || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// Reads exactly the known keys from a browser FormData (never spreads it).
export function carInputFromFormData(fd: FormData) {
  const get = (k: string) => (typeof fd.get(k) === "string" ? stripControl(fd.get(k) as string) : "");
  return {
    make: get("make"), model: get("model"), variant: get("variant"), year: get("year"), price: get("price"),
    mileage: get("mileage"), fuelType: get("fuelType"), transmission: get("transmission"), bodyType: get("bodyType"),
    engine: get("engine"), color: get("color"), registrationYear: get("registrationYear"), owners: get("owners"),
    insurance: get("insurance"), description: get("description"), location: get("location"),
    availability: get("availability") || "AVAILABLE", featured: fd.get("featured") === "on", stockId: get("stockId"),
    features: splitFeatures(get("features")),
  };
}

export type FieldErrors = Record<string, string>;
export function fieldErrors(err: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const i of err.issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}
