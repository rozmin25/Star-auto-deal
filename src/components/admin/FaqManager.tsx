"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Card, Checkbox, TextArea, TextField } from "@/components/ui/fields";
import { createFaqAction, deleteFaqAction, moveFaqAction, updateFaqAction } from "@/server/actions/faqs";

type Faq = { id: string; question: string; answer: string; published: boolean };
type Res = { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
const btn = "inline-flex min-h-11 items-center rounded border border-line-strong px-3 text-sm font-medium hover:bg-subtle disabled:opacity-40";

export function NewFaqForm() {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [res, setRes] = useState<Res | null>(null);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const r = await createFaqAction(fd);
      setRes(r);
      if (r.ok) { ref.current?.reset(); router.refresh(); }
    });
  }
  return (
    <Card>
      <h2 className="text-lg font-semibold">Add a question</h2>
      <form ref={ref} onSubmit={submit} className="mt-4 space-y-4" noValidate>
        {res && !res.ok && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{res.error}</p>}
        {res?.ok && <p role="status" className="rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Added. It is now on the website.</p>}
        <TextField label="Question" name="question" maxLength={200} error={res?.fieldErrors?.question} placeholder="e.g. Do you offer test drives?" required />
        <TextArea label="Answer" name="answer" maxLength={3000} error={res?.fieldErrors?.answer} hint="Plain text. Line breaks are kept." required />
        <Checkbox label="Show on the website" name="published" defaultChecked />
        <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center rounded bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-dark disabled:opacity-60">{pending ? "Adding..." : "Add question"}</button>
      </form>
    </Card>
  );
}

export function FaqRow({ faq, index, total }: { faq: Faq; index: number; total: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [res, setRes] = useState<Res | null>(null);
  const act = (fn: () => Promise<Res>) => start(async () => { const r = await fn(); setRes(r); if (r.ok) router.refresh(); });
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    act(() => updateFaqAction(faq.id, fd));
  }
  return (
    <li className="rounded-lg border border-line bg-card p-5">
      <form onSubmit={save} className="space-y-4" noValidate>
        <p className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">Question {index + 1}{faq.published ? "" : " (hidden)"}</p>
        {res && !res.ok && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{res.error}</p>}
        {res?.ok && <p role="status" className="rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Saved.</p>}
        <TextField label="Question" name="question" defaultValue={faq.question} maxLength={200} error={res?.fieldErrors?.question} />
        <TextArea label="Answer" name="answer" defaultValue={faq.answer} maxLength={3000} error={res?.fieldErrors?.answer} />
        <Checkbox label="Show on the website" name="published" defaultChecked={faq.published} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center rounded bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-dark disabled:opacity-60">Save changes</button>
          <button type="button" disabled={pending || index === 0} className={btn} onClick={() => act(() => moveFaqAction(faq.id, "up"))} aria-label={`Move question ${index + 1} up`}>Move up</button>
          <button type="button" disabled={pending || index === total - 1} className={btn} onClick={() => act(() => moveFaqAction(faq.id, "down"))} aria-label={`Move question ${index + 1} down`}>Move down</button>
          <button type="button" disabled={pending} className={`${btn} border-red-300 text-red-700 hover:bg-red-50`}
            onClick={() => { if (window.confirm("Delete this question permanently?")) act(() => deleteFaqAction(faq.id)); }}>Delete</button>
        </div>
      </form>
    </li>
  );
}
