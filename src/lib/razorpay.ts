import crypto from "crypto";
import { logSecurityEvent } from "./security/logger";

export class RazorpayGatewayError extends Error {
  readonly httpStatus: number;
  readonly gatewayStatus: number;

  constructor(message: string, httpStatus = 502, gatewayStatus = 502) {
    super(message);
    this.name = "RazorpayGatewayError";
    this.httpStatus = httpStatus;
    this.gatewayStatus = gatewayStatus;
  }
}

export function getRazorpayKeyId(): string {
  return (process.env.RAZORPAY_KEY_ID || "").trim();
}

export function getRazorpayKeySecret(): string {
  return (process.env.RAZORPAY_KEY_SECRET || "").trim();
}

export function hasConfiguredRazorpayKeys(): boolean {
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();
  return Boolean(
    keyId &&
    keySecret &&
    !keyId.includes("test_inkivory") &&
    !keyId.includes("PLEASE_PASTE") &&
    !keyId.includes("placeholder") &&
    !keySecret.includes("REPLACE_WITH")
  );
}

/**
 * Creates a Razorpay order via official REST API.
 * In production, fails closed if keys are missing or Razorpay API rejects.
 * Local fallback orders are allowed ONLY when NODE_ENV !== 'production' and ALLOW_DEV_PAYMENT_MOCK === 'true'.
 */
