import Link from "next/link";

export function AdminPagination({ basePath, params, page, pageCount }: { basePath: string; params: Record<string, string | undefined>; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const cls = "inline-flex min-h-11 items-center rounded border border-line-strong px-4 text-sm hover:bg-subtle";
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-between">
      {page > 1 ? <Link href={href(page - 1)} className={cls}>Previous</Link> : <span />}
      <span className="text-sm text-fg-subtle">Page {page} of {pageCount}</span>
      {page < pageCount ? <Link href={href(page + 1)} className={cls}>Next</Link> : <span />}
    </nav>
  );
}
