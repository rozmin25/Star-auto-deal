import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { CarCard } from "@/components/cars/CarCard";
import { ContactActions } from "@/components/cars/ContactActions";
import { HeroArt } from "@/components/home/HeroArt";
import { WhyChooseUs } from "@/components/home/WhyChooseUs";
import { FaqList } from "@/components/faq/FaqList";
import { getPublishedFaqs } from "@/lib/faqs";
import { getFeaturedCars, getFilterOptions } from "@/lib/cars";
import { getSiteInfo } from "@/lib/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { dealerJsonLd, pageMetadata, websiteJsonLd } from "@/lib/seo";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteInfo();
  return pageMetadata({
    absoluteTitle: `${site.name} | Pre-owned cars for sale`,
    description: site.homepageSubheadline ?? `Browse pre-owned cars at ${site.name}. See photos, prices and full details for every car, then enquire by phone, WhatsApp or the online form.`,
    path: "/",
  });
}

export default async function Home() {
  const [site, featured, options, faqs] = await Promise.all([getSiteInfo(), getFeaturedCars(), getFilterOptions(false), getPublishedFaqs(5)]);
  const showingDemo = featured.some((c) => c.isDemo);

  return (
    <div>
      <JsonLd data={[dealerJsonLd(site), websiteJsonLd(site.name)]} />
      <section className="border-b border-line bg-gradient-to-b from-card to-surface py-16 sm:py-24">
        <Container className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{site.homepageHeadline ?? `Find your next car at ${site.name}`}</h1>
            <p className="mt-4 max-w-xl text-lg text-fg-muted">{site.homepageSubheadline ?? "Browse our current stock of pre-owned cars, check the details, and get in touch when you find the right one."}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/cars" className="inline-flex min-h-11 items-center rounded bg-accent px-6 font-semibold hover:bg-accent-dark text-white">Browse Cars</Link>
              <Link href="/contact" className="inline-flex min-h-11 items-center rounded border border-line-strong px-6 font-semibold hover:bg-subtle">Contact Us</Link>
            </div>
          </div>
          <HeroArt className="w-full" />
        </Container>
      </section>

      {options.bodyTypes.length > 0 && (
        <section className="py-12">
          <Container>
            <h2 className="text-xl font-semibold">Browse by body type</h2>
            <ul className="mt-4 flex flex-wrap gap-3">
              {options.bodyTypes.map((b) => (
                <li key={b}>
                  <Link href={`/cars?bodyType=${encodeURIComponent(b)}`} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-sm hover:bg-subtle">{b}</Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      <section className="py-8">
        <Container>
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold">Featured cars</h2>
            <Link href="/cars" className="inline-flex min-h-11 items-center text-sm text-fg-muted underline hover:text-fg">View all</Link>
          </div>
          {showingDemo && (
            <p role="note" className="mt-3 rounded border border-sky-300 bg-sky-50 px-3 py-2 text-sm text-sky-900">
              Demo vehicles shown for preview only - not real {site.name} stock.
            </p>
          )}
          {featured.length === 0 ? (
            <p className="mt-6 text-fg-muted">New stock is coming soon. Check back shortly.</p>
          ) : (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((c) => <CarCard key={c.id} car={c} />)}
            </div>
          )}
        </Container>
      </section>

      <WhyChooseUs />

      {faqs.length > 0 && (
        <section className="py-8" aria-labelledby="faq-heading">
          <Container className="max-w-3xl">
            <div className="flex items-end justify-between gap-4">
              <h2 id="faq-heading" className="text-2xl font-semibold">Frequently asked questions</h2>
              <Link href="/faq" className="inline-flex min-h-11 items-center text-sm text-fg-muted underline hover:text-fg">All FAQs</Link>
            </div>
            <div className="mt-6"><FaqList items={faqs} /></div>
          </Container>
        </section>
      )}

      <section className="pb-8">
        <Container>
          <div className="rounded-lg border border-line bg-card p-8">
            <h2 className="text-2xl font-semibold">Looking for something specific?</h2>
            <p className="mt-2 text-fg-muted">Tell us what you need and we will help you find it.</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <ContactActions site={site} message={`Hello ${site.name}, I am looking for a car.`} />
              <Link href="/contact" className="inline-flex min-h-11 items-center rounded border border-line-strong px-5 text-sm font-semibold hover:bg-subtle">Contact page</Link>
              <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded border border-line-strong px-5 text-sm font-semibold hover:bg-subtle">Instagram</a>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
