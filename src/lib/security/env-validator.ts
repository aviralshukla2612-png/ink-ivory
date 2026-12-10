/**
 * You Are Mine — Environment Security & Secrets Validator
 *
 * Checks required environment variables on startup and warns against insecure defaults.
 */

export interface EnvValidationReport {
  isProduction: boolean;
  hasDatabaseUrl: boolean;
  hasRazorpayKeys: boolean;
  isRazorpayTestMode: boolean;
  hasAdminSecret: boolean;
  warnings: string[];
}

export function validateEnvironment(): EnvValidationReport {
  const isProduction = process.env.NODE_ENV === "production";
  const warnings: string[] = [];

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl && isProduction) {
    warnings.push("DATABASE_URL is not set. Using JSON fallback store in production is not recommended.");
  }

  const rzpKey = (process.env.RAZORPAY_KEY_ID || "").trim();
  const rzpSecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  const isRazorpayTestMode = !rzpKey || rzpKey.includes("test_inkivory") || rzpKey.startsWith("rzp_test_");

  if (isProduction && isRazorpayTestMode) {
    warnings.push("CRITICAL: Production deployment is running with test/mock Razorpay credentials!");
  }
  if (isProduction && (!rzpSecret || rzpSecret.length < 24 || rzpSecret.includes("REPLACE_WITH"))) {
    warnings.push("CRITICAL: RAZORPAY_KEY_SECRET is missing, placeholder, or shorter than 24 characters.");
  }

  const adminSecret = process.env.ADMIN_SECRET_KEY;
  if (!adminSecret) {
    warnings.push("ADMIN_SECRET_KEY is not defined. Admin access must be secured with an explicit secret.");
  }

  const adminSessionSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (isProduction && !adminSessionSecret) {
    warnings.push("ADMIN_SESSION_SECRET is not defined. Set a dedicated session-signing secret distinct from ADMIN_SECRET_KEY.");
  }

  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret && isProduction) {
    warnings.push("SESSION_SECRET is not configured in production environment.");
  }

  const proxyType = (process.env.TRUSTED_PROXY_TYPE || "").trim().toLowerCase();
  if (isProduction && (!proxyType || proxyType === "auto")) {
    warnings.push("TRUSTED_PROXY_TYPE is unset or 'auto' in production. Set explicitly to 'nginx', 'cloudflare', 'vercel', or 'none'.");
  }

  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
  if (isProduction && (!webhookSecret || webhookSecret.includes("REPLACE_WITH"))) {
    warnings.push("CRITICAL: RAZORPAY_WEBHOOK_SECRET is missing or placeholder in production.");
  }

  const cronSecret = (process.env.CRON_SECRET || "").trim();
  if (isProduction && (!cronSecret || cronSecret.length < 16 || cronSecret.includes("REPLACE_WITH"))) {
    warnings.push("CRON_SECRET is missing, placeholder, or shorter than 16 characters in production.");
  }

  if (isProduction && process.env.ALLOW_LEGACY_4_DIGIT_OTP !== "false") {
    warnings.push("ALLOW_LEGACY_4_DIGIT_OTP is not set to 'false' in production. Disable legacy 4-digit mobile OTP fallback once Play Store v1.0.14+ is active.");
  }

  return {
    isProduction,
    hasDatabaseUrl: !!dbUrl,
    hasRazorpayKeys: !!(rzpKey && rzpSecret),
    isRazorpayTestMode,
    hasAdminSecret: !!adminSecret,
    warnings,
  };
}
