import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, revokeAdminSessionToken, verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logSecurityEvent } from "@/lib/security/logger";

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: "Cross-site logout request rejected (CSRF protection)." },
      { status: 403 }
    );
  }

  const cookieToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value || "";
  const bearerToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() || "";
  const revokedCookieSid = cookieToken ? revokeAdminSessionToken(cookieToken) : null;
  const revokedBearerSid = bearerToken ? revokeAdminSessionToken(bearerToken) : null;

  const response = NextResponse.json({
    success: true,
    message: "Administrative session terminated successfully.",
  });

  // Clear admin session cookie
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    sameSite: "strict",
  });

  logSecurityEvent({
    event: "ADMIN_LOGOUT",
    level: "INFO",
    details: {
      revokedSessionId: revokedCookieSid || revokedBearerSid || undefined,
    },
  });

  return response;
}
