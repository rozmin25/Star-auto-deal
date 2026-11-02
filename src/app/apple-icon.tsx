import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Phone home-screen icon: the logo badge on a white tile.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff" }}>
        <svg width="140" height="140" viewBox="0 0 40 40">
          <rect width="40" height="40" rx="9" fill="#b3202a" />
          <g transform="translate(5 3.2) scale(1.25)"><polygon points="12,2 15,9 22,9.3 16.5,14 18.3,21 12,17 5.7,21 7.5,14 2,9.3 9,9" fill="#ffffff" /></g>
          <path d="M9.5 34.2h21" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.85" />
        </svg>
      </div>
    ),
    size,
  );
}
