'use client';

export interface ClientAttribution {
  fbp?: string;
  fbc?: string;
  fbclid?: string;
  eventSourceUrl?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
}

export interface TrackFunnelOptions {
  eventName:
    | 'PageView'
    | 'ViewContent'
    | 'CustomizeProduct'
    | 'AddToCart'
    | 'InitiateCheckout'
    | 'CompleteRegistration'
    | 'Purchase';
  eventId?: string;
  contentIds?: string[];
  contentName?: string;
  contentCategory?: string;
  value?: number;
  currency?: string;
  orderId?: string;
  skipBrowserPixel?: boolean;
  sendServerCapi?: boolean;
}

declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
    _fbq?: any;
    __yamFbqInited?: string;
    __yamInitialPvPath?: string;
    __yamInitialPvEventId?: string;
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
    __yamMarketingConfig?: {
      pixelId: string;
      pixelEnabled: boolean;
      ga4MeasurementId: string;
    };
  }
}

const UTM_STORAGE_KEY = 'yam_marketing_utm';

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

function writeCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof document === 'undefined') return;
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${secure}`;
}

export function captureUrlAttribution(): void {
  if (typeof window === 'undefined') return;
  try {
    const sp = new URLSearchParams(window.location.search);
    const fbclid = sp.get('fbclid')?.trim();
    if (fbclid && !readCookie('_fbc')) {
      const fbcVal = `fb.1.${Date.now()}.${fbclid}`;
      writeCookie('_fbc', fbcVal, 90 * 24 * 60 * 60);
    }

    const utmPayload: Record<string, string> = {};
    const keys = [
      ['utm_source', 'utmSource'],
      ['utm_medium', 'utmMedium'],
      ['utm_campaign', 'utmCampaign'],
      ['utm_content', 'utmContent'],
      ['utm_term', 'utmTerm'],
    ] as const;

    let hasNewUtm = false;
    for (const [paramKey, fieldKey] of keys) {
      const v = sp.get(paramKey)?.trim();
      if (v) {
        utmPayload[fieldKey] = v.slice(0, 150);
        hasNewUtm = true;
      }
    }
    if (fbclid) {
      utmPayload.fbclid = fbclid.slice(0, 200);
      hasNewUtm = true;
    }

    if (hasNewUtm) {
      const existing = JSON.parse(sessionStorage.getItem(UTM_STORAGE_KEY) || '{}');
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify({ ...existing, ...utmPayload }));
    }
  } catch {
    // ignore storage/cookie access errors cleanly
  }
}

export function getClientAttribution(): ClientAttribution {
  if (typeof window === 'undefined') return {};
  let storedUtm: Record<string, string> = {};
  try {
    storedUtm = JSON.parse(sessionStorage.getItem(UTM_STORAGE_KEY) || '{}') || {};
  } catch {
    storedUtm = {};
  }

  return {
    fbp: readCookie('_fbp'),
    fbc: readCookie('_fbc'),
    fbclid: storedUtm.fbclid,
    eventSourceUrl: window.location.href.slice(0, 500),
    utmSource: storedUtm.utmSource,
    utmMedium: storedUtm.utmMedium,
    utmCampaign: storedUtm.utmCampaign,
    utmContent: storedUtm.utmContent,
    utmTerm: storedUtm.utmTerm,
  };
}

export function generateEventId(prefix: string = 'yam'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

const STANDARD_META_EVENTS = new Set([
  'PageView',
  'ViewContent',
  'AddToCart',
  'InitiateCheckout',
  'CompleteRegistration',
  'Purchase',
]);

function mapGa4EventName(metaName: TrackFunnelOptions['eventName']): string | null {
  switch (metaName) {
    case 'ViewContent':
      return 'view_item';
    case 'CustomizeProduct':
      return 'customize_invitation';
    case 'AddToCart':
      return 'add_to_cart';
    case 'InitiateCheckout':
      return 'begin_checkout';
    case 'CompleteRegistration':
      return 'sign_up';
    case 'Purchase':
      return 'purchase';
    default:
      return null;
  }
}

export function trackFunnelEvent(opts: TrackFunnelOptions): string {
  const eventId = opts.eventId || generateEventId(`yam_${opts.eventName.toLowerCase()}`);
  if (typeof window === 'undefined') return eventId;

  const cfg = window.__yamMarketingConfig;
  const currency = opts.currency || 'INR';
  const metaParams: Record<string, any> = {
    currency,
  };
  if (typeof opts.value === 'number') metaParams.value = Number(opts.value.toFixed(2));
  if (opts.contentIds && opts.contentIds.length > 0) {
    metaParams.content_ids = opts.contentIds;
    metaParams.content_type = 'product';
  }
  if (opts.contentName) metaParams.content_name = opts.contentName;
  if (opts.contentCategory) metaParams.content_category = opts.contentCategory;
  if (opts.orderId) metaParams.order_id = opts.orderId;

  try {
    if (!opts.skipBrowserPixel && cfg?.pixelEnabled && cfg?.pixelId && typeof window.fbq === 'function') {
      const method = STANDARD_META_EVENTS.has(opts.eventName) ? 'track' : 'trackCustom';
      window.fbq(method, opts.eventName, opts.eventName === 'PageView' ? undefined : metaParams, {
        eventID: eventId,
      });
    }
  } catch {
    // ignore pixel block
  }

  try {
    const ga4Name = mapGa4EventName(opts.eventName);
    if (cfg?.ga4MeasurementId && ga4Name && typeof window.gtag === 'function') {
      window.gtag('event', ga4Name, {
        currency,
        value: opts.value,
        transaction_id: opts.orderId,
        items: (opts.contentIds || []).map((id) => ({
          item_id: id,
          item_name: opts.contentName || 'Bespoke Digital Invitation',
          item_category: opts.contentCategory || 'Invitation',
          price: opts.value,
          quantity: 1,
        })),
      });
    }
  } catch {
    // ignore analytics error
  }

  // Mirror browser events to server CAPI endpoint for matching dedup (Purchase/CR handled authoritatively by server)
  const canMirrorToCapi =
    opts.sendServerCapi !== false &&
    opts.eventName !== 'Purchase' &&
    opts.eventName !== 'CompleteRegistration';

  if (canMirrorToCapi) {
    const attribution = getClientAttribution();
    fetch('/api/marketing/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      credentials: 'include',
      body: JSON.stringify({
        eventName: opts.eventName,
        eventId,
        eventSourceUrl: window.location.href.slice(0, 500),
        contentIds: opts.contentIds,
        contentName: opts.contentName,
        contentCategory: opts.contentCategory,
        value: opts.value,
        currency,
        attribution,
      }),
    }).catch(() => {});
  }

  return eventId;
}

export function trackPurchaseBrowserOnce(params: {
  orderId: string;
  value: number;
  currency?: string;
  contentIds?: string[];
  contentName?: string;
}): string {
  const eventId = `yam_purchase_${params.orderId}`;
  if (typeof window === 'undefined' || !params.orderId) return eventId;

  const lockKey = `yam_px_purchased_${params.orderId}`;
  try {
    if (sessionStorage.getItem(lockKey)) return eventId;
    sessionStorage.setItem(lockKey, '1');
  } catch {
    // proceed cleanly if sessionStorage blocked
  }

  return trackFunnelEvent({
    eventName: 'Purchase',
    eventId,
    orderId: params.orderId,
    value: params.value,
    currency: params.currency || 'INR',
    contentIds: params.contentIds,
    contentName: params.contentName,
    sendServerCapi: false, // Authoritative Purchase CAPI fires inside /api/payments/verify & /webhook
  });
}
