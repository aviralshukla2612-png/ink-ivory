import crypto from 'crypto';
import type {
  DeviceCategory,
  RouteCategory,
  TrafficSourceKey,
} from './traffic-types';

const BOT_UA_PATTERN =
  /bot\b|crawl|spider|slurp|mediapartners|bingpreview|facebookexternalhit|meta-externalagent|twitterbot|linkedinbot|telegrambot|slackbot|discordbot|pinterestbot|applebot|googlebot|yandex|duckduckbot|baiduspider|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|gptbot|oai-searchbot|claudebot|anthropic-ai|\bcurl\b|\bwget\b|python-requests|python-urllib|go-http-client|java\/|okhttp|axios\/|node-fetch|undici|libwww-perl|httpclient|postmanruntime|insomnia|headlesschrome|phantomjs|playwright|puppeteer|lighthouse|gtmetrix|pingdom|uptimerobot|uptime-kuma|statuscake|site24x7|checkly|whatsapp\/\d/i;

const STATIC_EXT_PATTERN =
  /\.(js|mjs|cjs|css|map|png|jpe?g|webp|gif|svg|ico|avif|bmp|tiff|woff2?|ttf|otf|eot|mp3|mp4|webm|ogg|wav|m4a|json|xml|txt|pdf|zip|gz|tar|apk|aab|wasm)$/i;

const EXCLUDED_PATH_PREFIXES = [
  '/_next',
  '/api',
  '/images',
  '/assets',
  '/uploads',
  '/music',
  '/audio',
  '/fonts',
  '/admin',
  '/embed',
  '/preview',
  '/.well-known',
  '/favicon',
  '/robots.txt',
  '/sitemap',
  '/manifest',
];

const MONTHS: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};

/** Formats a Date as YYYY-MM-DD in Asia/Kolkata (IST). */
export function getIstDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/** Shifts an IST YYYY-MM-DD key by deltaDays. */
export function shiftIstDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utcMs = Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays, 12, 0, 0);
  return getIstDateKey(new Date(utcMs));
}

export function isLikelyBot(userAgent?: string | null): boolean {
  if (!userAgent) return true;
  const ua = userAgent.trim();
  if (!ua || ua === '-' || ua.length < 8) return true;
  return BOT_UA_PATTERN.test(ua);
}

/** Normalizes a raw URL path and returns null if it should not count as a page view. */
export function normalizeTrackedPath(rawPath?: string | null): {
  path: string;
  routeType: RouteCategory;
} | null {
  if (!rawPath) return null;
  const trimmed = rawPath.trim();
  if (!trimmed) return null;

  let pathname = trimmed;
  let search = '';
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const u = new URL(trimmed);
      pathname = u.pathname || '/';
      search = u.search || '';
    } else {
      const qIdx = trimmed.indexOf('?');
      if (qIdx >= 0) {
        pathname = trimmed.slice(0, qIdx) || '/';
        search = trimmed.slice(qIdx);
      }
      const hIdx = pathname.indexOf('#');
      if (hIdx >= 0) {
        pathname = pathname.slice(0, hIdx) || '/';
      }
    }
  } catch {
    return null;
  }

  // Next.js App Router background RSC prefetch requests are not user page visits.
  if (search && /(?:^|[?&])_rsc=/.test(search)) {
    return null;
  }

  if (!pathname.startsWith('/')) {
    pathname = '/' + pathname;
  }
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }
  pathname = pathname.slice(0, 180);

  const lower = pathname.toLowerCase();
  if (EXCLUDED_PATH_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(prefix + '/') || lower.startsWith(prefix + '.'))) {
    return null;
  }
  if (STATIC_EXT_PATTERN.test(lower)) {
    return null;
  }

  const routeType: RouteCategory = lower.startsWith('/invite') ? 'invitation' : 'storefront';
  return { path: pathname, routeType };
}

