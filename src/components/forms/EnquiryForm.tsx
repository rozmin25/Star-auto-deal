"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { SelectField, SubmitButton, TextArea, TextField } from "@/components/ui/fields";
import { submitEnquiryAction, type PublicFormState } from "@/server/actions/public-enquiries";

export type EnquiryVariant = "contact" | "enquiry" | "callback";

type Props = {
  variant: EnquiryVariant;
  carId?: string;
  defaultMessage?: string;
  whatsappUrl?: string | null;
  onCancel?: () => void;
};

const TYPE = { contact: "CONTACT", enquiry: "ENQUIRY", callback: "CALLBACK" } as const;

export function EnquiryForm({ variant, carId, defaultMessage = "", whatsappUrl, onCancel }: Props) {
  const [result, setResult] = useState<PublicFormState>();
  const [pending, start] = useTransition();
  const startedAt = useRef(0);
  const topRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => { startedAt.current = Date.now(); }, []);
  const errors = result && !result.ok ? result.fieldErrors ?? {} : {};
  // After a failed submit, move keyboard/screen-reader focus to the first field that needs attention.
  useEffect(() => {
    if (result && !result.ok) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [result]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("startedAt", String(startedAt.current)); // used server-side to spot bots that submit instantly
    setResult(undefined);
    start(async () => {
      const r = await submitEnquiryAction(undefined, fd);
      setResult(r);
      if (r && !r.ok) topRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  if (result?.ok) {
    return (
      <div role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 p-5">
        <p className="font-semibold text-emerald-900">{result.message}</p>
        {whatsappUrl && (
          <p className="mt-3 text-sm text-fg-muted">
            In a hurry? <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Message us on WhatsApp</a>.
          </p>
        )}
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
      <div ref={topRef} />
      {result && !result.ok && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{result.error}</p>}
      <input type="hidden" name="type" value={TYPE[variant]} />
      {carId && <input type="hidden" name="carId" value={carId} />}
      {/* Honeypot: invisible to people, tempting to bots. Real visitors never fill it. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <TextField label="Your name" name="customerName" autoComplete="name" maxLength={80} error={errors.customerName} required />
      <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" maxLength={25} error={errors.phone} required />
      {variant !== "callback" && (
        <TextField label="Email (optional)" name="email" type="email" autoComplete="email" maxLength={254} error={errors.email} />
      )}
      {variant === "enquiry" && (
        <SelectField label="Best way to reach you" name="preferredContact" options={["PHONE", "WHATSAPP", "EMAIL"]} defaultValue="PHONE" error={errors.preferredContact}
          labels={{ PHONE: "Phone call", WHATSAPP: "WhatsApp", EMAIL: "Email" }} noEmpty />
      )}
      {variant === "callback" && (
        <SelectField label="Best time to call" name="bestTime" options={["Morning", "Afternoon", "Evening"]} defaultValue="" error={errors.bestTime} emptyLabel="Any time" />
      )}
      {variant !== "callback" && (
        <TextArea label="Message" name="message" defaultValue={defaultMessage} maxLength={2000} error={errors.message} required />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending={pending} pendingText="Sending..." className="min-w-40">
          {variant === "callback" ? "Request callback" : variant === "enquiry" ? "Send enquiry" : "Send message"}
        </SubmitButton>
        {onCancel && <button type="button" onClick={onCancel} className="min-h-11 rounded border border-line-strong px-4 text-sm hover:bg-subtle">Cancel</button>}
      </div>
      <p className="text-xs text-fg-subtle">We use your details only to reply to you. See our <a href="/privacy" className="underline">Privacy Policy</a>.</p>
    </form>
  );
}
