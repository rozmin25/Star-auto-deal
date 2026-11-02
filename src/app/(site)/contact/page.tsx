import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Container } from "@/components/ui/Container";
import { ContactActions } from "@/components/cars/ContactActions";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { whatsappHref } from "@/lib/contact";
import { getSiteInfo } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata({ title: "Contact Us", description: "Contact our dealership by phone, WhatsApp or the online form. Ask about a car, request a callback, and find our address and opening hours.", path: "/contact" });

export default async function ContactPage() {
  const site = await getSiteInfo();
  return (
    <div className="py-12">
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold">Contact {site.name}</h1>
        <div className="mt-6"><ContactActions site={site} message={`Hello ${site.name}, I have a question.`} /></div>
        <section aria-labelledby="send-message" className="mt-10 rounded-lg border border-line bg-card p-5 sm:p-6">
          <h2 id="send-message" className="mb-4 text-xl font-semibold">Send us a message</h2>
          <EnquiryForm variant="contact" whatsappUrl={site.whatsapp ? whatsappHref(site.whatsapp, `Hello ${site.name}, I have a question.`) : null} />
        </section>
        <dl className="mt-10 space-y-6 text-sm">
          {site.address && (
            <div>
              <dt className="text-fg-subtle">Address</dt>
              <dd className="mt-1 text-base">{site.address}</dd>
              {site.mapsUrl && <dd className="mt-1"><a href={site.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline">Open in Maps</a></dd>}
            </div>
          )}
          {site.email && <div><dt className="text-fg-subtle">Email</dt><dd className="mt-1 text-base"><a href={`mailto:${site.email}`} className="inline-flex min-h-11 items-center underline">{site.email}</a></dd></div>}
          {site.hours.length > 0 && (
            <div>
              <dt className="text-fg-subtle">Opening hours</dt>
              {site.hours.map((h) => <dd key={h.label + h.value} className="mt-1 text-base">{h.label ? `${h.label}: ` : ""}{h.value}</dd>)}
            </div>
          )}
          <div>
            <dt className="text-fg-subtle">Instagram</dt>
            <dd className="mt-1 text-base"><a href={site.instagramUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline">@star.autodeal</a></dd>
          </div>
        </dl>
      </Container>
    </div>
  );
}
