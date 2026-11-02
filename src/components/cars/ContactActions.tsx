import type { SiteInfo } from "@/lib/site";
import { telHref, whatsappHref } from "@/lib/contact";

const btn = "inline-flex min-h-11 items-center justify-center rounded px-5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ContactActions({ site, message }: { site: SiteInfo; message: string }) {
  if (!site.phone && !site.whatsapp) {
    return (
      <p className="text-sm text-fg-muted">
        Contact details are being set up. Message us on{" "}
        <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer" className="underline">Instagram</a>.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap gap-3">
      {site.whatsapp && (
        <a href={whatsappHref(site.whatsapp, message)} target="_blank" rel="noopener noreferrer" className={`${btn} bg-accent hover:bg-accent-dark text-white`}>
          WhatsApp us
        </a>
      )}
      {site.phone && <a href={telHref(site.phone)} className={`${btn} border border-line-strong hover:bg-subtle`}>Call {site.phone}</a>}
    </div>
  );
}
