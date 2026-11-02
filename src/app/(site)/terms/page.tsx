import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Container } from "@/components/ui/Container";
import { DraftNotice } from "@/components/site/DraftNotice";
import { getSiteInfo } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata({ title: "Terms of Use", description: "The terms for using our website, including how car listings, prices and availability should be understood.", path: "/terms" });

export default async function TermsPage() {
  const site = await getSiteInfo();
  return (
    <div className="py-12">
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold">Terms of Use</h1>
        <div className="mt-6"><DraftNotice>Draft template, not legal advice. The dealership must review and adapt it (ideally with a legal adviser) before launch.</DraftNotice></div>
        <div className="mt-8 space-y-6 text-fg-muted">
          <section><h2 className="text-xl font-semibold text-fg">Listings</h2>
            <p className="mt-2">Car details, photos and prices on this website are provided for information and may change. Availability is not guaranteed until confirmed with {site.name}.</p></section>
          <section><h2 className="text-xl font-semibold text-fg">Not an offer of sale</h2>
            <p className="mt-2">A listing or an enquiry does not create a sale agreement. A purchase is only agreed directly with the dealership.</p></section>
          <section><h2 className="text-xl font-semibold text-fg">Errors</h2>
            <p className="mt-2">We try to keep information accurate. If you notice a mistake, please tell us.</p></section>
        </div>
      </Container>
    </div>
  );
}
