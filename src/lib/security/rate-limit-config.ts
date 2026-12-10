/**
 * You Are Mine — Centralized Rate Limiting Policy
 *
 * Defines sliding window limits, burst allowances, and target rules across all platform routes.
 */

export interface RateLimitRule {
  /** Maximum number of requests allowed in the window */
  limit: number;
  /** Window duration in milliseconds */
  windowMs: number;
  /** Custom error message when limit is exceeded */
  message?: string;
  /** Category identifier */
  category: string;
}

export const RATE_LIMIT_CONFIG: Record<string, RateLimitRule> = {
  // Authentication & Admin
  adminAuth: {
    limit: 15,
    windowMs: 15 * 60 * 1000, // 15 requests / 15 min
    message: "Too many administrative attempts. Access temporarily restricted.",
    category: "admin_auth",
  },
  adminApi: {
    limit: 180,
    windowMs: 60 * 1000, // 180 requests / 1 min
    message: "Administrative request threshold exceeded.",
    category: "admin_api",
  },
  adminMe: {
    limit: 600,
    windowMs: 60 * 1000, // 600 requests / 1 min for session checks / hot-reloads
    message: "Administrative session verification threshold exceeded.",
    category: "admin_session",
  },

  // Payment Security
  createOrder: {
    limit: 5,
    windowMs: 10 * 60 * 1000, // 5 requests / 10 min
    message: "Payment order creation rate limit reached. Please wait before creating another order.",
    category: "payment_order",
  },
  verifyPayment: {
    limit: 10,
    windowMs: 10 * 60 * 1000, // 10 verification requests / 10 min
    message: "Payment verification limit reached. If you were charged, please contact support.",
    category: "payment_verify",
  },
  paymentWebhook: {
    limit: 100,
    windowMs: 60 * 1000, // 100 webhooks / 1 min
    message: "Webhook ingestion rate exceeded.",
    category: "payment_webhook",
  },

  // Media & Uploads
  mediaUpload: {
    limit: 10,
    windowMs: 60 * 1000, // 10 uploads / 1 min
    message: "Upload rate limit exceeded. Please wait a minute before uploading more files.",
    category: "media_upload",
  },

  // Draft Management & Autosave
  draftAutosave: {
    limit: 30,
    windowMs: 60 * 1000, // 30 saves / 1 min
    message: "Autosave frequency limit reached. Changes will sync in a few seconds.",
    category: "draft_autosave",
  },
  draftOperations: {
    limit: 60,
    windowMs: 60 * 1000, // 60 requests / 1 min
    message: "Draft operation rate limit reached.",
    category: "draft_ops",
  },

  // Customer OTP Verification (Anti-Spam & Brute-Force)
  otpSend: {
    limit: 20,
    windowMs: 10 * 60 * 1000, // 20 OTP requests / 10 min per IP (safe for Indian CGNAT & shared Wi-Fi)
    message: "Too many OTP requests from your network. Please wait a few minutes before trying again.",
    category: "otp_send",
  },
  otpSendPhone: {
    limit: 6,
    windowMs: 10 * 60 * 1000, // 6 real OTP SMS dispatches / 10 min per phone across all IPs
    message: "Too many OTP requests for this mobile number. Please wait a few minutes before requesting another code.",
    category: "otp_send_phone",
  },
  otpVerify: {
    limit: 24,
    windowMs: 10 * 60 * 1000, // 24 OTP verification attempts / 10 min per IP (CGNAT-safe)
    message: "Too many verification attempts from your network. Please wait a few minutes.",
    category: "otp_verify",
  },
  otpVerifyPhone: {
    limit: 8,
    windowMs: 10 * 60 * 1000, // 8 OTP verification attempts / 10 min per phone across all IPs
    message: "Too many failed verification attempts for this number. Please request a new OTP later.",
    category: "otp_verify_phone",
  },

  // Public & Customer Account APIs
  publicApi: {
    limit: 120,
    windowMs: 60 * 1000, // 120 requests / 1 min
    message: "Too many requests. Please slow down and try again.",
    category: "public_api",
  },
  userApi: {
    limit: 30,
    windowMs: 60 * 1000, // 30 account mutations / 1 min
    message: "Too many profile requests. Please wait a moment.",
    category: "user_api",
  },

  // Public Invitations & Guest Access
  publicInvitation: {
    limit: 300,
    windowMs: 60 * 1000, // 300 requests / 1 min (high allowance for guest viral viewing)
    message: "Traffic is exceptionally high. Please refresh in a few moments.",
    category: "public_invitation",
  },

  // Marketing Telemetry & Catalog Feed
  siteVisit: {
    limit: 90,
    windowMs: 60 * 1000, // 90 page views / 1 min per IP
    message: "Too many navigation events.",
    category: "site_visit",
  },
  marketingEvent: {
    limit: 60,
    windowMs: 60 * 1000, // 60 funnel events / 1 min
    message: "Too many marketing telemetry events.",
    category: "marketing_event",
  },
  catalogFeed: {
    limit: 30,
    windowMs: 60 * 1000, // 30 catalog fetches / 1 min
    message: "Catalog feed rate limit reached.",
    category: "catalog_feed",
  },

  // General API Global Fallback
  generalApi: {
    limit: 100,
    windowMs: 60 * 1000, // 100 requests / 1 min
    message: "Too many requests. Please slow down and try again.",
    category: "general_api",
  },
};
