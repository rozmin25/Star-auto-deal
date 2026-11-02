"use client";
import { useEffect, useRef, useState } from "react";
import { prepareImage } from "@/lib/client/images";

export type Pending = { key: string; file: File; preview: string };

const btn = "inline-flex min-h-9 min-w-9 items-center justify-center rounded border border-line-strong px-2 text-xs hover:bg-subtle disabled:opacity-30";

// Photos chosen on the Add Car form. They are uploaded right after the car is saved.
export function PendingPhotos({ items, onChange, disabled }: { items: Pending[]; onChange: (next: Pending[]) => void; disabled?: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const live = useRef(items);
  live.current = items;
  useEffect(() => () => live.current.forEach((i) => URL.revokeObjectURL(i.preview)), []);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setError(null);
    const added: Pending[] = [], problems: string[] = [];
    for (const f of Array.from(files)) {
      try {
        const prepared = await prepareImage(f);
        added.push({ key: crypto.randomUUID(), file: prepared, preview: URL.createObjectURL(prepared) });
      } catch (e) { problems.push((e as Error).message); }
    }
    onChange([...items, ...added]);
    if (problems.length) setError(problems.join(" "));
    setBusy(false);
  }
  const move = (i: number, d: -1 | 1) => { const n = [...items]; [n[i], n[i + d]] = [n[i + d], n[i]]; onChange(n); };
  const remove = (i: number) => { URL.revokeObjectURL(items[i].preview); onChange(items.filter((_, j) => j !== i)); };

  return (
    <div>
      <label className="block text-sm font-medium text-fg-muted">Photos
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={disabled || busy} aria-label="Choose photos"
          onChange={(e) => { void add(e.target.files); e.target.value = ""; }}
          className="mt-1 block w-full text-sm file:mr-3 file:min-h-11 file:rounded file:border-0 file:bg-subtle file:px-4 file:text-fg" />
        <span className="mt-1 block text-xs font-normal text-fg-subtle">JPG, PNG or WebP. Large photos are resized automatically. The first photo is the main one.</span>
      </label>
      {busy && <p className="mt-2 text-sm text-fg-subtle">Preparing photos...</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {items.length > 0 && (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((it, i) => (
            <li key={it.key} className="overflow-hidden rounded border border-line bg-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.preview} alt={`Selected photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
              <div className="flex items-center justify-between gap-1 p-2">
                <span className="text-xs text-fg-subtle">{i === 0 ? "Main photo" : `Photo ${i + 1}`}</span>
                <span className="flex gap-1">
                  <button type="button" className={btn} disabled={disabled || i === 0} onClick={() => move(i, -1)} aria-label={`Move photo ${i + 1} earlier`}>&larr;</button>
                  <button type="button" className={btn} disabled={disabled || i === items.length - 1} onClick={() => move(i, 1)} aria-label={`Move photo ${i + 1} later`}>&rarr;</button>
                  <button type="button" className={btn} disabled={disabled} onClick={() => remove(i)} aria-label={`Remove photo ${i + 1}`}>&times;</button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
