import type { NextConfig } from "next";
import { STATIC_SECURITY_HEADERS } from "./src/lib/security/csp";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
    formats: ["image/avif", "image/webp"],
    // Uploaded photos get a new URL when replaced, so optimized copies can be cached for a month.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    deviceSizes: [360, 640, 828, 1080, 1280, 1600],
  },
  // Public forms are short text; photo uploads go through a route handler with its own 4 MB check.
  experimental: { serverActions: { bodySizeLimit: "1mb" } },
  async headers() {
    const hsts = process.env.NODE_ENV === "production"
      ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
      : [];
    return [{ source: "/:path*", headers: [...STATIC_SECURITY_HEADERS, ...hsts] }];
  },
};

export default nextConfig;
