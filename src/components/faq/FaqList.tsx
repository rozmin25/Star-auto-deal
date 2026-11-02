import type { PublicFaq } from "@/lib/faqs";

// Native <details> accordion: works without JavaScript, keyboard and screen-reader friendly.
export function FaqList({ items }: { items: PublicFaq[] }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-card">
      {items.map((f) => (
        <details key={f.id} className="group px-5">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
            <span>{f.question}</span>
            <span aria-hidden="true" className="shrink-0 text-2xl font-normal leading-none text-accent-text transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="whitespace-pre-line pb-5 text-fg-muted">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
