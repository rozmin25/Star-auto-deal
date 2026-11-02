import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CarForm } from "@/components/admin/CarForm";
import { ImageManager } from "@/components/admin/ImageManager";
import { Card } from "@/components/admin/ui";
import { CarBadges } from "@/components/cars/CarBadges";
import { requireAdminPage } from "@/lib/auth/guard";
import { carTitle } from "@/lib/format";
import { getAdminCar } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Edit car" };
type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function EditCar({ params, searchParams }: Props) {
  await requireAdminPage();
  const { id } = await params;
  const sp = await searchParams;
  const car = await getAdminCar(id);
  if (!car) notFound();
  const title = carTitle(car);
  const s = (n: number | null) => (n === null ? "" : String(n));
  const photoErrors = Number(sp.photoErrors) || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <CarBadges availability={car.availability} isDemo={car.isDemo} className="mt-2" />
        </div>
        <div className="flex gap-3 text-sm">
          <Link href={`/cars/${car.slug}`} target="_blank" className="underline text-fg-muted">View on website</Link>
          <Link href="/admin/cars" className="underline text-fg-muted">Back to all cars</Link>
        </div>
      </div>

      {sp.created && <p role="status" className="rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Car saved and live on the website.</p>}
      {photoErrors > 0 && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{photoErrors} photo{photoErrors === 1 ? "" : "s"} could not be uploaded. You can add {photoErrors === 1 ? "it" : "them"} again below.</p>}

      <Card>
        <h2 className="mb-4 text-lg font-semibold">Photos</h2>
        <ImageManager carId={car.id} title={title} images={car.images.map((i) => ({ id: i.id, imageUrl: i.imageUrl }))} />
      </Card>

      <CarForm
        mode="edit" carId={car.id}
        initial={{
          make: car.make, model: car.model, variant: car.variant ?? "", year: String(car.year), price: String(car.price), mileage: String(car.mileage),
          fuelType: car.fuelType, transmission: car.transmission, bodyType: car.bodyType, engine: car.engine ?? "", color: car.color ?? "",
          registrationYear: s(car.registrationYear), owners: s(car.owners), insurance: car.insurance ?? "", description: car.description ?? "",
          location: car.location ?? "", availability: car.availability, featured: car.featured, stockId: car.stockId ?? "",
          features: car.features.map((f) => f.feature).join("\n"),
        }}
      />
    </div>
  );
}