export function classifyTrafficSource(params: {
  referrer?: string | null;
  utmSource?: string | null;
  userAgent?: string | null;
  rawPathWithQuery?: string | null;
}): TrafficSourceKey {
  const utm = (params.utmSource || '').toLowerCase();
  const ref = (params.referrer || '').toLowerCase();
  const ua = (params.userAgent || '').toLowerCase();
  const query = (params.rawPathWithQuery || '').toLowerCase();

  if (ua.includes('youaremine') || query.includes('source=android') || utm.includes('android')) {
    return 'Android App';
  }
  if (
    query.includes('fbclid=') ||
    query.includes('igshid=') ||
    utm.includes('instagram') ||
    utm.includes('facebook') ||
    utm === 'ig' ||
    utm === 'fb' ||
    utm.includes('meta') ||
    ua.includes('instagram') ||
    ua.includes('fban') ||
    ua.includes('fbav') ||
    ua.includes('fb_iab') ||
    ua.includes('threads') ||
    ref.includes('instagram.com') ||
    ref.includes('l.instagram.com') ||
    ref.includes('facebook.com') ||
    ref.includes('lm.facebook.com') ||
    ref.includes('m.facebook.com') ||
    ref.includes('fb.com') ||
    ref.includes('threads.net')
  ) {
    return 'Instagram / Meta';
  }
  if (
    utm.includes('whatsapp') ||
    utm === 'wa' ||
    ua.includes('whatsapp') ||
    ref.includes('whatsapp.com') ||
    ref.includes('wa.me') ||
    ref.includes('api.whatsapp.com')
  ) {
    return 'WhatsApp';
  }
  if (
    query.includes('gclid=') ||
    utm.includes('google') ||
    ref.includes('google.')
  ) {
    return 'Google';
  }
  if (
    ref &&
    ref !== '-' &&
    !ref.includes('youaremine.online') &&
    !ref.includes('localhost') &&
    !ref.includes('127.0.0.1')
  ) {
    return 'Referral';
  }
  return 'Direct';
}

export function classifyDevice(userAgent?: string | null): DeviceCategory {
  const ua = (userAgent || '').toLowerCase();
  if (!ua) return 'desktop';
  // Match explicit tablets only so Android in-app browsers (Instagram/Facebook/WhatsApp WebViews)
  // that omit the literal "Mobile" token are accurately classified as mobile phones, not tablets.
  if (
    /ipad|tablet|playbook|silk|kindle|sm-t\d|sm-x\d|gt-p\d|gt-n8\d|mediapad|lenovo tab|mi pad|redmi pad|nexus 7|nexus 9|nexus 10|pixel tablet/i.test(
      ua
    )
  ) {
    return 'tablet';
  }
  if (
    /mobile|iphone|ipod|android|blackberry|iemobile|opera mini|instagram|fban|fbav|fb_iab|whatsapp|snapchat|micromessenger|; wv\)/i.test(
      ua
    )
  ) {
    return 'mobile';
  }
  return 'desktop';
}

/** Deterministic daily privacy-safe visitor identifier (16 hex chars). */
export function buildDailyVisitorHash(identity: string, dateKey: string): string {
  return crypto
    .createHash('sha256')
    .update(`yam_visit_v1|${dateKey}|${identity}`)
    .digest('hex')
    .slice(0, 16);
}

/** Parses standard Nginx/Apache date e.g. `06/Dec/2026:14:22:10 +0000`. */
function parseNginxTimestamp(rawTs: string): Date | null {
  const m = rawTs.match(
    /^(\d{2})\/([A-Za-z]{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2})\s+([+-]\d{4})$/
  );
  if (!m) return null;
  const day = Number(m[1]);
  const monthIdx = MONTHS[m[2]];
  const year = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = Number(m[6]);
  const tz = m[7];
  if (monthIdx === undefined) return null;

  const tzSign = tz[0] === '-' ? -1 : 1;
  const tzHours = Number(tz.slice(1, 3));
  const tzMins = Number(tz.slice(3, 5));
  const offsetMs = tzSign * (tzHours * 60 + tzMins) * 60 * 1000;

  const utcMs = Date.UTC(year, monthIdx, day, hour, minute, second) - offsetMs;
  if (Number.isNaN(utcMs)) return null;
  return new Date(utcMs);
}

export interface ParsedNginxPageHit {
  dateKey: string;
  timestampMs: number;
  hitHash: string;
  visitorHash: string;
  path: string;
  routeType: RouteCategory;
  source: TrafficSourceKey;
  device: DeviceCategory;
}

export interface NginxParseResult {
  linesScanned: number;
  skippedBots: number;
  skippedAssets: number;
  skippedNonPageStatus: number;
  hits: ParsedNginxPageHit[];
  dateFrom: string | null;
  dateTo: string | null;
}

