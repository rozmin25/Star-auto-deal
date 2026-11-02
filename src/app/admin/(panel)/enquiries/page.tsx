import type { Metadata } from "next";
import Link from "next/link";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { EnquiryStatusSelect } from "@/components/admin/RowActions";
import { requireAdminPage } from "@/lib/auth/guard";
import { carTitle } from "@/lib/format";
import { listEnquiries } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Enquiries" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const TITLES: Record<string, string> = { NEW: "New enquiries", CONTACTED: "Contacted", FOLLOW_UP: "Follow-up", CLOSED: "Closed enquiries" };
const TYPE_LABEL: Record<string, string> = { ENQUIRY: "Car enquiry", CALLBACK: "Callback request", CONTACT: "Contact form" };
const METHOD: Record<string, string> = { PHONE: "Phone", WHATSAPP: "WhatsApp", EMAIL: "Email" };

export default async function Enquiries({ searchParams }: Props) {
  await requireAdminPage();
  const sp = await searchParams;
  const status = first(sp.status);
  const page = Math.min(500, Math.max(1, Number.parseInt(first(sp.page) ?? "1", 10) || 1));
  const { total, items, pageCount } = await listEnquiries({ status, page });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{(status && TITLES[status]) || "All enquiries"} <span className="text-base font-normal text-fg-subtle">({total})</span></h1>
      {items.length === 0 ? (
        <p className="rounded-lg border border-line p-8 text-center text-fg-subtle">No enquiries here yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((e) => (
            <li key={e.id} className="rounded-lg border border-line bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{e.customerName} <span className="ml-2 rounded bg-subtle px-2 py-0.5 text-xs font-medium text-fg-muted">{TYPE_LABEL[e.type]}</span></p>
                  <p className="text-sm text-fg-muted">
                    <a href={`tel:${e.phone.replace(/[^\d+]/g, "")}`} className="underline">{e.phone}</a>
                    {e.email && <> · <a href={`mailto:${e.email}`} className="underline">{e.email}</a></>}
                    {" · prefers "}{METHOD[e.preferredContact]}
                  </p>
                </div>
                <p className="text-xs text-fg-subtle">{e.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
              </div>
              {e.car && <p className="mt-2 text-sm">Interested in: <Link href={`/cars/${e.car.slug}`} target="_blank" className="underline">{carTitle(e.car)}</Link></p>}
              <p className="mt-2 whitespace-pre-line rounded bg-subtle p-3 text-sm text-fg-muted">{e.message}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <EnquiryStatusSelect id={e.id} status={e.status} />
                <p className={`text-xs ${e.emailSentAt ? "text-fg-subtle" : "text-amber-800"}`}>{e.emailSentAt ? "Email notification sent" : "Email notification not sent"}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <AdminPagination basePath="/admin/enquiries" params={{ status }} page={page} pageCount={pageCount} />
    </div>
  );
}
