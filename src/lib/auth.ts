import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { logSecurityEvent } from "./security/logger";

export const GUEST_COOKIE_NAME = "ink_ivory_guest_token";
export const ADMIN_COOKIE_NAME = "ink_ivory_admin_session";
export const OTP_VERIFIED_COOKIE_NAME = "ink_ivory_phone_verified";

const globalForSecrets = globalThis as unknown as {
  __yamDevHmacSecret?: string;
  __yamDevAdminSecret?: string;
  __yamRevokedAdminSessions?: Map<string, number>;
};

function getRevokedAdminSessionStore(): Map<string, number> {
  if (!globalForSecrets.__yamRevokedAdminSessions) {
    globalForSecrets.__yamRevokedAdminSessions = new Map<string, number>();
  }
  const store = globalForSecrets.__yamRevokedAdminSessions;
  const now = Date.now();
  if (store.size > 0) {
    for (const [sid, exp] of store.entries()) {
      if (exp <= now) store.delete(sid);
    }
  }
  return store;
}

export function isAdminSessionRevoked(sessionId: string): boolean {
  if (!sessionId) return false;
  const exp = getRevokedAdminSessionStore().get(sessionId);
  return typeof exp === "number" && exp > Date.now();
}

/**
 * Revokes an active admin session token server-side until its natural expiry.
 */
export function revokeAdminSessionToken(sessionToken: string): string | null {
  if (!sessionToken || typeof sessionToken !== "string") return null;
  const parts = sessionToken.split(".");
  if (parts.length !== 5 && parts.length !== 3) return null;
  const sessionId = parts[0];
  const expiresAtStr = parts.length === 5 ? parts[3] : parts[1];
  const expiresAt = parseInt(expiresAtStr, 10);
  if (!sessionId || isNaN(expiresAt) || expiresAt <= Date.now()) return null;

  // Only accept authentic tokens signed by this server before storing
  const verified = verifyAdminSessionToken(sessionToken);
  if (!verified) return null;

  getRevokedAdminSessionStore().set(verified.sessionId, verified.expiresAt);
  return verified.sessionId;
}

export function getHmacSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && !envSecret.includes("fallback") && !envSecret.includes("replace")) {
    return envSecret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("SECURITY CONFIG ERROR: SESSION_SECRET environment variable must be set in production.");
  }
  if (!globalForSecrets.__yamDevHmacSecret) {
    globalForSecrets.__yamDevHmacSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForSecrets.__yamDevHmacSecret;
}

export function getAdminSecret(): string {
  const envSecret = process.env.ADMIN_SECRET_KEY?.trim();
  if (envSecret && !envSecret.includes("replace")) {
    return envSecret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("SECURITY CONFIG ERROR: ADMIN_SECRET_KEY environment variable must be set in production.");
  }
  if (!globalForSecrets.__yamDevAdminSecret) {
    globalForSecrets.__yamDevAdminSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForSecrets.__yamDevAdminSecret;
}

/**
 * Hashes a password with scrypt and a per-password 16-byte random salt.
 */
export function hashPassword(plainText: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plainText, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

/**
 * Verifies a plaintext password against a stored scrypt:<salt>:<hash> string in constant time.
 */
export function verifyPasswordHash(plainText: string, storedHash: string): boolean {
  if (!plainText || !storedHash || !storedHash.startsWith("scrypt:")) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3) return false;
  const [, salt, hexHash] = parts;
  try {
    const derived = crypto.scryptSync(plainText, salt, 64);
    const expected = Buffer.from(hexHash, "hex");
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/**
 * Creates an HMAC signature for a token to prevent client-side forgery.
 */
export function signToken(token: string): string {
  return crypto.createHmac("sha256", getHmacSecret()).update(token).digest("hex").slice(0, 24);
}

/**
 * Validates a signed token format: <rawToken>.<sig>
 */
export function verifySignedToken(signedToken: string): string | null {
  const parts = signedToken.split(".");
  if (parts.length !== 2) return null;
  const [rawToken, sig] = parts;
  const expectedSig = signToken(rawToken);

  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return rawToken;
    }
  } catch (e) {
    return null;
  }
  return null;
}

export interface AdminSessionData {
  sessionId: string;
  role: string;
  userId: string;
  email: string;
  expiresAt: number;
}

/**
 * Creates a secure, signed, time-bound admin session token:
 * Supports RBAC staff role and user identification.
 */
export function createAdminSessionToken(options?: {
  role?: string;
  userId?: string;
  email?: string;
  durationMs?: number;
}): { token: string; expiresAt: number; role: string; userId: string } {
  const durationMs = options?.durationMs || 2 * 60 * 60 * 1000;
  const sessionId = "adm_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  const role = options?.role === "SUPER_ADMIN" ? "ADMIN" : options?.role || "ADMIN";
  const userId = options?.userId || "usr_admin_default";
  const expiresAt = Date.now() + durationMs;

  const payload = `${sessionId}.${role}.${userId}.${expiresAt}`;
  const sig = crypto.createHmac("sha256", getAdminSecret()).update(payload).digest("hex").slice(0, 32);

  return {
    token: `${payload}.${sig}`,
    expiresAt,
    role,
    userId,
  };
}

/**
 * Verifies an admin session token in constant time and returns decoded session data.
 */
export function verifyAdminSessionToken(sessionToken: string): AdminSessionData | null {
  if (!sessionToken || typeof sessionToken !== "string") return null;
  const parts = sessionToken.split(".");

  // 1. RBAC Format: sessionId.role.userId.expiresAt.sig
  if (parts.length === 5) {
    const [sessionId, role, userId, expiresAtStr, sig] = parts;
    const expiresAt = parseInt(expiresAtStr, 10);
    if (isNaN(expiresAt) || Date.now() > expiresAt) return null;
    if (isAdminSessionRevoked(sessionId)) return null;

    const payload = `${sessionId}.${role}.${userId}.${expiresAtStr}`;
    const expectedSig = crypto.createHmac("sha256", getAdminSecret()).update(payload).digest("hex").slice(0, 32);

    try {
      const a = Buffer.from(sig);
      const b = Buffer.from(expectedSig);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return {
          sessionId,
          role: role === "SUPER_ADMIN" ? "ADMIN" : role,
          userId,
          email: "admin@youaremine.online",
          expiresAt,
        };
      }
    } catch (e) {
      return null;
    }
    return null;
  }

  // 2. Compatibility Format: sessionId.expiresAt.sig
  if (parts.length === 3) {
    const [sessionId, expiresAtStr, sig] = parts;
    const expiresAt = parseInt(expiresAtStr, 10);
    if (isNaN(expiresAt) || Date.now() > expiresAt) return null;
    if (isAdminSessionRevoked(sessionId)) return null;

    const payload = `${sessionId}.${expiresAtStr}`;
    const expectedSig = crypto.createHmac("sha256", getAdminSecret()).update(payload).digest("hex").slice(0, 32);

    try {
      const a = Buffer.from(sig);
      const b = Buffer.from(expectedSig);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return {
          sessionId,
          role: "ADMIN",
          userId: "usr_admin_default",
          email: "admin@youaremine.online",
          expiresAt,
        };
      }
    } catch (e) {
      return null;
    }
  }

  return null;
}

