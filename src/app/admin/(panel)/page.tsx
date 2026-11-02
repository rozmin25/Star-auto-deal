import Link from "next/link";
import { Card } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/guard";
import { getDashboard } from "@/server/queries/admin";

const STATUS: Record<string, string> = { NEW: "New", CONTACTED: "Contacted", FOLLOW_UP: "Follow-up", CLOSED: "Closed" };

export default async function Dashboard() {
  const user = await requireAdminPage();
  const d = await getDashboard();
  const stats = [
    { label: "Total cars", value: d.total, href: "/admin/cars" },
    { label: "Available cars", value: d.available, href: "/admin/cars?status=AVAILABLE" },
    { label: "Sold cars", value: d.sold, href: "/admin/cars?status=SOLD" },
    { label: "Featured cars", value: d.featured, href: "/admin/cars" },
    { label: "New enquiries", value: d.newEnquiries, href: "/admin/enquiries?status=NEW" },
    { label: "Follow-ups", value: d.followUps, href: "/admin/enquiries?status=FOLLOW_UP" },
  ];
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="mt-1 text-sm text-fg-subtle">Welcome, {user.name}.</p>
      </div>

      {d.todo.length > 0 && (
        <Card className="border-amber-300 bg-amber-50">
          <h2 className="font-semibold text-amber-900">To finish setting up</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {d.todo.map((t) => <li key={t.text}><Link href={t.href} className="underline hover:text-fg">{t.text}</Link></li>)}
          </ul>
        </Card>
      )}

      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {stats.map((s) => (
          <li key={s.label}>
            <Link href={s.href} className="block rounded-lg border border-line bg-card p-5 hover:border-fg-subtle">
              <p className="text-3xl font-bold">{s.value}</p>
              <p className="mt-1 text-sm text-fg-subtle">{s.label}</p>
            </Link>
          </li>
        ))}
      </ul>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Latest enquiries</h2>
          <Link href="/admin/enquiries" className="text-sm underline text-fg-muted">View all</Link>
        </div>
        {d.recent.length === 0 ? (
          <p className="mt-3 text-sm text-fg-subtle">No enquiries yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
            {d.recent.map((e) => (
              <li key={e.id} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm">
                <span><strong>{e.customerName}</strong>{e.car ? ` · ${e.car.year} ${e.car.make} ${e.car.model}` : ""}</span>
                <span className="text-fg-subtle">{STATUS[e.status]} · {e.createdAt.toLocaleDateString("en-IN")}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
