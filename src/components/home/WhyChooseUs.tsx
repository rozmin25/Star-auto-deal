import { Container } from "@/components/ui/Container";

// General, verifiable statements about how this website works; no claims about awards, years, warranties or reviews.
const ITEMS = [
  { title: "Quality Cars", text: "Every listing shows photos, mileage, ownership and key specifications so you can judge a car before you visit." },
  { title: "Transparent Pricing", text: "The asking price is displayed upfront on every car page." },
  { title: "Trusted Service", text: "Ask us anything about a car before you decide, in person or by message." },
  { title: "Customer Support", text: "Reach the team by phone or WhatsApp whenever you have a question." },
  { title: "Easy Enquiry", text: "Found a car you like? Contact us straight from its page." },
];

export function WhyChooseUs() {
  return (
    <section className="py-16" aria-labelledby="why">
      <Container>
        <h2 id="why" className="text-2xl font-semibold">Why choose us</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {ITEMS.map((i) => (
            <li key={i.title} className="rounded-lg border border-line bg-card p-5">
              <h3 className="font-semibold">{i.title}</h3>
              <p className="mt-2 text-sm text-fg-muted">{i.text}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
