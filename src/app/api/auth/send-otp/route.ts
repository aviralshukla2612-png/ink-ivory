import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getOtpCooldownRemainingSeconds, sendDltOtp, storeOtp } from "@/lib/dlt-sms";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";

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

    const cooldownSec = getOtpCooldownRemainingSeconds(rawPhone, 55_000);
    if (cooldownSec > 0) {
      return NextResponse.json(
        { success: false, error: `Please wait ${cooldownSec}s before requesting another OTP.` },
        { status: 429, headers: { "Retry-After": String(cooldownSec) } }
      );
    }

    // Cryptographically secure 4-digit OTP generation
    const generatedOtp = crypto.randomInt(1000, 10000).toString();

    // Store hashed OTP with 5-minute TTL
    storeOtp(rawPhone, generatedOtp);

    // Send real DLT SMS message to recipient phone
    const result = await sendDltOtp({
      phone: rawPhone,
      name: customerName,
      otp: generatedOtp,
    });

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: `OTP sent successfully to +91 ${rawPhone} via SMS.`,
        messageId: result.messageId,
      });
    }

    return NextResponse.json(
      { success: false, error: result.error || "Unable to deliver OTP via SMS gateway." },
      { status: 502 }
    );
  } catch (error: any) {
    console.error("send-otp route error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send OTP. Please try again." },
      { status: 500 }
    );
  }
}