// Matches Nginx Combined Log Format (also allows optional grep file prefix or proxy trailing fields).
const GREP_LOG_PREFIX_RE = /^\/[^\s:]+\.log(?:\.\d+)?(?:\.gz)?:/;
const NGINX_COMBINED_RE =
  /^(\S+)\s+\S+\s+\S+\s+\[([^\]]+)\]\s+"([A-Z]+)\s+(\S+)(?:\s+HTTP\/[0-9.]+)?"\s+(\d{3})\s+(\S+)(?:\s+"([^"]*)"\s+"([^"]*)")?/;

const SHARED_TOP_LEVEL_ROUTES = new Set([
  '/',
  '/about',
  '/account',
  '/contact',
  '/faq',
  '/pricing',
  '/privacy',
  '/terms',
]);

function resolveNginxHitPath(rawUrl: string, referrerRaw: string): {
  normalized: { path: string; routeType: RouteCategory } | null;
  sourceQueryHint: string;
} {
  const direct = normalizeTrackedPath(rawUrl);
  if (direct) {
    return { normalized: direct, sourceQueryHint: rawUrl };
  }

  // Fallback for shared-Nginx VPS logs: Next.js clients fetch /api/marketing/config once per load
  // with the exact landing URL (including `/` and `?fbclid=...&utm_source=...`) in Referer.
  const rawBase = rawUrl.split('?')[0];
  if (rawBase === '/api/marketing/config' && referrerRaw && referrerRaw !== '-') {
    try {
      const refUrl = new URL(referrerRaw);
      const host = refUrl.hostname.toLowerCase();
      if (host === 'youaremine.online' || host === 'www.youaremine.online') {
        const refNorm = normalizeTrackedPath(referrerRaw);
        if (refNorm && SHARED_TOP_LEVEL_ROUTES.has(refNorm.path)) {
          return { normalized: refNorm, sourceQueryHint: referrerRaw };
        }
      }
    } catch {
      // ignore invalid referer URL
    }
  }

  return { normalized: null, sourceQueryHint: rawUrl };
}

export function parseNginxAccessLog(rawText: string): NginxParseResult {
  let linesScanned = 0;
  let skippedBots = 0;
  let skippedAssets = 0;
  let skippedNonPageStatus = 0;
  const hits: ParsedNginxPageHit[] = [];
  let dateFrom: string | null = null;
  let dateTo: string | null = null;

  // Iterate by newline index without allocating a massive split() array for 90MB+ logs.
  const len = rawText.length;
  let pos = 0;
  while (pos < len) {
    let nextNl = rawText.indexOf('\n', pos);
    if (nextNl === -1) nextNl = len;
    const rawLine = rawText.slice(pos, nextNl);
    pos = nextNl + 1;

    let line = rawLine.trim();
    if (!line) continue;
    if (GREP_LOG_PREFIX_RE.test(line)) {
      line = line.replace(GREP_LOG_PREFIX_RE, '');
    }
    linesScanned++;

    const match = NGINX_COMBINED_RE.exec(line);
    if (!match) {
      skippedNonPageStatus++;
      continue;
    }

    const [, ipRaw, tsRaw, method, rawUrl, statusStr, bytesRaw = '-', referrerRaw = '', uaRaw = ''] = match;
    if (method !== 'GET') {
      skippedNonPageStatus++;
      continue;
    }

    const status = Number(statusStr);
    if (status !== 200 && status !== 304) {
      skippedNonPageStatus++;
      continue;
    }

    const { normalized, sourceQueryHint } = resolveNginxHitPath(rawUrl, referrerRaw);
    if (!normalized) {
      skippedAssets++;
      continue;
    }

    if (isLikelyBot(uaRaw)) {
      skippedBots++;
      continue;
    }

    const dt = parseNginxTimestamp(tsRaw);
    if (!dt) {
      skippedNonPageStatus++;
      continue;
    }

    const dateKey = getIstDateKey(dt);
    if (!dateFrom || dateKey < dateFrom) dateFrom = dateKey;
    if (!dateTo || dateKey > dateTo) dateTo = dateKey;

    const cleanIp = ipRaw.split(',')[0]?.trim() || ipRaw;
    const visitorHash = buildDailyVisitorHash(`${cleanIp}|${uaRaw}`, dateKey);
    const hitHash = crypto
      .createHash('sha256')
      .update(`${tsRaw}|${cleanIp}|${normalized.path}|${statusStr}|${bytesRaw}`)
      .digest('hex')
      .slice(0, 14);

    hits.push({
      dateKey,
      timestampMs: dt.getTime(),
      hitHash,
      visitorHash,
      path: normalized.path,
      routeType: normalized.routeType,
      source: classifyTrafficSource({
        referrer: referrerRaw,
        userAgent: uaRaw,
        rawPathWithQuery: sourceQueryHint,
      }),
      device: classifyDevice(uaRaw),
    });
  }

  return {
    linesScanned,
    skippedBots,
    skippedAssets,
    skippedNonPageStatus,
    hits,
    dateFrom,
    dateTo,
  };
}
