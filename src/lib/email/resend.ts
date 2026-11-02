import { getEnv } from "@/lib/env";

export type OutgoingEmail = { to: string; subject: string; html: string; text: string; replyTo?: string | null };

export const emailConfigured = () => Boolean(getEnv().EMAIL_API_KEY && getEnv().EMAIL_FROM);

// Sends through Resend's HTTP API. The key is read on the server only and never reaches the browser.
export async function sendEmail(m: OutgoingEmail) {
  const e = getEnv();
  if (!e.EMAIL_API_KEY || !e.EMAIL_FROM) throw new Error("Email is not configured");
  const base = (e.EMAIL_API_BASE_URL ?? "https://api.resend.com").replace(/\/$/, "");
  const res = await fetch(`${base}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${e.EMAIL_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: e.EMAIL_FROM, to: [m.to], subject: m.subject, html: m.html, text: m.text, ...(m.replyTo ? { reply_to: m.replyTo } : {}) }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Email provider responded ${res.status}: ${(await res.text()).slice(0, 300)}`);
}
