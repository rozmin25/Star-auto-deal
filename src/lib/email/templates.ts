// Pure functions (no I/O) so they are easy to test. Every customer-supplied value is HTML-escaped.
export const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Header values must never contain line breaks (email header injection).
export const oneLine = (v: string, max = 120) => v.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

export type EnquiryEmailData = {
  type: "ENQUIRY" | "CALLBACK" | "CONTACT";
  customerName: string; phone: string; email: string | null; preferredContact: string; message: string;
  businessName: string; adminUrl: string;
  car: { title: string; price: string; url: string; stockId: string | null } | null;
};

const TYPE_LABEL = { ENQUIRY: "car enquiry", CALLBACK: "callback request", CONTACT: "contact form message" } as const;

export function buildEnquiryEmail(d: EnquiryEmailData) {
  const subject = oneLine(d.car ? `New ${TYPE_LABEL[d.type]}: ${d.car.title}` : `New ${TYPE_LABEL[d.type]} from ${d.customerName}`, 150);
  const row = (k: string, v: string) => `<tr><td style="padding:4px 12px 4px 0;color:#666;vertical-align:top">${esc(k)}</td><td style="padding:4px 0">${v}</td></tr>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111;max-width:560px">
<h2 style="margin:0 0 12px">New ${esc(TYPE_LABEL[d.type])}</h2>
<h3 style="margin:16px 0 4px">Customer</h3>
<table>${row("Name", esc(d.customerName))}${row("Phone", `<a href="tel:${esc(d.phone.replace(/[^\d+]/g, ""))}">${esc(d.phone)}</a>`)}${d.email ? row("Email", `<a href="mailto:${esc(d.email)}">${esc(d.email)}</a>`) : ""}${row("Prefers", esc(d.preferredContact.toLowerCase()))}</table>
${d.car ? `<h3 style="margin:16px 0 4px">Vehicle</h3><table>${row("Car", esc(d.car.title))}${row("Price", esc(d.car.price))}${d.car.stockId ? row("Stock ID", esc(d.car.stockId)) : ""}${row("Page", `<a href="${esc(d.car.url)}">${esc(d.car.url)}</a>`)}</table>` : ""}
<h3 style="margin:16px 0 4px">Message</h3>
<p style="white-space:pre-wrap;background:#f4f4f4;padding:12px;border-radius:6px;margin:0">${esc(d.message)}</p>
<p style="margin-top:20px"><a href="${esc(d.adminUrl)}">Open in the ${esc(d.businessName)} admin</a></p>
</div>`;
  const text = [
    `New ${TYPE_LABEL[d.type]}`, "", "CUSTOMER", `Name: ${d.customerName}`, `Phone: ${d.phone}`, d.email ? `Email: ${d.email}` : null, `Prefers: ${d.preferredContact.toLowerCase()}`,
    ...(d.car ? ["", "VEHICLE", `Car: ${d.car.title}`, `Price: ${d.car.price}`, d.car.stockId ? `Stock ID: ${d.car.stockId}` : null, `Page: ${d.car.url}`] : []),
    "", "MESSAGE", d.message, "", `Admin: ${d.adminUrl}`,
  ].filter((l) => l !== null).join("\n");
  return { subject, html, text };
}
