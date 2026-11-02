"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Card, Checkbox, SelectField, TextArea, TextField } from "@/components/admin/ui";
import { PendingPhotos, type Pending } from "@/components/admin/PendingPhotos";
import { uploadCarImage } from "@/lib/client/images";
import { AVAILABILITIES, BODY_TYPES, FUEL_TYPES, TRANSMISSIONS } from "@/lib/validation/car";
import { createCarAction, updateCarAction } from "@/server/actions/cars";

export type CarFormValues = {
  make: string; model: string; variant: string; year: string; price: string; mileage: string; fuelType: string; transmission: string;
  bodyType: string; engine: string; color: string; registrationYear: string; owners: string; insurance: string; description: string;
  location: string; availability: string; featured: boolean; stockId: string; features: string;
};
export const EMPTY_CAR: CarFormValues = {
  make: "", model: "", variant: "", year: "", price: "", mileage: "", fuelType: "", transmission: "", bodyType: "", engine: "", color: "",
  registrationYear: "", owners: "", insurance: "", description: "", location: "", availability: "AVAILABLE", featured: false, stockId: "", features: "",
};

export function CarForm({ mode, carId, initial }: { mode: "create" | "edit"; carId?: string; initial: CarFormValues }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<Pending[]>([]);
  const v = initial;
  const e = (k: string) => errors[k];

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setBusy(true); setErrors({}); setFormError(null); setSuccess(null);
    const fd = new FormData(ev.currentTarget);
    const fail = (res: { error: string; fieldErrors?: Record<string, string> }) => {
      setErrors(res.fieldErrors ?? {}); setFormError(res.error); setBusy(false);
      document.getElementById("form-top")?.scrollIntoView({ behavior: "smooth" });
    };
    if (mode === "edit") {
      const res = await updateCarAction(carId!, fd);
      if (!res.ok) return fail(res);
      setSuccess("Changes saved. They are live on the website."); setBusy(false); router.refresh();
      return;
    }

    // Create: the car exists once saved, so its photos are uploaded next, in the chosen order.
    const created = await createCarAction(fd);
    if (!created.ok) return fail(created);
    const newId = created.id;
    const failed: string[] = [];
    for (let i = 0; i < photos.length; i++) {
      setProgress(`Uploading photo ${i + 1} of ${photos.length}...`);
      try { await uploadCarImage(newId, photos[i].file); } catch (err) { failed.push((err as Error).message); }
    }
    router.push(`/admin/cars/${newId}/edit?created=1${failed.length ? "&photoErrors=" + failed.length : ""}`);
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-6" noValidate>
      <div id="form-top" />
      {formError && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{formError}</p>}
      {success && <p role="status" className="rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{success}</p>}

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">Basic information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Make" name="make" defaultValue={v.make} error={e("make")} placeholder="e.g. Toyota" required />
          <TextField label="Model" name="model" defaultValue={v.model} error={e("model")} placeholder="e.g. Fortuner" required />
          <TextField label="Variant" name="variant" defaultValue={v.variant} error={e("variant")} placeholder="e.g. 2.8 4x4 AT" />
          <TextField label="Year" name="year" type="number" inputMode="numeric" defaultValue={v.year} error={e("year")} required />
          <TextField label="Price" name="price" type="number" inputMode="numeric" defaultValue={v.price} error={e("price")} hint="Whole number, no commas" required />
        </div>
        <TextArea label="Description" name="description" defaultValue={v.description} error={e("description")} />
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">Specifications</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Mileage (km)" name="mileage" type="number" inputMode="numeric" defaultValue={v.mileage} error={e("mileage")} required />
          <SelectField label="Fuel" name="fuelType" options={FUEL_TYPES} defaultValue={v.fuelType} error={e("fuelType")} />
          <SelectField label="Transmission" name="transmission" options={TRANSMISSIONS} defaultValue={v.transmission} error={e("transmission")} />
          <SelectField label="Body type" name="bodyType" options={BODY_TYPES} defaultValue={v.bodyType} error={e("bodyType")} />
          <TextField label="Engine" name="engine" defaultValue={v.engine} error={e("engine")} placeholder="e.g. 2.8L diesel" />
          <TextField label="Colour" name="color" defaultValue={v.color} error={e("color")} />
          <TextField label="Registration year" name="registrationYear" type="number" inputMode="numeric" defaultValue={v.registrationYear} error={e("registrationYear")} />
          <TextField label="Number of owners" name="owners" type="number" inputMode="numeric" defaultValue={v.owners} error={e("owners")} />
          <TextField label="Insurance" name="insurance" defaultValue={v.insurance} error={e("insurance")} placeholder="e.g. Valid till Dec 2026" />
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">Additional</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Location" name="location" defaultValue={v.location} error={e("location")} />
          <TextField label="Stock ID" name="stockId" defaultValue={v.stockId} error={e("stockId")} hint="Optional. Must be unique." />
          <label className="block text-sm font-medium text-fg-muted">Availability
            <select name="availability" defaultValue={v.availability} className="mt-1 min-h-11 w-full rounded border border-line-strong bg-card px-3 text-sm">
              {AVAILABILITIES.map((a) => <option key={a} value={a}>{a.charAt(0) + a.slice(1).toLowerCase()}</option>)}
            </select>
          </label>
          <div className="flex items-end pb-2"><Checkbox label="Featured on the homepage" name="featured" defaultChecked={v.featured} /></div>
        </div>
        <TextArea label="Features" name="features" defaultValue={v.features} error={e("features")} hint="One per line, e.g. Sunroof" />
      </Card>

      {mode === "create" && (
        <Card><PendingPhotos items={photos} onChange={setPhotos} disabled={busy} /></Card>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center rounded bg-accent px-8 text-sm font-semibold hover:bg-accent-dark disabled:opacity-60 text-white">
          {busy ? (progress ?? "Saving...") : mode === "create" ? "Save car" : "Save changes"}
        </button>
        {progress && <span role="status" className="text-sm text-fg-muted">{progress}</span>}
      </div>
    </form>
  );
}
