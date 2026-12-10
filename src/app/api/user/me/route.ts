import { NextRequest, NextResponse } from "next/server";
import {
  getOrCreateGuestToken,
  OTP_VERIFIED_COOKIE_NAME,
  setGuestTokenCookie,
  verifyCsrfOrigin,
  verifyOtpVerificationToken,
} from "@/lib/auth";
import { store } from "@/lib/store";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "userApi");
  if (!rl.success) return createRateLimitResponse(rl);

  try {
    const { guestToken, signedGuestToken } = getOrCreateGuestToken(request);

    // Find customer profile in store directory
    const profile = await store.getCustomerDetails(guestToken);

    const userProfile = {
      id: profile?.id || guestToken,
      name: profile?.name || "Guest",
      phone: profile?.phone || "",
      phoneVerified: Boolean(profile?.phoneVerified),
      email: profile?.email || "",
      avatarUrl: profile?.profileImageUrl || null,
      type: profile?.type || "GUEST",
      createdAt: profile?.firstSeenAt || new Date().toISOString(),
    };

    const isMobileClient = request.headers.get("x-platform") === "mobile-expo";

    const response = NextResponse.json({
      success: true,
      user: userProfile,
      // Keep signedGuestToken strictly HttpOnly on web browsers; return in JSON only for mobile Expo
      ...(isMobileClient ? { signedGuestToken } : {}),
    });

    setGuestTokenCookie(response, guestToken);
    return response;
  } catch (error: any) {
    console.error("GET /api/user/me error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve user profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "userApi");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ success: false, error: "Forbidden request origin." }, { status: 403 });
  }

  try {
    const { guestToken, isNew } = getOrCreateGuestToken(request);
    if (isNew) {
      return NextResponse.json(
        { success: false, error: "Valid customer session required to update profile." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const updates: Record<string, any> = {};

    if (typeof body.email === "string" && body.email.trim()) {
      const email = body.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
        return NextResponse.json({ success: false, error: "Invalid email address." }, { status: 400 });
      }
      updates.email = email;
    }

    if (typeof body.phone === "string" && body.phone.trim()) {
      const digits = body.phone.replace(/\D/g, "").slice(-10);
      const proofToken = body.otpVerificationToken || request.cookies.get(OTP_VERIFIED_COOKIE_NAME)?.value;
      const verifiedDigits = verifyOtpVerificationToken(proofToken, digits, guestToken);
      if (!verifiedDigits) {
        return NextResponse.json(
          { success: false, error: "Phone number updates require valid DLT OTP verification." },
          { status: 403 }
        );
      }
      updates.phone = `+91 ${verifiedDigits}`;
      updates.phoneVerified = true;
    }

    const avatar = body.avatarUrl || body.profileImageUrl;
    if (typeof avatar === "string" && avatar.trim()) {
      const trimmedAvatar = avatar.trim();
      if (!trimmedAvatar.startsWith("/uploads/") && !trimmedAvatar.startsWith("https://")) {
        return NextResponse.json({ success: false, error: "Invalid avatar URL." }, { status: 400 });
      }
      updates.profileImageUrl = trimmedAvatar.slice(0, 500);
    }

    const updated = await store.updateCustomer(guestToken, {
      ...updates,
      platform: request.headers.get("x-platform") === "mobile-expo" ? "ANDROID APP" : "WEBSITE",
    });

    const response = NextResponse.json({
      success: true,
      user: updated,
    });
    setGuestTokenCookie(response, guestToken);
    return response;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
