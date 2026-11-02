"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

type Img = { id: string; imageUrl: string };

const navBtn =
  "absolute top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-xl text-white hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

export function CarGallery({ images, title }: { images: Img[]; title: string }) {
  const track = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const count = images.length;

  const goTo = useCallback((i: number) => {
    const next = (i + count) % count;
    setIndex(next);
    const el = track.current;
    if (el) el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  }, [count]);

  // Swiping the strip (native scroll-snap) keeps the thumbnail highlight and counter in sync.
  const onScroll = () => {
    const el = track.current;
    if (el && el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  const openViewer = (i: number) => { setIndex(i); setOpen(true); dialog.current?.showModal(); };
  const closeViewer = () => dialog.current?.close();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % count);
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + count) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, count]);

  if (count === 0) {
    return <div className="grid aspect-[4/3] w-full place-items-center rounded-lg bg-subtle text-sm text-fg-subtle">Photos coming soon</div>;
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-lg bg-subtle">
        <ul ref={track} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label={`${title} photos`}>
          {images.map((img, i) => (
            <li key={img.id} className="relative aspect-[4/3] w-full shrink-0 snap-center">
              <button type="button" onClick={() => openViewer(i)} aria-label={`View photo ${i + 1} of ${count} full screen`} className="absolute inset-0 cursor-zoom-in">
                <Image src={img.imageUrl} alt={`${title} photo ${i + 1}`} fill priority={i === 0} sizes="(min-width:1024px) 60vw, 100vw" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
        {count > 1 && (
          <>
            <button type="button" onClick={() => goTo(index - 1)} aria-label="Previous photo" className={`${navBtn} left-3 hidden sm:inline-flex`}>&lsaquo;</button>
            <button type="button" onClick={() => goTo(index + 1)} aria-label="Next photo" className={`${navBtn} right-3 hidden sm:inline-flex`}>&rsaquo;</button>
            <p className="pointer-events-none absolute bottom-3 right-3 rounded bg-black/60 px-2 py-1 text-xs text-white" aria-live="polite">{index + 1} / {count}</p>
          </>
        )}
      </div>

      {count > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <li key={img.id} className="shrink-0">
              <button
                type="button" onClick={() => goTo(i)} aria-label={`Show photo ${i + 1}`} aria-current={i === index}
                className={`relative block h-16 w-24 overflow-hidden rounded border-2 ${i === index ? "border-accent" : "border-transparent opacity-70 hover:opacity-100"}`}
              >
                <Image src={img.imageUrl} alt="" fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialog}
        onClose={() => {
          setOpen(false);
          // The viewer may have moved to a different photo; bring the page gallery to the same one.
          const el = track.current;
          if (el) el.scrollTo({ left: index * el.clientWidth, behavior: "instant" });
        }}
        onClick={(e) => { if (e.target === dialog.current) closeViewer(); }}
        className="m-0 h-full max-h-none w-full max-w-none bg-black/95 p-0 text-white backdrop:bg-black"
        aria-label={`${title} photo viewer`}
      >
        {open && (
          <div
            className="relative h-full w-full"
            onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              touchX.current = null;
              if (Math.abs(dx) > 50) setIndex((i) => (dx < 0 ? (i + 1) % count : (i - 1 + count) % count));
            }}
          >
            <Image src={images[index].imageUrl} alt={`${title} photo ${index + 1}`} fill sizes="100vw" className="object-contain" />
            <button type="button" onClick={closeViewer} aria-label="Close full screen viewer" className="absolute right-3 top-3 z-10 inline-flex min-h-11 items-center rounded bg-black/70 px-4 text-sm font-semibold hover:bg-black text-white">Close</button>
            {count > 1 && (
              <>
                <button type="button" onClick={() => setIndex((index - 1 + count) % count)} aria-label="Previous photo" className={`${navBtn} left-3`}>&lsaquo;</button>
                <button type="button" onClick={() => setIndex((index + 1) % count)} aria-label="Next photo" className={`${navBtn} right-3`}>&rsaquo;</button>
                <p className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded bg-black/70 px-3 py-1 text-sm text-white" aria-live="polite">{index + 1} / {count}</p>
              </>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
