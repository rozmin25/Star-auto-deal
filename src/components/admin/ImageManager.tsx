"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Image from "next/image";
import { prepareImage, uploadCarImage } from "@/lib/client/images";
import { deleteImageAction, makePrimaryImageAction, moveImageAction } from "@/server/actions/images";

type Img = { id: string; imageUrl: string };
const btn = "inline-flex min-h-9 items-center justify-center rounded border border-line-strong px-2 text-xs hover:bg-subtle disabled:opacity-30";

// Saved photos of an existing car. Every change is persisted immediately.
export function ImageManager({ carId, images, title }: { carId: string; images: Img[]; title: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) => start(async () => {
    const r = await fn();
    if (!r.ok) setError(r.error ?? "Something went wrong."); else { setError(null); router.refresh(); }
  });

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true); setError(null);
    const problems: string[] = [];
    const list = Array.from(files);
    for (let i = 0; i < list.length; i++) {
      setStatus(`Uploading photo ${i + 1} of ${list.length}...`);
      try { await uploadCarImage(carId, await prepareImage(list[i])); } catch (e) { problems.push((e as Error).message); }
    }
    setStatus(null); setUploading(false);
    if (problems.length) setError(problems.join(" "));
    router.refresh();
  }

  return (
    <div>
      <label className="block text-sm font-medium text-fg-muted">Add photos
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading} aria-label="Add photos"
          onChange={(e) => { void upload(e.target.files); e.target.value = ""; }}
          className="mt-1 block w-full text-sm file:mr-3 file:min-h-11 file:rounded file:border-0 file:bg-subtle file:px-4 file:text-fg" />
        <span className="mt-1 block text-xs font-normal text-fg-subtle">JPG, PNG or WebP, up to 20 photos. Large photos are resized automatically.</span>
      </label>
      {status && <p role="status" className="mt-2 text-sm text-fg-muted">{status}</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {images.length === 0 ? (
        <p className="mt-4 text-sm text-fg-subtle">No photos yet. Cars with photos get far more attention.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((img, i) => (
            <li key={img.id} className="overflow-hidden rounded border border-line bg-card">
              <div className="relative aspect-[4/3]"><Image src={img.imageUrl} alt={`${title} photo ${i + 1}`} fill sizes="240px" className="object-cover" /></div>
              <div className="space-y-2 p-2">
                <p className="text-xs font-semibold text-fg-muted">{i === 0 ? "Main photo" : `Photo ${i + 1}`}</p>
                <div className="flex flex-wrap gap-1">
                  {i !== 0 && <button type="button" className={btn} disabled={pending} onClick={() => act(() => makePrimaryImageAction(img.id))}>Make main</button>}
                  <button type="button" className={btn} disabled={pending || i === 0} onClick={() => act(() => moveImageAction(img.id, "earlier"))} aria-label={`Move photo ${i + 1} earlier`}>&larr;</button>
                  <button type="button" className={btn} disabled={pending || i === images.length - 1} onClick={() => act(() => moveImageAction(img.id, "later"))} aria-label={`Move photo ${i + 1} later`}>&rarr;</button>
                  <button type="button" className={`${btn} border-red-300 text-red-700`} disabled={pending}
                    onClick={() => { if (window.confirm("Delete this photo?")) act(() => deleteImageAction(img.id)); }}>Delete</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
