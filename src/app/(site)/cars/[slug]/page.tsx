import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { CarGallery } from "@/components/cars/CarGallery";
import { CarBadges } from "@/components/cars/CarBadges";
import { ContactActions } from "@/components/cars/ContactActions";
import { MobileContactBar } from "@/components/cars/MobileContactBar";
import { CarEnquiryPanel } from "@/components/forms/CarEnquiryPanel";
import { whatsappHref } from "@/lib/contact";
import { getCarBySlug } from "@/lib/cars";
import { getSiteInfo } from "@/lib/site";
import { carTitle, formatKm, formatPrice } from "@/lib/format";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, carJsonLd, pageMetadata, truncate } from "@/lib/seo";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [car, site] = await Promise.all([getCarBySlug((await params).slug), getSiteInfo()]);
  if (!car) return { title: "Car not found", robots: { index: false, follow: false } };
  const title = carTitle(car);
  const facts = [formatPrice(car.price), formatKm(car.mileage), car.fuelType, car.transmission, car.location].filter(Boolean).join(" \u00b7 ");
  return pageMetadata({
    title,
    description: `${title} for sale at ${site.name}. ${facts}. View photos, specifications and enquire online.`,
    path: `/cars/${car.slug}`,
    image: car.images[0] ? { url: car.images[0].imageUrl, alt: `${title} - front view` } : undefined,
    // Sample data is never indexed.
    noindex: car.isDemo,
  });
}

export default async function CarPage({ params }: Props) {
  const { slug } = await params;
  const [car, site] = await Promise.all([getCarBySlug(slug), getSiteInfo()]);
  if (!car) notFound();

  const title = carTitle(car);
  const waMessage = `Hello ${site.name}, I am interested in the ${title}${car.stockId ? ` (Stock ID ${car.stockId})` : ""}. Is it still available?`;
  const specs: [string, string | number | null][] = [
    ["Make", car.make], ["Model", car.model], ["Variant", car.variant], ["Year", car.year],
    ["Registration year", car.registrationYear], ["Mileage", formatKm(car.mileage)], ["Fuel", car.fuelType],
    ["Transmission", car.transmission], ["Body type", car.bodyType], ["Engine", car.engine], ["Colour", car.color],
    ["Owners", car.owners], ["Insurance", car.insurance], ["Location", car.location], ["Stock ID", car.stockId],
  ];

  return (
    <div className="pt-10 md:pb-10">
      {!car.isDemo && (
        <JsonLd data={[
          carJsonLd({ ...car, title, images: car.images.map((i) => i.imageUrl) }, site.name),
          breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Cars", path: "/cars" }, { name: title, path: `/cars/${car.slug}` }]),
        ]} />
      )}
      <Container>
        <nav aria-label="Breadcrumb" className="text-sm text-fg-subtle">
          <ol className="flex flex-wrap items-center gap-x-2">
            <li><Link href="/" className="inline-flex min-h-11 items-center underline hover:text-fg">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/cars" className="inline-flex min-h-11 items-center underline hover:text-fg">Cars</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">{truncate(title, 60)}</li>
          </ol>
        </nav>
        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <CarGallery images={car.images.map((i) => ({ id: i.id, imageUrl: i.imageUrl }))} title={title} />
          <div>
            <CarBadges availability={car.availability} isDemo={car.isDemo} />
            <h1 className="mt-3 text-3xl font-bold leading-tight">{title}</h1>
            <p className="mt-3 text-3xl font-bold">{formatPrice(car.price)}</p>
            {car.isDemo && (
              <p role="note" className="mt-4 rounded border border-sky-300 bg-sky-50 px-3 py-2 text-sm text-sky-900">
                Demo vehicle for preview only - not real stock.
              </p>
            )}
            <div className="mt-6 space-y-4">
              {car.availability === "SOLD" ? (
                <p className="text-fg-muted">This car has been sold. <Link href="/cars" className="underline">See available cars</Link>.</p>
              ) : (
                <>
                  <CarEnquiryPanel
                    carId={car.id} carTitle={title}
                    whatsappUrl={site.whatsapp ? whatsappHref(site.whatsapp, waMessage) : null}
                  />
                  <ContactActions site={site} message={waMessage} />
                </>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section aria-labelledby="specs">
            <h2 id="specs" className="text-xl font-semibold">Specifications</h2>
            <dl className="mt-4 divide-y divide-line rounded-lg border border-line">
              {specs.filter(([, v]) => v !== null && v !== "").map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="text-fg-subtle">{k}</dt><dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <div className="space-y-10">
            {car.features.length > 0 && (
              <section aria-labelledby="features">
                <h2 id="features" className="text-xl font-semibold">Features</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {car.features.map((f) => <li key={f.id} className="rounded-full border border-line-strong px-3 py-1 text-sm">{f.feature}</li>)}
                </ul>
              </section>
            )}
            {car.description && (
              <section aria-labelledby="about">
                <h2 id="about" className="text-xl font-semibold">About this car</h2>
                <p className="mt-4 whitespace-pre-line text-fg-muted">{car.description}</p>
              </section>
            )}
          </div>
        </div>
      </Container>
      {car.availability !== "SOLD" && <MobileContactBar site={site} message={waMessage} />}
    </div>
  );
}
