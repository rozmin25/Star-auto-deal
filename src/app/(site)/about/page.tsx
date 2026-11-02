import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { DraftNotice } from "@/components/site/DraftNotice";
import { getSiteInfo } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata({ title: "About Us", description: "Learn about our pre-owned car dealership, browse the cars we currently have in stock, and get in touch by phone or WhatsApp.", path: "/about" });

export default async function AboutPage() {
  const site = await getSiteInfo();
  return (
    <div className="py-12">
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold">About {site.name}</h1>
        <div className="mt-6"><DraftNotice>Placeholder text: the dealership&apos;s own story, history and team details will be added once provided.</DraftNotice></div>
        <div className="mt-8 space-y-4 text-fg-muted">
          <p>{site.name} is an automobile dealership. This website lists the cars we currently have, with photos and full details for each one.</p>
          <p>If you see a car you like, contact us by phone or WhatsApp, or visit us in person.</p>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/cars" className="inline-flex min-h-11 items-center rounded bg-accent px-6 font-semibold hover:bg-accent-dark text-white">Browse Cars</Link>
          <Link href="/contact" className="inline-flex min-h-11 items-center rounded border border-line-strong px-6 font-semibold hover:bg-subtle">Contact Us</Link>
        </div>
      </Container>
    </div>
  );
}
