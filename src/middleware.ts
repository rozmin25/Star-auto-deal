import { NextResponse, type NextRequest } from "next/server";
import { buildCsp } from "@/lib/security/csp";

// 1) Content-Security-Policy with a fresh nonce on every page response.
// 2) Admin gate (first line of defence only: is a session cookie present?). The real session check happens
//    server-side in the admin layout, every server action and every admin API route. POSTs (server actions)
//    are passed through so the action itself can answer "session expired" instead of a silent redirect.
const COOKIES = ["__Host-sad_session", "sad_session"];
const isDev = process.env.NODE_ENV !== "production";
// Generated files (share image, icons, robots, sitemap) keep their own cache headers.
const FILE_ROUTES = /^\/(opengraph-image|twitter-image|icon|apple-icon|robots\.txt|sitemap\.xml|manifest\.webmanifest)/;

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !COOKIES.some((c) => req.cookies.has(c)) && (req.method === "GET" || req.method === "HEAD")) {
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }

  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce, { dev: isDev });
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp); // Next reads the nonce from this to tag its own scripts

  const res = NextResponse.next({ request: { headers } });
  res.headers.set("Content-Security-Policy", csp);
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    res.headers.set("Cache-Control", "no-store");
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
  } else if (!pathname.startsWith("/api/") && !FILE_ROUTES.test(pathname)) {
    // Public pages are rendered per request (the CSP nonce changes every time), but "no-store" would also stop the
    // browser's back/forward cache, so Back from a car to the list would reload from scratch. "no-cache" still
    // forces revalidation while allowing instant Back navigation.
    res.headers.set("Cache-Control", "private, no-cache, must-revalidate");
  }
  return res;
}

// Everything except Next's static files and image optimizer output.
export const config = {
  matcher: [{ source: "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)" }],
};
