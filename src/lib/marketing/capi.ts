import crypto from "crypto";
import { NextRequest } from "next/server";
import { CapiSignalRecord, store } from "@/lib/store";
import { getServerMarketingConfig } from "@/lib/marketing/config";
import { logSecurityEvent } from "@/lib/security/logger";
import { getClientIp } from "@/lib/security/rate-limit-keys";
import { SITE_URL } from "@/lib/seo";

export interface MarketingAttributionInput {
  fbp?: string;
  fbc?: string;
  fbclid?: string;
  eventSourceUrl?: string;
  checkoutEventId?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  clientIp?: string;
  clientUserAgent?: string;
}

export interface DispatchCapiParams {
  eventName: string;
  eventId: string;
  actionSource?: "website" | "system_generated";
  eventSourceUrl?: string;
  orderId?: string;
  draftId?: string;
  guestToken?: string;
  customerPhone?: string;
  customerName?: string;
  customerEmail?: string;
  attribution?: MarketingAttributionInput;
  value?: number;
  currency?: string;
  contentIds?: string[];
  contentName?: string;
  contentCategory?: string;
  contentType?: "product" | "product_group";
  overrideTestEventCode?: string;
  forceTestEvent?: boolean;
}

function sha256Hex(normalized: string): string {
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

export function normalizeAndHashPhone(phone?: string): string | undefined {
  if (!phone) return undefined;
  const digits = String(phone).replace(/\D/g, "");
  if (!digits) return undefined;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return sha256Hex(normalized);
}

export function hashNormalizedText(value?: string): string | undefined {
  if (!value) return undefined;
  const cleaned = String(value).trim().toLowerCase();
  if (!cleaned) return undefined;
  return sha256Hex(cleaned);
}

export function extractFirstName(fullName?: string): string | undefined {
  if (!fullName) return undefined;
  const cleaned = String(fullName).trim().split(/[\s&,+]+/)[0];
  return cleaned || undefined;
}

export function extractAttributionFromRequest(
  request: NextRequest,
  bodyAttr?: MarketingAttributionInput
): MarketingAttributionInput {
  const cookieFbp = request.cookies.get("_fbp")?.value;
  const cookieFbc = request.cookies.get("_fbc")?.value;

  const trustedIp = getClientIp(request);
  const clientIp =
    (trustedIp && trustedIp !== "127.0.0.1" ? trustedIp : "") ||
    bodyAttr?.clientIp;

  const clientUserAgent = request.headers.get("user-agent")?.trim() || bodyAttr?.clientUserAgent;
  const fbp = (cookieFbp || bodyAttr?.fbp || "").trim() || undefined;
  let fbc = (cookieFbc || bodyAttr?.fbc || "").trim() || undefined;

  if (!fbc && bodyAttr?.fbclid) {
    fbc = `fb.1.${Date.now()}.${bodyAttr.fbclid.trim()}`;
  }

  const eventSourceUrl =
    (bodyAttr?.eventSourceUrl || request.headers.get("referer") || "").trim() || undefined;

  return {
    ...bodyAttr,
    fbp,
    fbc,
    clientIp: clientIp || undefined,
    clientUserAgent: clientUserAgent || undefined,
    eventSourceUrl,
  };
}

function sanitizeEventUrl(rawUrl?: string): string {
  const fallback = SITE_URL;
  if (!rawUrl) return fallback;
  try {
    const parsed = new URL(rawUrl, fallback);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    // fallback safely
  }
  return fallback;
}

function buildMetaUserData(params: DispatchCapiParams): {
  userData: Record<string, any>;
  ematchFields: string[];
} {
  const userData: Record<string, any> = {};
  const ematchFields: string[] = [];

  const hashedPhone = normalizeAndHashPhone(params.customerPhone);
  if (hashedPhone) {
    userData.ph = [hashedPhone];
    ematchFields.push("ph");
  }

  const hashedFn = hashNormalizedText(extractFirstName(params.customerName));
  if (hashedFn) {
    userData.fn = [hashedFn];
    ematchFields.push("fn");
  }

  const hashedEmail = hashNormalizedText(params.customerEmail);
  if (hashedEmail) {
    userData.em = [hashedEmail];
    ematchFields.push("em");
  }

  const hashedCountry = hashNormalizedText("in");
  if (hashedCountry) {
    userData.country = [hashedCountry];
    ematchFields.push("country");
  }

  const hashedExtId = hashNormalizedText(params.guestToken);
  if (hashedExtId) {
    userData.external_id = [hashedExtId];
    ematchFields.push("external_id");
  }

  if (params.attribution?.fbp) {
    userData.fbp = params.attribution.fbp;
    ematchFields.push("fbp");
  }
  if (params.attribution?.fbc) {
    userData.fbc = params.attribution.fbc;
    ematchFields.push("fbc");
  }
  if (params.attribution?.clientIp) {
    userData.client_ip_address = params.attribution.clientIp;
    ematchFields.push("client_ip_address");
  }
  if (params.attribution?.clientUserAgent) {
    userData.client_user_agent = params.attribution.clientUserAgent;
    ematchFields.push("client_user_agent");
  }

  return { userData, ematchFields };
}

async function postToMetaGraph(params: {
  graphApiBaseUrl: string;
  pixelId: string;
  accessToken: string;
  eventPayload: Record<string, any>;
  testEventCode?: string;
}): Promise<{
  status: "SENT" | "FAILED";
  httpStatus: number;
  eventsReceived: number;
  fbtraceId?: string;
  errorMessage?: string;
  latencyMs: number;
}> {
  const endpoint = `${params.graphApiBaseUrl}/${encodeURIComponent(params.pixelId)}/events`;
  const startedAt = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        data: [params.eventPayload],
        access_token: params.accessToken,
        ...(params.testEventCode ? { test_event_code: params.testEventCode } : {}),
      }),
    });

    const latencyMs = Date.now() - startedAt;
    const json = await res.json().catch(() => ({}));

    if (res.ok && typeof json?.events_received === "number" && json.events_received > 0) {
      return {
        status: "SENT",
        httpStatus: res.status,
        eventsReceived: json.events_received,
        fbtraceId: typeof json.fbtrace_id === "string" ? json.fbtrace_id : undefined,
        latencyMs,
      };
    }

    const metaErr = json?.error || {};
    const errorMessage =
      metaErr.error_user_msg ||
      metaErr.message ||
      `Meta Graph API returned HTTP ${res.status}`;
    return {
      status: "FAILED",
      httpStatus: res.status,
      eventsReceived: Number(json?.events_received || 0),
      fbtraceId: typeof (metaErr.fbtrace_id || json?.fbtrace_id) === "string"
        ? (metaErr.fbtrace_id || json?.fbtrace_id)
        : undefined,
      errorMessage: String(errorMessage).slice(0, 350),
      latencyMs,
    };
  } catch (err: any) {
    const latencyMs = Date.now() - startedAt;
    const isAbort = err?.name === "AbortError";
    return {
      status: "FAILED",
      httpStatus: isAbort ? 408 : 0,
      eventsReceived: 0,
      errorMessage: isAbort
        ? "Meta Graph API request timed out after 4500ms"
        : String(err?.message || "Network failure communicating with Meta Graph API").slice(0, 350),
      latencyMs,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function dispatchCapiEvent(params: DispatchCapiParams): Promise<CapiSignalRecord> {
  const cfg = getServerMarketingConfig();
  const actionSource = params.actionSource || "website";
  const effectiveTestCode = (params.overrideTestEventCode ?? cfg.testEventCode ?? "").trim() || undefined;
  const isTestEvent = Boolean(params.forceTestEvent || effectiveTestCode);
  const { userData, ematchFields } = buildMetaUserData(params);

  const customData: Record<string, any> = {};
  if (params.currency) customData.currency = params.currency;
  if (typeof params.value === "number") customData.value = Number(params.value.toFixed(2));
  if (params.contentIds && params.contentIds.length > 0) {
    customData.content_ids = params.contentIds;
    customData.content_type = params.contentType || "product";
  }
  if (params.contentName) customData.content_name = params.contentName;
  if (params.contentCategory) customData.content_category = params.contentCategory;
  if (params.orderId) customData.order_id = params.orderId;

  const eventPayload: Record<string, any> = {
    event_name: params.eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: params.eventId,
    action_source: actionSource,
    user_data: userData,
    ...(Object.keys(customData).length > 0 ? { custom_data: customData } : {}),
  };

  if (actionSource === "website") {
    eventPayload.event_source_url = sanitizeEventUrl(params.eventSourceUrl || params.attribution?.eventSourceUrl);
  }

  if (!cfg.capiEnabled || !cfg.pixelId || !cfg.capiAccessToken) {
    const reason = !cfg.capiEnabled
      ? "CAPI auto-fire is disabled in Marketing Hub settings."
      : !cfg.pixelId
      ? "Meta Pixel ID is not configured."
      : "Meta CAPI Access Token is not configured.";

    return await store.recordCapiSignal({
      eventName: params.eventName,
      eventId: params.eventId,
      actionSource,
      orderId: params.orderId,
      draftId: params.draftId,
      value: typeof params.value === "number" ? params.value : undefined,
      currency: params.currency,
      status: "SKIPPED_UNCONFIGURED",
      errorMessage: reason,
      isTestEvent,
      testEventCode: effectiveTestCode,
      latencyMs: 0,
      ematchFields,
      retryPayload: eventPayload,
    });
  }

  const delivery = await postToMetaGraph({
    graphApiBaseUrl: cfg.graphApiBaseUrl,
    pixelId: cfg.pixelId,
    accessToken: cfg.capiAccessToken,
    eventPayload,
    testEventCode: effectiveTestCode,
  });

  if (delivery.status === "FAILED") {
    logSecurityEvent({
      event: "META_CAPI_DISPATCH_FAILED",
      level: "WARN",
      details: {
        eventName: params.eventName,
        eventId: params.eventId,
        httpStatus: delivery.httpStatus,
        fbtraceId: delivery.fbtraceId,
        errorMessage: delivery.errorMessage,
      },
    });
  }

  return await store.recordCapiSignal({
    eventName: params.eventName,
    eventId: params.eventId,
    actionSource,
    orderId: params.orderId,
    draftId: params.draftId,
    value: typeof params.value === "number" ? params.value : undefined,
    currency: params.currency,
    status: delivery.status,
    httpStatus: delivery.httpStatus,
    eventsReceived: delivery.eventsReceived,
    fbtraceId: delivery.fbtraceId,
    errorMessage: delivery.errorMessage,
    isTestEvent,
    testEventCode: effectiveTestCode,
    latencyMs: delivery.latencyMs,
    ematchFields,
    retryPayload: eventPayload,
  });
}

export async function sendPurchaseCapiOnce(
  params: Omit<DispatchCapiParams, "eventName" | "eventId"> & { orderId: string }
): Promise<{ deduped: boolean; signal?: CapiSignalRecord }> {
  const eventId = `yam_purchase_${params.orderId}`;
  const cfg = getServerMarketingConfig();

  if (params.actionSource === "system_generated" && !cfg.capiIncludeMobileOrders) {
    return { deduped: true };
  }

  if (store.hasSuccessfulCapiSignal(eventId, "Purchase")) {
    return { deduped: true };
  }

  const signal = await dispatchCapiEvent({
    ...params,
    eventName: "Purchase",
    eventId,
  });
  return { deduped: false, signal };
}

export async function retryCapiSignal(signalId: string): Promise<CapiSignalRecord | null> {
  const existing = await store.getCapiSignalById(signalId);
  if (!existing || !existing.retryPayload) return null;

  const cfg = getServerMarketingConfig();
  if (!cfg.pixelId || !cfg.capiAccessToken) {
    return await store.updateCapiSignalRetry(signalId, {
      status: "SKIPPED_UNCONFIGURED",
      httpStatus: 0,
      eventsReceived: 0,
      errorMessage: !cfg.pixelId
        ? "Meta Pixel ID is not configured."
        : "Meta CAPI Access Token is not configured.",
      latencyMs: 0,
    });
  }

  const refreshedPayload = {
    ...existing.retryPayload,
    event_time: Math.floor(Date.now() / 1000),
  };

  const delivery = await postToMetaGraph({
    graphApiBaseUrl: cfg.graphApiBaseUrl,
    pixelId: cfg.pixelId,
    accessToken: cfg.capiAccessToken,
    eventPayload: refreshedPayload,
    testEventCode: existing.testEventCode || cfg.testEventCode || undefined,
  });

  return await store.updateCapiSignalRetry(signalId, {
    status: delivery.status,
    httpStatus: delivery.httpStatus,
    eventsReceived: delivery.eventsReceived,
    fbtraceId: delivery.fbtraceId,
    errorMessage: delivery.errorMessage,
    latencyMs: delivery.latencyMs,
  });
}
