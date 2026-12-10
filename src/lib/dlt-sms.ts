import https from "https";
import querystring from "querystring";
import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { Redis } from "@upstash/redis";
import { getHmacSecret } from "./auth";

export interface DltConfig {
  uri: string;
  username: string;
  apikey: string;
  sender_id: string;
  template_id: string;
  entity_id: string;
  route: string;
  apirequest: string;
  format: string;
}

export function getDltConfig(): DltConfig {
  return {
    uri: (process.env.DLT_SMS_URI || "https://allsmssolution.in/sms-panel/api/http/index.php").trim(),
    username: (process.env.DLT_USERNAME || "").trim(),
    apikey: (process.env.DLT_APIKEY || "").trim(),
    sender_id: (process.env.DLT_SENDER_ID || "").trim(),
    template_id: (process.env.DLT_TEMPLATE_ID || "").trim(),
    entity_id: (process.env.DLT_ENTITY_ID || "").trim(),
    route: (process.env.DLT_ROUTE || "TRANS").trim(),
    apirequest: "Text",
    format: "JSON",
  };
}

// Persistent + In-Memory Secure OTP Store: phone -> { otpHash, expiresAt, attempts, createdAt }
interface OtpEntry {
  otpHash: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
}

interface PersistedOtpPayload {
  otps: Record<string, OtpEntry>;
  revokedChallenges: Record<string, number>;
  challengeAttempts: Record<string, number>;
}

const PRIMARY_OTP_FILE = path.join(process.cwd(), "data", ".otp-store.json");
const FALLBACK_OTP_FILE = path.join(os.tmpdir(), "yam-otp-store.json");
export const OTP_CHALLENGE_COOKIE_NAME = "yam_otp_challenge";

// Global declaration to persist across Next.js server route chunks
const globalForOtp = globalThis as unknown as {
  __dltOtpStore?: Map<string, OtpEntry>;
  __dltRevokedChallenges?: Map<string, number>;
  __dltChallengeAttempts?: Map<string, number>;
  __dltOtpRedis?: Redis | null;
};

const otpStore: Map<string, OtpEntry> = globalForOtp.__dltOtpStore || new Map<string, OtpEntry>();
globalForOtp.__dltOtpStore = otpStore;

const revokedChallenges: Map<string, number> = globalForOtp.__dltRevokedChallenges || new Map<string, number>();
globalForOtp.__dltRevokedChallenges = revokedChallenges;

const challengeAttempts: Map<string, number> = globalForOtp.__dltChallengeAttempts || new Map<string, number>();
globalForOtp.__dltChallengeAttempts = challengeAttempts;

function getOtpRedis(): Redis | null {
  if (globalForOtp.__dltOtpRedis !== undefined) {
    return globalForOtp.__dltOtpRedis;
  }
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token && !url.includes("placeholder") && !url.includes("your-upstash") && !url.includes("REPLACE_WITH")) {
    try {
      globalForOtp.__dltOtpRedis = new Redis({ url, token });
      return globalForOtp.__dltOtpRedis;
    } catch {
      globalForOtp.__dltOtpRedis = null;
      return null;
    }
  }
  globalForOtp.__dltOtpRedis = null;
  return null;
}

function hydrateOtpStoreFromDisk(): void {
  const now = Date.now();
  for (const filePath of [PRIMARY_OTP_FILE, FALLBACK_OTP_FILE]) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const raw = fs.readFileSync(filePath, "utf-8");
      const parsed = JSON.parse(raw) as Partial<PersistedOtpPayload>;
      if (parsed.otps && typeof parsed.otps === "object") {
        for (const [phone, entry] of Object.entries(parsed.otps)) {
          if (!entry || typeof entry.expiresAt !== "number" || now > entry.expiresAt) continue;
          const current = otpStore.get(phone);
          if (!current || entry.createdAt > current.createdAt || (entry.createdAt === current.createdAt && entry.attempts > current.attempts)) {
            otpStore.set(phone, entry);
          }
        }
      }
      if (parsed.revokedChallenges && typeof parsed.revokedChallenges === "object") {
        for (const [sig, exp] of Object.entries(parsed.revokedChallenges)) {
          if (typeof exp === "number" && exp > now) {
            revokedChallenges.set(sig, exp);
          }
        }
      }
      if (parsed.challengeAttempts && typeof parsed.challengeAttempts === "object") {
        for (const [sig, count] of Object.entries(parsed.challengeAttempts)) {
          if (typeof count === "number") {
            challengeAttempts.set(sig, Math.max(challengeAttempts.get(sig) || 0, count));
          }
        }
      }
    } catch {
      // Ignore unreadable or partially written store files
    }
  }
}

