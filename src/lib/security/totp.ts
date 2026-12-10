import crypto from "crypto";
import { getAdminSessionSigningSecret } from "../auth";
import { claimTotpStepInPostgres } from "../db/postgres-persistence";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;
const TOTP_SETUP_TTL_MS = 10 * 60 * 1000; // 10 minutes

const globalForTotp = globalThis as unknown as {
  __yamUsedTotpSteps?: Map<string, number>;
};

function getUsedTotpSteps(): Map<string, number> {
  if (!globalForTotp.__yamUsedTotpSteps) {
    globalForTotp.__yamUsedTotpSteps = new Map<string, number>();
  }
  return globalForTotp.__yamUsedTotpSteps;
}

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(input: string): Buffer {
  const cleaned = String(input || "")
    .toUpperCase()
    .replace(/[\s=-]+/g, "");
  if (!cleaned || !/^[A-Z2-7]+$/.test(cleaned)) {
    throw new Error("Invalid Base32 TOTP secret");
  }
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) throw new Error("Invalid Base32 character");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/**
 * Generates a cryptographically strong 160-bit Base32 TOTP secret (RFC 6238).
 */
export function generateTotpSecret(byteLength = 20): string {
  return base32Encode(crypto.randomBytes(byteLength));
}

/**
 * Builds an otpauth:// URI compatible with Google Authenticator, Authy, 1Password & Microsoft Authenticator.
 */
export function buildTotpOtpAuthUri(params: {
  secret: string;
  accountName: string;
  issuer?: string;
}): string {
  const issuer = params.issuer || "You Are Mine Admin";
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(params.accountName)}`;
  const query = new URLSearchParams({
    secret: params.secret.toUpperCase(),
    issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_STEP_SECONDS),
  });
  return `otpauth://totp/${label}?${query.toString()}`;
}

/**
 * Computes a 6-digit RFC 6238 / RFC 4226 TOTP code for a given 30-second counter step.
 */
export function computeTotpCodeForStep(secretBase32: string, step: number): string {
  const key = base32Decode(secretBase32);
  const counterBuf = Buffer.alloc(8);
  const high = Math.floor(step / 0x100000000);
  const low = step >>> 0;
  counterBuf.writeUInt32BE(high, 0);
  counterBuf.writeUInt32BE(low, 4);

  const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** TOTP_DIGITS;
  return String(otp).padStart(TOTP_DIGITS, "0");
}

function getUpstashRestConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token || url.includes("REPLACE_WITH") || token.includes("REPLACE_WITH")) {
    return null;
  }
  return { url, token };
}

async function claimTotpStepInRedis(userId: string, step: number): Promise<"claimed" | "replayed" | "unavailable"> {
  const cfg = getUpstashRestConfig();
  if (!cfg) return "unavailable";
  try {
    const key = `yam:totp:used:${userId}:${step}`;
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["SET", key, "1", "EX", "120", "NX"]),
      cache: "no-store",
    });
    if (!res.ok) return "unavailable";
    const data = await res.json().catch(() => null);
    if (data?.result === "OK") return "claimed";
    if (data?.result === null) return "replayed";
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

function signTotpSetupPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getAdminSessionSigningSecret())
    .update(`totp_setup_v1:${payloadB64}`)
    .digest("hex");
}

/**
 * Issues a short-lived, HMAC-signed enrollment token binding a server-generated TOTP secret to a specific staff userId.
 * Prevents clients from injecting arbitrary Base32 secrets during enrollment.
 */
export function createTotpSetupToken(params: {
  userId: string;
  secret: string;
  ttlMs?: number;
}): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + (params.ttlMs ?? TOTP_SETUP_TTL_MS);
  const payload = JSON.stringify({
    v: 1,
    uid: params.userId,
    sec: params.secret.trim().toUpperCase(),
    exp: expiresAt,
  });
  const payloadB64 = Buffer.from(payload, "utf8").toString("base64url");
  const sig = signTotpSetupPayload(payloadB64);
  return { token: `tsetup1.${payloadB64}.${sig}`, expiresAt };
}

