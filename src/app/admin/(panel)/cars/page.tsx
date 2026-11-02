import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { CarRowActions, DeleteDemoCarsButton } from "@/components/admin/RowActions";
import { CarBadges } from "@/components/cars/CarBadges";
import { requireAdminPage } from "@/lib/auth/guard";
import { carTitle, formatPrice } from "@/lib/format";
import { listAdminCars } from "@/server/queries/admin";
import { stripControl } from "@/lib/validation/sanitize";

export const metadata: Metadata = { title: "All cars" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AdminCars({ searchParams }: Props) {
  await requireAdminPage();
  const sp = await searchParams;
  const q = stripControl(first(sp.q) ?? "").trim().slice(0, 60) || undefined;
  const status = first(sp.status);
  const page = Math.min(500, Math.max(1, Number.parseInt(first(sp.page) ?? "1", 10) || 1));
  const { total, items, demo, pageCount } = await listAdminCars({ q, status, page });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">All cars <span className="text-base font-normal text-fg-subtle">({total})</span></h1>
        <Link href="/admin/cars/new" className="inline-flex min-h-11 items-center rounded bg-accent px-5 text-sm font-semibold hover:bg-accent-dark text-white">Add car</Link>
      </div>

      <form method="get" className="flex flex-wrap gap-3">
        <input type="search" name="q" defaultValue={q ?? ""} placeholder="Search make, model or stock ID" aria-label="Search cars" maxLength={60}
          className="min-h-11 flex-1 rounded border border-line-strong bg-card px-3 text-sm" />
        <select name="status" defaultValue={status ?? ""} aria-label="Filter by status" className="min-h-11 rounded border border-line-strong bg-card px-3 text-sm">
          <option value="">All statuses</option><option value="AVAILABLE">Available</option><option value="RESERVED">Reserved</option><option value="SOLD">Sold</option>
        </select>
        <button type="submit" className="min-h-11 rounded border border-line-strong px-5 text-sm hover:bg-subtle">Filter</button>
      </form>

      {demo > 0 && <DeleteDemoCarsButton count={demo} />}

      {items.length === 0 ? (
        <p className="rounded-lg border border-line p-8 text-center text-fg-subtle">No cars found. <Link href="/admin/cars/new" className="underline">Add your first car</Link>.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((c) => {
            const title = carTitle(c);
            return (
              <li key={c.id} className="rounded-lg border border-line bg-card p-4">
                <div className="flex gap-4">
                  <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded bg-subtle">
                    {c.images[0] ? <Image src={c.images[0].imageUrl} alt="" fill sizes="112px" className="object-cover" /> : <span className="grid h-full place-items-center text-xs text-fg-subtle">No photo</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{title}</p>
                    <p className="text-sm text-fg-muted">{formatPrice(c.price)}{c.stockId ? ` · Stock ${c.stockId}` : ""}{c.featured ? " · ★ Featured" : ""}</p>
                    <CarBadges availability={c.availability} isDemo={c.isDemo} className="mt-2" />
                  </div>
                </div>
                <div className="mt-3"><CarRowActions id={c.id} slug={c.slug} availability={c.availability} featured={c.featured} /></div>
              </li>
            );
          })}
        </ul>
      )}
      <AdminPagination basePath="/admin/cars" params={{ q, status }} page={page} pageCount={pageCount} />
    </div>
  );
}
