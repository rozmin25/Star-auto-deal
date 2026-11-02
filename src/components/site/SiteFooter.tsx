import Link from "next/link";
import { Logo } from "@/components/site/Logo";
import { Container } from "@/components/ui/Container";
import { NAV_LINKS } from "@/components/site/SiteHeader";
import type { SiteInfo } from "@/lib/site";
import { telHref, whatsappHref } from "@/lib/contact";

export function SiteFooter({ site }: { site: SiteInfo }) {
  return (
    <footer className="mt-24 border-t border-line bg-card py-12 text-sm text-fg-muted">
      <Container className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link href="/" className="inline-flex"><Logo name={site.name} size="md" tagline={null} /></Link>
          <p className="mt-3">Pre-owned cars.</p>
          <a
            href={site.instagramUrl} target="_blank" rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-11 items-center rounded border border-line-strong px-4 font-semibold text-fg hover:bg-subtle"
          >
            Follow us on Instagram
          </a>
          {site.socialLinks.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
              {site.socialLinks.map((l) => (
                <li key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-fg">{l.label}</a></li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <p className="font-semibold text-fg">Quick links</p>
          <ul className="mt-3">
            {NAV_LINKS.map((l) => <li key={l.href}><Link href={l.href} className="inline-flex min-h-11 items-center hover:text-fg">{l.label}</Link></li>)}
            <li><Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-fg">Privacy Policy</Link></li>
            <li><Link href="/terms" className="inline-flex min-h-11 items-center hover:text-fg">Terms</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-fg">Contact</p>
          <ul className="mt-3">
            {site.phone && <li>Phone: <a href={telHref(site.phone)} className="inline-flex min-h-11 items-center hover:text-fg">{site.phone}</a></li>}
            {site.whatsapp && (
              <li>
                <a href={whatsappHref(site.whatsapp, `Hello ${site.name}, I would like to enquire about a car.`)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-fg">
                  WhatsApp
                </a>
              </li>
            )}
            {site.email && <li>Email: <a href={`mailto:${site.email}`} className="inline-flex min-h-11 items-center hover:text-fg">{site.email}</a></li>}
            {site.address && <li>{site.address}</li>}
            {!site.phone && !site.whatsapp && !site.email && !site.address && <li>Contact details coming soon.</li>}
          </ul>
        </div>
        <div>
          <p className="font-semibold text-fg">Business hours</p>
          {site.hours.length > 0 ? (
            <ul className="mt-3">
              {site.hours.map((h) => <li key={h.label + h.value}>{h.label ? `${h.label}: ` : ""}{h.value}</li>)}
            </ul>
          ) : (
            <p className="mt-3">Hours coming soon.</p>
          )}
        </div>
      </Container>
      <Container className="mt-10 border-t border-line pt-6 text-xs text-fg-subtle">
        &copy; {new Date().getFullYear()} {site.name}. All rights reserved.
      </Container>
    </footer>
  );
}
