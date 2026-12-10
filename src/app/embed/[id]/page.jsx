'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Smartphone, Laptop, ChevronDown, ChevronUp } from 'lucide-react';
import Preloader from '@/components/template01/intro/Preloader';
import { OpeningExperience } from '@/components/valentine/OpeningExperience';
import { BirthdayOpening } from '@/components/birthday/BirthdayOpening';
import DatePlannerOpening from '@/components/date-planner/DatePlannerOpening';
import HtmlTemplateIntroOverlay from '@/components/templates/HtmlTemplateIntroOverlay';
import { resolveStageBackdrop } from '@/lib/studio/stageBackdrop';
import { StageBackdropLayer } from '@/components/studio/StageBackdropLayer';

function resolveTemplateSlug(rawId) {
  const id = String(rawId || '').toLowerCase();
  if (id.includes('template-10') || id.includes('storybook-10') || id.includes('lotus-temple-animated')) return 'template-10';
  if (id.includes('template-09') || id.includes('editorial-09') || id.includes('black-gold-editorial')) return 'template-09';
  if (id.includes('template-08') || id.includes('jaipur-08') || id.includes('royal-jaipur')) return 'template-08';
  if (id.includes('template-07') || id.includes('mughal-07') || id.includes('mughal-archway')) return 'template-07';
  if (id.includes('06') || id.includes('terrace') || id.includes('lakeside')) return 'template-06';
  if (id.includes('02') || id.includes('lake') || id.includes('anniversary') || id.includes('arjun')) return 'template-02';
  if (id.includes('03') || id.includes('thirumanam') || id.includes('temple') || id.includes('garden-03')) return 'template-03';
  if (id.includes('04') || id.includes('udaipur') || id.includes('paper-palace')) return 'template-04';
  if (id.includes('05') || id.includes('south-indian') || id.includes('indian-05') || id.includes('tanjore') || id.includes('watercolor')) return 'template-05';
  if (id.includes('valentine')) return 'valentine';
  if (id.includes('birthday') || id.includes('bday')) return 'birthday';
  if (id.includes('date')) return 'date-planner';
  return 'template-01';
}

const ALLOWED_EMBED_ROUTE_RE =
  /^\/(?:template-(?:0[1-9]|10)(?:\.html)?|valentine(?:\.html)?|birthday(?:\.html)?|date-planner(?:\.html)?)$/i;

function normalizeRelativeRoute(route) {
  const raw = String(route || '').trim();
  if (!raw || raw.includes('\\')) return '';
  let candidatePath = '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    try {
      candidatePath = new URL(raw).pathname || '';
    } catch {
      return '';
    }
  } else {
    // Reject protocol-relative URLs (e.g. //evil.com) and non-path schemes
    if (raw.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(raw)) return '';
    const cleanPath = raw.split('?')[0].split('#')[0];
    candidatePath = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
  }
  const normalized = candidatePath.replace(/\/+$/, '');
  return ALLOWED_EMBED_ROUTE_RE.test(normalized) ? normalized : '';
}

function isAllowedEmbedOrigin(origin) {
  if (typeof window === 'undefined' || !origin) return false;
  if (origin === window.location.origin) return true;
  if (origin === 'https://youaremine.online' || origin === 'https://www.youaremine.online') return true;
  if (
    process.env.NODE_ENV !== 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i.test(origin)
  ) {
    return true;
  }
  return false;
}

function resolveTrustedParentOrigin() {
  if (typeof window === 'undefined') return '';
  let parentOrigin = window.location.origin;
  try {
    if (document.referrer) {
      const refOrigin = new URL(document.referrer).origin;
      if (isAllowedEmbedOrigin(refOrigin)) parentOrigin = refOrigin;
    }
  } catch {}
  return parentOrigin;
}

function EmbedTemplateInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const rawParamId = String(params?.id || '');
  const queryRoute = normalizeRelativeRoute(searchParams?.get('route'));
  const fallbackTemplateKey = resolveTemplateSlug(rawParamId);
  const [liveRoute, setLiveRoute] = useState(queryRoute || '');
  const [liveTemplateKey, setLiveTemplateKey] = useState(fallbackTemplateKey);

  useEffect(() => {
    if (queryRoute) {
      setLiveRoute(queryRoute);
      setLiveTemplateKey(resolveTemplateSlug(`${rawParamId} ${queryRoute}`));
      return;
    }
    if (!rawParamId) return;
    let active = true;
    fetch(`/api/templates/${encodeURIComponent(rawParamId)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success || !data?.data) return;
        const tpl = data.data;
        const candidateRoute = normalizeRelativeRoute(tpl.liveDemoUrl);
        if (candidateRoute) {
          setLiveRoute(candidateRoute);
          setLiveTemplateKey(resolveTemplateSlug(`${tpl.id || ''} ${tpl.slug || ''} ${candidateRoute}`));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [rawParamId, queryRoute]);

  const templateKey = liveTemplateKey;
  const resolvedBaseRoute = liveRoute || `/${templateKey}`;

  const isStudio = searchParams.get('studio') === '1';
  const skipOpeningParam = searchParams.get('skipOpening') === 'true';

  const [showFullIntro, setShowFullIntro] = useState(!isStudio && !skipOpeningParam);
  const [device, setDevice] = useState('phone');
  const [isNarrowScreen, setIsNarrowScreen] = useState(() => (
    typeof window !== 'undefined' ? window.innerWidth < 640 : true
  ));

  const phoneIframeRef = useRef(null);
  const laptopIframeRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const phoneSectionRef = useRef(null);
  const laptopSectionRef = useRef(null);
  const programmaticScrollUntilRef = useRef(0);

  useEffect(() => {
    const syncWidth = () => setIsNarrowScreen(window.innerWidth < 640);
    syncWidth();
    window.addEventListener('resize', syncWidth);
    return () => window.removeEventListener('resize', syncWidth);
  }, []);

  // Forward incoming postMessages from Expo/ReactNative parent down to the inner template frames
  useEffect(() => {
    const onMessage = (event) => {
      const hasAllowedOrigin = isAllowedEmbedOrigin(event.origin);
      const isNativeReactWebView = Boolean(
        typeof window !== 'undefined' &&
        window.ReactNativeWebView &&
        (!event.origin || event.origin === 'null')
      );
      if (!hasAllowedOrigin && !isNativeReactWebView) return;

      const data = event?.data;
      if (!data || typeof data !== 'object') return;
      const targetOrigin = window.location.origin;

      if (data.type === 'INK_IVORY_CUSTOM_UPDATE' || data.action) {
        try {
          phoneIframeRef.current?.contentWindow?.postMessage(data, targetOrigin);
        } catch {}
        try {
          laptopIframeRef.current?.contentWindow?.postMessage(data, targetOrigin);
        } catch {}
      }
      if (data.type === 'INK_IVORY_CHILD_FRAME_READY') {
        try {
          if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'INK_IVORY_CHILD_FRAME_READY' }));
          } else if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'INK_IVORY_CHILD_FRAME_READY' }, resolveTrustedParentOrigin());
          }
        } catch {}
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Forward query params (names, date, venue, audioSource, published, studio, etc.)
  const { phoneUrl, laptopUrl } = useMemo(() => {
    const baseParams = new URLSearchParams(searchParams?.toString() || '');
    baseParams.delete('route');
    baseParams.set('skipOpening', 'true');
    if (!baseParams.get('mode') && !isStudio) {
      baseParams.set('mode', 'demo');
    }

    const phoneParams = new URLSearchParams(baseParams);
    phoneParams.set('view', 'phone');

    const laptopParams = new URLSearchParams(baseParams);
    laptopParams.set('view', 'laptop');

    return {
      phoneUrl: `${resolvedBaseRoute}?${phoneParams.toString()}`,
      laptopUrl: `${resolvedBaseRoute}?${laptopParams.toString()}`,
    };
  }, [resolvedBaseRoute, searchParams, isStudio]);

  const stageTheme = useMemo(
    () => resolveStageBackdrop(`${params?.id || ''} ${templateKey}`),
    [params?.id, templateKey]
  );

  // Sync device switch pill with manual scroll on wide screens
  useEffect(() => {
    const root = scrollContainerRef.current;
    const phoneEl = phoneSectionRef.current;
    const laptopEl = laptopSectionRef.current;
    if (isNarrowScreen || !root || !phoneEl || !laptopEl) return;

    const syncFromScroll = () => {
      if (Date.now() < programmaticScrollUntilRef.current) return;
      const splitPoint = phoneEl.offsetHeight * 0.55;
      setDevice(root.scrollTop >= splitPoint ? 'laptop' : 'phone');
    };

    root.addEventListener('scroll', syncFromScroll, { passive: true });
    return () => root.removeEventListener('scroll', syncFromScroll);
  }, [isNarrowScreen, templateKey]);

  const pauseWindowMedia = (win) => {
    if (!win) return;
    try {
      const targetOrigin = typeof window !== 'undefined' ? window.location.origin : '';
      if (targetOrigin) {
        win.postMessage({ action: 'pauseAudio' }, targetOrigin);
      }
      win.document?.querySelectorAll('audio, video').forEach((mediaEl) => {
        if (!mediaEl.paused) mediaEl.pause();
      });
    } catch {}
  };

  const notifyParentFrameReady = () => {
    try {
      if (typeof window === 'undefined') return;
      if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'INK_IVORY_CHILD_FRAME_READY' }));
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'INK_IVORY_CHILD_FRAME_READY' }, resolveTrustedParentOrigin());
      }
    } catch {}
  };

  const scrollToSection = (target) => {
    programmaticScrollUntilRef.current = Date.now() + 850;
    const fromWin = (target === 'laptop' ? phoneIframeRef : laptopIframeRef).current?.contentWindow;
    pauseWindowMedia(fromWin);
    setDevice(target);
    const el = target === 'phone' ? phoneSectionRef.current : laptopSectionRef.current;
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderFullScreenIntro = () => {
    if (!showFullIntro) return null;
    const dismiss = () => setShowFullIntro(false);

    if (templateKey === 'template-01') {
      return <Preloader onComplete={dismiss} />;
    }
    if (templateKey === 'valentine') {
      return <OpeningExperience onOpen={dismiss} onSkip={dismiss} />;
    }
    if (templateKey === 'birthday') {
      return <BirthdayOpening onOpen={dismiss} onSkip={dismiss} />;
    }
    if (templateKey === 'date-planner') {
      return <DatePlannerOpening onOpen={dismiss} onSkip={dismiss} />;
    }
    if (templateKey === 'template-07' || templateKey === 'template-08' || templateKey === 'template-09' || templateKey === 'template-10') {
      return null;
    }
    return <HtmlTemplateIntroOverlay variant={templateKey} onComplete={dismiss} />;
  };

  // Phone Viewport (< 640px): True edge-to-edge new mobile story card + full-screen intro animation
  if (isNarrowScreen) {
    return (
      <div className="fixed inset-0 w-full h-full overflow-hidden" style={{ backgroundColor: stageTheme.baseColor }}>
        {renderFullScreenIntro()}
        <iframe
          ref={phoneIframeRef}
          src={phoneUrl}
          onLoad={notifyParentFrameReady}
          title={`${templateKey} Mobile Experience`}
          className="w-full h-full border-none"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          allow="autoplay; encrypted-media; clipboard-write"
        />
      </div>
    );
  }

  // Tablet / Desktop Viewport (>= 640px): StageBackdropLayer luxury showcase framing mobile theme + Laptop view below
  return (
    <div
      className="fixed inset-0 w-full h-full flex flex-col overflow-hidden select-none"
      style={stageTheme.modalBackdropStyle}
    >
      {renderFullScreenIntro()}

      {/* Top Floating Phone / Laptop Pill Switcher */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-30 flex items-center p-1 rounded-full border shadow-lg backdrop-blur-md" style={stageTheme.modalSwitchBoxStyle}>
        <button
          type="button"
          onClick={() => scrollToSection('phone')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
            device === 'phone' ? 'bg-[#E5A842] text-[#0E1524] font-semibold shadow-md' : ''
          }`}
          style={device === 'phone' ? undefined : stageTheme.modalSwitchInactiveStyle}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Phone</span>
        </button>

        <button
          type="button"
          onClick={() => scrollToSection('laptop')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
            device === 'laptop' ? 'bg-[#E5A842] text-[#0E1524] font-semibold shadow-md' : ''
          }`}
          style={device === 'laptop' ? undefined : stageTheme.modalSwitchInactiveStyle}
        >
          <Laptop className="w-3.5 h-3.5" />
          <span>Laptop</span>
        </button>
      </div>

      <main
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth relative"
        style={{ backgroundColor: stageTheme.baseColor }}
      >
        {/* Stage 1: Per-Template Luxury Stage Art + Centered Interactive 9:16 Mobile Theme */}
        <section
          ref={phoneSectionRef}
          className="relative min-h-full w-full flex flex-col items-center justify-center px-4 py-14 overflow-hidden"
          style={{ backgroundColor: stageTheme.baseColor }}
        >
          <StageBackdropLayer theme={stageTheme} variant="modal" />

          <div className="relative z-10 flex flex-col items-center w-full max-w-md">
            <div
              className="relative w-[min(400px,90vw)] h-[min(740px,calc(100dvh-132px))] min-h-[460px] rounded-[36px] border-[7px] bg-[#091321] overflow-hidden flex flex-col shadow-2xl"
              style={stageTheme.phoneFrameStyle}
            >
              <iframe
                ref={phoneIframeRef}
                src={phoneUrl}
                onLoad={notifyParentFrameReady}
                title={`${templateKey} Mobile Theme`}
                className="w-full h-full border-none bg-[#091321]"
                sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                referrerPolicy="no-referrer"
                allow="autoplay; encrypted-media; clipboard-write"
              />
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('laptop')}
              className="mt-3.5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-medium transition-all cursor-pointer group backdrop-blur-md hover:brightness-105"
              style={stageTheme.modalCueStyle}
            >
              <Laptop className="w-3.5 h-3.5 text-[#E5A842]" />
              <span>Scroll down for Fullscreen Laptop View</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#E5A842] group-hover:translate-y-0.5 transition-transform" />
            </button>
          </div>
        </section>

        {/* Stage 2: Fullscreen Laptop View */}
        <section
          ref={laptopSectionRef}
          className="relative h-[100dvh] min-h-[100dvh] w-full p-0 m-0 bg-[#091321] overflow-hidden"
        >
          <button
            type="button"
            onClick={() => scrollToSection('phone')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0E1524]/85 hover:bg-[#1C2740] backdrop-blur-md border border-[#E5A842]/35 text-xs font-medium text-[#F3DFB8] shadow-lg transition-all cursor-pointer absolute bottom-4 left-4 z-20"
          >
            <ChevronUp className="w-3.5 h-3.5 text-[#E5A842]" />
            <span>Back to Mobile View</span>
          </button>

          <iframe
            ref={laptopIframeRef}
            src={laptopUrl}
            title={`${templateKey} Laptop Experience`}
            className="w-full h-full border-none bg-[#091321]"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
            allow="autoplay; encrypted-media; clipboard-write"
          />
        </section>
      </main>
    </div>
  );
}

export default function EmbedTemplatePage() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-[#091321] text-[#F3E2BD] font-serif text-base">
          Preparing celebration preview...
        </div>
      }
    >
      <EmbedTemplateInner />
    </Suspense>
  );
}
