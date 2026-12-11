'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Smartphone,
  Laptop,
} from 'lucide-react';
import { Template } from '@/types';
import Preloader from '@/components/template01/intro/Preloader';
import { OpeningExperience } from '@/components/valentine/OpeningExperience';
import { BirthdayOpening } from '@/components/birthday/BirthdayOpening';
import DatePlannerOpening from '@/components/date-planner/DatePlannerOpening';
import HtmlTemplateIntroOverlay, { HtmlIntroVariant } from './HtmlTemplateIntroOverlay';
import { resolveStageBackdrop } from '@/lib/studio/stageBackdrop';
import { StageBackdropLayer } from '@/components/studio/StageBackdropLayer';

interface LiveDemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  template: Template;
  initialDevice?: 'phone' | 'laptop';
}

export const LiveDemoModal: React.FC<LiveDemoModalProps> = ({
  isOpen,
  onClose,
  template,
  initialDevice = 'phone',
}) => {
  const [device, setDevice] = useState<'phone' | 'laptop'>(initialDevice);
  const [mounted, setMounted] = useState(false);
  const [showFullIntro, setShowFullIntro] = useState(true);
  const phoneIframeRef = useRef<HTMLIFrameElement>(null);
  const laptopIframeRef = useRef<HTMLIFrameElement>(null);
  const scrollContainerRef = useRef<HTMLElement>(null);
  const phoneSectionRef = useRef<HTMLElement>(null);
  const laptopSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeMediaRef = useRef<{ slot: 'phone' | 'laptop'; el: HTMLMediaElement } | null>(null);
  const programmaticScrollUntilRef = useRef(0);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const isMediaPlaying = (el?: HTMLMediaElement | null) =>
    !!(el && !el.paused && !el.ended && !el.muted);

  const seekMedia = (media: HTMLMediaElement, time: number) => {
    if (!Number.isFinite(time) || time <= 0) return;
    const applySeek = () => {
      try {
        const dur = Number.isFinite(media.duration) && media.duration > 0 ? media.duration : 0;
        media.currentTime = dur ? time % dur : time;
      } catch { }
    };
    if (media.readyState >= 1) applySeek();
    else media.addEventListener('loadedmetadata', applySeek, { once: true });
  };

  const pauseWindowMedia = (win: Window | null | undefined) => {
    if (!win) return;
    try {
      const targetOrigin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : '*';
      win.postMessage({ action: 'pauseAudio' }, targetOrigin);
      win.document?.querySelectorAll('audio, video').forEach((mediaEl) => {
        const media = mediaEl as HTMLMediaElement;
        if (!media.paused) media.pause();
      });
      win.document?.querySelectorAll('iframe').forEach((childFrame) => {
        pauseWindowMedia((childFrame as HTMLIFrameElement).contentWindow);
      });
    } catch {
      // Ignore cross-origin frame access errors
    }
  };

  const pauseIframeAudio = (target: 'phone' | 'laptop') => {
    if (activeMediaRef.current?.slot === target) {
      try {
        if (!activeMediaRef.current.el.paused) activeMediaRef.current.el.pause();
      } catch { }
      activeMediaRef.current = null;
    }
    const iframe = target === 'phone' ? phoneIframeRef.current : laptopIframeRef.current;
    pauseWindowMedia(iframe?.contentWindow);
  };

  const handoverAudio = (fromSlot: 'phone' | 'laptop', toSlot: 'phone' | 'laptop') => {
    const active = activeMediaRef.current;
    if (!active || active.slot !== fromSlot || !isMediaPlaying(active.el)) return;
    const toIframe = toSlot === 'phone' ? phoneIframeRef.current : laptopIframeRef.current;
    if (!toIframe?.contentWindow) return;
    try {
      const targetOrigin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : '*';
      toIframe.contentWindow.postMessage(
        { action: 'resumeAudio', currentTime: active.el.currentTime || 0 },
        targetOrigin
      );
    } catch {
      // Ignore cross-origin postMessage errors; active stream continues playing
    }
  };

  const hookFrameWindow = (win: Window | null | undefined, slot: 'phone' | 'laptop') => {
    const typedWin = win as
      | (Window & { __inkIvoryPlayHooked?: boolean; HTMLMediaElement?: typeof HTMLMediaElement })
      | null
      | undefined;
    if (!typedWin) return;
    try {
      typedWin.document?.querySelectorAll('iframe').forEach((childEl) => {
        const child = childEl as HTMLIFrameElement;
        if (child.contentWindow) hookFrameWindow(child.contentWindow, slot);
        if (!(child as any).__inkIvoryChildHooked) {
          (child as any).__inkIvoryChildHooked = true;
          child.addEventListener('load', () => hookFrameWindow(child.contentWindow, slot));
        }
      });
    } catch {
      // Ignore cross-origin frame access errors
    }
    try {
      if (!typedWin.HTMLMediaElement || typedWin.__inkIvoryPlayHooked) return;
      const origPlay = typedWin.HTMLMediaElement.prototype.play;
      typedWin.HTMLMediaElement.prototype.play = function (...args: []) {
        const otherSlot = slot === 'phone' ? 'laptop' : 'phone';
        const active = activeMediaRef.current;
        if (active && active.slot === otherSlot && isMediaPlaying(active.el)) {
          const liveTime = active.el.currentTime;
          if (liveTime > 0 && Math.abs(this.currentTime - liveTime) > 1.2) {
            seekMedia(this, liveTime);
          }
        }
        const finalizeHandover = () => {
          if (!isOpenRef.current) {
            try { this.pause(); } catch { }
            return;
          }
          pauseIframeAudio(otherSlot);
          activeMediaRef.current = { slot, el: this };
        };
        const playResult = origPlay.apply(this, args);
        if (playResult && typeof playResult.then === 'function') {
          return playResult.then((val) => {
            finalizeHandover();
            return val;
          });
        }
        finalizeHandover();
        return playResult;
      };
      typedWin.__inkIvoryPlayHooked = true;
    } catch {
      // Ignore prototype hook errors
    }
  };

  const wireIframeAudio = (slot: 'phone' | 'laptop') => {
    const iframe = slot === 'phone' ? phoneIframeRef.current : laptopIframeRef.current;
    hookFrameWindow(iframe?.contentWindow, slot);
  };

  useEffect(() => {
    const onChildFrameReady = (e: MessageEvent) => {
      if (e.origin && e.origin !== window.location.origin) return;
      if (e.data?.type === 'INK_IVORY_CHILD_FRAME_READY') {
        wireIframeAudio('phone');
        wireIframeAudio('laptop');
      }
    };
    window.addEventListener('message', onChildFrameReady);
    return () => window.removeEventListener('message', onChildFrameReady);
  }, []);

  // Seamlessly continue the song from active view -> switched view, or stop both on close
  useEffect(() => {
    if (!isOpen) {
      pauseIframeAudio('phone');
      pauseIframeAudio('laptop');
      return;
    }
    const fromSlot = device === 'laptop' ? 'phone' : 'laptop';
    handoverAudio(fromSlot, device);
  }, [isOpen, device]);

  // Sync initial device, reset scroll position & replay full-screen opening animation when modal opens
  useEffect(() => {
    if (isOpen) {
      setShowFullIntro(true);
      setDevice(initialDevice);
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => {
        if (initialDevice === 'laptop' && laptopSectionRef.current) {
          laptopSectionRef.current.scrollIntoView({ behavior: 'auto' });
        } else if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = 0;
        }
      });
    } else {
      document.body.style.overflow = '';
      setShowFullIntro(true);
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen, initialDevice, template.id]);

  // Sync header Phone/Laptop indicator reliably via scroll position + IntersectionObserver
  useEffect(() => {
    const root = scrollContainerRef.current;
    const phoneEl = phoneSectionRef.current;
    const laptopEl = laptopSectionRef.current;
    if (!isOpen || !mounted || !root || !phoneEl || !laptopEl) return;

    const syncFromScroll = () => {
      if (Date.now() < programmaticScrollUntilRef.current) return;
      const splitPoint = phoneEl.offsetHeight * 0.55;
      setDevice(root.scrollTop >= splitPoint ? 'laptop' : 'phone');
    };

    const navIo = new IntersectionObserver(
      (entries) => {
        if (Date.now() < programmaticScrollUntilRef.current) return;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setDevice(entry.target === laptopEl ? 'laptop' : 'phone');
          }
        });
      },
      { root, threshold: 0.5 }
    );

    navIo.observe(phoneEl);
    navIo.observe(laptopEl);
    root.addEventListener('scroll', syncFromScroll, { passive: true });
    return () => {
      navIo.disconnect();
      root.removeEventListener('scroll', syncFromScroll);
    };
  }, [isOpen, mounted, template.id]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  const rawBaseUrl = template.liveDemoUrl || '/template-01';
  const baseUrl = rawBaseUrl;

  const joiner = baseUrl.includes('?') ? '&' : '?';
  const keepInteractiveOpening = rawBaseUrl.includes('template-11');
  const phoneDemoUrl = keepInteractiveOpening
    ? `${baseUrl}${joiner}mode=demo&view=phone&auto=false`
    : `${baseUrl}${joiner}mode=demo&view=phone&auto=false&skipOpening=true`;
  const laptopDemoUrl = keepInteractiveOpening
    ? `${baseUrl}${joiner}mode=demo&view=laptop`
    : `${baseUrl}${joiner}mode=demo&view=laptop&skipOpening=true`;

  const renderFullScreenIntro = () => {
    if (!showFullIntro) return null;
    const dismiss = () => setShowFullIntro(false);

    if (rawBaseUrl.includes('template-01')) {
      return <Preloader onComplete={dismiss} />;
    }
    if (rawBaseUrl.includes('valentine')) {
      return <OpeningExperience onOpen={dismiss} onSkip={dismiss} />;
    }
    if (rawBaseUrl.includes('birthday')) {
      return <BirthdayOpening onOpen={dismiss} onSkip={dismiss} />;
    }
    if (rawBaseUrl.includes('date-planner')) {
      return <DatePlannerOpening onOpen={dismiss} onSkip={dismiss} />;
    }
    if (
      rawBaseUrl.includes('template-07') ||
      rawBaseUrl.includes('template-08') ||
      rawBaseUrl.includes('template-09') ||
      rawBaseUrl.includes('template-10') ||
      rawBaseUrl.includes('template-11')
    ) {
      return null;
    }
    const htmlVariant: HtmlIntroVariant = rawBaseUrl.includes('template-06')
      ? 'template-06'
      : rawBaseUrl.includes('template-02')
        ? 'template-02'
        : rawBaseUrl.includes('template-03')
          ? 'template-03'
          : rawBaseUrl.includes('template-04')
            ? 'template-04'
            : 'template-05';

    return <HtmlTemplateIntroOverlay variant={htmlVariant} onComplete={dismiss} />;
  };

  const scrollToSection = (target: 'phone' | 'laptop') => {
    const fromSlot = target === 'laptop' ? 'phone' : 'laptop';
    programmaticScrollUntilRef.current = Date.now() + 850;
    handoverAudio(fromSlot, target);
    setDevice(target);
    const root = scrollContainerRef.current;
    const el = target === 'phone' ? phoneSectionRef.current : laptopSectionRef.current;
    if (root && el) {
      root.scrollTo({ top: target === 'phone' ? 0 : el.offsetTop, behavior: 'smooth' });
    } else {
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePrev = () => {
    const activeIframe = device === 'laptop' ? laptopIframeRef.current : phoneIframeRef.current;
    const targetOrigin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : '*';
    activeIframe?.contentWindow?.postMessage({ action: 'prevSlide' }, targetOrigin);
  };

  const handleNext = () => {
    const activeIframe = device === 'laptop' ? laptopIframeRef.current : phoneIframeRef.current;
    const targetOrigin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : '*';
    activeIframe?.contentWindow?.postMessage({ action: 'nextSlide' }, targetOrigin);
  };

  const stageTheme = resolveStageBackdrop(`${template.id || ''} ${template.slug || ''} ${rawBaseUrl}`);

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex flex-col select-none animate-in fade-in duration-300"
      style={stageTheme.modalBackdropStyle}
      role="dialog"
      aria-modal="true"
    >
      {/* 0. FULL-SCREEN OPENING SIGNATURE ANIMATION (plays edge-to-edge on load before Stage 1) */}
      {renderFullScreenIntro()}

      {/* 1. TOP CONTROL BAR (Adaptive contrast for dark & light luxury stages) */}
      <header
        className="h-16 px-4 sm:px-8 border-b flex items-center justify-between gap-4 z-20 shrink-0 backdrop-blur-md"
        style={stageTheme.modalHeaderStyle}
      >

        {/* Left: Back + Navigation Arrows */}
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer hover:brightness-110"
            style={stageTheme.modalControlStyle}
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>

          <div
            className="flex items-center gap-1 p-1 rounded-lg border"
            style={stageTheme.modalControlStyle}
          >
            <button
              onClick={handlePrev}
              title="Previous Slide"
              className="p-1.5 rounded transition-colors cursor-pointer hover:bg-black/15"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[11px] px-1 font-mono" style={stageTheme.modalNavDividerStyle}>|</span>
            <button
              onClick={handleNext}
              title="Next Slide"
              className="p-1.5 rounded transition-colors cursor-pointer hover:bg-black/15"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span
            className="hidden md:inline-block font-serif text-sm truncate max-w-[220px]"
            style={stageTheme.modalTitleStyle}
          >
            {template.title}
          </span>
        </div>

        {/* Center: Device View Switcher (clicks scroll smoothly; also auto-syncs on scroll) */}
        <div
          className="flex items-center p-1 rounded-full border shadow-inner"
          style={stageTheme.modalSwitchBoxStyle}
        >
          <button
            onClick={() => scrollToSection('phone')}
            className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${device === 'phone'
              ? 'bg-[#E5A842] text-[#0E1524] font-semibold shadow-md'
              : ''
              }`}
            style={device === 'phone' ? undefined : stageTheme.modalSwitchInactiveStyle}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Phone</span>
          </button>

          <button
            onClick={() => scrollToSection('laptop')}
            className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${device === 'laptop'
              ? 'bg-[#E5A842] text-[#0E1524] font-semibold shadow-md'
              : ''
              }`}
            style={device === 'laptop' ? undefined : stageTheme.modalSwitchInactiveStyle}
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>Laptop</span>
          </button>
        </div>

        {/* Right: Golden Action Button */}
        <div className="flex items-center gap-3">
          <Link
            href={`/customize/${template.id}`}
            onClick={onClose}
            className="px-3.5 sm:px-6 py-2 rounded-xl bg-[#E5A842] hover:bg-[#D49832] text-[#0E1524] font-semibold text-xs sm:text-sm tracking-wide shadow-[0_4px_18px_rgba(229,168,66,0.35)] transition-all transform hover:scale-[1.02] active:scale-[0.98] flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Choose this design</span>
            <span className="font-sans">→</span>
          </Link>
        </div>
      </header>

      {/* 2. SCROLLABLE DEMO SHOWCASE: FIRST MOBILE VIEW -> SCROLL DOWN FOR LAPTOP VIEW */}
      <main
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth relative"
        style={{ backgroundColor: stageTheme.baseColor }}
      >
        {/* =========================================================================
            STAGE 1: MOBILE VIEW FIRST (Centered Portrait Preview over Bespoke Theme Stage)
            ========================================================================= */}
        <section
          ref={phoneSectionRef}
          className="relative min-h-full w-full flex flex-col items-center justify-center p-0 sm:px-4 sm:py-5 overflow-hidden"
          style={{ backgroundColor: stageTheme.baseColor }}
        >
          {/* Custom Theme-Matched Non-Blur Architectural / Flat-Lay Backdrop */}
          <StageBackdropLayer theme={stageTheme} variant="modal" />

          <div className="relative z-10 flex flex-col items-center w-full sm:max-w-md">
            {/* Responsive Smartphone Frame (full-screen on mobile, framed portrait on desktop) */}
            <div
              className="relative w-full sm:w-[min(410px,92vw)] h-[calc(100dvh-64px)] sm:h-[min(780px,calc(100dvh-124px))] sm:min-h-[480px] rounded-none sm:rounded-[38px] border-0 sm:border-[8px] bg-[#091321] overflow-hidden flex flex-col"
              style={stageTheme.phoneFrameStyle}
            >
              {/* Live Mobile Invitation Iframe */}
              <iframe
                ref={phoneIframeRef}
                src={phoneDemoUrl}
                onLoad={() => wireIframeAudio('phone')}
                title="Live Mobile Wedding Invitation Demo"
                className="w-full h-full border-none bg-[#091321]"
                sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Scroll Prompt Cue -> Smooth Scrolls to Full-Screen Laptop View Below */}
            <button
              type="button"
              onClick={() => scrollToSection('laptop')}
              className="hidden sm:inline-flex mt-3.5 items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-medium transition-all cursor-pointer group backdrop-blur-md hover:brightness-105"
              style={stageTheme.modalCueStyle}
            >
              <Laptop className="w-3.5 h-3.5 text-[#E5A842]" />
              <span>Scroll down for Fullscreen Laptop View</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#E5A842] group-hover:translate-y-0.5 transition-transform" />
            </button>
          </div>
        </section>

        {/* =========================================================================
            STAGE 2: TRUE FULL-SCREEN LAPTOP VIEW (Edge-to-Edge Full Viewport Below)
            ========================================================================= */}
        <section
          ref={laptopSectionRef}
          className="relative h-full min-h-full w-full p-0 m-0 bg-[#091321] overflow-hidden"
        >
          {/* Floating Back-to-Mobile Pill */}
          <button
            type="button"
            onClick={() => scrollToSection('phone')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0E1524]/85 hover:bg-[#1C2740] backdrop-blur-md border border-[#E5A842]/35 text-xs font-medium text-[#F3DFB8] shadow-lg transition-all cursor-pointer absolute bottom-4 left-4 z-20"
          >
            <ChevronUp className="w-3.5 h-3.5 text-[#E5A842]" />
            <span>Back to Mobile View</span>
          </button>

          {/* Full-Bleed Widescreen Invitation Iframe (always mounted so manual scroll is instant) */}
          <iframe
            ref={laptopIframeRef}
            src={laptopDemoUrl}
            onLoad={() => wireIframeAudio('laptop')}
            title="Live Fullscreen Laptop Wedding Invitation Demo"
            className="w-full h-full border-none bg-[#091321] block"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
          />
        </section>
      </main>
    </div>,
    document.body
  );
};

export default LiveDemoModal;
