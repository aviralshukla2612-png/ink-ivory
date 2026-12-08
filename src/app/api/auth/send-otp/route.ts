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
import { getAdminSession } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const rawPhone = String(body.phone || "").replace(/\D/g, "").slice(-10);
    const customerName = typeof body.name === "string" ? body.name : "Customer";

    // 1. Distributed per-IP rate limit (stops an IP bombing multiple phone numbers)
    const rlIp = await checkRateLimitAsync(request, "otpSend");
    if (!rlIp.success) return createRateLimitResponse(rlIp);

    // 2. Distributed per-phone rate limit (stops distributed attackers targeting one number)
    if (rawPhone.length === 10) {
      const rlPhone = await checkRateLimitAsync(request, "otpSend", {
        identifier: `phone_${rawPhone}`,
      });
      if (!rlPhone.success) return createRateLimitResponse(rlPhone);
    }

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

    const cooldownSec = await getOtpCooldownRemainingSecondsAsync(rawPhone, 55_000);
    if (cooldownSec > 0) {
      return NextResponse.json(
        { success: false, error: `Please wait ${cooldownSec}s before requesting another OTP.` },
        { status: 429, headers: { "Retry-After": String(cooldownSec) } }
      );
    }

    // Cryptographically secure 4-digit OTP generation
    const generatedOtp = crypto.randomInt(1000, 10000).toString();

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
