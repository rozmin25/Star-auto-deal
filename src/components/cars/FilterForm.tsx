import Link from "next/link";
import { AVAILABILITY_FILTERS, SORTS, SORT_LABELS, type CarFilters } from "@/lib/car-filters";

export type FilterOptions = {
  makes: string[]; models: string[]; bodyTypes: string[]; fuelTypes: string[]; transmissions: string[]; locations: string[];
};

const field = "mt-1 min-h-11 w-full rounded border border-line-strong bg-card px-3 text-sm";
const label = "block text-xs font-medium text-fg-muted";
const AVAIL_LABELS: Record<(typeof AVAILABILITY_FILTERS)[number], string> = {
  AVAILABLE: "Available only", RESERVED: "Reserved only", SOLD: "Sold only", ALL: "Everything",
};

function Select({ name, title, options, value }: { name: string; title: string; options: string[]; value?: string }) {
  // Keep a URL-supplied value visible even if no listed car currently has it.
  const opts = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <label className={label}>
      {title}
      <select name={name} defaultValue={value ?? ""} className={field}>
        <option value="">Any</option>
        {opts.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}

function NumberField({ name, title, value, min = 0 }: { name: string; title: string; value?: number; min?: number }) {
  return (
    <label className={label}>
      {title}
      <input type="number" inputMode="numeric" name={name} min={min} defaultValue={value ?? ""} className={field} />
    </label>
  );
}

const FILTER_KEYS = ["make", "model", "bodyType", "fuelType", "transmission", "location", "minPrice", "maxPrice", "minYear", "maxYear", "maxMileage", "availability"] as const;

// Plain GET form: works without JavaScript and keeps every filter shareable via the URL.
// On phones the detailed filters sit behind a "Filters" toggle (a CSS-only checkbox, so no layout shift and no JS needed).
export function FilterForm({ filters, options, showSold }: { filters: CarFilters; options: FilterOptions; showSold: boolean }) {
  const activeCount = FILTER_KEYS.filter((k) => filters[k] !== undefined).length;
  return (
    <form action="/cars" method="get" className="relative flex flex-wrap items-end gap-4 rounded-lg border border-line bg-card p-4">
      <input id="filters-toggle" type="checkbox" defaultChecked={activeCount > 0} aria-label="Show filters" className="peer sr-only" />
      <label className={`${label} min-w-[12rem] flex-1`}>
        Search
        <input type="search" name="q" defaultValue={filters.q ?? ""} placeholder="Make, model or keyword" maxLength={60} className={field} />
      </label>
      <label htmlFor="filters-toggle" className="inline-flex min-h-11 cursor-pointer items-center rounded border border-line-strong px-4 text-sm font-semibold hover:bg-subtle peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent lg:hidden">
        Filters{activeCount > 0 ? ` (${activeCount})` : ""}
      </label>
      <div className="hidden w-full gap-4 peer-checked:grid sm:grid-cols-2 lg:grid lg:grid-cols-4">
        <Select name="make" title="Brand" options={options.makes} value={filters.make} />
        <Select name="model" title="Model" options={options.models} value={filters.model} />
        <Select name="bodyType" title="Body type" options={options.bodyTypes} value={filters.bodyType} />
        <Select name="fuelType" title="Fuel" options={options.fuelTypes} value={filters.fuelType} />
        <Select name="transmission" title="Transmission" options={options.transmissions} value={filters.transmission} />
        <Select name="location" title="Location" options={options.locations} value={filters.location} />
        <NumberField name="minPrice" title="Min price" value={filters.minPrice} />
        <NumberField name="maxPrice" title="Max price" value={filters.maxPrice} />
        <NumberField name="minYear" title="Min year" value={filters.minYear} min={1990} />
        <NumberField name="maxYear" title="Max year" value={filters.maxYear} min={1990} />
        <NumberField name="maxMileage" title="Max mileage (km)" value={filters.maxMileage} />
        {showSold && (
          <label className={label}>
            Availability
            <select name="availability" defaultValue={filters.availability ?? ""} className={field}>
              <option value="">All cars</option>
              {AVAILABILITY_FILTERS.filter((a) => a !== "ALL").map((a) => <option key={a} value={a}>{AVAIL_LABELS[a]}</option>)}
            </select>
          </label>
        )}
        <label className={label}>
          Sort by
          <select name="sort" defaultValue={filters.sort ?? "recent"} className={field}>
            {SORTS.map((s) => <option key={s} value={s}>{SORT_LABELS[s]}</option>)}
          </select>
        </label>
      </div>
      <div className="flex w-full items-center gap-3">
        <button type="submit" className="inline-flex min-h-11 items-center rounded bg-accent px-6 text-sm font-semibold hover:bg-accent-dark text-white">Apply filters</button>
        <Link href="/cars" className="inline-flex min-h-11 items-center text-sm text-fg-muted underline hover:text-fg">Reset</Link>
      </div>
    </form>
  );
}
