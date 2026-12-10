import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { logSecurityEvent } from "./security/logger";
import {
  isPostgresPersistenceConfigured,
  loadRevocationsFromPostgres,
  mirrorRevocationsToPostgres,
} from "./db/postgres-persistence";

export const GUEST_COOKIE_NAME = "ink_ivory_guest_token";
export const ADMIN_COOKIE_NAME = "ink_ivory_admin_session";
export const OTP_VERIFIED_COOKIE_NAME = "ink_ivory_phone_verified";

interface PersistedRevocationState {
  sessions: Record<string, number>;
  usersRevokedBefore: Record<string, number>;
}

const REVOCATION_FILE = path.join(process.cwd(), "data", "admin-revocations.json");

const globalForSecrets = globalThis as unknown as {
  __yamDevHmacSecret?: string;
  __yamDevAdminSecret?: string;
  __yamDevAdminSessionSecret?: string;
  __yamRevokedAdminSessions?: Map<string, number>;
  __yamRevokedAdminUsersBefore?: Map<string, number>;
  __yamRevocationsLoaded?: boolean;
  __yamRevocationsRedisLastSyncMs?: number;
  __yamRevocationsRedisSyncInFlight?: boolean;
};

const REDIS_REVOCATION_STATE_KEY = "yam:security:admin_revocations:v1";

function getUpstashRestConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token || url.includes("REPLACE_WITH") || token.includes("REPLACE_WITH")) {
    return null;
  }
  return { url, token };
}

function mirrorRevocationsToRedis(state: PersistedRevocationState): void {
  const cfg = getUpstashRestConfig();
  if (!cfg) return;
  // Fire-and-forget best-effort distributed mirror so multi-node instances share revocations
  void fetch(`${cfg.url}/set/${encodeURIComponent(REDIS_REVOCATION_STATE_KEY)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(state),
  }).catch(() => {});
}

export async function syncAdminRevocationsFromRedis(): Promise<void> {
  const cfg = getUpstashRestConfig();
  const usePg = isPostgresPersistenceConfigured();
  if ((!cfg && !usePg) || globalForSecrets.__yamRevocationsRedisSyncInFlight) return;
  globalForSecrets.__yamRevocationsRedisSyncInFlight = true;
  globalForSecrets.__yamRevocationsRedisLastSyncMs = Date.now();
  try {
    const mergeState = (parsed: Partial<PersistedRevocationState> | null) => {
      if (!parsed) return;
      const now = Date.now();
      if (parsed.sessions && typeof parsed.sessions === "object") {
        for (const [sid, exp] of Object.entries(parsed.sessions)) {
          if (typeof exp === "number" && exp > now) {
            globalForSecrets.__yamRevokedAdminSessions!.set(sid, exp);
          }
        }
      }
      if (parsed.usersRevokedBefore && typeof parsed.usersRevokedBefore === "object") {
        for (const [uid, ts] of Object.entries(parsed.usersRevokedBefore)) {
          if (typeof ts === "number" && ts > 0) {
            const prev = globalForSecrets.__yamRevokedAdminUsersBefore!.get(uid) || 0;
            if (ts > prev) globalForSecrets.__yamRevokedAdminUsersBefore!.set(uid, ts);
          }
        }
      }
    };

    if (usePg) {
      const pgState = await loadRevocationsFromPostgres();
      mergeState(pgState);
    }

    if (cfg) {
      const res = await fetch(`${cfg.url}/get/${encodeURIComponent(REDIS_REVOCATION_STATE_KEY)}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${cfg.token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const payload = await res.json().catch(() => null);
        const raw = payload?.result;
        if (raw) {
          const parsed = (typeof raw === "string" ? JSON.parse(raw) : raw) as Partial<PersistedRevocationState>;
          mergeState(parsed);
        }
      }
    }
  } catch {
    // Non-fatal: local disk + memory revocation state remains authoritative
  } finally {
    globalForSecrets.__yamRevocationsRedisSyncInFlight = false;
  }
}

