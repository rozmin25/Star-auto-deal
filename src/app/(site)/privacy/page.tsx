import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Container } from "@/components/ui/Container";
import { DraftNotice } from "@/components/site/DraftNotice";
import { getSiteInfo } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata({ title: "Privacy Policy", description: "How we collect, use and protect the details you share with us when you enquire about a car or contact the dealership.", path: "/privacy" });

export default async function PrivacyPage() {
  const site = await getSiteInfo();
  return (
    <div className="py-12">
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold">Privacy Policy</h1>
        <div className="mt-6"><DraftNotice>Draft template, not legal advice. The dealership must review and adapt it (ideally with a legal adviser) before launch.</DraftNotice></div>
        <div className="mt-8 space-y-6 text-fg-muted">
          <section><h2 className="text-xl font-semibold text-fg">What we collect</h2>
            <p className="mt-2">When you send an enquiry or contact request, we collect the details you enter: your name, phone number, email address, the car you are interested in, and your message.</p></section>
          <section><h2 className="text-xl font-semibold text-fg">How we use it</h2>
            <p className="mt-2">We use your details only to reply to your enquiry and follow up about the car you asked about.</p></section>
          <section><h2 className="text-xl font-semibold text-fg">Cookies</h2>
            <p className="mt-2">The public website does not use advertising or tracking cookies. A secure session cookie is used only when staff sign in to the admin area.</p></section>
          <section><h2 className="text-xl font-semibold text-fg">Third parties</h2>
            <p className="mt-2">Images are served through an image-hosting service, and enquiry notifications are sent through an email service. Links to WhatsApp and Instagram open those services, which have their own privacy policies.</p></section>
          <section><h2 className="text-xl font-semibold text-fg">Contact</h2>
            <p className="mt-2">To ask about or request deletion of your data, contact {site.name}{site.email ? ` at ${site.email}` : ""}{site.phone ? ` or ${site.phone}` : ""}.</p></section>
        </div>
      </Container>
    </div>
  );
}
