import { NextRequest, NextResponse } from "next/server";
import { OTP_CHALLENGE_COOKIE_NAME, verifyOtpAsync } from "@/lib/dlt-sms";
import {
  createOtpVerificationToken,
  getOrCreateGuestToken,
  setGuestTokenCookie,
  setOtpVerifiedCookie,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { store } from "@/lib/store";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { dispatchCapiEvent, extractAttributionFromRequest } from "@/lib/marketing/capi";

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: "Forbidden request origin." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const rawPhone = String(body.phone || "").replace(/\D/g, "").slice(-10);
    const inputOtp = String(body.otp || "").trim();

    // 1. Distributed per-IP brute-force limit (CGNAT-safe)
    const rlIp = await checkRateLimitAsync(request, "otpVerify");
    if (!rlIp.success) return createRateLimitResponse(rlIp);

    // 2. Global per-phone brute-force limit across all IPs
    if (rawPhone.length === 10) {
      const rlPhone = await checkRateLimitAsync(request, "otpVerifyPhone", {
        identifier: `phone_${rawPhone}`,
        globalScope: true,
      });
      if (!rlPhone.success) return createRateLimitResponse(rlPhone);
    }

    if (!rawPhone || rawPhone.length !== 10 || !/^[6-9]\d{9}$/.test(rawPhone)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    if (!/^\d{4,6}$/.test(inputOtp)) {
      return NextResponse.json(
        { success: false, error: "Please enter the complete OTP code." },
        { status: 400 }
      );
    }

    const challengeToken = request.cookies.get(OTP_CHALLENGE_COOKIE_NAME)?.value;
    const verification = await verifyOtpAsync(rawPhone, inputOtp, challengeToken);
    if (!verification.success) {
      return NextResponse.json(
        { success: false, error: verification.message },
        { status: 400 }
      );
    }

    const { guestToken, signedGuestToken } = getOrCreateGuestToken(request);
    // Cryptographically bind the OTP verification token to BOTH phone AND guestToken
    const verificationToken = createOtpVerificationToken(rawPhone, guestToken);

    await store.updateCustomer(guestToken, {
      phone: `+91 ${rawPhone}`,
      phoneVerified: true,
    });

    const isMobileClient = request.headers.get("x-platform") === "mobile-expo";

    if (!isMobileClient) {
      try {
        const attribution = extractAttributionFromRequest(request);
        await dispatchCapiEvent({
          eventName: "CompleteRegistration",
          eventId: `yam_otp_${guestToken.slice(-8)}_${rawPhone.slice(-4)}_${Date.now()}`,
          actionSource: "website",
          eventSourceUrl: attribution.eventSourceUrl,
          guestToken,
          customerPhone: rawPhone,
          attribution,
        });
      } catch {
        // never block login/OTP completion on telemetry
      }
    }

    const response = NextResponse.json({
      success: true,
      message: "Mobile number verified successfully.",
      phone: `+91 ${rawPhone}`,
      verificationToken,
      // Only expose signedGuestToken in JSON for native Expo mobile clients (web uses HttpOnly cookie)
      ...(isMobileClient ? { signedGuestToken } : {}),
    });
    setGuestTokenCookie(response, guestToken);
    setOtpVerifiedCookie(response, verificationToken);
    response.cookies.set(OTP_CHALLENGE_COOKIE_NAME, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error: any) {
    console.error("verify-otp route error:", error);
    return NextResponse.json(
      { success: false, error: "OTP verification failed. Please try again." },
      { status: 500 }
    );
  }
}
