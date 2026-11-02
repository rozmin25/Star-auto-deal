import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/config";

export const alt = `${SITE_NAME} - pre-owned cars`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Default share image (WhatsApp, Instagram, Facebook previews). Original artwork, no stock photos.
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, background: "#f6f6f8", color: "#16161d" }}>
        <svg width="150" height="150" viewBox="0 0 40 40">
          <rect width="40" height="40" rx="9" fill="#b3202a" />
          <g transform="translate(5 3.2) scale(1.25)"><polygon points="12,2 15,9 22,9.3 16.5,14 18.3,21 12,17 5.7,21 7.5,14 2,9.3 9,9" fill="#ffffff" /></g>
          <path d="M9.5 34.2h21" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.85" />
        </svg>
        <div style={{ display: "flex", fontSize: 88, fontWeight: 800, marginTop: 36, letterSpacing: 2, textTransform: "uppercase" }}>{SITE_NAME}</div>
        <div style={{ display: "flex", fontSize: 38, marginTop: 14, color: "#454552" }}>Pre-owned cars. Browse the stock, then call or WhatsApp us.</div>
        <div style={{ display: "flex", height: 8, width: 220, marginTop: 44, background: "#b3202a" }} />
      </div>
    ),
    size,
  );
}
