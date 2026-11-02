import type { SiteInfo } from "@/lib/site";
import { telHref, whatsappHref } from "@/lib/contact";

const btn = "inline-flex min-h-12 flex-1 items-center justify-center rounded px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

// Phones only. Sticks to the bottom of the screen while the car is on screen, then rests at the end of the page
// (so it never covers the footer). Instagram visitors get one-tap call / WhatsApp / enquire.
export function MobileContactBar({ site, message }: { site: SiteInfo; message: string }) {
  return (
    <div className="sticky bottom-0 z-30 mt-10 border-t border-line bg-card/95 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden" role="region" aria-label="Quick contact">
      <div className="flex gap-2">
        {site.phone && <a href={telHref(site.phone)} className={`${btn} border border-line-strong`}>Call</a>}
        {site.whatsapp && <a href={whatsappHref(site.whatsapp, message)} target="_blank" rel="noopener noreferrer" className={`${btn} bg-emerald-700 text-white`}>WhatsApp</a>}
        <a href="#enquire" className={`${btn} bg-accent text-white`}>Enquire</a>
      </div>
    </div>
  );
}
