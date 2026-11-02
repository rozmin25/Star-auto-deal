import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { ContactActions } from "@/components/cars/ContactActions";
import { FaqList } from "@/components/faq/FaqList";
import { JsonLd } from "@/components/seo/JsonLd";
import { getPublishedFaqs } from "@/lib/faqs";
import { faqJsonLd, pageMetadata } from "@/lib/seo";
import { getSiteInfo } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata({
  title: "Frequently Asked Questions",
  description: "Answers to common questions about our cars, prices, availability, visiting us and how to get in touch.",
  path: "/faq",
});

export default async function FaqPage() {
  const [site, faqs] = await Promise.all([getSiteInfo(), getPublishedFaqs()]);
  return (
    <div className="py-12">
      {faqs.length > 0 && <JsonLd data={faqJsonLd(faqs)} />}
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold">Frequently asked questions</h1>
        <p className="mt-3 text-fg-muted">Quick answers about our cars and how to reach us.</p>
        <div className="mt-8">
          {faqs.length > 0 ? <FaqList items={faqs} /> : <p className="rounded-lg border border-line bg-card p-6 text-fg-muted">Questions and answers will appear here soon.</p>}
        </div>
        <section aria-labelledby="still" className="mt-12 rounded-lg border border-line bg-card p-6">
          <h2 id="still" className="text-xl font-semibold">Still have a question?</h2>
          <p className="mt-2 text-fg-muted">Ask us directly and we will help.</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <ContactActions site={site} message={`Hello ${site.name}, I have a question.`} />
            <Link href="/contact" className="inline-flex min-h-11 items-center rounded border border-line-strong px-5 text-sm font-semibold hover:bg-subtle">Contact page</Link>
          </div>
        </section>
      </Container>
    </div>
  );
}
