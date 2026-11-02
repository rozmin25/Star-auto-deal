import Image from "next/image";
import Link from "next/link";
import type { CarCardData } from "@/lib/cars";
import { carTitle, formatKm, formatPrice } from "@/lib/format";
import { CarBadges } from "@/components/cars/CarBadges";

export function CarPhoto({ url, alt, priority = false }: { url?: string; alt: string; priority?: boolean }) {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-subtle">
      {url ? (
        <Image src={url} alt={alt} fill priority={priority} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover" />
      ) : (
        <div className="grid h-full place-items-center text-sm text-fg-subtle">Photos coming soon</div>
      )}
    </div>
  );
}

export function CarCard({ car, headingLevel = "h3" }: { car: CarCardData; headingLevel?: "h2" | "h3" }) {
  const title = carTitle(car);
  const Heading = headingLevel;
  return (
    <article className="group overflow-hidden rounded-lg border border-line bg-card transition-colors hover:border-fg-subtle">
      <Link href={`/cars/${car.slug}`} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
        <div className="relative">
          <CarPhoto url={car.images[0]?.imageUrl} alt={title} />
          <CarBadges availability={car.availability} isDemo={car.isDemo} className="absolute left-3 top-3" />
        </div>
        <div className="p-4">
          <Heading className="font-semibold leading-snug">{title}</Heading>
          <p className="mt-1 text-xl font-bold text-fg">{formatPrice(car.price)}</p>
          <p className="mt-2 text-sm text-fg-subtle">
            {[formatKm(car.mileage), car.fuelType, car.transmission].join(" \u00b7 ")}
          </p>
          <p className="mt-3 text-sm font-semibold text-accent-text group-hover:underline">View details &rarr;</p>
        </div>
      </Link>
    </article>
  );
}