function pruneAndFlushOtpStore(): void {
  const now = Date.now();
  for (const [k, v] of otpStore.entries()) {
    if (now > v.expiresAt) otpStore.delete(k);
  }
  for (const [sig, exp] of revokedChallenges.entries()) {
    if (now > exp) {
      revokedChallenges.delete(sig);
      challengeAttempts.delete(sig);
    }
  }

  const payload: PersistedOtpPayload = {
    otps: Object.fromEntries(otpStore.entries()),
    revokedChallenges: Object.fromEntries(revokedChallenges.entries()),
    challengeAttempts: Object.fromEntries(challengeAttempts.entries()),
  };
  const serialized = JSON.stringify(payload);

  for (const targetFile of [PRIMARY_OTP_FILE, FALLBACK_OTP_FILE]) {
    try {
      const dir = path.dirname(targetFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmpPath = `${targetFile}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpPath, serialized, "utf-8");
      fs.renameSync(tmpPath, targetFile);
      return;
    } catch {
      // Fall back to os.tmpdir() if data/ directory is read-only
    }
  }
}

function hashOtpCode(phone: string, otp: string): string {
  return crypto
    .createHmac("sha256", getHmacSecret())
    .update(`otp:${phone}:${otp.trim()}`)
    .digest("hex");
}

function signChallengePayload(payload: string): string {
  return crypto
    .createHmac("sha256", getHmacSecret())
    .update(`otp_challenge:${payload}`)
    .digest("hex")
    .slice(0, 32);
}

/**
 * Creates a stateless HMAC-signed OTP challenge cookie value (no plaintext OTP stored).
 */
export function createOtpChallengeToken(phone: string, otp: string, ttlMs: number = 5 * 60 * 1000): string {
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const otpHash = hashOtpCode(cleanPhone, otp);
  const expiresAt = Date.now() + ttlMs;
  const payload = `${cleanPhone}.${otpHash}.${expiresAt}`;
  const sig = signChallengePayload(payload);
  return `${payload}.${sig}`;
}

function verifyOtpHashMatch(cleanPhone: string, cleanOtp: string, expectedHashHex: string): boolean {
  try {
    const candidateHash = Buffer.from(hashOtpCode(cleanPhone, cleanOtp), "hex");
    const expectedHash = Buffer.from(expectedHashHex, "hex");
    return candidateHash.length === expectedHash.length && crypto.timingSafeEqual(candidateHash, expectedHash);
  } catch {
    return false;
  }
}

/**
 * Checks whether a new OTP request for the phone is still within the server resend cooldown window.
 */
export function getOtpCooldownRemainingSeconds(phone: string, cooldownMs: number = 55_000): number {
  hydrateOtpStoreFromDisk();
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const existing = otpStore.get(cleanPhone);
  if (!existing) return 0;
  const elapsed = Date.now() - existing.createdAt;
  if (elapsed < cooldownMs && Date.now() < existing.expiresAt) {
    return Math.ceil((cooldownMs - elapsed) / 1000);
  }
  return 0;
}

export async function getOtpCooldownRemainingSecondsAsync(phone: string, cooldownMs: number = 55_000): Promise<number> {
  const localRemaining = getOtpCooldownRemainingSeconds(phone, cooldownMs);
  if (localRemaining > 0) return localRemaining;

  const redis = getOtpRedis();
  if (!redis) return 0;
  try {
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    const remote = await redis.get<OtpEntry>(`yam:dlt_otp:${cleanPhone}`);
    if (remote && typeof remote.createdAt === "number" && Date.now() < remote.expiresAt) {
      const elapsed = Date.now() - remote.createdAt;
      if (elapsed < cooldownMs) {
        return Math.ceil((cooldownMs - elapsed) / 1000);
      }
    }
  } catch {
    // Non-fatal Redis lookup fallback
  }
  return 0;
}

/**
 * Stores hashed OTP for 5 minutes (persisted in RAM + atomic disk file).
 */
export function storeOtp(phone: string, otp: string, ttlMs: number = 5 * 60 * 1000): void {
  hydrateOtpStoreFromDisk();
  const now = Date.now();
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  otpStore.set(cleanPhone, {
    otpHash: hashOtpCode(cleanPhone, otp),
    expiresAt: now + ttlMs,
    attempts: 0,
    createdAt: now,
  });
  pruneAndFlushOtpStore();
}

export async function storeOtpAsync(phone: string, otp: string, ttlMs: number = 5 * 60 * 1000): Promise<void> {
  storeOtp(phone, otp, ttlMs);
  const redis = getOtpRedis();
  if (!redis) return;
  try {
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    const entry = otpStore.get(cleanPhone);
    if (entry) {
      await redis.set(`yam:dlt_otp:${cleanPhone}`, entry, {
        ex: Math.max(60, Math.ceil(ttlMs / 1000)),
      });
    }
  } catch {
    // Non-fatal; disk + RAM store already persisted
  }
}

/**
 * Verifies OTP against stored SHA-256 hash in constant time (with strict attempt limit).
 */
export function verifyOtp(phone: string, inputOtp: string): { success: boolean; message: string; notFound?: boolean } {
  hydrateOtpStoreFromDisk();
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const cleanOtp = inputOtp.trim();

  if (!/^\d{4,6}$/.test(cleanOtp)) {
    return { success: false, message: "Invalid OTP format." };
  }

  const record = otpStore.get(cleanPhone);
  if (!record) {
    return { success: false, notFound: true, message: "No OTP was requested for this mobile number or it has expired." };
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(cleanPhone);
    pruneAndFlushOtpStore();
    return { success: false, message: "OTP has expired. Please request a new code." };
  }

  if (record.attempts >= 5) {
    otpStore.delete(cleanPhone);
    pruneAndFlushOtpStore();
    return { success: false, message: "Too many failed attempts. Please request a new OTP." };
  }

  record.attempts += 1;

  if (verifyOtpHashMatch(cleanPhone, cleanOtp, record.otpHash)) {
    otpStore.delete(cleanPhone);
    pruneAndFlushOtpStore();
    return { success: true, message: "OTP verified successfully." };
  }

  if (record.attempts >= 5) {
    otpStore.delete(cleanPhone);
  }
  pruneAndFlushOtpStore();

  return { success: false, message: "Incorrect OTP. Please check your SMS and try again." };
}

function parseValidChallengeToken(
  challengeToken: string | undefined,
  cleanPhone: string
): { sig: string; otpHash: string; expiresAt: number } | null {
  if (!challengeToken) return null;
  const parts = challengeToken.split(".");
  if (parts.length !== 4) return null;
  const [tokenPhone, tokenOtpHash, expiresAtStr, sig] = parts;
  const expectedSig = signChallengePayload(`${tokenPhone}.${tokenOtpHash}.${expiresAtStr}`);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  const expiresAt = parseInt(expiresAtStr, 10);
  if (tokenPhone !== cleanPhone || isNaN(expiresAt)) return null;
  return { sig, otpHash: tokenOtpHash, expiresAt };
}

function revokeChallengeIfPresent(challengeToken: string | undefined, cleanPhone: string): void {
  const parsed = parseValidChallengeToken(challengeToken, cleanPhone);
  if (!parsed) return;
  hydrateOtpStoreFromDisk();
  revokedChallenges.set(parsed.sig, parsed.expiresAt);
  pruneAndFlushOtpStore();
}

export async function verifyOtpAsync(
  phone: string,
  inputOtp: string,
  challengeToken?: string
): Promise<{ success: boolean; message: string }> {
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const cleanOtp = inputOtp.trim();

  if (!/^\d{4,6}$/.test(cleanOtp)) {
    return { success: false, message: "Invalid OTP format." };
  }

  const redis = getOtpRedis();
  let localResult = verifyOtp(cleanPhone, cleanOtp);

  if (localResult.success) {
    revokeChallengeIfPresent(challengeToken, cleanPhone);
    if (redis) {
      redis.del(`yam:dlt_otp:${cleanPhone}`).catch(() => { });
    }
    return localResult;
  }

  // If local RAM/disk lacked record (e.g. multi-worker or restart), check Redis
  if (localResult.notFound && redis) {
    try {
      const remote = await redis.get<OtpEntry>(`yam:dlt_otp:${cleanPhone}`);
      if (remote) {
        if (Date.now() > remote.expiresAt) {
          await redis.del(`yam:dlt_otp:${cleanPhone}`).catch(() => { });
          return { success: false, message: "OTP has expired. Please request a new code." };
        }
        if (remote.attempts >= 5) {
          await redis.del(`yam:dlt_otp:${cleanPhone}`).catch(() => { });
          return { success: false, message: "Too many failed attempts. Please request a new OTP." };
        }
        remote.attempts += 1;
        if (verifyOtpHashMatch(cleanPhone, cleanOtp, remote.otpHash)) {
          revokeChallengeIfPresent(challengeToken, cleanPhone);
          await redis.del(`yam:dlt_otp:${cleanPhone}`).catch(() => { });
          return { success: true, message: "OTP verified successfully." };
        }
        const remSec = Math.max(1, Math.ceil((remote.expiresAt - Date.now()) / 1000));
        if (remote.attempts >= 5) {
          await redis.del(`yam:dlt_otp:${cleanPhone}`).catch(() => { });
        } else {
          await redis.set(`yam:dlt_otp:${cleanPhone}`, remote, { ex: remSec }).catch(() => { });
        }
        return { success: false, message: "Incorrect OTP. Please check your SMS and try again." };
      }
    } catch {
      // Fall through to signed challenge cookie backup if configured
    }
  }

  // Fallback: verify against HMAC-signed HttpOnly challenge cookie if server store lost record across workers/restart
  if (localResult.notFound && challengeToken) {
    const parsedChallenge = parseValidChallengeToken(challengeToken, cleanPhone);
    if (parsedChallenge) {
      const { sig, otpHash, expiresAt } = parsedChallenge;
      hydrateOtpStoreFromDisk();
      if (Date.now() > expiresAt) {
        return { success: false, message: "OTP has expired. Please request a new code." };
      }

      const remSec = Math.max(1, Math.ceil((expiresAt - Date.now()) / 1000));
      const redisRevokedKey = `yam:dlt_otp_ch_rev:${sig}`;
      const redisAttemptsKey = `yam:dlt_otp_ch_att:${sig}`;

      // Distributed Redis revocation check across multi-worker instances
      if (redis) {
        try {
          const remotelyRevoked = await redis.get(redisRevokedKey);
          if (remotelyRevoked) {
            revokedChallenges.set(sig, expiresAt);
            return { success: false, message: "This OTP has already been used or invalidated. Please request a new code." };
          }
        } catch {
          // Continue with local check
        }
      }

      if (revokedChallenges.has(sig)) {
        return { success: false, message: "This OTP has already been used or invalidated. Please request a new code." };
      }

      let currentAttempts = challengeAttempts.get(sig) || 0;
      if (redis) {
        try {
          const remoteAttempts = Number((await redis.get(redisAttemptsKey)) || 0);
          if (remoteAttempts > currentAttempts) currentAttempts = remoteAttempts;
        } catch {
          // Continue with local counter
        }
      }

      if (currentAttempts >= 5) {
        revokedChallenges.set(sig, expiresAt);
        pruneAndFlushOtpStore();
        if (redis) {
          await redis.set(redisRevokedKey, "1", { ex: remSec }).catch(() => { });
        }
        return { success: false, message: "Too many failed attempts. Please request a new OTP." };
      }

      if (verifyOtpHashMatch(cleanPhone, cleanOtp, otpHash)) {
        revokedChallenges.set(sig, expiresAt);
        pruneAndFlushOtpStore();
        if (redis) {
          await redis.set(redisRevokedKey, "1", { ex: remSec }).catch(() => { });
        }
        return { success: true, message: "OTP verified successfully." };
      }

      let nextAttempts = currentAttempts + 1;
      if (redis) {
        try {
          nextAttempts = await redis.incr(redisAttemptsKey);
          await redis.expire(redisAttemptsKey, remSec);
        } catch {
          // Fall back to local increment
        }
      }
      challengeAttempts.set(sig, nextAttempts);
      if (nextAttempts >= 5) {
        revokedChallenges.set(sig, expiresAt);
        if (redis) {
          await redis.set(redisRevokedKey, "1", { ex: remSec }).catch(() => { });
        }
      }
      pruneAndFlushOtpStore();
      return { success: false, message: "Incorrect OTP. Please check your SMS and try again." };
    }
  }

  return { success: false, message: localResult.message };
}

/**
 * Sends real TRAI DLT-compliant OTP SMS to customer mobile handset
 */
export async function sendDltOtp(params: {
  phone: string;
  name?: string;
  otp: string;
}): Promise<{ success: boolean; messageId?: string; error?: string; notConfigured?: boolean }> {
  const cleanPhone = params.phone.replace(/\D/g, "").slice(-10);
  if (cleanPhone.length !== 10) {
    return { success: false, error: "Please enter a valid 10-digit Indian mobile number." };
  }

  const dltConfig = getDltConfig();
  if (!dltConfig.username || !dltConfig.apikey || !dltConfig.sender_id || !dltConfig.template_id || !dltConfig.entity_id) {
    return {
      success: false,
      notConfigured: true,
      error: "DLT SMS gateway credentials are not configured on the server.",
    };
  }

  const recipientName = (params.name || "Customer").replace(/[^a-zA-Z\s]/g, "").trim().slice(0, 30) || "Customer";
  const otpCode = params.otp.trim();
  const brandRegards = "You Are Mine";

  // Exact TRAI DLT approved template pattern:
  // "Dear {#var#} Your OTP for verification is {#var#}. Please enter this code to complete the process.\nRegards {#var#}\nTEXT2"
  const compiledMessage = `Dear ${recipientName} Your OTP for verification is ${otpCode}. Please enter this code to complete the process.\nRegards ${brandRegards}\nTEXT2`;

  const postData = querystring.stringify({
    username: dltConfig.username,
    apikey: dltConfig.apikey,
    apirequest: dltConfig.apirequest,
    sender: dltConfig.sender_id,
    route: dltConfig.route,
    format: dltConfig.format,
    message: compiledMessage,
    mobile: cleanPhone,
    TemplateID: dltConfig.template_id,
    EntityID: dltConfig.entity_id,
    PE_ID: dltConfig.entity_id,
  });

  return new Promise((resolve) => {
    try {
      const req = https.request(
        dltConfig.uri,
        {
          method: "POST",
          rejectUnauthorized: true,
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "Content-Length": Buffer.byteLength(postData),
          },
          timeout: 10000,
        },
        (res) => {
          let responseBody = "";
          res.on("data", (chunk) => {
            responseBody += chunk;
          });
          res.on("end", () => {
            try {
              const parsed = JSON.parse(responseBody);
              const rawStatus = String(parsed.status ?? parsed.status_code ?? parsed.response ?? "").toLowerCase();
              const hasSuccessStatus = ["success", "queued", "submitted", "1", "200", "ok", "sent"].includes(rawStatus);
              const msgIdRaw = parsed["message-id"] || parsed.msgid;
              if (
                hasSuccessStatus ||
                (msgIdRaw && String(msgIdRaw).length > 0) ||
                parsed.message?.toLowerCase().includes("success")
              ) {
                const messageId = Array.isArray(msgIdRaw)
                  ? msgIdRaw[0]
                  : msgIdRaw || "dlt_queued";
                resolve({ success: true, messageId });
              } else {
                console.warn("DLT SMS Gateway response:", responseBody);
                resolve({
                  success: false,
                  error: parsed.message || parsed.desc || parsed.error || "Failed to deliver SMS from gateway.",
                });
              }
            } catch (jsonErr) {
              if (responseBody.toLowerCase().includes("success")) {
                resolve({ success: true, messageId: "dlt_ack" });
              } else {
                resolve({ success: false, error: "Unexpected SMS gateway response." });
              }
            }
          });
        }
      );

      req.on("error", (err) => {
        console.error("DLT SMS Request Error:", err);
        resolve({ success: false, error: err.message || "SMS Gateway connection failed." });
      });

      req.on("timeout", () => {
        req.destroy();
        resolve({ success: false, error: "SMS Gateway request timed out." });
      });

      req.write(postData);
      req.end();
    } catch (err: any) {
      console.error("sendDltOtp catch error:", err);
      resolve({ success: false, error: err.message || "Could not dispatch SMS." });
    }
  });
}
