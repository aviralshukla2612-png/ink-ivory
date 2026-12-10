import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAdminActor } from "@/lib/security/rbac";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  ensureFreshAdminRevocations,
  getAdminSecret,
  revokeAdminSessionToken,
  revokeAllAdminSessionsForUser,
  verifyCsrfOrigin,
  verifyPasswordHash,
} from "@/lib/auth";
import { store } from "@/lib/store";
import {
  buildTotpOtpAuthUri,
  createTotpSetupToken,
  generateTotpSecret,
  verifyTotpCodeDistributed,
  verifyTotpSetupToken,
} from "@/lib/security/totp";
import { DisableAdminTotpSchema, EnableAdminTotpSchema } from "@/lib/security/validators";
import { logAdminAudit } from "@/lib/security/audit";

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

function verifyStaffCurrentPassword(staff: { passwordHash?: string }, rawPassword: string): boolean {
  const curPass = rawPassword.trim();
  if (!curPass) return false;
  if (staff.passwordHash) {
    return verifyPasswordHash(curPass, staff.passwordHash);
  }
  let adminSecret = "";
  try {
    adminSecret = getAdminSecret();
  } catch {}
  const envAdminHash = process.env.ADMIN_PASSWORD_HASH?.trim() || "";
  const envAdminPass = process.env.ADMIN_PASSWORD?.trim() || "";
  return (
    (Boolean(envAdminHash) && verifyPasswordHash(curPass, envAdminHash)) ||
    (Boolean(envAdminPass) && constantTimeMatch(curPass, envAdminPass)) ||
    (Boolean(adminSecret) && constantTimeMatch(curPass, adminSecret))
  );
}

async function resolveActiveStaff(actor: { userId: string; role: string }) {
  const staffList = await store.listStaff();
  const matched =
    staffList.find((s) => s.id === actor.userId) ||
    (actor.userId === "usr_admin_default" && actor.role === "ADMIN"
      ? staffList.find((s) => s.role === "ADMIN")
      : undefined);
  if (!matched || matched.isActive === false) return null;
  return matched;
}

/**
 * GET /api/admin/me/totp
 * Returns current 2FA enrollment status; pass ?setup=1 when not yet enabled to generate a fresh TOTP secret + otpauth URI.
 */
export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminAuth");
  if (!rl.success) return createRateLimitResponse(rl);

  const actor = getAdminActor(request);
  if (!actor) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "No active administrative session." } },
      { status: 401 }
    );
  }

  const staff = await resolveActiveStaff(actor);
  if (!staff) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Active admin account not found." } },
      { status: 404 }
    );
  }

  const isEnabled = Boolean(staff.totpEnabled);
  const wantsSetup = new URL(request.url).searchParams.get("setup") === "1";

  if (wantsSetup && !isEnabled) {
    const secret = generateTotpSecret(20);
    const otpauthUri = buildTotpOtpAuthUri({
      secret,
      accountName: staff.email || actor.email || staff.id,
      issuer: "You Are Mine Admin",
    });
    const { token: setupToken, expiresAt } = createTotpSetupToken({
      userId: staff.id,
      secret,
    });
    return NextResponse.json({
      success: true,
      enabled: false,
      setup: { secret, otpauthUri, setupToken, expiresAt },
    });
  }

  return NextResponse.json({
    success: true,
    enabled: isEnabled,
  });
}

/**
 * POST /api/admin/me/totp
 * Verifies a live 6-digit code from the user's authenticator app and enables encrypted TOTP 2FA.
 */
