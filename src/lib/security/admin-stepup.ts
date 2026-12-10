import crypto from "crypto";
import { getAdminSecret, verifyPasswordHash } from "@/lib/auth";
import { verifyTotpCodeDistributed } from "@/lib/security/totp";
import { store, type UserRecord } from "@/lib/store";
import type { AdminActor } from "@/lib/security/rbac";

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

/**
 * Strips all sensitive credential fields (passwordHash, totpSecretEncrypted)
 * before returning any staff user record in API responses.
 */
export function sanitizeStaffRecord<T extends Partial<UserRecord>>(
  record: T
): Omit<T, "passwordHash" | "totpSecretEncrypted"> & { totpEnabled: boolean } {
  const {
    passwordHash: _ph,
    totpSecretEncrypted: _ts,
    ...safe
  } = record;
  return {
    ...safe,
    totpEnabled: Boolean(record.totpEnabled),
  };
}

export interface StepUpResult {
  ok: boolean;
  status?: number;
  code?: string;
  message?: string;
  requiresTotp?: boolean;
  staff?: UserRecord;
}

/**
 * Verifies step-up re-authentication (current password + live 6-digit TOTP if 2FA is active)
 * for sensitive admin account and privilege mutations.
 */
export async function verifyAdminStepUp(params: {
  actor: AdminActor;
  currentPassword?: string;
  totpCode?: string;
}): Promise<StepUpResult> {
  const staffList = await store.listStaff();
  const currentStaff =
    staffList.find((s) => s.id === params.actor.userId) ||
    (params.actor.userId === "usr_admin_default" && params.actor.role === "ADMIN"
      ? staffList.find((s) => s.role === "ADMIN" && s.isActive !== false)
      : undefined);

  if (!currentStaff || currentStaff.isActive === false) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Active administrative account record not found.",
    };
  }

  const curPass = typeof params.currentPassword === "string" ? params.currentPassword : "";
  if (!curPass) {
    return {
      ok: false,
      status: 400,
      code: "STEP_UP_REQUIRED",
      message: "Please enter your current password to confirm this security change.",
    };
  }

  let currentPasswordValid = false;
  if (currentStaff.passwordHash) {
    currentPasswordValid = verifyPasswordHash(curPass, currentStaff.passwordHash);
  } else if (currentStaff.role === "ADMIN" || currentStaff.role === "SUPER_ADMIN") {
    // Bootstrap ADMIN account without a custom password yet — strictly verify configured env password
    const envAdminHash = process.env.ADMIN_PASSWORD_HASH?.trim() || "";
    const envAdminPass = process.env.ADMIN_PASSWORD?.trim() || "";
    let adminSecret = "";
    try {
      adminSecret = getAdminSecret();
    } catch {
      adminSecret = "";
    }

    if (envAdminHash || envAdminPass) {
      currentPasswordValid =
        (Boolean(envAdminHash) && verifyPasswordHash(curPass, envAdminHash)) ||
        (Boolean(envAdminPass) && constantTimeMatch(curPass, envAdminPass));
    } else {
      // Only allow ADMIN_SECRET_KEY bootstrap fallback when neither ADMIN_PASSWORD nor ADMIN_PASSWORD_HASH is set
      currentPasswordValid = Boolean(adminSecret) && constantTimeMatch(curPass, adminSecret);
    }
  }

  if (!currentPasswordValid) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_CURRENT_PASSWORD",
      message: "Current password is incorrect. Please enter your current login password.",
    };
  }

  // Enforce live 6-digit TOTP re-verification whenever 2FA is active on this account
  const staffTotpSecret = await store.getStaffTotpSecret(currentStaff.id);
  const envAdminTotpSecret =
    currentStaff.role === "ADMIN" || currentStaff.role === "SUPER_ADMIN"
      ? (process.env.ADMIN_TOTP_SECRET || "").trim().toUpperCase()
      : "";
  const activeTotpSecret =
    staffTotpSecret ||
    (envAdminTotpSecret && !envAdminTotpSecret.includes("REPLACE_WITH") ? envAdminTotpSecret : "");

  if (activeTotpSecret) {
    const code = typeof params.totpCode === "string" ? params.totpCode.trim() : "";
    if (!code) {
      return {
        ok: false,
        status: 401,
        code: "TOTP_REQUIRED",
        requiresTotp: true,
        message: "Enter your 6-digit authenticator code (2FA) to confirm this security change.",
      };
    }
    const validTotp = await verifyTotpCodeDistributed({
      secret: activeTotpSecret,
      code,
      userId: currentStaff.id,
      window: 1,
    });
    if (!validTotp) {
      return {
        ok: false,
        status: 401,
        code: "INVALID_TOTP",
        requiresTotp: true,
        message: "Invalid or expired 6-digit authenticator code. Please try again.",
      };
    }
  }

  return { ok: true, staff: currentStaff };
}
