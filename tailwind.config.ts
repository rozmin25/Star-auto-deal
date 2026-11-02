import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Light theme. Change the look of the whole site here (public pages and admin both use these names).
        surface: "#f6f6f8", // page background
        card: "#ffffff", // cards, header, inputs
        subtle: "#ececf0", // quiet fills and hover backgrounds
        line: { DEFAULT: "#e2e2e8", strong: "#8d8d99" }, // card borders / input and button outlines
        fg: { DEFAULT: "#16161d", muted: "#454552", subtle: "#5c5c6b" }, // text: normal / secondary / tertiary
        accent: { DEFAULT: "#B8955B", dark: "#987342", text: "#987342" }, // champagne gold (buttons, links, highlights)
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
