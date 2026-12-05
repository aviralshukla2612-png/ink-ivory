import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import {
  createAdminSessionToken,
  ADMIN_COOKIE_NAME,
  getAdminSecret,
  verifyPasswordHash,
} from "@/lib/auth";
import { logSecurityEvent } from "@/lib/security/logger";
import { store } from "@/lib/store";

function constantTimeMatch(aStr: string, bStr: string): boolean {
  if (!aStr || !bStr) return false;
  try {
    const a = Buffer.from(aStr);
    const b = Buffer.from(bStr);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  // 1. Distributed rate limit login attempts to block brute-force attacks
  const rl = await checkRateLimitAsync(request, "adminAuth");
  if (!rl.success) return createRateLimitResponse(rl);

  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password.trim() : "";
    const candidateKey = typeof (body.adminKey || body.key) === "string" ? (body.adminKey || body.key).trim() : "";

    let adminSecret = "";
    try {
      adminSecret = getAdminSecret();
    } catch {
      return NextResponse.json(
        { success: false, error: "Administrative authentication is not configured on the server." },
        { status: 503 }
      );
    }

    let authenticatedActor: { role: string; userId: string; email: string } | null = null;

    // A) Email & Password Login Mode (Verified via scrypt hash or configured ADMIN_PASSWORD / ADMIN_SECRET_KEY)
    if (email && password) {
      const staffList = await store.listStaff();
      const staffMember = staffList.find((s) => s.email?.toLowerCase() === email && s.isActive !== false);
      const envAdminHash = process.env.ADMIN_PASSWORD_HASH?.trim() || "";
      const envAdminPass = process.env.ADMIN_PASSWORD?.trim() || "";

      const isBootstrapEmail =
        email === "admin@youaremine.online" ||
        email === "admin@youaremine.com" ||
        email === "admin@inkandivory.com";

      const passwordMatchesStaff = Boolean(
        staffMember?.passwordHash && verifyPasswordHash(password, staffMember.passwordHash)
      );
      const passwordMatchesBootstrap =
        isBootstrapEmail &&
        ((envAdminHash && verifyPasswordHash(password, envAdminHash)) ||
          (envAdminPass && constantTimeMatch(password, envAdminPass)) ||
          constantTimeMatch(password, adminSecret));

      if (staffMember && (passwordMatchesStaff || passwordMatchesBootstrap)) {
        authenticatedActor = {
          role: staffMember.role || "ADMIN",
          userId: staffMember.id,
          email: staffMember.email || email,
        };
      } else if (passwordMatchesBootstrap) {
        authenticatedActor = {
          role: "SUPER_ADMIN",
          userId: "usr_super_admin",
          email,
        };
      } else {
        logSecurityEvent({
          event: "ADMIN_LOGIN_FAILED",
          level: "WARN",
          details: { email, reason: "Invalid email or password" },
        });
        return NextResponse.json(
          { success: false, error: "Invalid email or password. Please verify your credentials." },
          { status: 401 }
        );
      }
    } else if (candidateKey) {
      // B) Master Security Key Mode
      if (!constantTimeMatch(candidateKey, adminSecret)) {
        logSecurityEvent({
          event: "ADMIN_LOGIN_FAILED",
          level: "WARN",
          details: { reason: "Incorrect administrative master secret" },
        });
        return NextResponse.json(
          { success: false, error: "Invalid administrative master key." },
          { status: 401 }
        );
      }

      authenticatedActor = {
        role: "SUPER_ADMIN",
        userId: "usr_super_admin",
        email: "admin@youaremine.online",
      };
    } else {
      return NextResponse.json(
        { success: false, error: "Please provide your email & password or master security key." },
        { status: 400 }
      );
    }

    // 2. Issue signed, time-bound session token (2 hours)
    const { token, expiresAt, role } = createAdminSessionToken({
      role: authenticatedActor.role,
      userId: authenticatedActor.userId,
      email: authenticatedActor.email,
    });
    const isProduction = process.env.NODE_ENV === "production";

    const response = NextResponse.json({
      success: true,
      message: "Administrative session established.",
      role,
      actor: authenticatedActor,
      expiresAt,
    });

    // 3. Set HttpOnly, SameSite=Strict, Secure cookie
    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      path: "/",
      httpOnly: true,
      secure: isProduction,
      maxAge: 2 * 60 * 60, // 2 hours
      sameSite: "strict",
    });

    logSecurityEvent({
      event: "ADMIN_LOGIN_SUCCESS",
      level: "INFO",
      details: { role, userId: authenticatedActor.userId, email: authenticatedActor.email },
    });

    return response;
  } catch (error: any) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error during authentication" },
      { status: 500 }
    );
  }
}
