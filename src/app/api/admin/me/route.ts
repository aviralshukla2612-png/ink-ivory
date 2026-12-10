import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { AdminRole, getAdminActor, normalizeAdminRole, ROLE_PERMISSIONS } from "@/lib/security/rbac";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminSecret,
  getAdminSession,
  hashPassword,
  revokeAdminSessionToken,
  revokeAllAdminSessionsForUser,
  verifyCsrfOrigin,
  verifyPasswordHash,
} from "@/lib/auth";
import { store } from "@/lib/store";
import { UpdateAdminCredentialsSchema } from "@/lib/security/validators";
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

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminMe");
  if (!rl.success) return createRateLimitResponse(rl);

  const actor = getAdminActor(request);

  if (!actor) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: No active administrative session." },
      { status: 401 }
    );
  }

  // Hydrate live email, name, active status, and role strictly by userId
  const staffList = await store.listStaff();
  const matched =
    staffList.find((s) => s.id === actor.userId) ||
    (actor.userId === "usr_admin_default" && actor.role === "ADMIN"
      ? staffList.find((s) => s.role === "ADMIN")
      : undefined);

  // Immediately reject deactivated or deleted non-bootstrap staff sessions
  if (matched && matched.isActive === false) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Administrative account has been deactivated." },
      { status: 401 }
    );
  }
  if (!matched && actor.userId !== "usr_admin_default") {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Staff account no longer exists." },
      { status: 401 }
    );
  }

  const resolvedRole = normalizeAdminRole(matched?.role || actor.role);
  if (!resolvedRole) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Invalid administrative role." },
      { status: 403 }
    );
  }

  const resolvedActor = {
    ...actor,
    userId: matched?.id || actor.userId,
    email: matched?.email || actor.email,
    name: matched?.name || "You Are Mine Admin",
    role: resolvedRole,
    hasCustomPassword: Boolean(matched?.passwordHash),
    totpEnabled: Boolean(matched?.totpEnabled),
  };

  const permissions = ROLE_PERMISSIONS[resolvedRole] || [];
  const activeSession = getAdminSession(request);

  return NextResponse.json({
    success: true,
    actor: resolvedActor,
    permissions,
    session: {
      issuedAt: activeSession?.issuedAt || Date.now(),
      expiresAt: activeSession?.expiresAt || Date.now() + 2 * 60 * 60 * 1000,
      maxDurationMs: 2 * 60 * 60 * 1000,
    },
  });
}

export async function PATCH(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminAuth");
  if (!rl.success) return createRateLimitResponse(rl);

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
    const cleanedBody = {
      currentPassword: typeof body.currentPassword === "string" ? body.currentPassword : "",
      newEmail: typeof body.newEmail === "string" && body.newEmail.trim() ? body.newEmail.trim() : undefined,
      name: typeof body.name === "string" && body.name.trim() ? body.name.trim() : undefined,
      newPassword: typeof body.newPassword === "string" && body.newPassword ? body.newPassword : undefined,
    };

    const parsed = UpdateAdminCredentialsSchema.safeParse(cleanedBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_FAILED",
            message: parsed.error.issues[0]?.message || "Invalid credential input.",
          },
        },
        { status: 400 }
      );
    }

    const staffList = await store.listStaff();
    const currentStaff =
      staffList.find((s) => s.id === actor.userId) ||
      (actor.userId === "usr_admin_default" && actor.role === "ADMIN"
        ? staffList.find((s) => s.role === "ADMIN")
        : undefined);

    if (!currentStaff || currentStaff.isActive === false) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Active admin account record not found." } },
        { status: 404 }
      );
    }

    // Verify current password strictly before permitting ID or password changes
    const curPass = parsed.data.currentPassword.trim();
    let adminSecret = "";
    try {
      adminSecret = getAdminSecret();
    } catch {}
    const envAdminHash = process.env.ADMIN_PASSWORD_HASH?.trim() || "";
    const envAdminPass = process.env.ADMIN_PASSWORD?.trim() || "";

    let currentPasswordValid = false;
    if (currentStaff.passwordHash) {
      currentPasswordValid = verifyPasswordHash(curPass, currentStaff.passwordHash);
    } else {
      // Bootstrap account without a custom password yet — verify against configured server password/secret
      currentPasswordValid =
        (Boolean(envAdminHash) && verifyPasswordHash(curPass, envAdminHash)) ||
        (Boolean(envAdminPass) && constantTimeMatch(curPass, envAdminPass)) ||
        (Boolean(adminSecret) && constantTimeMatch(curPass, adminSecret));
    }

    if (!currentPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_CURRENT_PASSWORD",
            message: "Current password is incorrect. Please enter your current login password.",
          },
        },
        { status: 401 }
      );
    }

    const updated = await store.updateAdminCredentials({
      currentUserId: currentStaff.id,
      currentEmail: currentStaff.email,
      newEmail: parsed.data.newEmail,
      newName: parsed.data.name,
      newPasswordHash: parsed.data.newPassword ? hashPassword(parsed.data.newPassword) : undefined,
    });

    // Rotate active session token & invalidate all other prior sessions on password change
    const oldCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (oldCookie) {
      revokeAdminSessionToken(oldCookie);
    }
    if (parsed.data.newPassword) {
      revokeAllAdminSessionsForUser(updated.id);
    }

    const { token, expiresAt, role } = createAdminSessionToken({
      role: updated.role || actor.role,
      userId: updated.id,
      email: updated.email,
    });

    const updatedEmail = updated.email || actor.email;
    await logAdminAudit({
      actor: { ...actor, userId: updated.id, email: updatedEmail },
      action: "ADMIN_CREDENTIALS_UPDATED",
      resourceType: "STAFF",
      resourceId: updated.id,
      metadata: {
        emailChanged: Boolean(
          parsed.data.newEmail &&
            parsed.data.newEmail.toLowerCase() !== (currentStaff.email || "").toLowerCase()
        ),
        passwordChanged: Boolean(parsed.data.newPassword),
        nameChanged: Boolean(parsed.data.name && parsed.data.name !== currentStaff.name),
      },
      request,
    });

    const isProduction = process.env.NODE_ENV === "production";
    const response = NextResponse.json({
      success: true,
      message: "Admin login credentials updated successfully.",
      actor: {
        userId: updated.id,
        role: updated.role || role,
        email: updated.email,
        name: updated.name,
        hasCustomPassword: Boolean(updated.passwordHash),
      },
      expiresAt,
    });

    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      path: "/",
      httpOnly: true,
      secure: isProduction,
      maxAge: 2 * 60 * 60,
      sameSite: "strict",
    });

    return response;
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "CREDENTIALS_UPDATE_FAILED",
          message: error?.message || "Failed to update admin credentials.",
        },
      },
      { status: 400 }
    );
  }
}