/**
 * Verifies a server-issued TOTP enrollment token and ensures it belongs to expectedUserId and has not expired.
 */
export function verifyTotpSetupToken(
  token: string,
  expectedUserId: string
): { userId: string; secret: string; expiresAt: number } | null {
  if (!token || typeof token !== "string" || !expectedUserId) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "tsetup1") return null;

  const [, payloadB64, sig] = parts;
  let expectedSig = "";
  try {
    expectedSig = signTotpSetupPayload(payloadB64);
  } catch {
    return null;
  }

  try {
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (
      parsed?.v !== 1 ||
      typeof parsed?.uid !== "string" ||
      typeof parsed?.sec !== "string" ||
      typeof parsed?.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp <= Date.now()) return null;
    if (parsed.uid !== expectedUserId) return null;
    if (!/^[A-Z2-7]{16,64}$/.test(parsed.sec)) return null;
    return { userId: parsed.uid, secret: parsed.sec, expiresAt: parsed.exp };
  } catch {
    return null;
  }
}

function findMatchingTotpStep(params: {
  secret: string;
  code: string;
  userId?: string;
  window?: number;
  nowMs?: number;
  enforceReplayProtection?: boolean;
}): number | null {
  const normalizedCode = String(params.code || "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(normalizedCode) || !params.secret) {
    return null;
  }

  const window = typeof params.window === "number" ? params.window : 1;
  const currentStep = Math.floor((params.nowMs ?? Date.now()) / 1000 / TOTP_STEP_SECONDS);
  const usedSteps = getUsedTotpSteps();
  const lastUsedStep = params.userId ? usedSteps.get(params.userId) : undefined;
  const enforceReplay = params.enforceReplayProtection !== false && Boolean(params.userId);

  const candidateBuf = Buffer.from(normalizedCode, "utf8");

  for (let delta = -window; delta <= window; delta++) {
    const step = currentStep + delta;
    if (enforceReplay && typeof lastUsedStep === "number" && step <= lastUsedStep) {
      continue;
    }
    try {
      const expected = computeTotpCodeForStep(params.secret, step);
      const expectedBuf = Buffer.from(expected, "utf8");
      if (candidateBuf.length === expectedBuf.length && crypto.timingSafeEqual(candidateBuf, expectedBuf)) {
        return step;
      }
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Verifies a 6-digit TOTP code with ±window (default ±1 = ±30s clock drift) using constant-time comparison
 * and per-user time-step replay protection (prevents reusing the same TOTP code twice).
 */
export function verifyTotpCode(params: {
  secret: string;
  code: string;
  userId?: string;
  window?: number;
  nowMs?: number;
  enforceReplayProtection?: boolean;
}): boolean {
  const matchedStep = findMatchingTotpStep(params);
  if (matchedStep === null) return false;
  if (params.enforceReplayProtection !== false && params.userId) {
    getUsedTotpSteps().set(params.userId, matchedStep);
  }
  return true;
}

/**
 * Async cluster-wide TOTP verification with Upstash Redis atomic SET NX replay protection
 * (survives restarts and multi-replica deployments), seamlessly falling back to local memory cache.
 */
export async function verifyTotpCodeDistributed(params: {
  secret: string;
  code: string;
  userId?: string;
  window?: number;
  nowMs?: number;
  enforceReplayProtection?: boolean;
}): Promise<boolean> {
  const matchedStep = findMatchingTotpStep(params);
  if (matchedStep === null) return false;

  const enforceReplay = params.enforceReplayProtection !== false && Boolean(params.userId);
  if (enforceReplay && params.userId) {
    const pgOutcome = await claimTotpStepInPostgres(params.userId, matchedStep);
    if (pgOutcome === "replayed") {
      getUsedTotpSteps().set(params.userId, matchedStep);
      return false;
    }
    const redisOutcome = await claimTotpStepInRedis(params.userId, matchedStep);
    if (redisOutcome === "replayed") {
      getUsedTotpSteps().set(params.userId, matchedStep);
      return false;
    }
    getUsedTotpSteps().set(params.userId, matchedStep);
  }

  return true;
}
