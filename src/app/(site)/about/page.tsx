import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { getSiteInfo } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata({
  title: "About Us",
  description: "Get to know Star Auto Deal, explore our pre-owned car collection in Vadodara, and find out how to enquire about a vehicle.",
  path: "/about",
});

export default async function AboutPage() {
  const site = await getSiteInfo();

  return (
    <div className="py-12 sm:py-16">
      <Container className="max-w-4xl">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
            Get to know us
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            About {site.name}
          </h1>
          <p className="mt-5 text-lg leading-8 text-fg-muted">
            {site.name} is a pre-owned car dealership based in Vadodara, Gujarat.
            We aim to make finding your next car a simple, convenient and enjoyable
            experience.
          </p>
          <p className="mt-4 leading-7 text-fg-muted">
            We believe choosing a car is an important decision. That is why we
            make it easier for customers to explore our available vehicles, view
            photographs, check important details and enquire about the cars they
            are interested in.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <section className="rounded-xl border border-line bg-card p-6">
            <h2 className="text-xl font-semibold">What We Do</h2>
            <p className="mt-3 leading-7 text-fg-muted">
              At {site.name}, we offer customers an opportunity to explore our
              available pre-owned car collection and find a vehicle that matches
              their preferences and budget.
            </p>
            <p className="mt-3 leading-7 text-fg-muted">
              Through our website and social media presence, we keep customers
              connected with our latest car listings and provide an easy way to
              get in touch for enquiries.
            </p>
          </section>

          <section className="rounded-xl border border-line bg-card p-6">
            <h2 className="text-xl font-semibold">Our Approach</h2>
            <p className="mt-3 leading-7 text-fg-muted">
              We value clear communication, customer convenience and helping
              buyers make informed decisions. Whether you are browsing our latest
              collection or interested in a particular car, we are here to assist
              you with your enquiry.
            </p>
          </section>
        </div>

        <section className="mt-8 rounded-xl border border-line bg-subtle p-6 sm:p-8">
          <h2 className="text-2xl font-semibold">Find Your Next Car with {site.name}</h2>
          <p className="mt-3 max-w-2xl leading-7 text-fg-muted">
            Explore our latest collection and get in touch with us to know more
            about an available vehicle.
          </p>
          <p className="mt-5 font-semibold text-fg">
            {site.name} – Your next journey starts here.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/cars"
              className="inline-flex min-h-11 items-center rounded bg-accent px-6 font-semibold text-white hover:bg-accent-dark"
            >
              Browse Cars
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center rounded border border-line-strong px-6 font-semibold hover:bg-card"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </Container>
    </div>
  );
}
