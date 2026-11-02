import { CURRENCY, LOCALE } from "@/lib/config";

const priceFmt = new Intl.NumberFormat(LOCALE, { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 });
const numFmt = new Intl.NumberFormat(LOCALE);

export const formatPrice = (n: number) => priceFmt.format(n);
export const formatKm = (n: number) => `${numFmt.format(n)} km`;
export const carTitle = (c: { year: number; make: string; model: string; variant?: string | null }) =>
  [c.year, c.make, c.model, c.variant].filter(Boolean).join(" ");
