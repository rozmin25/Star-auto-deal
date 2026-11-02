import Link from "next/link";
import { filtersToQuery, type CarFilters } from "@/lib/car-filters";

export function Pagination({ filters, page, pageCount }: { filters: CarFilters; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  const href = (p: number) => `/cars?${filtersToQuery(filters, { page: p === 1 ? undefined : p })}`;
  const link = "inline-flex min-h-11 items-center rounded border border-line-strong px-4 text-sm hover:bg-subtle";
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-between">
      {page > 1 ? <Link href={href(page - 1)} rel="prev" className={link}>Previous</Link> : <span />}
      <span className="text-sm text-fg-muted">Page {page} of {pageCount}</span>
      {page < pageCount ? <Link href={href(page + 1)} rel="next" className={link}>Next</Link> : <span />}
    </nav>
  );
}
