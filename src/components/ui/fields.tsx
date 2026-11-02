"use client";
import { useId, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/server/actions/auth";
import { cn } from "@/lib/utils";

export const inputCls = "mt-1 min-h-11 w-full rounded border border-line-strong bg-card px-3 text-sm placeholder:text-fg-subtle focus:border-fg";
const labelCls = "block text-sm font-medium text-fg-muted";

type Common = { label: string; name: string; error?: string; hint?: string };

export function TextField({ label, name, error, hint, className, ...props }: Common & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <label className={cn(labelCls, className)}>
      {label}
      <input name={name} aria-invalid={!!error} aria-describedby={error || hint ? id : undefined} className={cn(inputCls, error && "border-red-600")} {...props} />
      {hint && !error && <span id={id} className="mt-1 block text-xs font-normal text-fg-subtle">{hint}</span>}
      {error && <span id={id} role="alert" className="mt-1 block text-xs font-normal text-red-700">{error}</span>}
    </label>
  );
}

export function TextArea({ label, name, error, hint, className, ...props }: Common & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <label className={cn(labelCls, className)}>
      {label}
      <textarea name={name} aria-invalid={!!error} aria-describedby={error || hint ? id : undefined} className={cn(inputCls, "min-h-28 py-2", error && "border-red-600")} {...props} />
      {hint && !error && <span id={id} className="mt-1 block text-xs font-normal text-fg-subtle">{hint}</span>}
      {error && <span id={id} role="alert" className="mt-1 block text-xs font-normal text-red-700">{error}</span>}
    </label>
  );
}

export function SelectField({ label, name, error, options, labels, noEmpty, emptyLabel = "Choose...", className, ...props }: Common & { options: readonly string[]; labels?: Record<string, string>; noEmpty?: boolean; emptyLabel?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <label className={cn(labelCls, className)}>
      {label}
      <select name={name} aria-invalid={!!error} aria-describedby={error ? id : undefined} className={cn(inputCls, error && "border-red-600")} {...props}>
        {!noEmpty && <option value="">{emptyLabel}</option>}
        {options.map((o) => <option key={o} value={o}>{labels?.[o] ?? o}</option>)}
      </select>
      {error && <span id={id} role="alert" className="mt-1 block text-xs font-normal text-red-700">{error}</span>}
    </label>
  );
}

export function Checkbox({ label, name, hint, ...props }: { label: string; name: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex items-start gap-3 text-sm text-fg-muted">
      <input type="checkbox" name={name} className="mt-0.5 h-5 w-5 shrink-0 accent-accent" {...props} />
      <span>{label}{hint && <span className="mt-0.5 block text-xs text-fg-subtle">{hint}</span>}</span>
    </label>
  );
}

// Submits a form to a server action WITHOUT React's automatic form reset, so what the user typed is kept
// when validation fails (a plain <form action> would wipe the fields back to their saved values).
export function useServerForm(action: (prev: FormState, fd: FormData) => Promise<FormState>, opts: { resetOnSuccess?: boolean } = {}) {
  const [state, setState] = useState<FormState>();
  const [pending, start] = useTransition();
  const formRef = useRef<HTMLFormElement | null>(null);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    formRef.current = form;
    const fd = new FormData(form);
    setState(undefined); // clear the previous message so a fresh result is visible
    start(async () => {
      const next = await action(undefined, fd);
      setState(next);
      if (opts.resetOnSuccess && next?.success) formRef.current?.reset();
    });
  };
  return { state, pending, onSubmit };
}

export function SubmitButton({ children, pendingText = "Saving...", className, pending: pendingProp }: { children: React.ReactNode; pendingText?: string; className?: string; pending?: boolean }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <button type="submit" disabled={pending} className={cn("inline-flex min-h-11 items-center justify-center rounded bg-accent px-6 text-sm font-semibold hover:bg-accent-dark disabled:opacity-60 text-white", className)}>
      {pending ? pendingText : children}
    </button>
  );
}

export function FormMessage({ state }: { state?: { error?: string; success?: string } }) {
  if (!state) return null;
  if (state.success) return <p role="status" className="rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{state.success}</p>;
  if (state.error) return <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>;
  return null;
}

export const Card = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("rounded-lg border border-line bg-card p-5", className)} {...p} />
);
