type Hours = { label: string; value: string }[];
type Social = { label: string; url: string }[];

// Anything still holding seed placeholder text is treated as "not set" so we never show fake details.
export const clean = (v?: string | null) => {
  const s = v?.trim();
  return !s || /placeholder/i.test(s) ? null : s;
};
const digits = (v: string) => v.replace(/\D/g, "");
export const realNumber = (v?: string | null) => {
  const s = clean(v);
  if (!s) return null;
  const d = digits(s);
  return d.length >= 7 && /[1-9]/.test(d) ? s : null;
};

// Current format: [{ label, value }]. Also accepts the legacy { Day: "hours" } object from the Stage 1 seed.
export function parseHours(v: unknown): Hours {
  const rows: { label: string; value: unknown }[] = Array.isArray(v)
    ? v.map((r) => ({ label: String((r as { label?: unknown })?.label ?? ""), value: (r as { value?: unknown })?.value }))
    : v && typeof v === "object"
      ? Object.entries(v as Record<string, unknown>).map(([k, value]) => ({ label: k === "note" ? "" : k, value }))
      : [];
  return rows
    .filter((r): r is { label: string; value: string } => typeof r.value === "string" && clean(r.value) !== null)
    .map((r) => ({ label: r.label.trim(), value: r.value.trim() }));
}

export function parseSocialLinks(v: unknown): Social {
  if (!Array.isArray(v)) return [];
  return v
    .map((r) => ({ label: String((r as { label?: unknown })?.label ?? "").trim(), url: String((r as { url?: unknown })?.url ?? "").trim() }))
    .filter((r) => r.label && /^https:\/\//i.test(r.url));
}

