import { serializeJsonLd } from "@/lib/seo";

// Structured data for search engines. It is data, not executable script, so the page's CSP does not block it.
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
