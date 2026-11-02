"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteCarAction, deleteDemoCarsAction, setAvailabilityAction, toggleFeaturedAction } from "@/server/actions/cars";
import { updateEnquiryStatusAction } from "@/server/actions/enquiries";

type R = { ok: boolean; error?: string };
const btn = "inline-flex min-h-9 items-center rounded border border-line-strong px-3 text-xs font-medium hover:bg-subtle disabled:opacity-50";

// Runs a server action, shows any error, then refreshes the list.
function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const go = (fn: () => Promise<R>) => start(async () => {
    const r = await fn();
    if (!r.ok) setError(r.error ?? "Something went wrong."); else { setError(null); router.refresh(); }
  });
  return { pending, error, go };
}

export function CarRowActions({ id, availability, featured, slug }: { id: string; availability: string; featured: boolean; slug: string }) {
  const { pending, error, go } = useAction();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href={`/admin/cars/${id}/edit`} className={btn}>Edit</a>
      {availability !== "SOLD"
        ? <button type="button" disabled={pending} className={btn} onClick={() => go(() => setAvailabilityAction(id, "SOLD"))}>Mark sold</button>
        : <button type="button" disabled={pending} className={btn} onClick={() => go(() => setAvailabilityAction(id, "AVAILABLE"))}>Mark available</button>}
      <button type="button" disabled={pending} className={btn} onClick={() => go(() => toggleFeaturedAction(id))}>{featured ? "Unfeature" : "Feature"}</button>
      <a href={`/cars/${slug}`} target="_blank" rel="noopener noreferrer" className={btn}>View</a>
      <button type="button" disabled={pending} className={`${btn} border-red-300 text-red-700 hover:bg-red-50`}
        onClick={() => { if (window.confirm("Delete this car permanently? Its photos will be removed too. (To keep a record, use Mark sold instead.)")) go(() => deleteCarAction(id)); }}>
        Delete
      </button>
      {error && <p role="alert" className="w-full text-xs text-red-700">{error}</p>}
    </div>
  );
}

export function DeleteDemoCarsButton({ count }: { count: number }) {
  const { pending, error, go } = useAction();
  return (
    <div>
      <button type="button" disabled={pending} className={`${btn} border-amber-300 text-amber-900`}
        onClick={() => { if (window.confirm(`Delete all ${count} demo/sample cars? Real cars are not affected.`)) go(() => deleteDemoCarsAction()); }}>
        Remove {count} demo car{count === 1 ? "" : "s"}
      </button>
      {error && <p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}

const STATUS_LABELS: Record<string, string> = { NEW: "New", CONTACTED: "Contacted", FOLLOW_UP: "Follow-up", CLOSED: "Closed" };

export function EnquiryStatusSelect({ id, status }: { id: string; status: string }) {
  const { pending, error, go } = useAction();
  return (
    <div>
      <label className="text-xs text-fg-subtle">Status
        <select value={status} disabled={pending} onChange={(e) => go(() => updateEnquiryStatusAction(id, e.target.value))}
          className="ml-2 min-h-9 rounded border border-line-strong bg-card px-2 text-sm">
          {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      {error && <p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