export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminAuth");
  if (!rl.success) return createRateLimitResponse(rl);

  await ensureFreshAdminRevocations(0);
  const actor = getAdminActor(request);
  if (!actor) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "No active administrative session." } },
      { status: 401 }
    );
  }

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: { code: "CSRF_ERROR", message: "Cross-origin request rejected." } },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = EnableAdminTotpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_FAILED",
            message: parsed.error.issues[0]?.message || "Invalid TOTP setup payload.",
          },
        },
        { status: 400 }
      );
    }

    const staff = await resolveActiveStaff(actor);
    if (!staff) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Active admin account not found." } },
        { status: 404 }
      );
    }

    // 1. Refuse silent overwrite if TOTP is already enabled (must disable with password + active code first)
    if (staff.totpEnabled) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "TOTP_ALREADY_ENABLED",
            message: "Two-factor authentication is already enabled. Disable your existing 2FA before re-enrolling.",
          },
        },
        { status: 409 }
      );
    }

    // 2. Require current password verification before enrolling 2FA
    if (!verifyStaffCurrentPassword(staff, parsed.data.currentPassword)) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_PASSWORD", message: "Current password is incorrect." } },
        { status: 401 }
      );
    }

    // 3. Verify server-signed setupToken bound to this exact userId (blocks client-invented secrets)
    const verifiedSetup = verifyTotpSetupToken(parsed.data.setupToken, staff.id);
    if (!verifiedSetup) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_SETUP_TOKEN",
            message: "2FA setup session has expired or is invalid. Please generate a fresh setup key.",
          },
        },
        { status: 400 }
      );
    }

    const secretUpper = verifiedSetup.secret;
    const isCodeValid = await verifyTotpCodeDistributed({
      secret: secretUpper,
      code: parsed.data.code,
      userId: staff.id,
      window: 1,
    });

    if (!isCodeValid) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_TOTP_CODE",
            message: "Invalid or expired 6-digit authenticator code. Verify device clock and try again.",
          },
        },
        { status: 400 }
      );
    }

    const updated = await store.setStaffTotp(staff.id, { enabled: true, secret: secretUpper });

    // Revoke other active sessions and rotate current session cookie
    const oldCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (oldCookie) revokeAdminSessionToken(oldCookie);
    revokeAllAdminSessionsForUser(updated.id);

    const { token, expiresAt } = createAdminSessionToken({
      role: updated.role || actor.role,
      userId: updated.id,
      email: updated.email || actor.email,
    });

    await logAdminAudit({
      actor: { ...actor, userId: updated.id, email: updated.email || actor.email },
      action: "ADMIN_TOTP_ENABLED",
      resourceType: "STAFF",
      resourceId: updated.id,
      metadata: { totpEnabled: true },
      request,
    });

    const response = NextResponse.json({
      success: true,
      enabled: true,
      message: "Two-factor authentication (TOTP) has been enabled for your admin account.",
      expiresAt,
    });

    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 2 * 60 * 60,
      sameSite: "strict",
    });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "TOTP_ENABLE_FAILED", message: "Failed to enable two-factor authentication." } },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/me/totp
 * Disables TOTP 2FA after verifying both current password AND a valid 6-digit authenticator code.
 */
export async function DELETE(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminAuth");
  if (!rl.success) return createRateLimitResponse(rl);

  await ensureFreshAdminRevocations(0);
  const actor = getAdminActor(request);
  if (!actor) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "No active administrative session." } },
      { status: 401 }
    );
  }

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: { code: "CSRF_ERROR", message: "Cross-origin request rejected." } },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = DisableAdminTotpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_FAILED",
            message: parsed.error.issues[0]?.message || "Current password and 6-digit code are required.",
          },
        },
        { status: 400 }
      );
    }

    const staff = await resolveActiveStaff(actor);
    if (!staff) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Active admin account not found." } },
        { status: 404 }
      );
    }

    // 1. Verify current password
    if (!verifyStaffCurrentPassword(staff, parsed.data.currentPassword)) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_PASSWORD", message: "Current password is incorrect." } },
        { status: 401 }
      );
    }

    // 2. Verify live TOTP code (distributed replay-checked)
    const activeSecret = await store.getStaffTotpSecret(staff.id);
    if (
      !activeSecret ||
      !(await verifyTotpCodeDistributed({ secret: activeSecret, code: parsed.data.code, userId: staff.id }))
    ) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_TOTP_CODE", message: "Invalid or expired 6-digit authenticator code." } },
        { status: 401 }
      );
    }

    const updated = await store.setStaffTotp(staff.id, { enabled: false });

    const oldCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (oldCookie) revokeAdminSessionToken(oldCookie);
    revokeAllAdminSessionsForUser(updated.id);

    const { token, expiresAt } = createAdminSessionToken({
      role: updated.role || actor.role,
      userId: updated.id,
      email: updated.email || actor.email,
    });

    await logAdminAudit({
      actor: { ...actor, userId: updated.id, email: updated.email || actor.email },
      action: "ADMIN_TOTP_DISABLED",
      resourceType: "STAFF",
      resourceId: updated.id,
      metadata: { totpEnabled: false },
      request,
    });

    const response = NextResponse.json({
      success: true,
      enabled: false,
      message: "Two-factor authentication has been disabled.",
      expiresAt,
    });

    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 2 * 60 * 60,
      sameSite: "strict",
    });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "TOTP_DISABLE_FAILED", message: "Failed to disable two-factor authentication." } },
      { status: 500 }
    );
  }
}