/**
 * Retrieves the verified admin session from cookies or authorization headers.
 */
export function getAdminSession(request: NextRequest): AdminSessionData | null {
  const sessionCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (sessionCookie) {
    const verified = verifyAdminSessionToken(sessionCookie);
    if (verified) return verified;
  }

  const headerKey =
    request.headers.get("x-admin-key") ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (headerKey) {
    const trimmedKey = headerKey.trim();
    const verifiedBearerSession = verifyAdminSessionToken(trimmedKey);
    if (verifiedBearerSession) return verifiedBearerSession;

    try {
      const a = Buffer.from(trimmedKey);
      const b = Buffer.from(getAdminSecret().trim());
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return {
          sessionId: "adm_master_header",
          role: "ADMIN",
          userId: "usr_admin_default",
          email: "admin@youaremine.online",
          expiresAt: Date.now() + 3600000,
        };
      }
    } catch (e) {
      // Fall through to failure
    }
  }

  return null;
}

/**
 * Extracts or generates a cryptographically signed guest token for anonymous customer draft ownership.
 * Rejects unsigned client-fabricated tokens.
 */
export function getOrCreateGuestToken(request: NextRequest): { guestToken: string; signedGuestToken: string; isNew: boolean } {
  const existingCookie = request.cookies.get(GUEST_COOKIE_NAME)?.value;
  const headerToken = request.headers.get("x-guest-token");

  if (existingCookie) {
    const verified = verifySignedToken(existingCookie);
    if (verified && /^gst_[a-zA-Z0-9_-]{16,64}$/.test(verified)) {
      return { guestToken: verified, signedGuestToken: existingCookie, isNew: false };
    }
  }

  if (headerToken) {
    const verified = verifySignedToken(headerToken);
    if (verified && /^gst_[a-zA-Z0-9_-]{16,64}$/.test(verified)) {
      return { guestToken: verified, signedGuestToken: headerToken, isNew: false };
    }
  }

  // Generate new cryptographically secure server-signed token
  const rawToken = "gst_" + crypto.randomUUID().replace(/-/g, "");
  return { guestToken: rawToken, signedGuestToken: `${rawToken}.${signToken(rawToken)}`, isNew: true };
}

/**
 * Sets signed HttpOnly guest token cookie and x-guest-token header on an outgoing response.
 */
export function setGuestTokenCookie(response: NextResponse, rawToken: string) {
  const signed = rawToken.includes(".") ? rawToken : `${rawToken}.${signToken(rawToken)}`;
  const isProduction = process.env.NODE_ENV === "production";

  response.cookies.set({
    name: GUEST_COOKIE_NAME,
    value: signed,
    path: "/",
    httpOnly: true,
    secure: isProduction,
    maxAge: 365 * 24 * 60 * 60, // 1 year
    sameSite: "lax",
  });
  response.headers.set("x-guest-token", signed);
}