export async function createRazorpayOrder(params: {
  amount: number; // in paise
  currency: string;
  receipt: string;
  notes?: Record<string, any>;
}): Promise<{ id: string; amount: number; currency: string; isLiveRazorpayOrder: boolean }> {
  const activeKeyId = getRazorpayKeyId();
  const activeKeySecret = getRazorpayKeySecret();
  const allowDevMock = process.env.NODE_ENV !== "production" && process.env.ALLOW_DEV_PAYMENT_MOCK === "true";

  if (hasConfiguredRazorpayKeys()) {
    const authHeader = Buffer.from(`${activeKeyId}:${activeKeySecret}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: params.amount,
        currency: params.currency || "INR",
        receipt: params.receipt,
        notes: params.notes,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      return {
        id: data.id,
        amount: data.amount,
        currency: data.currency,
        isLiveRazorpayOrder: true,
      };
    }

    const errText = await res.text().catch(() => "Unknown Razorpay error");
    let gatewayDescription = "";
    try {
      const parsedErr = JSON.parse(errText);
      gatewayDescription = String(parsedErr?.error?.description || parsedErr?.error?.code || "");
    } catch {
      gatewayDescription = errText.slice(0, 120);
    }

    logSecurityEvent({
      event: "RAZORPAY_ORDER_API_FAILED",
      level: "CRITICAL",
      details: {
        status: res.status,
        keyIdPrefix: activeKeyId.slice(0, 12),
        secretLength: activeKeySecret.length,
        gatewayDescription: gatewayDescription.slice(0, 160),
        message: errText.slice(0, 200),
      },
    });

    if (!allowDevMock) {
      if (res.status === 401) {
        throw new RazorpayGatewayError(
          "Payment gateway rejected order creation (401). Server Razorpay live keys are invalid or truncated — verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
          502,
          401
        );
      }
      throw new RazorpayGatewayError(
        `Payment gateway rejected order creation (${res.status}).`,
        502,
        res.status
      );
    }
  } else if (!allowDevMock) {
    throw new RazorpayGatewayError("Razorpay credentials are not configured on the server.", 503, 503);
  }

  // Strictly isolated local development mock order fallback
  const localOrderId = "local_order_" + crypto.randomBytes(8).toString("hex");
  return {
    id: localOrderId,
    amount: params.amount,
    currency: params.currency || "INR",
    isLiveRazorpayOrder: false,
  };
}

/**
 * Verifies Razorpay checkout signature using constant-time HMAC SHA256 comparison.
 * Never accepts fallback/mock orders in production.
 */
export function verifyRazorpaySignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const isProduction = process.env.NODE_ENV === "production";
  const allowDevMock = !isProduction && process.env.ALLOW_DEV_PAYMENT_MOCK === "true";

  if (!params.orderId || !params.paymentId || !params.signature) {
    return false;
  }

  if (
    params.signature.startsWith("dev_mock_signature_") ||
    params.orderId.startsWith("local_order_") ||
    params.orderId.startsWith("ORD-")
  ) {
    if (!allowDevMock) {
      logSecurityEvent({
        event: "PAYMENT_BYPASS_SIGNATURE_REJECTED",
        level: "CRITICAL",
        details: { orderId: params.orderId, paymentId: params.paymentId },
      });
      return false;
    }
    return params.paymentId.length >= 4;
  }

  const secret = getRazorpayKeySecret();
  if (!secret) {
    return false;
  }

  const payload = `${params.orderId}|${params.paymentId}`;
  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  try {
    const a = Buffer.from(expectedSignature, "utf8");
    const b = Buffer.from(params.signature, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

/**
 * Verifies Razorpay webhook signature using constant-time HMAC SHA256 comparison.
 */
export function verifyWebhookSignature(body: string, signature: string, webhookSecret: string): boolean {
  if (!signature || !body || !webhookSecret) return false;

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(body)
    .digest("hex");

  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

/**
 * Fetches live payment details from Razorpay REST API (`GET /v1/payments/{paymentId}`)
 * to independently confirm order binding, captured/authorized status, amount, and currency.
 * Returns `{ status: 'ok', payment }` on 200, `{ status: 'not_found' }` on 400/404,
 * or `{ status: 'unavailable' }` on transient gateway/network failures.
 */
export async function fetchRazorpayPaymentDetails(paymentId: string): Promise<
  | {
      outcome: "ok";
      payment: {
        id: string;
        order_id?: string;
        amount: number;
        currency: string;
        status: string;
        method?: string;
      };
    }
  | { outcome: "rejected"; httpStatus: number; reason: string }
  | { outcome: "unavailable"; reason: string }
> {
  if (!hasConfiguredRazorpayKeys()) {
    return { outcome: "unavailable", reason: "Razorpay keys not configured" };
  }

  const activeKeyId = getRazorpayKeyId();
  const activeKeySecret = getRazorpayKeySecret();
  const authHeader = Buffer.from(`${activeKeyId}:${activeKeySecret}`).toString("base64");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Basic ${authHeader}`,
          Accept: "application/json",
        },
        signal: controller.signal,
        cache: "no-store",
      }
    );

    if (res.ok) {
      const data = await res.json();
      return {
        outcome: "ok",
        payment: {
          id: String(data.id || paymentId),
          order_id: typeof data.order_id === "string" ? data.order_id : undefined,
          amount: Number(data.amount || 0),
          currency: String(data.currency || "INR").toUpperCase(),
          status: String(data.status || "").toLowerCase(),
          method: typeof data.method === "string" ? data.method : undefined,
        },
      };
    }

    if (res.status === 400 || res.status === 404) {
      return {
        outcome: "rejected",
        httpStatus: res.status,
        reason: `Gateway rejected payment lookup (${res.status}).`,
      };
    }

    return {
      outcome: "unavailable",
      reason: `Transient Razorpay API status ${res.status}`,
    };
  } catch (err: any) {
    return {
      outcome: "unavailable",
      reason: err?.name === "AbortError" ? "Razorpay payment lookup timed out" : String(err?.message || "Network error"),
    };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Initiates a live Razorpay refund via official REST API (`POST /v1/payments/{id}/refund`).
 * Returns gateway refund metadata; if Razorpay indicates the payment was already fully refunded,
 * treats it as reconciled so admin ledger sync can proceed cleanly.
 */
export async function createRazorpayRefund(params: {
  paymentId: string;
  amountPaise?: number;
  reason?: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; status: string; amount: number }> {
  if (!hasConfiguredRazorpayKeys()) {
    throw new RazorpayGatewayError("Razorpay credentials are not configured on the server.", 503, 503);
  }

  const activeKeyId = getRazorpayKeyId();
  const activeKeySecret = getRazorpayKeySecret();
  const authHeader = Buffer.from(`${activeKeyId}:${activeKeySecret}`).toString("base64");

  const payload: Record<string, unknown> = {
    speed: "normal",
    notes: {
      ...(params.notes || {}),
      ...(params.reason ? { reason: params.reason.slice(0, 250) } : {}),
    },
  };
  if (typeof params.amountPaise === "number" && params.amountPaise > 0) {
    payload.amount = Math.round(params.amountPaise);
  }

  const res = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(params.paymentId)}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );

  if (res.ok) {
    const data = await res.json();
    return {
      id: String(data.id || `rfnd_${Date.now()}`),
      status: String(data.status || "processed"),
      amount: Number(data.amount || params.amountPaise || 0),
    };
  }

  const errText = await res.text().catch(() => "Unknown Razorpay refund error");
  let description = "";
  try {
    const parsedErr = JSON.parse(errText);
    description = String(parsedErr?.error?.description || parsedErr?.error?.code || "");
  } catch {
    description = errText.slice(0, 160);
  }

  if (res.status === 400 && /already\s+(?:been\s+)?(?:fully\s+)?refunded/i.test(description)) {
    return {
      id: "already_refunded_at_gateway",
      status: "already_refunded",
      amount: Number(params.amountPaise || 0),
    };
  }

  logSecurityEvent({
    event: "RAZORPAY_REFUND_API_FAILED",
    level: "CRITICAL",
    details: {
      paymentId: params.paymentId,
      status: res.status,
      description: description.slice(0, 160),
    },
  });

  throw new RazorpayGatewayError(
    `Payment gateway rejected refund (${res.status}): ${description || "Unable to refund payment."}`,
    res.status >= 400 && res.status < 500 ? 400 : 502,
    res.status
  );
}
