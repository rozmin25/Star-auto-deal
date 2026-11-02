"use client";
import { useState } from "react";
import { Card, Checkbox, FormMessage, SubmitButton, TextArea, TextField, useServerForm } from "@/components/admin/ui";
import { changePasswordAction } from "@/server/actions/auth";
import { saveBusinessInfoAction, saveContactInfoAction, saveHomepageAction, saveHoursAction, saveSocialLinksAction } from "@/server/actions/settings";

type FE = Record<string, string> | undefined;
const wrap = (children: React.ReactNode) => <Card className="max-w-2xl space-y-4">{children}</Card>;

export function BusinessForm({ v }: { v: { businessName: string; address: string; mapsUrl: string } }) {
  const { state: s, pending, onSubmit } = useServerForm(saveBusinessInfoAction);
  const e: FE = s?.fieldErrors;
  return <form onSubmit={onSubmit}>{wrap(<>
    <FormMessage state={s} />
    <TextField label="Business name" name="businessName" defaultValue={v.businessName} error={e?.businessName} required />
    <TextArea label="Showroom address" name="address" defaultValue={v.address} error={e?.address} required />
    <TextField label="Google Maps link" name="mapsUrl" type="url" defaultValue={v.mapsUrl} error={e?.mapsUrl} hint="Optional. Open your location in Google Maps, press Share, and paste the link." placeholder="https://maps.app.goo.gl/..." />
    <SubmitButton pending={pending}>Save</SubmitButton>
  </>)}</form>;
}

export function ContactForm({ v }: { v: { phone: string; whatsapp: string; email: string } }) {
  const { state: s, pending, onSubmit } = useServerForm(saveContactInfoAction);
  const e: FE = s?.fieldErrors;
  return <form onSubmit={onSubmit}>{wrap(<>
    <FormMessage state={s} />
    <TextField label="Phone number" name="phone" type="tel" defaultValue={v.phone} error={e?.phone} hint="Shown on the website and used for the Call button." placeholder="+91 98765 43210" required />
    <TextField label="WhatsApp number" name="whatsapp" type="tel" defaultValue={v.whatsapp} error={e?.whatsapp} hint="Include the country code, e.g. +91 98765 43210." required />
    <TextField label="Email address" name="email" type="email" defaultValue={v.email} error={e?.email} hint="Shown on the website. Enquiry notifications will also go here." required />
    <SubmitButton pending={pending}>Save</SubmitButton>
  </>)}</form>;
}

export function SocialForm({ v }: { v: { instagramUrl: string; links: { label: string; url: string }[] } }) {
  const { state: s, pending, onSubmit } = useServerForm(saveSocialLinksAction);
  const [rows, setRows] = useState(v.links.length ? v.links : [{ label: "", url: "" }]);
  const e: FE = s?.fieldErrors;
  return <form onSubmit={onSubmit}>{wrap(<>
    <FormMessage state={s} />
    <TextField label="Instagram link" name="instagramUrl" type="url" defaultValue={v.instagramUrl} error={e?.instagramUrl} required />
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium text-fg-muted">Other social links (optional)</legend>
      {rows.map((r, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
          <TextField label="Name" name="extraLabel" defaultValue={r.label} placeholder="Facebook" />
          <TextField label="Link" name="extraUrl" type="url" defaultValue={r.url} placeholder="https://..." />
          <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="min-h-11 self-end rounded border border-line-strong px-3 text-sm hover:bg-subtle" aria-label={`Remove link ${i + 1}`}>Remove</button>
        </div>
      ))}
      {e?.socialLinks && <p role="alert" className="text-xs text-red-700">{e.socialLinks}</p>}
      {rows.length < 8 && <button type="button" onClick={() => setRows([...rows, { label: "", url: "" }])} className="min-h-11 rounded border border-line-strong px-4 text-sm hover:bg-subtle">Add another link</button>}
    </fieldset>
    <SubmitButton pending={pending}>Save</SubmitButton>
  </>)}</form>;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function HoursForm({ v }: { v: { label: string; value: string }[] }) {
  const { state: s, pending, onSubmit } = useServerForm(saveHoursAction);
  const e: FE = s?.fieldErrors;
  const byLabel = new Map(v.map((r) => [r.label, r.value]));
  return <form onSubmit={onSubmit}>{wrap(<>
    <FormMessage state={s} />
    <p className="text-sm text-fg-subtle">Type the hours for each day, e.g. <em>10:00 AM - 7:00 PM</em> or <em>Closed</em>. Leave a day empty to hide it.</p>
    {DAYS.map((d) => (
      <div key={d} className="grid items-end gap-2 sm:grid-cols-[8rem_1fr]">
        <input type="hidden" name="hoursLabel" value={d} />
        <span className="pb-3 text-sm font-medium text-fg-muted">{d}</span>
        <TextField label={`${d} hours`} name="hoursValue" defaultValue={byLabel.get(d) ?? ""} className="[&>span:first-child]:sr-only" />
      </div>
    ))}
    <div className="grid items-end gap-2 sm:grid-cols-[8rem_1fr]">
      <input type="hidden" name="hoursLabel" value="" />
      <span className="pb-3 text-sm font-medium text-fg-muted">Note</span>
      <TextField label="Note" name="hoursValue" defaultValue={byLabel.get("") ?? ""} placeholder="e.g. Open on public holidays by appointment" className="[&>span:first-child]:sr-only" />
    </div>
    {e?.hours && <p role="alert" className="text-xs text-red-700">{e.hours}</p>}
    <SubmitButton pending={pending}>Save</SubmitButton>
  </>)}</form>;
}

export function HomepageForm({ v }: { v: { headline: string; subheadline: string; showSoldCars: boolean } }) {
  const { state: s, pending, onSubmit } = useServerForm(saveHomepageAction);
  const e: FE = s?.fieldErrors;
  return <form onSubmit={onSubmit}>{wrap(<>
    <FormMessage state={s} />
    <TextField label="Homepage headline" name="homepageHeadline" defaultValue={v.headline} error={e?.homepageHeadline} placeholder="Leave empty for the default headline" maxLength={120} />
    <TextArea label="Homepage description" name="homepageSubheadline" defaultValue={v.subheadline} error={e?.homepageSubheadline} placeholder="Leave empty for the default text" maxLength={300} />
    <Checkbox label="Show sold cars in the public inventory" name="showSoldCars" defaultChecked={v.showSoldCars} hint="When on, sold cars stay listed with a SOLD badge. When off, they disappear from the car list (their pages still open, marked SOLD)." />
    <SubmitButton pending={pending}>Save</SubmitButton>
  </>)}</form>;
}

export function PasswordForm() {
  const { state: s, pending, onSubmit } = useServerForm(changePasswordAction, { resetOnSuccess: true });
  const e: FE = s?.fieldErrors;
  return <form onSubmit={onSubmit}>{wrap(<>
    <FormMessage state={s} />
    <TextField label="Current password" name="currentPassword" type="password" autoComplete="current-password" error={e?.currentPassword} required />
    <TextField label="New password" name="newPassword" type="password" autoComplete="new-password" error={e?.newPassword} hint="At least 12 characters." required />
    <TextField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" error={e?.confirmPassword} required />
    <SubmitButton pending={pending} pendingText="Changing...">Change password</SubmitButton>
  </>)}</form>;
}