/**
 * Creates a signed, time-limited OTP verification proof token bound to a 10-digit mobile number.
 */
export function createOtpVerificationToken(phone: string, ttlMs: number = 30 * 60 * 1000): string {
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const expiresAt = Date.now() + ttlMs;
  const nonce = crypto.randomBytes(8).toString("hex");
  const payload = `otp1.${cleanPhone}.${expiresAt}.${nonce}`;
  const sig = crypto.createHmac("sha256", getHmacSecret()).update(payload).digest("hex").slice(0, 32);
  return `${payload}.${sig}`;
}

/**
 * Verifies a signed OTP verification token and checks phone binding + expiry in constant time.
 */
export function verifyOtpVerificationToken(token: string | undefined | null, expectedPhone?: string): string | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 5 || parts[0] !== "otp1") return null;
  const [, phone, expiresAtStr, nonce, sig] = parts;
  const expiresAt = parseInt(expiresAtStr, 10);
  if (!phone || phone.length !== 10 || isNaN(expiresAt) || Date.now() > expiresAt) return null;
  if (expectedPhone) {
    const cleanExpected = expectedPhone.replace(/\D/g, "").slice(-10);
    if (cleanExpected && cleanExpected !== phone) return null;
  }
  const payload = `otp1.${phone}.${expiresAtStr}.${nonce}`;
  const expectedSig = crypto.createHmac("sha256", getHmacSecret()).update(payload).digest("hex").slice(0, 32);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return phone;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Sets an HttpOnly OTP-verified session cookie cleanly.
 */
export function setOtpVerifiedCookie(response: NextResponse, verificationToken: string) {
  const isProduction = process.env.NODE_ENV === "production";
  response.cookies.set({
    name: OTP_VERIFIED_COOKIE_NAME,
    value: verificationToken,
    path: "/",
    httpOnly: true,
    secure: isProduction,
    maxAge: 30 * 60, // 30 minutes
    sameSite: "lax",
  });
}

/**
 * Verifies that the requester owns the target draft (IDOR Prevention).
 */
export function verifyOwnership(
  draft: { guestToken: string; userId?: string },
  clientGuestToken: string,
  userId?: string
): boolean {
  if (userId && draft.userId === userId) return true;
  if (draft.guestToken && draft.guestToken === clientGuestToken) return true;

  logSecurityEvent({
    event: "IDOR_ATTEMPT_BLOCKED",
    level: "WARN",
    guestToken: clientGuestToken,
    userId,
    details: {
      draftGuestToken: draft.guestToken ? "[MASKED]" : "none",
      draftUserId: draft.userId,
    },
  });

  return false;
}

/**
 * Verifies administrative authorization using:
 * 1. Cryptographically signed, unexpired admin session cookie (SEC-S2-003).
 * 2. Constant-time comparison against ADMIN_SECRET_KEY for CLI/API/Automated Testing.
 */
export function verifyAdminAccess(request: NextRequest): boolean {
  // 1. Check HttpOnly Admin Session Cookie (Browser Admin Console)
  const sessionCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (sessionCookie && verifyAdminSessionToken(sessionCookie)) {
    return true;
  }

  // 2. Check API Headers (x-admin-key or Authorization Bearer)
  const headerKey =
    request.headers.get("x-admin-key") ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (headerKey) {
    const trimmedKey = headerKey.trim();
    const verifiedBearerSession = verifyAdminSessionToken(trimmedKey);
    if (verifiedBearerSession) return true;

    try {
      const a = Buffer.from(trimmedKey);
      const b = Buffer.from(getAdminSecret().trim());
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return true;
      }
    } catch (e) {
      // Fall through to failure
    }
  }

  logSecurityEvent({
    event: "ADMIN_ACCESS_FAILED",
    level: "WARN",
    details: { reason: "Missing or invalid administrative credentials supplied" },
  });

  return false;
}

/**
 * Validates request Origin, Referer, and Sec-Fetch-Site headers against Host to prevent CSRF.
 */
export function verifyCsrfOrigin(request: NextRequest): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  const isDevLocalOrigin = (value: string | null): boolean => {
    if (process.env.NODE_ENV === "production" || !value) return false;
    try {
      const origin = new URL(value).origin;
      return /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i.test(origin);
    } catch {
      return false;
    }
  };

  if (fetchSite && fetchSite.toLowerCase() === "cross-site") {
    const reqOrigin = request.headers.get("origin");
    if (!isDevLocalOrigin(reqOrigin)) {
      return false;
    }
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (!origin || !host) {
    const referer = request.headers.get("referer");
    if (referer && host) {
      if (isDevLocalOrigin(referer)) return true;
      try {
        const url = new URL(referer);
        return url.host === host;
      } catch {
        return false;
      }
    }
    return true;
  }

  if (isDevLocalOrigin(origin)) {
    return true;
  }

  try {
    const originUrl = new URL(origin);
    return originUrl.host === host;
  } catch {
    return false;
  }
}

