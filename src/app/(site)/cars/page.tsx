import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { CarCard } from "@/components/cars/CarCard";
import { FilterForm } from "@/components/cars/FilterForm";
import { Pagination } from "@/components/cars/Pagination";
import { listCars, getFilterOptions } from "@/lib/cars";
import { redirect } from "next/navigation";
import { filtersToQuery, parseFilters } from "@/lib/car-filters";
import { getSiteInfo } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Filtered, searched or sorted lists are near-duplicates of /cars: they stay out of search results and point
// to the main list. Plain pagination (?page=2) is a distinct page and keeps its own canonical URL.
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const filtered = Object.entries(sp).some(([k, v]) => k !== "page" && (Array.isArray(v) ? v.length : v));
  const page = Number.parseInt((Array.isArray(sp.page) ? sp.page[0] : sp.page) ?? "1", 10);
  const paged = !filtered && page > 1 && page <= 500;
  return pageMetadata({
    title: paged ? `Cars for Sale - Page ${page}` : "Cars for Sale",
    description: "Browse our pre-owned cars. Search by make, model, price, year, fuel, transmission and body type, and see photos and full details for every car.",
    path: paged ? `/cars?page=${page}` : "/cars",
    noindex: filtered,
  });
}


export default async function InventoryPage({ searchParams }: Props) {
  const filters = parseFilters(await searchParams);
  const { showSoldCars } = await getSiteInfo();
  const [{ items, total, page, pageCount }, options] = await Promise.all([listCars(filters, showSoldCars), getFilterOptions(showSoldCars)]);
  // A page number past the end (an old bookmark, or a typo) goes to the last real page instead of showing an empty list.
  if (items.length === 0 && total > 0 && page > pageCount) {
    const qs = filtersToQuery(filters, { page: pageCount > 1 ? pageCount : undefined });
    redirect(qs ? `/cars?${qs}` : "/cars");
  }

  return (
    <div className="py-10">
      <Container>
        <h1 className="text-3xl font-bold">Inventory</h1>
        <div className="mt-6"><FilterForm filters={filters} options={options} showSold={showSoldCars} /></div>
        <p className="mt-6 text-sm text-fg-muted" aria-live="polite">{total} {total === 1 ? "car" : "cars"} found</p>
        {items.length === 0 ? (
          <p className="mt-8 text-fg-muted">No cars match these filters. Try widening your search or resetting the filters.</p>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((c) => <CarCard key={c.id} car={c} headingLevel="h2" />)}
          </div>
        )}
        <Pagination filters={filters} page={page} pageCount={pageCount} />
      </Container>
    </div>
  );
}
