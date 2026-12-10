import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  createOtpChallengeToken,
  getOtpCooldownRemainingSecondsAsync,
  OTP_CHALLENGE_COOKIE_NAME,
  sendDltOtp,
  storeOtpAsync,
} from "@/lib/dlt-sms";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { store } from "@/lib/store";
import { getAdminSession, verifyCsrfOrigin } from "@/lib/auth";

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
    const customerName = typeof body.name === "string" ? body.name : "Customer";

    // 1. Distributed per-IP rate limit (stops an IP bombing multiple phone numbers; CGNAT-safe)
    const rlIp = await checkRateLimitAsync(request, "otpSend");
    if (!rlIp.success) return createRateLimitResponse(rlIp);

    if (rawPhone.length !== 10 || !/^[6-9]\d{9}$/.test(rawPhone)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    // Enforce Platform Settings: Allow New Customer Registrations
    const settings = await store.getPlatformSettings();
    if (settings.allowNewRegistrations === false && !getAdminSession(request)) {
      const existingCustomers = await store.listCustomers({ search: rawPhone, limit: 5 });
      const isAlreadyRegistered = (existingCustomers.items || []).some(
        (c: any) => String(c.phone || "").replace(/\D/g, "").slice(-10) === rawPhone
      );
      if (!isAlreadyRegistered) {
        return NextResponse.json(
          {
            success: false,
            error: "New customer registrations are temporarily paused. Please try again later.",
          },
          { status: 403 }
        );
      }
    }

    // Check 55-second per-phone resend cooldown BEFORE consuming the 10-minute per-phone quota
    const cooldownSec = await getOtpCooldownRemainingSecondsAsync(rawPhone, 55_000);
    if (cooldownSec > 0) {
      return NextResponse.json(
        { success: false, error: `Please wait ${cooldownSec}s before requesting another OTP.` },
        { status: 429, headers: { "Retry-After": String(cooldownSec) } }
      );
    }

    // 2. Global per-phone rate limit across all IPs (stops distributed attackers bombing one number)
    const rlPhone = await checkRateLimitAsync(request, "otpSendPhone", {
      identifier: `phone_${rawPhone}`,
      globalScope: true,
    });
    if (!rlPhone.success) return createRateLimitResponse(rlPhone);

    // Cryptographically secure 6-digit OTP generation (100x stronger entropy than 4-digit).
    // Website & mobile v1.0.14+ (sending x-otp-digits: 6) always receive 6-digit OTPs.
    // Legacy 4-digit fallback remains enabled for already-published Play Store v1.0.13 APKs
    // until you set ALLOW_LEGACY_4_DIGIT_OTP="false" in .env.production after rolling out v1.0.14+.
    const allowLegacyMobile4Digit = process.env.ALLOW_LEGACY_4_DIGIT_OTP !== "false";
    const isLegacy4DigitMobile =
      allowLegacyMobile4Digit &&
      request.headers.get("x-platform") === "mobile-expo" &&
      request.headers.get("x-otp-digits") !== "6";
    const envForcedLength = process.env.OTP_DIGITS === "4" ? 4 : 6;
    const otpLength = isLegacy4DigitMobile || envForcedLength === 4 ? 4 : 6;
    const generatedOtp =
      otpLength === 6
        ? crypto.randomInt(100000, 1000000).toString()
        : crypto.randomInt(1000, 10000).toString();

    // Send real DLT SMS message to recipient phone before persisting cooldown/OTP
    const result = await sendDltOtp({
      phone: rawPhone,
      name: customerName,
      otp: generatedOtp,
    });

    if (result.success) {
      // Store hashed OTP persistently (RAM + disk + Redis) and attach signed HttpOnly challenge cookie backup
      await storeOtpAsync(rawPhone, generatedOtp);
      const challengeToken = createOtpChallengeToken(rawPhone, generatedOtp);
      const response = NextResponse.json({
        success: true,
        message: `OTP sent successfully to +91 ${rawPhone} via SMS.`,
        messageId: result.messageId,
        otpLength,
      });
      response.cookies.set(OTP_CHALLENGE_COOKIE_NAME, challengeToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 5 * 60,
      });
      return response;
    }

    return NextResponse.json(
      { success: false, error: result.error || "Unable to deliver OTP via SMS gateway." },
      { status: result.notConfigured ? 503 : 502 }
    );
  } catch (error: any) {
    console.error("send-otp route error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send OTP. Please try again." },
      { status: 500 }
    );
  }
}
