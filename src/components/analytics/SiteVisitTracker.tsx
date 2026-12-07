'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const EXCLUDED_PREFIXES = ['/admin', '/embed', '/preview', '/api'];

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

    const params = new URLSearchParams(search);
    const utmSource =
      params.get('utm_source') ||
      (params.get('fbclid') ? 'facebook' : params.get('gclid') ? 'google' : '') ||
      undefined;

    fetch('/api/site-visits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      keepalive: true,
      body: JSON.stringify({
        path: trackingKey.slice(0, 295),
        referrer: document.referrer ? document.referrer.slice(0, 490) : undefined,
        utmSource: utmSource ? utmSource.slice(0, 110) : undefined,
      }),
    }).catch(() => {});
  }, [pathname]);

  return null;
}
