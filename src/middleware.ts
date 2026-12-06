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

  const envAllowedOrigins = [
    process.env.NEXT_PUBLIC_APP_URL,
    "https://youaremine.online",
    "https://www.youaremine.online",
  ]
    .filter(Boolean)
    .map((u) => {
      try {
        return new URL(u as string).origin;
      } catch {
        return "";
      }
    })
    .filter(Boolean);

  const isAllowedOrigin = (originHeader: string | null): boolean => {
    if (!originHeader) return false;
    if (originHeader === request.nextUrl.origin) return true;
    if (envAllowedOrigins.includes(originHeader)) return true;
    if (process.env.NODE_ENV !== "production") {
      return /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i.test(originHeader);
    }
    return false;
  };

  // ==========================================
  // CORS & PREFLIGHT FOR API ROUTES
  // ==========================================
  if (pathname.startsWith("/api/")) {
    const requestOrigin = request.headers.get("origin");
    const allowed = isAllowedOrigin(requestOrigin);

    // Handle OPTIONS preflight request
    if (request.method === "OPTIONS") {
      if (requestOrigin && !allowed) {
        return new NextResponse(null, { status: 403 });
      }
      const preflightHeaders: Record<string, string> = {
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, x-guest-token, x-platform, x-cron-secret, Accept",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin",
      };
      if (requestOrigin && allowed) {
        preflightHeaders["Access-Control-Allow-Origin"] = requestOrigin;
        preflightHeaders["Access-Control-Allow-Credentials"] = "true";
      }
      return new NextResponse(null, {
        status: 204,
        headers: preflightHeaders,
      });
    }
  }

  const response = NextResponse.next();

  // Attach strict allowlisted CORS headers to normal API responses
  if (pathname.startsWith("/api/")) {
    const requestOrigin = request.headers.get("origin");
    response.headers.set("Vary", "Origin");
    if (requestOrigin && isAllowedOrigin(requestOrigin)) {
      response.headers.set("Access-Control-Allow-Origin", requestOrigin);
      response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
      response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, x-guest-token, x-platform, x-cron-secret, Accept");
      response.headers.set("Access-Control-Allow-Credentials", "true");
    }
  }

  // ==========================================
  // 1. YOU ARE MINE — PRODUCTION SECURITY HEADERS
  // ==========================================

  const isEmbeddableTemplate = /^\/(?:embed\/[^/]+|template-0[1-5](?:\.html)?|valentine(?:\.html)?|birthday(?:\.html)?|date-planner(?:\.html)?|invite(?:\/.*)?)$/i.test(
    request.nextUrl.pathname
  );

  // Content Security Policy (Strict with Razorpay, Meta Pixel, Google Analytics, Google Fonts & Local Media)
  const scriptSrc =
    process.env.NODE_ENV === "production"
      ? "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://api.razorpay.com https://cdn.razorpay.com https://connect.facebook.net https://www.googletagmanager.com"
      : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com https://api.razorpay.com https://cdn.razorpay.com https://connect.facebook.net https://www.googletagmanager.com";

  const cspHeader = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob: https:",
    "connect-src 'self' https://api.razorpay.com https://cdn.razorpay.com https://lumberjack.razorpay.com https://www.facebook.com https://connect.facebook.net https://www.google-analytics.com https://analytics.google.com https:",
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://cdn.razorpay.com https://www.facebook.com",
    "object-src 'none'",
    isEmbeddableTemplate
      ? process.env.NODE_ENV === "production"
        ? "frame-ancestors 'self' https://youaremine.online https://www.youaremine.online"
        : "frame-ancestors 'self' http://localhost:* http://127.0.0.1:* http://192.168.*:* http://10.*:* https:"
      : "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self' https://www.facebook.com https://api.razorpay.com https://checkout.razorpay.com",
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