function maybeBackgroundSyncRevocationsFromRedis(): void {
  const last = globalForSecrets.__yamRevocationsRedisLastSyncMs || 0;
  if (Date.now() - last > 5_000 && (getUpstashRestConfig() || isPostgresPersistenceConfigured())) {
    void syncAdminRevocationsFromRedis();
  }
}

/**
 * Awaits a fresh revocation sync from PostgreSQL/Redis before high-privilege admin mutations,
 * eliminating multi-node revocation lag when staff are deactivated, demoted, or logged out.
 */
export async function ensureFreshAdminRevocations(maxStalenessMs = 0): Promise<void> {
  if (!getUpstashRestConfig() && !isPostgresPersistenceConfigured()) return;
  const last = globalForSecrets.__yamRevocationsRedisLastSyncMs || 0;
  if (maxStalenessMs > 0 && Date.now() - last <= maxStalenessMs) return;
  await syncAdminRevocationsFromRedis();
}

function ensureRevocationsLoaded() {
  if (!globalForSecrets.__yamRevokedAdminSessions) {
    globalForSecrets.__yamRevokedAdminSessions = new Map<string, number>();
  }
  if (!globalForSecrets.__yamRevokedAdminUsersBefore) {
    globalForSecrets.__yamRevokedAdminUsersBefore = new Map<string, number>();
  }
  if (globalForSecrets.__yamRevocationsLoaded) return;
  globalForSecrets.__yamRevocationsLoaded = true;

  try {
    if (fs.existsSync(REVOCATION_FILE)) {
      const raw = fs.readFileSync(REVOCATION_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<PersistedRevocationState>;
      const now = Date.now();
      if (parsed.sessions && typeof parsed.sessions === "object") {
        for (const [sid, exp] of Object.entries(parsed.sessions)) {
          if (typeof exp === "number" && exp > now) {
            globalForSecrets.__yamRevokedAdminSessions.set(sid, exp);
          }
        }
      }
      if (parsed.usersRevokedBefore && typeof parsed.usersRevokedBefore === "object") {
        for (const [uid, ts] of Object.entries(parsed.usersRevokedBefore)) {
          if (typeof ts === "number" && ts > 0) {
            globalForSecrets.__yamRevokedAdminUsersBefore.set(uid, ts);
          }
        }
      }
    }
  } catch {
    // Non-fatal on read-only or fresh environments
  }
}

function persistRevocationsToDisk() {
  ensureRevocationsLoaded();
  const sessions: Record<string, number> = {};
  const now = Date.now();
  for (const [sid, exp] of globalForSecrets.__yamRevokedAdminSessions!.entries()) {
    if (exp > now) sessions[sid] = exp;
  }
  const usersRevokedBefore: Record<string, number> = {};
  for (const [uid, ts] of globalForSecrets.__yamRevokedAdminUsersBefore!.entries()) {
    usersRevokedBefore[uid] = ts;
  }
  try {
    const dir = path.dirname(REVOCATION_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = `${REVOCATION_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ sessions, usersRevokedBefore }, null, 2), {
      encoding: "utf8",
      mode: 0o600,
    });
    fs.renameSync(tmp, REVOCATION_FILE);
  } catch {
    // Best-effort persistence on read-only hosts; in-memory revocation still applies
  }
  mirrorRevocationsToRedis({ sessions, usersRevokedBefore });
  if (isPostgresPersistenceConfigured()) {
    void mirrorRevocationsToPostgres({ sessions, usersRevokedBefore });
  }
}

function getRevokedAdminSessionStore(): Map<string, number> {
  ensureRevocationsLoaded();
  const store = globalForSecrets.__yamRevokedAdminSessions!;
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
  maybeBackgroundSyncRevocationsFromRedis();
  const exp = getRevokedAdminSessionStore().get(sessionId);
  return typeof exp === "number" && exp > Date.now();
}

export function isAdminUserSessionRevoked(userId: string, issuedAtMs: number): boolean {
  if (!userId) return false;
  ensureRevocationsLoaded();
  maybeBackgroundSyncRevocationsFromRedis();
  const revokedBefore = globalForSecrets.__yamRevokedAdminUsersBefore!.get(userId);
  return typeof revokedBefore === "number" && issuedAtMs < revokedBefore;
}

/**
 * Immediately revokes ALL existing admin sessions for a specific staff userId
 * (e.g. on deactivation, role demotion, password change, or staff deletion).
 * Persisted to disk so revocations survive server restarts.
 */
export function revokeAllAdminSessionsForUser(userId: string): void {
  if (!userId) return;
  ensureRevocationsLoaded();
  globalForSecrets.__yamRevokedAdminUsersBefore!.set(userId, Date.now());
  persistRevocationsToDisk();
}

/**
 * Revokes an active admin session token server-side until its natural expiry (persisted).
 */
export function revokeAdminSessionToken(sessionToken: string): string | null {
  if (!sessionToken || typeof sessionToken !== "string") return null;
  const verified = verifyAdminSessionToken(sessionToken);
  if (!verified || verified.expiresAt <= Date.now()) return null;

  getRevokedAdminSessionStore().set(verified.sessionId, verified.expiresAt);
  persistRevocationsToDisk();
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
 * Dedicated HMAC signing secret for admin session cookies.
 * Uses ADMIN_SESSION_SECRET when configured (recommended to separate session signing
 * from break-glass ADMIN_SECRET_KEY), falling back to a domain-separated derivation of ADMIN_SECRET_KEY.
 */
export function getAdminSessionSigningSecret(): string {
  const dedicated = process.env.ADMIN_SESSION_SECRET?.trim();
  if (dedicated && !dedicated.includes("replace") && dedicated.length >= 24) {
    return dedicated;
  }
  return crypto
    .createHmac("sha256", getAdminSecret())
    .update("yam_admin_session_signing_key_v2")
    .digest("hex");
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
  issuedAt: number;
  expiresAt: number;
}

/**
 * Creates a secure, signed, time-bound admin session token (v2 format):
 * v2.<sessionId>.<role>.<userId>.<emailB64>.<issuedAt>.<expiresAt>.<sig>
 * Embeds real staff email & issuedAt for accurate audit attribution and per-user instant revocation.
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
  const email = (options?.email || "admin@youaremine.online").trim().toLowerCase();
  const emailB64 = Buffer.from(email, "utf8").toString("base64url");
  const issuedAt = Date.now();
  const expiresAt = issuedAt + durationMs;

  const payload = `v2.${sessionId}.${role}.${userId}.${emailB64}.${issuedAt}.${expiresAt}`;
  const sig = crypto
    .createHmac("sha256", getAdminSessionSigningSecret())
    .update(payload)
    .digest("hex")
    .slice(0, 32);

  return {
    token: `${payload}.${sig}`,
    expiresAt,
    role,
    userId,
  };
}

/**
 * Verifies an admin session token in constant time and returns decoded session data.
 * Rejects expired, individually revoked, and user-wide revoked tokens.
 */
export function verifyAdminSessionToken(sessionToken: string): AdminSessionData | null {
  if (!sessionToken || typeof sessionToken !== "string") return null;
  const parts = sessionToken.split(".");

  // 1. V2 Format: v2.sessionId.role.userId.emailB64.issuedAt.expiresAt.sig
  if (parts.length === 8 && parts[0] === "v2") {
    const [, sessionId, role, userId, emailB64, issuedAtStr, expiresAtStr, sig] = parts;
    const issuedAt = parseInt(issuedAtStr, 10);
    const expiresAt = parseInt(expiresAtStr, 10);
    if (isNaN(issuedAt) || isNaN(expiresAt) || Date.now() > expiresAt) return null;
    if (isAdminSessionRevoked(sessionId)) return null;
    if (isAdminUserSessionRevoked(userId, issuedAt)) return null;

    const payload = `v2.${sessionId}.${role}.${userId}.${emailB64}.${issuedAtStr}.${expiresAtStr}`;
    const expectedSig = crypto
      .createHmac("sha256", getAdminSessionSigningSecret())
      .update(payload)
      .digest("hex")
      .slice(0, 32);

    try {
      const a = Buffer.from(sig);
      const b = Buffer.from(expectedSig);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        const decodedEmail = Buffer.from(emailB64, "base64url").toString("utf8") || "admin@youaremine.online";
        return {
          sessionId,
          role: role === "SUPER_ADMIN" ? "ADMIN" : role,
          userId,
          email: decodedEmail,
          issuedAt,
          expiresAt,
        };
      }
    } catch {
      return null;
    }
    return null;
  }

  // 2. Legacy 5-part RBAC Format: sessionId.role.userId.expiresAt.sig (for smooth rollout)
  if (parts.length === 5) {
    const [sessionId, role, userId, expiresAtStr, sig] = parts;
    const expiresAt = parseInt(expiresAtStr, 10);
    const approxIssuedAt = expiresAt - 2 * 60 * 60 * 1000;
    if (isNaN(expiresAt) || Date.now() > expiresAt) return null;
    if (isAdminSessionRevoked(sessionId)) return null;
    if (isAdminUserSessionRevoked(userId, approxIssuedAt)) return null;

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
          issuedAt: approxIssuedAt,
          expiresAt,
        };
      }
    } catch {
      return null;
    }
    return null;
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

    // Non-expiring raw ADMIN_SECRET_KEY header auth is disabled in production by default;
    // enable explicitly via ALLOW_ADMIN_MASTER_KEY_HEADER=true only when needed for automation.
    const allowMasterHeader =
      process.env.NODE_ENV !== "production" || process.env.ALLOW_ADMIN_MASTER_KEY_HEADER === "true";

    if (allowMasterHeader) {
      try {
        const a = Buffer.from(trimmedKey);
        const b = Buffer.from(getAdminSecret().trim());
        if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
          const now = Date.now();
          return {
            sessionId: "adm_master_header",
            role: "ADMIN",
            userId: "usr_admin_default",
            email: "admin@youaremine.online",
            issuedAt: now,
            expiresAt: now + 3600000,
          };
        }
      } catch {
        // Fall through to failure
      }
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

function hashGuestTokenBinding(guestToken: string): string {
  return crypto.createHash("sha256").update(guestToken).digest("hex").slice(0, 16);
}

/**
 * Creates a signed, time-limited OTP verification proof token bound to both a
 * 10-digit mobile number AND the authenticated customer's guestToken session.
 */
export function createOtpVerificationToken(
  phone: string,
  guestToken?: string,
  ttlMs: number = 30 * 60 * 1000
): string {
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const expiresAt = Date.now() + ttlMs;
  const nonce = crypto.randomBytes(8).toString("hex");

  if (guestToken) {
    const guestHash = hashGuestTokenBinding(guestToken);
    const payload = `otp2.${cleanPhone}.${guestHash}.${expiresAt}.${nonce}`;
    const sig = crypto.createHmac("sha256", getHmacSecret()).update(payload).digest("hex").slice(0, 32);
    return `${payload}.${sig}`;
  }

  const payload = `otp1.${cleanPhone}.${expiresAt}.${nonce}`;
  const sig = crypto.createHmac("sha256", getHmacSecret()).update(payload).digest("hex").slice(0, 32);
  return `${payload}.${sig}`;
}

/**
 * Verifies a signed OTP verification token and checks phone binding, guestToken
 * session binding (mandatory for otp2 tokens), and expiry in constant time.
 */
export function verifyOtpVerificationToken(
  token: string | undefined | null,
  expectedPhone?: string,
  expectedGuestToken?: string
): string | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");

  // Session-bound otp2 format: otp2.<phone>.<guestHash>.<expiresAt>.<nonce>.<sig>
  if (parts.length === 6 && parts[0] === "otp2") {
    const [, phone, guestHash, expiresAtStr, nonce, sig] = parts;
    const expiresAt = parseInt(expiresAtStr, 10);
    if (!phone || phone.length !== 10 || isNaN(expiresAt) || Date.now() > expiresAt) return null;
    if (expectedPhone) {
      const cleanExpected = expectedPhone.replace(/\D/g, "").slice(-10);
      if (cleanExpected && cleanExpected !== phone) return null;
    }
    if (!expectedGuestToken) return null;
    const expectedGuestHash = hashGuestTokenBinding(expectedGuestToken);
    try {
      const ga = Buffer.from(guestHash);
      const gb = Buffer.from(expectedGuestHash);
      if (ga.length !== gb.length || !crypto.timingSafeEqual(ga, gb)) return null;
    } catch {
      return null;
    }
    const payload = `otp2.${phone}.${guestHash}.${expiresAtStr}.${nonce}`;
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

  // Legacy otp1 fallback for in-flight 30-min tokens during rollout
  if (parts.length === 5 && parts[0] === "otp1") {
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
 * Verifies that the requester owns the target draft strictly via server-verified guestToken (IDOR Prevention).
 * Never trusts client-supplied userId values.
 */
export function verifyOwnership(
  draft: { guestToken: string; userId?: string },
  clientGuestToken: string
): boolean {
  if (draft.guestToken && clientGuestToken) {
    try {
      const a = Buffer.from(draft.guestToken);
      const b = Buffer.from(clientGuestToken);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return true;
      }
    } catch {
      // Fall through to audit log
    }
  }

  logSecurityEvent({
    event: "IDOR_ATTEMPT_BLOCKED",
    level: "WARN",
    guestToken: clientGuestToken,
    details: {
      draftGuestToken: draft.guestToken ? "[MASKED]" : "none",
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

    const allowMasterHeader =
      process.env.NODE_ENV !== "production" || process.env.ALLOW_ADMIN_MASTER_KEY_HEADER === "true";

    if (allowMasterHeader) {
      try {
        const a = Buffer.from(trimmedKey);
        const b = Buffer.from(getAdminSecret().trim());
        if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
          return true;
        }
      } catch {
        // Fall through to failure
      }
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

    // When both Origin and Referer are omitted:
    // Allow explicit same-origin / none Sec-Fetch-Site or cookie-less native/CLI clients.
    // Block cookie-bearing mutating requests in production to prevent header-stripping CSRF.
    const normalizedFetchSite = (fetchSite || "").toLowerCase();
    if (normalizedFetchSite === "same-origin" || normalizedFetchSite === "none") {
      return true;
    }

    const isMutating = ["POST", "PUT", "PATCH", "DELETE"].includes(request.method.toUpperCase());
    const hasAdminCookie = Boolean(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
    const hasAuthCookie = Boolean(
      hasAdminCookie ||
        request.cookies.get(GUEST_COOKIE_NAME)?.value ||
        request.cookies.get(OTP_VERIFIED_COOKIE_NAME)?.value
    );

    // Native Expo Android/iOS HTTP stacks (OkHttp/NSURLSession) persist Set-Cookie headers automatically
    // without sending browser Origin/Referer/Sec-Fetch-Site headers. Allowing custom `x-platform: mobile-expo`
    // only when no browser Sec-Fetch-Site and no admin cookie exist remains CSRF-safe because browsers cannot
    // attach custom headers cross-site without passing CORS preflight (which denies untrusted origins).
    const isNativeMobileApp =
      request.headers.get("x-platform") === "mobile-expo" &&
      !fetchSite &&
      !hasAdminCookie;

    if (process.env.NODE_ENV === "production" && isMutating && hasAuthCookie && !isNativeMobileApp) {
      return false;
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

