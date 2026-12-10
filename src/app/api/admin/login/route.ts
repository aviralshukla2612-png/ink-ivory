import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import {
  createAdminSessionToken,
  ADMIN_COOKIE_NAME,
  getAdminSecret,
  verifyCsrfOrigin,
  verifyPasswordHash,
} from "@/lib/auth";
import { logSecurityEvent } from "@/lib/security/logger";
import { verifyTotpCodeDistributed } from "@/lib/security/totp";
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

  // 1.1 CSRF Origin Check (blocks cross-site login CSRF)
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: "Cross-site login request rejected (CSRF protection)." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password.trim() : "";
    const candidateKey = typeof (body.adminKey || body.key) === "string" ? (body.adminKey || body.key).trim() : "";
    const totpCode = typeof body.totpCode === "string" ? body.totpCode.trim() : "";

    // 1.2 Per-account distributed rate limit (prevents distributed credential stuffing against a single ID)
    if (email) {
      const accountHash = crypto.createHash("sha256").update(email).digest("hex").slice(0, 16);
      const rlAccount = await checkRateLimitAsync(request, "adminAuth", {
        identifier: `acct_${accountHash}`,
      });
      if (!rlAccount.success) return createRateLimitResponse(rlAccount);
    }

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

    // A) Login ID / Email & Password Mode (Verified via scrypt hash or bootstrap ADMIN_PASSWORD / ADMIN_SECRET_KEY)
    if (email && password) {
      const staffList = await store.listStaff();
      const staffMember = staffList.find((s) => s.email?.toLowerCase() === email && s.isActive !== false);
      const primaryAdminRecord = staffList.find((s) => s.role === "ADMIN");
      const primaryAdminHasCustomPassword = Boolean(primaryAdminRecord?.passwordHash);

      const envAdminHash = process.env.ADMIN_PASSWORD_HASH?.trim() || "";
      const envAdminPass = process.env.ADMIN_PASSWORD?.trim() || "";

      const isBootstrapEmail =
        email === "admin@youaremine.online" ||
        email === "admin@youaremine.com";

      const passwordMatchesStaff = Boolean(
        staffMember?.passwordHash && verifyPasswordHash(password, staffMember.passwordHash)
      );

      // Once the Admin sets a custom password in the portal, do not allow the old default env password
      // to bypass their updated password or old bootstrap email.
      const allowBootstrapForThisUser =
        staffMember
          ? !staffMember.passwordHash && (isBootstrapEmail || staffMember.role === "ADMIN")
          : isBootstrapEmail && !primaryAdminHasCustomPassword;

      const passwordMatchesBootstrap =
        allowBootstrapForThisUser &&
        ((Boolean(envAdminHash) && verifyPasswordHash(password, envAdminHash)) ||
          (Boolean(envAdminPass) && constantTimeMatch(password, envAdminPass)) ||
          constantTimeMatch(password, adminSecret));

      if (staffMember && (passwordMatchesStaff || passwordMatchesBootstrap)) {
        authenticatedActor = {
          role: staffMember.role === "SUPER_ADMIN" ? "ADMIN" : staffMember.role || "ADMIN",
          userId: staffMember.id,
          email: staffMember.email || email,
        };
      } else if (passwordMatchesBootstrap) {
        authenticatedActor = {
          role: "ADMIN",
          userId: primaryAdminRecord?.id || "usr_admin_default",
          email: primaryAdminRecord?.email || email,
        };
      } else {
        logSecurityEvent({
          event: "ADMIN_LOGIN_FAILED",
          level: "WARN",
          details: { email, reason: "Invalid login ID or password" },
        });
        return NextResponse.json(
          { success: false, error: "Invalid Admin ID or password. Please verify your credentials." },
          { status: 401 }
        );
      }
    } else if (candidateKey) {
      // B) Master Security Key Mode (Emergency recovery — can be locked down via DISABLE_ADMIN_MASTER_KEY_LOGIN="true")
      if (process.env.DISABLE_ADMIN_MASTER_KEY_LOGIN === "true") {
        logSecurityEvent({
          event: "ADMIN_MASTER_KEY_LOGIN_BLOCKED",
          level: "WARN",
          details: { reason: "Master security key login disabled by server configuration" },
        });
        return NextResponse.json(
          {
            success: false,
            error: "Master security key login is disabled in this environment. Please sign in with your admin email and password.",
          },
          { status: 403 }
        );
      }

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

      const staffList = await store.listStaff();
      const primaryAdminRecord = staffList.find((s) => s.role === "ADMIN");
      authenticatedActor = {
        role: "ADMIN",
        userId: primaryAdminRecord?.id || "usr_admin_default",
        email: primaryAdminRecord?.email || "admin@youaremine.online",
      };
    } else {
      return NextResponse.json(
        { success: false, error: "Please provide your email & password or master security key." },
        { status: 400 }
      );
    }

    // 1.5 Optional TOTP Two-Factor Authentication Verification (per-staff encrypted secret or server-wide ADMIN_TOTP_SECRET)
    const staffTotpSecret = await store.getStaffTotpSecret(authenticatedActor.userId);
    const envAdminTotpSecret =
      authenticatedActor.role === "ADMIN" ? (process.env.ADMIN_TOTP_SECRET || "").trim().toUpperCase() : "";
    const activeTotpSecret =
      staffTotpSecret ||
      (envAdminTotpSecret && !envAdminTotpSecret.includes("REPLACE_WITH") ? envAdminTotpSecret : "");

    if (activeTotpSecret) {
      if (!totpCode) {
        return NextResponse.json(
          {
            success: false,
            requiresTotp: true,
            error: "Two-factor authentication required. Enter the 6-digit code from your authenticator app.",
          },
          { status: 401 }
        );
      }

      // Dedicated per-account TOTP attempt throttle (blocks distributed TOTP brute-force even with valid password)
      const rlTotp = await checkRateLimitAsync(request, "adminAuth", {
        identifier: `totp_${authenticatedActor.userId}`,
      });
      if (!rlTotp.success) return createRateLimitResponse(rlTotp);

      const totpValid = await verifyTotpCodeDistributed({
        secret: activeTotpSecret,
        code: totpCode,
        userId: authenticatedActor.userId,
        window: 1,
      });

      if (!totpValid) {
        logSecurityEvent({
          event: "ADMIN_TOTP_FAILED",
          level: "WARN",
          details: { userId: authenticatedActor.userId, email: authenticatedActor.email },
        });
        return NextResponse.json(
          {
            success: false,
            requiresTotp: true,
            error: "Invalid or expired 6-digit authenticator code. Please try again.",
          },
          { status: 401 }
        );
      }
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
