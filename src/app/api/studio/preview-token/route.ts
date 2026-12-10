import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  getAdminSession,
  getOrCreateGuestToken,
  setGuestTokenCookie,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import {
  hashRenderSessionBinding,
  isTemplateRenderPath,
  signTemplateRenderToken,
  TEMPLATE_RENDER_TOKEN_PARAM,
} from "@/lib/security/render-token";

/**
 * POST /api/studio/preview-token
 * Mints a short-lived, session-bound HMAC render token so an authenticated Studio creator
 * (or Admin) can preview their customized invitation fullscreen in their own browser,
 * while preventing that preview link from working if copied/shared to other guests.
 */
export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "draftOperations");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: "Forbidden request origin." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const rawPreviewUrl = typeof body.previewUrl === "string" ? body.previewUrl.trim() : "";

    if (!rawPreviewUrl || !rawPreviewUrl.startsWith("/") || rawPreviewUrl.startsWith("//") || rawPreviewUrl.includes("\\")) {
      return NextResponse.json(
        { success: false, error: "Invalid preview URL." },
        { status: 400 }
      );
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawPreviewUrl, "https://youaremine.internal");
    } catch {
      return NextResponse.json(
        { success: false, error: "Malformed preview URL." },
        { status: 400 }
      );
    }

    if (!isTemplateRenderPath(parsedUrl.pathname)) {
      return NextResponse.json(
        { success: false, error: "Unsupported template preview route." },
        { status: 400 }
      );
    }

    // Studio previews must never impersonate a paid/published invitation
    parsedUrl.searchParams.delete("published");
    parsedUrl.searchParams.delete("slug");
    parsedUrl.searchParams.delete(TEMPLATE_RENDER_TOKEN_PARAM);
    if (!parsedUrl.searchParams.has("mode")) {
      parsedUrl.searchParams.set("mode", "demo");
    }

    const adminSession = getAdminSession(request);
    const adminCookieValue = adminSession ? request.cookies.get(ADMIN_COOKIE_NAME)?.value : undefined;
    const { guestToken, signedGuestToken } = getOrCreateGuestToken(request);

    const bindingHash = adminCookieValue
      ? await hashRenderSessionBinding(adminCookieValue)
      : await hashRenderSessionBinding(signedGuestToken);

    const token = await signTemplateRenderToken({
      pathname: parsedUrl.pathname,
      searchParams: parsedUrl.searchParams,
      kind: "studio",
      bindingHash,
      ttlMs: 15 * 60 * 1000, // 15-minute creator preview window
    });

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Preview signing is unavailable on this server." },
        { status: 503 }
      );
    }

    parsedUrl.searchParams.set(TEMPLATE_RENDER_TOKEN_PARAM, token);
    const signedPreviewUrl = `${parsedUrl.pathname}?${parsedUrl.searchParams.toString()}`;

    const response = NextResponse.json({
      success: true,
      signedPreviewUrl,
      expiresInSeconds: 15 * 60,
    });
    if (!adminCookieValue) {
      setGuestTokenCookie(response, signedGuestToken || guestToken);
    }
    return response;
  } catch (error) {
    console.error("[StudioPreviewToken] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate preview token." },
      { status: 500 }
    );
  }
}
