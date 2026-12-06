import https from "https";
import querystring from "querystring";
import crypto from "crypto";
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

// In-Memory Secure OTP Store: phone -> { otpHash: string, expiresAt: number, attempts: number, createdAt: number }
interface OtpEntry {
  otpHash: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
}

// Global declaration to persist across all Next.js server route chunks
const globalForOtp = globalThis as unknown as {
  __dltOtpStore?: Map<string, OtpEntry>;
};

const otpStore: Map<string, OtpEntry> = globalForOtp.__dltOtpStore || new Map<string, OtpEntry>();
globalForOtp.__dltOtpStore = otpStore;

function hashOtpCode(phone: string, otp: string): string {
  return crypto
    .createHmac("sha256", getHmacSecret())
    .update(`otp:${phone}:${otp.trim()}`)
    .digest("hex");
}

/**
 * Checks whether a new OTP request for the phone is still within the server resend cooldown window.
 */
export function getOtpCooldownRemainingSeconds(phone: string, cooldownMs: number = 55_000): number {
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const existing = otpStore.get(cleanPhone);
  if (!existing) return 0;
  const elapsed = Date.now() - existing.createdAt;
  if (elapsed < cooldownMs && Date.now() < existing.expiresAt) {
    return Math.ceil((cooldownMs - elapsed) / 1000);
  }
  return 0;
}

/**
 * Stores hashed OTP for 5 minutes (pruning expired entries).
 */
export function storeOtp(phone: string, otp: string, ttlMs: number = 5 * 60 * 1000): void {
  const now = Date.now();
  for (const [k, v] of otpStore.entries()) {
    if (now > v.expiresAt) otpStore.delete(k);
  }
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  otpStore.set(cleanPhone, {
    otpHash: hashOtpCode(cleanPhone, otp),
    expiresAt: now + ttlMs,
    attempts: 0,
    createdAt: now,
  });
}

/**
 * Verifies OTP against stored SHA-256 hash in constant time (with strict attempt limit).
 */
export function verifyOtp(phone: string, inputOtp: string): { success: boolean; message: string } {
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const cleanOtp = inputOtp.trim();

  if (!/^\d{4,6}$/.test(cleanOtp)) {
    return { success: false, message: "Invalid OTP format." };
  }

  const record = otpStore.get(cleanPhone);
  if (!record) {
    return { success: false, message: "No OTP was requested for this mobile number or it has expired." };
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(cleanPhone);
    return { success: false, message: "OTP has expired. Please request a new code." };
  }

  if (record.attempts >= 5) {
    otpStore.delete(cleanPhone);
    return { success: false, message: "Too many failed attempts. Please request a new OTP." };
  }

  record.attempts += 1;

  const candidateHash = Buffer.from(hashOtpCode(cleanPhone, cleanOtp), "hex");
  const expectedHash = Buffer.from(record.otpHash, "hex");
  if (candidateHash.length === expectedHash.length && crypto.timingSafeEqual(candidateHash, expectedHash)) {
    otpStore.delete(cleanPhone);
    return { success: true, message: "OTP verified successfully." };
  }

  if (record.attempts >= 5) {
    otpStore.delete(cleanPhone);
  }

  return { success: false, message: "Incorrect OTP. Please check your SMS and try again." };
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
