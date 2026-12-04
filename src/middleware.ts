import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip static assets, internal Next.js requests, and public media
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/audio") ||
    pathname.startsWith("/uploads") ||
    /\.(ico|png|jpg|jpeg|svg|css|js|webp|woff2?|mp3|wav|ogg)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  // ==========================================
  // CORS & PREFLIGHT FOR API ROUTES
  // ==========================================
  if (pathname.startsWith("/api/")) {
    const origin = request.headers.get("origin") || "*";

    // Handle OPTIONS preflight request
    if (request.method === "OPTIONS") {
      return new NextResponse(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
          "Access-Control-Allow-Headers": "Content-Type, Authorization, x-guest-token, x-platform, x-cron-secret, Accept",
          "Access-Control-Allow-Credentials": "true",
          "Access-Control-Max-Age": "86400",
        },
      });
    }
  }

  const response = NextResponse.next();

  // Attach CORS headers to normal API responses
  if (pathname.startsWith("/api/")) {
    const origin = request.headers.get("origin") || "*";
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, x-guest-token, x-platform, x-cron-secret, Accept");
    response.headers.set("Access-Control-Allow-Credentials", "true");
  }

  // ==========================================
  // 1. YOU ARE MINE — PRODUCTION SECURITY HEADERS
  // ==========================================

  const isEmbeddableTemplate = /^\/(?:embed\/[^/]+|template-0[1-5](?:\.html)?|valentine(?:\.html)?|birthday(?:\.html)?|date-planner(?:\.html)?|invite(?:\/.*)?)$/i.test(
    request.nextUrl.pathname
  );

  // Content Security Policy (Strict with Razorpay, Google Fonts & Local Media)
  const cspHeader = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com https://api.razorpay.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob: https:",
    "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com https:",
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com",
    isEmbeddableTemplate
      ? "frame-ancestors 'self' http://localhost:* http://127.0.0.1:* http://192.168.*:* http://10.*:* https:"
      : "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  response.headers.set("Content-Security-Policy", cspHeader);
  response.headers.set("X-Content-Type-Options", "nosniff");
  if (isEmbeddableTemplate) {
    response.headers.delete("X-Frame-Options");
  } else {
    response.headers.set("X-Frame-Options", "SAMEORIGIN");
  }
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("X-DNS-Prefetch-Control", "on");

  // HSTS in production
  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
