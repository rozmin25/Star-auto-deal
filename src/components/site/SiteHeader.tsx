import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/site/Logo";
import { MobileNav } from "@/components/site/MobileNav";
import type { SiteInfo } from "@/lib/site";
import { telHref, whatsappHref } from "@/lib/contact";

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/cars", label: "Cars" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQs" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ site }: { site: SiteInfo }) {
  // The CTA only appears when real contact details exist; never a dead button.
  const actions: { href: string; label: string; external?: boolean }[] = [];
  if (site.whatsapp) actions.push({ href: whatsappHref(site.whatsapp, `Hello ${site.name}, I would like to enquire about a car.`), label: "WhatsApp us", external: true });
  if (site.phone) actions.push({ href: telHref(site.phone), label: "Call us" });

  return (
    <header className="relative border-b border-line bg-card">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" className="inline-flex min-h-11 min-w-0 items-center"><Logo name={site.name} size="md" /></Link>
        <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm text-fg-muted hover:text-fg">{l.label}</Link>
          ))}
          {actions[0] && (
            <a
              href={actions[0].href}
              {...(actions[0].external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="rounded bg-accent px-4 py-2 text-sm font-semibold hover:bg-accent-dark text-white"
            >
              {actions[0].label}
            </a>
          )}
        </nav>
        <MobileNav links={NAV_LINKS} actions={actions} />
      </Container>
    </header>
  );
}
