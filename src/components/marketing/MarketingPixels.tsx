'use client';

import React, { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { captureUrlAttribution, trackFunnelEvent } from '@/lib/marketing/pixel';

const EXCLUDED_TRACKING_PREFIXES = [
  '/admin',
  '/embed',
  '/invite',
  '/template-',
  '/valentine',
  '/birthday',
  '/date-planner',
  '/preview',
];

export interface InitialMarketingProps {
  pixelId?: string;
  pixelEnabled?: boolean;
  ga4MeasurementId?: string;
}

export function MarketingPixels({
  initialConfig,
  nonce,
}: {
  initialConfig?: InitialMarketingProps;
  nonce?: string;
}) {
  const pathname = usePathname();
  const [config, setConfig] = useState<InitialMarketingProps>(
    initialConfig || { pixelId: '', pixelEnabled: true, ga4MeasurementId: '' }
  );
  const [inIframe, setInIframe] = useState(false);
  const initializedPixelRef = useRef<string>('');
  const lastTrackedPathRef = useRef<string>('');

  const isExcludedRoute = Boolean(
    inIframe ||
      !pathname ||
      EXCLUDED_TRACKING_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  );

  const activePixelId = config.pixelEnabled && config.pixelId ? config.pixelId : '';
  const activeGa4Id = config.ga4MeasurementId || '';

  const syncWindowConfig = () => {
    if (typeof window === 'undefined') return;
    window.__yamMarketingConfig = {
      pixelId: config.pixelId || '',
      pixelEnabled: Boolean(config.pixelEnabled),
      ga4MeasurementId: config.ga4MeasurementId || '',
    };
  };

  useEffect(() => {
    setInIframe(typeof window !== 'undefined' && window.self !== window.top);
    captureUrlAttribution();
  }, [pathname]);

  // Keep client config synchronized with latest Admin Marketing Hub changes
  useEffect(() => {
    fetch('/api/marketing/config', { cache: 'no-store' })
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && res?.config) {
          setConfig({
            pixelId: res.config.pixelId || '',
            pixelEnabled: res.config.pixelEnabled ?? true,
            ga4MeasurementId: res.config.ga4MeasurementId || '',
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    syncWindowConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  const fireCurrentPageView = () => {
    if (isExcludedRoute || !pathname) return;
    syncWindowConfig();
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;

    if (
      typeof window !== 'undefined' &&
      window.__yamInitialPvPath === pathname &&
      window.__yamInitialPvEventId
    ) {
      const initialEventId = window.__yamInitialPvEventId;
      delete window.__yamInitialPvPath;
      delete window.__yamInitialPvEventId;
      trackFunnelEvent({
        eventName: 'PageView',
        eventId: initialEventId,
        skipBrowserPixel: true,
        sendServerCapi: true,
      });
      return;
    }

    trackFunnelEvent({
      eventName: 'PageView',
      sendServerCapi: true,
    });
  };

  const ensurePixelInitAndPageView = () => {
    if (!activePixelId || isExcludedRoute || typeof window === 'undefined') return;
    if (typeof window.fbq !== 'function') return;
    if (window.__yamFbqInited !== activePixelId && initializedPixelRef.current !== activePixelId) {
      window.fbq('init', activePixelId);
      window.__yamFbqInited = activePixelId;
    }
    initializedPixelRef.current = activePixelId;
    fireCurrentPageView();
  };

  useEffect(() => {
    ensurePixelInitAndPageView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, activePixelId, isExcludedRoute]);

  if (isExcludedRoute) {
    return null;
  }

  const encodedPixelLiteral = activePixelId ? JSON.stringify(activePixelId) : '""';
  const renderedInHead = Boolean(
    initialConfig?.pixelEnabled &&
      /^\d{5,30}$/.test(initialConfig?.pixelId || '') &&
      initialConfig?.pixelId === activePixelId
  );

  return (
    <>
      {activePixelId && !renderedInHead ? (
        <>
          <Script
            id="yam-meta-pixel"
            nonce={nonce}
            strategy="afterInteractive"
            onReady={ensurePixelInitAndPageView}
            dangerouslySetInnerHTML={{
              __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');if(window.__yamFbqInited!==${encodedPixelLiteral}){window.__yamFbqInited=${encodedPixelLiteral};window.fbq('init',${encodedPixelLiteral});}`,
            }}
          />
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: 'none' }}
              src={`https://www.facebook.com/tr?id=${encodeURIComponent(activePixelId)}&ev=PageView&noscript=1`}
              alt=""
            />
          </noscript>
        </>
      ) : null}

      {activeGa4Id ? (
        <>
          <Script
            id="yam-ga4-src"
            nonce={nonce}
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(activeGa4Id)}`}
            strategy="afterInteractive"
          />
          <Script
            id="yam-ga4-init"
            nonce={nonce}
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(activeGa4Id)});`,
            }}
          />
        </>
      ) : null}
    </>
  );
}
