const digits = (v: string) => v.replace(/\D/g, "");

export const telHref = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;
export const whatsappHref = (n: string, text: string) => `https://wa.me/${digits(n)}?text=${encodeURIComponent(text)}`;
