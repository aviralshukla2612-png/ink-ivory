'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const EXCLUDED_PREFIXES = ['/admin', '/embed', '/preview', '/api'];
const SESSION_ATTR_KEY = 'yam_traffic_attr_v1';

interface StoredSessionAttribution {
  utmSource?: string;
  referrer?: string;
}

function isExternalReferrer(ref: string): boolean {
  if (!ref) return false;
  try {
    const refHost = new URL(ref).hostname.toLowerCase();
    const curHost = window.location.hostname.toLowerCase();
    if (!refHost || refHost === curHost) return false;
    if (refHost.endsWith('youaremine.online') || refHost === 'localhost' || refHost === '127.0.0.1') {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function hasMetaClickCookie(): boolean {
  try {
    return /(?:^|;\s*)_fbc=fb\./i.test(document.cookie || '');
  } catch {
    return false;
  }
}

function resolveStickySessionAttribution(search: string): StoredSessionAttribution {
  let saved: StoredSessionAttribution = {};
  try {
    const raw = sessionStorage.getItem(SESSION_ATTR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        saved = {
          utmSource: typeof parsed.utmSource === 'string' ? parsed.utmSource : undefined,
          referrer: typeof parsed.referrer === 'string' ? parsed.referrer : undefined,
        };
      }
    }
  } catch {}

  const params = new URLSearchParams(search);
  const currentUtm =
    params.get('utm_source') ||
    (params.get('fbclid') || params.get('igshid')
      ? 'instagram'
      : params.get('gclid')
        ? 'google'
        : params.get('source') === 'android'
          ? 'android'
          : '') ||
    '';

  const currentRef = isExternalReferrer(document.referrer || '') ? document.referrer : '';

  const merged: StoredSessionAttribution = {
    utmSource: currentUtm || saved.utmSource || (hasMetaClickCookie() ? 'facebook' : undefined),
    referrer: currentRef || saved.referrer || undefined,
  };

  if (merged.utmSource || merged.referrer) {
    try {
      sessionStorage.setItem(SESSION_ATTR_KEY, JSON.stringify(merged));
    } catch {}
  }

  return merged;
}

export function SiteVisitTracker() {
  const pathname = usePathname();
  const lastTrackedRef = useRef<{ key: string; at: number }>({ key: '', at: 0 });

  useEffect(() => {
    if (typeof window === 'undefined' || !pathname) return;
    if (window.self !== window.top) return;
    if (EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return;

    const search = window.location.search || '';
    const trackingKey = `${pathname}${search}`;
    const now = Date.now();
    // Prevent duplicate fires from React StrictMode double effects on the exact same view.
    if (lastTrackedRef.current.key === trackingKey && now - lastTrackedRef.current.at < 1500) {
      return;
    }
    lastTrackedRef.current = { key: trackingKey, at: now };

    const attr = resolveStickySessionAttribution(search);

    fetch('/api/site-visits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      keepalive: true,
      body: JSON.stringify({
        path: trackingKey.slice(0, 295),
        referrer: attr.referrer ? attr.referrer.slice(0, 490) : undefined,
        utmSource: attr.utmSource ? attr.utmSource.slice(0, 110) : undefined,
      }),
    }).catch(() => {});
  }, [pathname]);

  return null;
}
