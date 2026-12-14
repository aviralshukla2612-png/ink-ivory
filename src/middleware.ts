import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  hasPersonalizationParams,
  isTemplateRenderPath,
  stripPersonalizationParams,
  TEMPLATE_RENDER_TOKEN_PARAM,
  verifyAdminSessionCookieInEdge,
  verifyTemplateRenderToken,
} from "@/lib/security/render-token";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Serve user-uploaded media with strict sandboxed headers (blocks script execution)
  if (pathname.startsWith("/uploads")) {
    const uploadRes = NextResponse.next();
    uploadRes.headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
    uploadRes.headers.set("X-Content-Type-Options", "nosniff");
    uploadRes.headers.set("X-Frame-Options", "SAMEORIGIN");
    uploadRes.headers.set("Referrer-Policy", "no-referrer");
    return uploadRes;
  }

  // Skip static assets, internal Next.js requests, and bundled public media
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/audio") ||
    /\.(ico|png|jpg|jpeg|svg|css|js|webp|woff2?|mp3|wav|ogg)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  // ==========================================
  // 0. TEMPLATE PAYWALL / SIGNED RENDER TOKEN GATE (H1)
  // Prevents unpaid sharing of customized `/template-*` or `/embed/*` URLs.
  // ==========================================
  if (isTemplateRenderPath(pathname) && hasPersonalizationParams(request.nextUrl.searchParams)) {
    const token = request.nextUrl.searchParams.get(TEMPLATE_RENDER_TOKEN_PARAM);
    const guestCookie = request.cookies.get("ink_ivory_guest_token")?.value;
    const adminCookie = request.cookies.get("ink_ivory_admin_session")?.value;

    const tokenCheck = await verifyTemplateRenderToken({
      token,
      pathname,
      searchParams: request.nextUrl.searchParams,
      guestCookieValue: guestCookie,
      adminCookieValue: adminCookie,
    });

    let authorizedPersonalizedRender = tokenCheck.valid;

    // Allow authenticated administrators (e.g. Admin Template Builder preview tabs)
    if (!authorizedPersonalizedRender && adminCookie) {
      authorizedPersonalizedRender = await verifyAdminSessionCookieInEdge(adminCookie);
    }

    // Allow same-origin embedded iframes launched directly by Studio (/customize/*) or /admin/*
    // (never allow spoofing published=true from Studio)
    if (!authorizedPersonalizedRender && request.nextUrl.searchParams.get("published") !== "true") {
      const fetchDest = (request.headers.get("sec-fetch-dest") || "").toLowerCase();
      const fetchSite = (request.headers.get("sec-fetch-site") || "").toLowerCase();
      const referer = request.headers.get("referer") || "";
      if (fetchDest === "iframe" && fetchSite === "same-origin" && referer) {
        try {
          const refUrl = new URL(referer);
          const sameOriginReferer = refUrl.origin === request.nextUrl.origin;
          const isTrustedStudioParent =
            refUrl.pathname.startsWith("/customize/") ||
            refUrl.pathname === "/customize" ||
            refUrl.pathname.startsWith("/admin/") ||
            refUrl.pathname === "/admin";
          const isAuthorizedEmbedParent =
            refUrl.pathname.startsWith("/embed/") &&
            Boolean(refUrl.searchParams.get(TEMPLATE_RENDER_TOKEN_PARAM));
          if (sameOriginReferer && (isTrustedStudioParent || isAuthorizedEmbedParent)) {
            authorizedPersonalizedRender = true;
          }
        } catch {
          // Invalid Referer header — fail closed
        }
      }
    }

    if (!authorizedPersonalizedRender) {
      const cleanDemoUrl = stripPersonalizationParams(request.nextUrl);
      const redirectRes = NextResponse.redirect(cleanDemoUrl, 307);
      redirectRes.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
      return redirectRes;
    }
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
        "Access-Control-Allow-Headers": "Content-Type, Authorization, x-guest-token, x-platform, x-otp-digits, x-cron-secret, Accept",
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

  // ==========================================
  // 1. YOU ARE MINE — PER-REQUEST NONCE & SECURITY HEADERS
  // ==========================================

  const isApiRoute = pathname.startsWith("/api/");
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const isStaticHtmlTemplate = /^\/(?:template-(?:0[1-9]|10)\.html|template-01\/index\.html)$/i.test(pathname);
  const isEmbeddableTemplate = /^\/(?:embed\/[^/]+|template-(?:0[1-9]|10)(?:\.html)?|valentine(?:\.html)?|birthday(?:\.html)?|date-planner(?:\.html)?|invite(?:\/.*)?)$/i.test(
    request.nextUrl.pathname
  );

  // Cryptographically random 128-bit per-request CSP nonce (Web Crypto API, Edge-safe)
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  let nonceBin = "";
  for (let i = 0; i < nonceBytes.length; i++) {
    nonceBin += String.fromCharCode(nonceBytes[i]);
  }
  const nonce = btoa(nonceBin);

  // Content Security Policy:
  // - Production Next.js pages: strict per-request nonce + 'strict-dynamic' (ZERO 'unsafe-inline'!)
  // - Sandboxed static .html templates in public/: isolated inside sandboxed iframes
  const scriptSrc = isStaticHtmlTemplate
    ? "script-src 'self' 'unsafe-inline'"
    : process.env.NODE_ENV === "production"
      ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://checkout.razorpay.com https://api.razorpay.com https://cdn.razorpay.com https://connect.facebook.net https://www.googletagmanager.com`
      : `script-src 'self' 'nonce-${nonce}' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com https://api.razorpay.com https://cdn.razorpay.com https://connect.facebook.net https://www.googletagmanager.com`;

  const connectSrc =
    process.env.NODE_ENV === "production"
      ? "connect-src 'self' https://youaremine.online https://www.youaremine.online https://api.razorpay.com https://checkout.razorpay.com https://cdn.razorpay.com https://lumberjack.razorpay.com https://api.cloudinary.com https://res.cloudinary.com https://www.facebook.com https://connect.facebook.net https://*.a.run.app https://*.on.aws https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://fonts.googleapis.com https://fonts.gstatic.com"
      : "connect-src 'self' http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:* https://api.razorpay.com https://checkout.razorpay.com https://cdn.razorpay.com https://lumberjack.razorpay.com https://api.cloudinary.com https://res.cloudinary.com https://www.facebook.com https://connect.facebook.net https://*.a.run.app https://*.on.aws https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://fonts.googleapis.com https://fonts.gstatic.com";

  const cspDirectives = isStaticHtmlTemplate
    ? [
        // Ultra-locked-down CSP for sandboxed static .html templates in public/:
        // blocks external fetch/XHR exfiltration, nested frames, form submissions, and <base> hijacking
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        "media-src 'self' data: blob: https:",
        "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com",
        "frame-src 'none'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        process.env.NODE_ENV === "production"
          ? "frame-ancestors 'self' https://youaremine.online https://www.youaremine.online"
          : "frame-ancestors 'self' http://localhost:* http://127.0.0.1:* http://192.168.*:* http://10.*:* https:",
        ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
      ]
    : [
        "default-src 'self'",
        scriptSrc,
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        "media-src 'self' data: blob: https:",
        connectSrc,
        isAdminPage
          ? "frame-src 'self'"
          : "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://cdn.razorpay.com https://www.facebook.com",
        "object-src 'none'",
        isAdminPage
          ? "frame-ancestors 'none'"
          : isEmbeddableTemplate
            ? process.env.NODE_ENV === "production"
              ? "frame-ancestors 'self' https://youaremine.online https://www.youaremine.online"
              : "frame-ancestors 'self' http://localhost:* http://127.0.0.1:* http://192.168.*:* http://10.*:* https:"
            : "frame-ancestors 'self'",
        "base-uri 'self'",
        isAdminPage
          ? "form-action 'self'"
          : "form-action 'self' https://www.facebook.com https://api.razorpay.com https://checkout.razorpay.com",
        ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
      ];
  const cspHeader = cspDirectives.join("; ");

  // Forward x-nonce and CSP header to Next.js Server Components for automatic framework script nonce stamping
  const requestHeaders = new Headers(request.headers);
  if (!isApiRoute && !isStaticHtmlTemplate) {
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", cspHeader);
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // Attach strict allowlisted CORS headers to normal API responses
  if (isApiRoute) {
    const requestOrigin = request.headers.get("origin");
    response.headers.set("Vary", "Origin");
    if (requestOrigin && isAllowedOrigin(requestOrigin)) {
      response.headers.set("Access-Control-Allow-Origin", requestOrigin);
      response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
      response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, x-guest-token, x-platform, x-otp-digits, x-cron-secret, Accept");
      response.headers.set("Access-Control-Allow-Credentials", "true");
    }
  }

  if (isApiRoute) {
    // Strict no-script / no-framing CSP on JSON & API endpoints
    response.headers.set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set(
      "Cross-Origin-Resource-Policy",
      pathname.startsWith("/api/admin") ? "same-origin" : "same-site"
    );
    if (
      pathname.startsWith("/api/admin") ||
      pathname.startsWith("/api/auth") ||
      pathname.startsWith("/api/user") ||
      pathname.startsWith("/api/payments")
    ) {
      response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    }
  } else {
    response.headers.set("Content-Security-Policy", cspHeader);
    response.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    if (isAdminPage) {
      response.headers.set("X-Frame-Options", "DENY");
      response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
      response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    } else if (isStaticHtmlTemplate) {
      response.headers.delete("X-Frame-Options");
      response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
    } else if (isEmbeddableTemplate) {
      response.headers.delete("X-Frame-Options");
    } else {
      response.headers.set("X-Frame-Options", "SAMEORIGIN");
    }
  }
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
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
