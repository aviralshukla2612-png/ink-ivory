'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';

export interface LotusEventItem {
  name: string;
  icon?: string;
  date: string;
  time: string;
  venue: string;
  photo?: string;
  color?: string;
}

export interface LotusCustomState {
  firstName: string;
  secondName: string;
  nameJoiner: string;
  names: string;
  cardLanguage: string;
  eyebrow: string; // Sanskrit invocation (॥ श्री गणेशाय नमः ॥)
  groomParents: string;
  brideParents: string;
  closingHeading: string;
  closingNote: string;
  date: string;
  time: string;
  venue: string;
  city: string;
  rsvp: string;
  sceneImg1: string; // 01-ganesh.jpg
  sceneImg2: string; // 02-couple.jpg
  sceneImg9: string; // 09-final.jpg
  events: LotusEventItem[];
  audioSource: string;
  songTitle: string;
  audioStartTime: number;
  audioEndTime: number;
  audioClipDuration: number;
}

export interface LotusFocusCommand {
  sceneIndex: number;
  nonce: number;
  pauseForEdit?: boolean;
}

interface LotusStoryInvitationProps {
  custom: LotusCustomState;
  isStudio: boolean;
  autoAdvance: boolean;
  viewMode: 'phone' | 'laptop' | 'auto';
  focusCommand: LotusFocusCommand | null;
  navCommand: { dir: 'prev' | 'next'; nonce: number } | null;
  isMuted: boolean;
  isAudioPlaying: boolean;
  onUnlockAudio: () => void;
  onToggleAudio: () => void;
  onSceneChange?: (
    sceneIdx: number,
    totalScenes: number,
    sceneKind: 'ganesh' | 'couple' | 'event' | 'closing',
    eventIdx?: number
  ) => void;
}

export const DEFAULT_LOTUS_SCENE_IMAGES = {
  ganesh: '/storybook-lotus-assets/01-ganesh.jpg',
  couple: '/storybook-lotus-assets/02-couple.jpg',
  haldi: '/storybook-lotus-assets/03-haldi.jpg',
  mehndi: '/storybook-lotus-assets/04-mehndi.jpg',
  sangeet: '/storybook-lotus-assets/05-sangeet.jpg',
  baraat: '/storybook-lotus-assets/06-baraat.jpg',
  wedding: '/storybook-lotus-assets/07-wedding.jpg',
  reception: '/storybook-lotus-assets/08-reception.jpg',
  final: '/storybook-lotus-assets/09-final.jpg',
};

const EVENT_FALLBACK_IMAGES = [
  DEFAULT_LOTUS_SCENE_IMAGES.haldi,
  DEFAULT_LOTUS_SCENE_IMAGES.mehndi,
  DEFAULT_LOTUS_SCENE_IMAGES.sangeet,
  DEFAULT_LOTUS_SCENE_IMAGES.baraat,
  DEFAULT_LOTUS_SCENE_IMAGES.wedding,
  DEFAULT_LOTUS_SCENE_IMAGES.reception,
];

const EVENT_STYLE_PRESETS = [
  { color: '#7a5a3a', origin: '50% 60%', bokeh: '#fff0a0', bokehCount: 18, y0: 0, y1: 60, petals: ['#ffb703', '#ffd23a'] },
  { color: '#1f6b44', origin: '50% 60%', bokeh: '#fff6c8', bokehCount: 22, y0: 0, y1: 70, petals: ['#ffb703', '#ff8fab'] },
  { color: '#4a3322', origin: '50% 60%', bokeh: '#ffd98a', bokehCount: 26, y0: 20, y1: 60, petals: ['#f8a5c2', '#ff5d7a'] },
  { color: '#c7324a', origin: '50% 55%', bokeh: '#ffe39a', bokehCount: 24, y0: 0, y1: 50, petals: ['#ff9d00', '#ffd23a'] },
  { color: '#c7324a', origin: '50% 65%', bokeh: '#ffd98a', bokehCount: 24, y0: 0, y1: 40, petals: ['#ff9d00', '#ffd23a', '#e8506a'] },
  { color: '#c7324a', origin: '50% 60%', bokeh: '#fff0b8', bokehCount: 30, y0: 10, y1: 60, petals: ['#e8a0b4', '#ffe9a8'] },
];

function resolveEventPresetIndex(ev: LotusEventItem, fallbackIdx: number): number {
  const label = `${ev.icon || ''} ${ev.name || ''}`.toLowerCase();
  if (label.includes('haldi')) return 0;
  if (label.includes('mehndi') || label.includes('mehendi')) return 1;
  if (label.includes('sangeet') || label.includes('cocktail') || label.includes('music')) return 2;
  if (label.includes('baraat') || label.includes('barat')) return 3;
  if (label.includes('wedding') || label.includes('phera') || label.includes('nikah') || label.includes('ceremony')) return 4;
  if (label.includes('reception') || label.includes('dinner') || label.includes('walima')) return 5;
  return fallbackIdx % EVENT_FALLBACK_IMAGES.length;
}

// Deterministic pseudo-random helper so SSR & client markup never drift
function seeded(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

interface BokehDot {
  left: number;
  top: number;
  size: number;
  delay: number;
  dur: number;
}

function makeBokehDots(sceneSeed: number, count: number, y0: number, y1: number): BokehDot[] {
  return Array.from({ length: count }, (_, idx) => {
    const base = sceneSeed * 137 + idx * 17;
    return {
      left: seeded(base + 1) * 100,
      top: y0 + seeded(base + 2) * (y1 - y0),
      size: 0.8 + seeded(base + 3) * 1.6,
      delay: seeded(base + 4) * 3,
      dur: 2 + seeded(base + 5) * 2,
    };
  });
}

function formatDateTimeLine(date?: string, time?: string): string {
  const d = String(date || '').trim();
  const t = String(time || '').trim();
  if (d && t) {
    if (d.includes('|')) return d;
    return `${d} | ${t}`;
  }
  return d || t;
}

interface StatusSlideDescriptor {
  key: string;
  kind: 'ganesh' | 'couple' | 'event' | 'closing';
  label: string;
  durationSec: number;
  image: string;
  origin: string;
  laptopBgPos: string;
  bokehColor: string;
  bokehCount: number;
  y0: number;
  y1: number;
  petals: string[];
  eventIndex?: number;
  event?: LotusEventItem;
  plateColor?: string;
}

export default function LotusStoryInvitation({
  custom,
  isStudio,
  viewMode,
  focusCommand,
  navCommand,
  isMuted,
  isAudioPlaying,
  onUnlockAudio,
  onToggleAudio,
  onSceneChange,
}: LotusStoryInvitationProps) {
  const slides = useMemo<StatusSlideDescriptor[]>(() => {
    const list: StatusSlideDescriptor[] = [
      {
        key: 'ganesh',
        kind: 'ganesh',
        label: 'Ganesh',
        durationSec: 8,
        image: custom.sceneImg1 || DEFAULT_LOTUS_SCENE_IMAGES.ganesh,
        origin: '50% 45%',
        laptopBgPos: '50% 34%',
        bokehColor: '#fff3b0',
        bokehCount: 20,
        y0: 10,
        y1: 60,
        petals: ['#ffb703', '#ff8c42'],
      },
      {
        key: 'couple',
        kind: 'couple',
        label: 'Couple',
        durationSec: 8.5,
        image: custom.sceneImg2 || DEFAULT_LOTUS_SCENE_IMAGES.couple,
        origin: '50% 65%',
        laptopBgPos: '50% 78%',
        bokehColor: '#ffe9a8',
        bokehCount: 26,
        y0: 30,
        y1: 95,
        petals: ['#ffb703', '#f48fb1', '#ffffff'],
      },
    ];

    const evList = Array.isArray(custom.events) ? custom.events : [];
    evList.forEach((ev, idx) => {
      const presetIdx = resolveEventPresetIndex(ev, idx);
      const preset = EVENT_STYLE_PRESETS[presetIdx] || EVENT_STYLE_PRESETS[0];
      const fallbackImg = EVENT_FALLBACK_IMAGES[presetIdx] || EVENT_FALLBACK_IMAGES[0];
      list.push({
        key: `event-${idx}`,
        kind: 'event',
        label: ev.name || `Event ${idx + 1}`,
        durationSec: 6.5,
        image: ev.photo || fallbackImg,
        origin: preset.origin,
        laptopBgPos: '50% 72%',
        bokehColor: preset.bokeh,
        bokehCount: preset.bokehCount,
        y0: preset.y0,
        y1: preset.y1,
        petals: preset.petals,
        eventIndex: idx,
        event: ev,
        plateColor: ev.color || preset.color,
      });
    });

    list.push({
      key: 'closing',
      kind: 'closing',
      label: 'Blessings',
      durationSec: 7,
      image: custom.sceneImg9 || DEFAULT_LOTUS_SCENE_IMAGES.final,
      origin: '50% 65%',
      laptopBgPos: '50% 76%',
      bokehColor: '#ffffff',
      bokehCount: 30,
      y0: 0,
      y1: 60,
      petals: ['#f8a5c2', '#ffffff'],
    });

    return list;
  }, [custom.sceneImg1, custom.sceneImg2, custom.sceneImg9, custom.events]);

  const totalSlides = slides.length;
  const [doorsOpened, setDoorsOpened] = useState(false);
  const [doorsFinished, setDoorsFinished] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [isHolding, setIsHolding] = useState(false);
  const [isStudioPinned, setIsStudioPinned] = useState(false);
  const [isNarrow, setIsNarrow] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const petalsHostRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doorFinishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const remainingMsRef = useRef<number>((slides[0]?.durationSec || 8) * 1000);

  const pointerStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const didLongHoldRef = useRef(false);

  const doorsOpenedRef = useRef(doorsOpened);
  doorsOpenedRef.current = doorsOpened;
  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;
  const slidesRef = useRef(slides);
  slidesRef.current = slides;
  const isPausedNow = !doorsOpened || isHolding || isStudioPinned;
  const isPausedRef = useRef(isPausedNow);
  isPausedRef.current = isPausedNow;

  useEffect(() => {
    if (viewMode !== 'auto') return;
    const sync = () => setIsNarrow(window.innerWidth < 768);
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [viewMode]);

  const isLaptopLayout = viewMode === 'laptop' || (viewMode === 'auto' && !isNarrow);

  useEffect(() => {
    if (activeIdx >= totalSlides) {
      setActiveIdx(Math.max(0, totalSlides - 1));
    }
  }, [activeIdx, totalSlides]);

  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleNext = useCallback(
    (ms: number) => {
      clearTimers();
      remainingMsRef.current = ms;
      startedAtRef.current = Date.now();
      timerRef.current = setTimeout(() => {
        const next = (activeIdxRef.current + 1) % slidesRef.current.length;
        goToSlide(next, false);
      }, ms);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clearTimers]
  );

  const goToSlide = useCallback(
    (targetIdx: number, pinForStudio = false) => {
      const count = slidesRef.current.length;
      if (count <= 0) return;
      const clamped = ((targetIdx % count) + count) % count;
      const current = activeIdxRef.current;

      clearTimers();
      if (prevClearTimerRef.current) clearTimeout(prevClearTimerRef.current);

      if (current !== clamped) {
        if (current === 0) setDoorsFinished(true);
        setPrevIdx(current);
        prevClearTimerRef.current = setTimeout(() => setPrevIdx(null), 650);
      }

      setActiveIdx(clamped);
      setIsStudioPinned(pinForStudio);

      const durMs = (slidesRef.current[clamped]?.durationSec || 6.5) * 1000;
      remainingMsRef.current = durMs;
      startedAtRef.current = Date.now();

      if (!pinForStudio) {
        scheduleNext(durMs);
      }

      const targetSlide = slidesRef.current[clamped];
      if (targetSlide && onSceneChange) {
        onSceneChange(clamped, count, targetSlide.kind, targetSlide.eventIndex);
      }
    },
    [clearTimers, onSceneChange, scheduleNext]
  );

  const handleOpenDoors = useCallback(() => {
    if (doorsOpenedRef.current) return;
    onUnlockAudio();
    setDoorsOpened(true);
    if (doorFinishTimerRef.current) clearTimeout(doorFinishTimerRef.current);
    doorFinishTimerRef.current = setTimeout(() => {
      setDoorsFinished(true);
    }, 3350);
    const durMs = (slidesRef.current[0]?.durationSec || 8) * 1000;
    scheduleNext(durMs);
  }, [onUnlockAudio, scheduleNext]);

  // Cleanup timers on unmount (auto-slide starts only AFTER user clicks "Tap to Open")
  useEffect(() => {
    return () => {
      clearTimers();
      if (prevClearTimerRef.current) clearTimeout(prevClearTimerRef.current);
      if (doorFinishTimerRef.current) clearTimeout(doorFinishTimerRef.current);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    };
  }, [clearTimers]);

  // Studio focus jump (opens doors automatically and pins slide cleanly while editing text/image)
  useEffect(() => {
    if (!focusCommand) return;
    if (!doorsOpenedRef.current) {
      setDoorsOpened(true);
      setDoorsFinished(true);
    }
    goToSlide(focusCommand.sceneIndex, Boolean(focusCommand.pauseForEdit));
  }, [focusCommand, goToSlide]);

  // LiveDemoModal top Prev/Next arrows
  useEffect(() => {
    if (!navCommand) return;
    if (!doorsOpenedRef.current) {
      handleOpenDoors();
      return;
    }
    goToSlide(activeIdxRef.current + (navCommand.dir === 'next' ? 1 : -1), false);
  }, [navCommand, goToSlide, handleOpenDoors]);

  // Keyboard Left / Right slide navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (!doorsOpenedRef.current) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleOpenDoors();
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(activeIdxRef.current + 1, false);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(activeIdxRef.current - 1, false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToSlide, handleOpenDoors]);

  // WhatsApp Status Gesture Engine:
  // - Before doors open: wait cleanly for "Tap to Open" button click
  // - Press & Hold (>200ms): pauses status progress bar & animations until released
  // - Quick Tap Left 32%: Previous slide
  // - Quick Tap Right 68%: Next slide
  // - Swipe Left / Right: Next / Previous slide
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!doorsOpenedRef.current) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    didLongHoldRef.current = false;

    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      didLongHoldRef.current = true;
      setIsHolding(true);
      if (!isStudioPinned) {
        clearTimers();
        const elapsed = Date.now() - startedAtRef.current;
        remainingMsRef.current = Math.max(500, remainingMsRef.current - elapsed);
      }
    }, 200);
  };

  const endHoldAndResume = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (didLongHoldRef.current) {
      setIsHolding(false);
      if (!isStudioPinned && doorsOpenedRef.current) {
        scheduleNext(remainingMsRef.current > 350 ? remainingMsRef.current : 3000);
      }
    }
  }, [isStudioPinned, scheduleNext]);

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!doorsOpenedRef.current) return;
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    const wasHold = didLongHoldRef.current;
    endHoldAndResume();

    if (!start || wasHold) return;

    onUnlockAudio();

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    // Horizontal swipe like WhatsApp Status
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) {
      goToSlide(activeIdxRef.current + (dx < 0 ? 1 : -1), false);
      return;
    }

    // Quick tap: Left 32% = Previous, Right 68% = Next
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18 && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      if (relX < 0.32) {
        goToSlide(activeIdxRef.current - 1, false);
      } else {
        goToSlide(activeIdxRef.current + 1, false);
      }
    }
  };

  const handlePointerCancel = () => {
    pointerStartRef.current = null;
    endHoldAndResume();
  };

  // Gentle falling petals matching the active slide
  useEffect(() => {
    const interval = setInterval(() => {
      if (isPausedRef.current) return;
      const host = petalsHostRef.current;
      const currentSlide = slidesRef.current[activeIdxRef.current];
      if (!host || !currentSlide) return;

      const palette = currentSlide.petals;
      const petal = document.createElement('s');
      const left = Math.random() * 100;
      const dx = -20 + Math.random() * 40;
      const dur = 5 + Math.random() * 4;
      const bg = palette[Math.floor(Math.random() * palette.length)];
      petal.style.cssText = `left:${left}%;background:${bg};--dx:${dx}cqw;animation-duration:${dur}s`;
      host.appendChild(petal);
      setTimeout(() => petal.remove(), 9500);
    }, 300);

    return () => clearInterval(interval);
  }, []);

  const activeSlide = slides[activeIdx] || slides[0];
  const joinerText = (custom.nameJoiner || 'Weds').trim() || 'Weds';
  const coupleDisplay =
    custom.closingHeading?.trim() ||
    [custom.firstName, custom.secondName].filter(Boolean).join(' & ') ||
    custom.names ||
    'Rahul & Soniya';

  const renderSlideContent = (slide: StatusSlideDescriptor, idx: number, isOutgoing: boolean) => {
    const bokehDots = makeBokehDots(idx + 1, slide.bokehCount, slide.y0, slide.y1);

    return (
      <>
        <div
          className="lt-bg"
          style={{
            backgroundImage: `url("${slide.image}")`,
            backgroundPosition: isLaptopLayout ? slide.laptopBgPos : 'center',
            transformOrigin: slide.origin,
          }}
        />

        {slide.kind === 'ganesh' && (
          <>
            <div className="lt-sun" />
            {!doorsFinished && !isOutgoing && !(isStudio && isStudioPinned) && (
              <>
                <div className={`lt-door lt-door-l ${doorsOpened ? 'lt-door-opening' : ''}`} />
                <div className={`lt-door lt-door-r ${doorsOpened ? 'lt-door-opening' : ''}`} />
              </>
            )}
            {!doorsOpened ? (
              <div
                className="lt-door-cta-wrap"
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={handleOpenDoors}
                  className="lt-tap-open-btn"
                  aria-label="Tap to open wedding invitation doors"
                >
                  <span className="lt-tap-open-kicker">✦ INVITATION ✦</span>
                  <span className="lt-tap-open-main">Tap to Open</span>
                </button>
              </div>
            ) : (
              <h1 className="lt-skt">{custom.eyebrow || '॥ श्री गणेशाय नमः ॥'}</h1>
            )}
          </>
        )}

        {slide.kind === 'couple' && (
          <div className="lt-names">
            <h2>{custom.firstName || 'Rahul'}</h2>
            {custom.groomParents ? <p>{custom.groomParents}</p> : null}
            <p className="lt-w">{`---${joinerText}---`}</p>
            <h2 className="lt-b">{custom.secondName || 'Soniya'}</h2>
            {custom.brideParents ? <p className="lt-d">{custom.brideParents}</p> : null}
          </div>
        )}

        {slide.kind === 'event' && slide.event && (
          <div className="lt-plate">
            <h3 style={{ color: slide.plateColor || '#c7324a' }}>{slide.event.name}</h3>
            {formatDateTimeLine(slide.event.date, slide.event.time) ? (
              <p>{formatDateTimeLine(slide.event.date, slide.event.time)}</p>
            ) : null}
            {slide.event.venue ? <p>{slide.event.venue}</p> : null}
          </div>
        )}

        {slide.kind === 'closing' && (
          <div className="lt-end">
            <span>{coupleDisplay}</span>
            <small>{custom.closingNote || 'With love & blessings'}</small>
          </div>
        )}

        {bokehDots.map((dot, dIdx) => (
          <div
            key={dIdx}
            className="lt-bk"
            style={{
              left: `${dot.left.toFixed(2)}%`,
              top: `${dot.top.toFixed(2)}%`,
              width: `${dot.size.toFixed(2)}cqw`,
              height: `${dot.size.toFixed(2)}cqw`,
              backgroundColor: slide.bokehColor,
              boxShadow: `0 0 2cqw ${slide.bokehColor}`,
              animationDelay: `${dot.delay.toFixed(2)}s`,
              animationDuration: `${dot.dur.toFixed(2)}s`,
            }}
          />
        ))}
      </>
    );
  };

  return (
    <div
      className={`lt-root ${isLaptopLayout ? 'lt-laptop' : 'lt-phone'}`}
      style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
    >
      {/* Google Fonts matching the exact invitation typography */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Tiro+Devanagari+Hindi&display=swap"
      />

      {/* Ambient full-bleed blurred backdrop on Laptop / Widescreen */}
      {isLaptopLayout && activeSlide && (
        <div className="lt-ambient-wrap" aria-hidden="true">
          <div
            className="lt-ambient-img"
            style={{ backgroundImage: `url("${activeSlide.image}")` }}
          />
          <div className="lt-ambient-scrim" />
        </div>
      )}

      {/* Clean Centered WhatsApp-Status Style Card (NO Sidebar, NO Bottom Video Bar) */}
      <div
        ref={stageRef}
        className={`lt-stage ${doorsOpened && isPausedNow ? 'lt-pause' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerLeave={handlePointerCancel}
        role="region"
        aria-label="WhatsApp Status Style Wedding Invitation"
      >
        {/* Minimal Floating Sound Button (shown cleanly once doors open) */}
        {doorsOpened && (
          <div
            className="lt-sound-wrap"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={isMuted || !isAudioPlaying ? 'Play Music' : 'Mute Music'}
              className={`lt-sound-btn ${!isMuted && isAudioPlaying ? 'on' : ''}`}
              title={custom.songTitle || 'Background Music'}
            >
              {isMuted || !isAudioPlaying ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>
        )}

        {/* Falling Petals Layer */}
        <div className="lt-petals" ref={petalsHostRef} />

        {/* Active + Outgoing Crossfade Slides (stable key prevents remounting doors during crossfade) */}
        {slides.map((sl, idx) => {
          const isCurrent = idx === activeIdx;
          const isOutgoing = idx === prevIdx && idx !== activeIdx;
          if (!isCurrent && !isOutgoing) return null;
          return (
            <div
              key={sl.key}
              className={`lt-scene ${isCurrent ? 'on' : 'out'}`}
              style={{ zIndex: isCurrent ? 12 : 8 }}
            >
              {renderSlideContent(sl, idx, isOutgoing)}
            </div>
          );
        })}

        {/* Subtle Side Chevron Hints on Laptop Hover (shown once doors open) */}
        {isLaptopLayout && doorsOpened && (
          <>
            <button
              type="button"
              aria-label="Previous slide"
              className="lt-side-arrow lt-side-prev"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onUnlockAudio();
                goToSlide(activeIdx - 1, false);
              }}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              className="lt-side-arrow lt-side-next"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onUnlockAudio();
                goToSlide(activeIdx + 1, false);
              }}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      <style jsx global>{`
        .lt-root {
          position: fixed;
          inset: 0;
          width: 100%;
          height: 100%;
          container-type: size;
          background: #120b08;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          user-select: none;
          -webkit-user-select: none;
          touch-action: pan-y;
        }

        .lt-ambient-wrap {
          position: absolute;
          inset: 0;
          z-index: 0;
          overflow: hidden;
          pointer-events: none;
        }

        .lt-ambient-img {
          position: absolute;
          inset: -12%;
          background-size: cover;
          background-position: center;
          filter: blur(28px) saturate(1.15) brightness(0.45);
          transform: scale(1.12);
          transition: background-image 0.7s ease;
        }

        .lt-ambient-scrim {
          position: absolute;
          inset: 0;
          background: radial-gradient(
            ellipse at center,
            rgba(18, 11, 8, 0.25) 0%,
            rgba(18, 11, 8, 0.78) 100%
          );
        }

        .lt-phone .lt-stage {
          position: relative;
          width: 100%;
          height: 100%;
          overflow: hidden;
          container-type: size;
          --u: 1cqw;
          background: #000;
          cursor: pointer;
          z-index: 2;
        }

        .lt-laptop .lt-stage {
          position: relative;
          box-sizing: border-box;
          height: min(calc(100cqh - 24px), 880px);
          width: min(calc(100cqw - 32px), calc(min(calc(100cqh - 24px), 880px) * 0.82));
          overflow: hidden;
          container-type: size;
          --u: min(0.88cqw, 0.58cqh);
          background: #000;
          cursor: pointer;
          z-index: 2;
          border-radius: 24px;
          border: 2px solid rgba(212, 175, 55, 0.6);
          box-shadow:
            0 24px 72px rgba(0, 0, 0, 0.72),
            0 0 0 6px rgba(18, 11, 8, 0.5),
            0 0 40px rgba(201, 162, 74, 0.22);
        }

        .lt-stage.lt-pause * {
          animation-play-state: paused !important;
        }

        .lt-scene {
          position: absolute;
          inset: 0;
          overflow: hidden;
          perspective: 120cqw;
        }

        .lt-scene.on {
          animation: lt-fade 0.55s both;
        }

        .lt-scene.out {
          opacity: 1;
        }

        .lt-scene > * {
          position: absolute;
        }

        .lt-bg {
          inset: 0;
          background-size: cover;
          background-position: center;
          animation: lt-kb 10s ease-out both;
        }

        @keyframes lt-kb {
          from {
            transform: scale(1);
          }
          to {
            transform: scale(1.08);
          }
        }
        @keyframes lt-fade {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes lt-drop {
          from {
            opacity: 0;
            transform: translateY(-10cqw);
          }
          to {
            opacity: 1;
            transform: none;
          }
        }
        @keyframes lt-pop {
          from {
            opacity: 0;
            transform: scale(0.84);
          }
          to {
            opacity: 1;
            transform: none;
          }
        }
        @keyframes lt-twinkle {
          0%,
          100% {
            opacity: 0.1;
            transform: scale(0.6);
          }
          50% {
            opacity: 0.95;
            transform: scale(1.2);
          }
        }
        @keyframes lt-fall {
          from {
            transform: translate3d(0, -10cqw, 0) rotate(0);
          }
          to {
            transform: translate3d(var(--dx), 130cqh, 0) rotate(540deg);
          }
        }
        @keyframes lt-openL {
          0% {
            transform: rotateY(0deg);
            opacity: 1;
          }
          82% {
            transform: rotateY(-84deg);
            opacity: 1;
          }
          100% {
            transform: rotateY(-92deg);
            opacity: 0;
          }
        }
        @keyframes lt-openR {
          0% {
            transform: rotateY(0deg);
            opacity: 1;
          }
          82% {
            transform: rotateY(84deg);
            opacity: 1;
          }
          100% {
            transform: rotateY(92deg);
            opacity: 0;
          }
        }
        @keyframes lt-shine {
          from {
            opacity: 0.25;
          }
          to {
            opacity: 0.7;
          }
        }

        /* Minimal Floating Sound Button */
        .lt-sound-wrap {
          position: absolute;
          top: max(3.2cqw, env(safe-area-inset-top, 0px));
          right: 3.2cqw;
          z-index: 95;
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .lt-music-hint {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 11px;
          border-radius: 999px;
          border: 1px solid rgba(241, 219, 164, 0.7);
          background: rgba(24, 14, 10, 0.72);
          backdrop-filter: blur(8px);
          color: #fff3c4;
          font-size: 11px;
          font-family: system-ui, -apple-system, sans-serif;
          font-weight: 600;
          cursor: pointer;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
        }

        .lt-sound-btn {
          width: 32px;
          height: 32px;
          border-radius: 999px;
          border: 1px solid rgba(241, 219, 164, 0.55);
          background: rgba(20, 12, 8, 0.58);
          backdrop-filter: blur(8px);
          color: #fff6dc;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
          transition: background 0.2s, transform 0.15s;
        }

        .lt-sound-btn.on {
          background: rgba(193, 138, 42, 0.86);
          border-color: #fff2c4;
          color: #1a0f08;
        }

        /* Subtle Hover Chevrons on Laptop Only */
        .lt-side-arrow {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          z-index: 92;
          width: 34px;
          height: 34px;
          border-radius: 999px;
          border: 1px solid rgba(241, 219, 164, 0.4);
          background: rgba(18, 11, 8, 0.42);
          backdrop-filter: blur(6px);
          color: #fff6dc;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          opacity: 0;
          transition: opacity 0.22s ease, background 0.2s ease;
        }

        .lt-stage:hover .lt-side-arrow {
          opacity: 0.9;
        }

        .lt-side-arrow:hover {
          background: rgba(32, 18, 12, 0.82);
          opacity: 1 !important;
        }

        .lt-side-prev {
          left: 10px;
        }

        .lt-side-next {
          right: 10px;
        }

        /* Falling petals */
        .lt-petals {
          position: absolute;
          inset: 0;
          z-index: 60;
          pointer-events: none;
          overflow: hidden;
        }

        .lt-petals s {
          position: absolute;
          top: 0;
          width: 2.6cqw;
          height: 2cqw;
          border-radius: 60% 0 60% 0;
          opacity: 0.85;
          animation: lt-fall linear forwards;
          text-decoration: none;
        }

        .lt-bk {
          border-radius: 50%;
          animation: lt-twinkle 3s ease-in-out infinite;
          pointer-events: none;
        }

        /* Gold scalloped ceremony date plate */
        .lt-plate {
          left: 50%;
          top: 6%;
          width: min(86%, calc(88 * var(--u)));
          transform: translateX(-50%);
          text-align: center;
          padding: calc(3.2 * var(--u)) calc(4 * var(--u)) calc(3.4 * var(--u));
          color: #2a2118;
          background: radial-gradient(ellipse at 50% 30%, #fffaf0, #f1dba4);
          border: calc(0.7 * var(--u)) solid #c9a24a;
          border-radius: calc(7 * var(--u)) / calc(5 * var(--u));
          box-shadow:
            inset 0 0 0 calc(0.6 * var(--u)) #f8ebbf,
            inset 0 0 0 calc(1 * var(--u)) #c9a24a,
            0 calc(1.4 * var(--u)) calc(3.5 * var(--u)) rgba(0, 0, 0, 0.4);
          animation: lt-drop-center 0.85s 0.2s both;
          z-index: 20;
        }

        @keyframes lt-drop-center {
          from {
            opacity: 0;
            transform: translate(-50%, -10cqw);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }

        .lt-plate:before,
        .lt-plate:after {
          content: '';
          position: absolute;
          top: 50%;
          width: calc(3 * var(--u));
          height: calc(3 * var(--u));
          margin-top: calc(-1.5 * var(--u));
          border-radius: 50%;
          background: radial-gradient(#fff3c4, #c9a24a);
        }

        .lt-plate:before {
          left: calc(-1.4 * var(--u));
        }

        .lt-plate:after {
          right: calc(-1.4 * var(--u));
        }

        .lt-plate h3 {
          font-size: calc(9 * var(--u));
          line-height: 1.1;
          font-weight: 700;
          margin: 0;
        }

        .lt-plate p {
          font-size: calc(4.4 * var(--u));
          margin-top: calc(1.2 * var(--u));
          font-weight: 600;
          line-height: 1.25;
        }

        .lt-plate p + p {
          font-size: calc(4.6 * var(--u));
        }

        /* Matching 3D Carved Sandstone & Teak Temple Doors */
        .lt-sun {
          inset: 0;
          background: radial-gradient(circle at 50% 42%, rgba(255, 246, 200, 0.9), transparent 62%);
          mix-blend-mode: screen;
          animation: lt-shine 2.5s infinite alternate;
          z-index: 2;
        }

        .lt-door {
          top: 0;
          bottom: 0;
          width: 50.2%;
          background-size: 100% 100%;
          background-repeat: no-repeat;
          box-shadow: 0 0 24px rgba(0, 0, 0, 0.55);
          backface-visibility: hidden;
          will-change: transform, opacity;
          pointer-events: none;
          z-index: 6;
        }

        .lt-laptop .lt-door {
          background-size: cover;
        }

        .lt-door-l {
          left: 0;
          background-image: url('/storybook-lotus-assets/00-door-left.webp');
          background-position: right center;
          transform-origin: left center;
          transform: rotateY(0deg);
        }

        .lt-laptop .lt-door-l {
          background-position: right 22%;
        }

        .lt-door-l.lt-door-opening {
          animation: lt-openL 3.2s 0.08s cubic-bezier(0.32, 0.05, 0.22, 1) forwards;
        }

        .lt-door-r {
          right: 0;
          background-image: url('/storybook-lotus-assets/00-door-right.webp');
          background-position: left center;
          transform-origin: right center;
          transform: rotateY(0deg);
        }

        .lt-laptop .lt-door-r {
          background-position: left 22%;
        }

        .lt-door-r.lt-door-opening {
          animation: lt-openR 3.2s 0.08s cubic-bezier(0.32, 0.05, 0.22, 1) forwards;
        }

        /* Royal "Tap to Open" CTA centered on the closed temple doors */
        .lt-door-cta-wrap {
          inset: 0;
          z-index: 25;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding-bottom: calc(10 * var(--u));
          pointer-events: none;
        }

        .lt-tap-open-btn {
          pointer-events: auto;
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: calc(1 * var(--u));
          padding: calc(3.2 * var(--u)) calc(8.8 * var(--u));
          border-radius: 999px;
          border: calc(0.65 * var(--u)) solid #e7c675;
          background: radial-gradient(ellipse at 50% 25%, #fffaf0 0%, #f1dba4 62%, #d9b45f 100%);
          color: #3d1d0c;
          box-shadow:
            inset 0 0 0 calc(0.45 * var(--u)) rgba(255, 250, 236, 0.9),
            0 calc(1.6 * var(--u)) calc(4.5 * var(--u)) rgba(0, 0, 0, 0.6),
            0 0 calc(4 * var(--u)) rgba(247, 211, 114, 0.55);
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          animation: lt-cta-pulse 2.4s ease-in-out infinite;
        }

        .lt-tap-open-btn:hover {
          transform: scale(1.04);
          box-shadow:
            inset 0 0 0 calc(0.45 * var(--u)) rgba(255, 250, 236, 0.95),
            0 calc(2 * var(--u)) calc(5.5 * var(--u)) rgba(0, 0, 0, 0.65),
            0 0 calc(5.5 * var(--u)) rgba(255, 224, 130, 0.8);
        }

        .lt-tap-open-btn:active {
          transform: scale(0.96);
        }

        .lt-tap-open-kicker {
          font-family: system-ui, -apple-system, sans-serif;
          font-size: calc(2.6 * var(--u));
          font-weight: 700;
          letter-spacing: 0.22em;
          color: #8c4a12;
          line-height: 1;
        }

        .lt-tap-open-main {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: calc(5.8 * var(--u));
          font-weight: 700;
          letter-spacing: 0.04em;
          color: #3b1709;
          line-height: 1.1;
        }

        @keyframes lt-cta-pulse {
          0%,
          100% {
            transform: scale(1);
            box-shadow:
              inset 0 0 0 calc(0.45 * var(--u)) rgba(255, 250, 236, 0.9),
              0 calc(1.6 * var(--u)) calc(4.5 * var(--u)) rgba(0, 0, 0, 0.6),
              0 0 calc(3.2 * var(--u)) rgba(247, 211, 114, 0.45);
          }
          50% {
            transform: scale(1.03);
            box-shadow:
              inset 0 0 0 calc(0.45 * var(--u)) rgba(255, 250, 236, 0.95),
              0 calc(2 * var(--u)) calc(5.5 * var(--u)) rgba(0, 0, 0, 0.65),
              0 0 calc(5.5 * var(--u)) rgba(255, 224, 130, 0.78);
          }
        }

        .lt-skt {
          left: 0;
          right: 0;
          bottom: 11%;
          text-align: center;
          font-family: 'Tiro Devanagari Hindi', serif;
          font-size: calc(8.6 * var(--u));
          color: #c1121f;
          text-shadow:
            0 0 calc(2.2 * var(--u)) #fff,
            0 0 calc(0.6 * var(--u)) #fff;
          z-index: 9;
          padding: 0 calc(4 * var(--u));
          animation: lt-pop 1.4s 0.7s both;
        }

        /* Couple names scene */
        .lt-names {
          left: 0;
          right: 0;
          top: 5.5%;
          text-align: center;
          color: #fff;
          z-index: 20;
          padding: 0 calc(4 * var(--u));
        }

        .lt-names h2 {
          font-size: calc(10.5 * var(--u));
          line-height: 1.08;
          font-weight: 700;
          color: #c1121f;
          text-shadow:
            0 0 calc(1.8 * var(--u)) #fff,
            0 0 calc(0.5 * var(--u)) #fff;
          animation: lt-pop 0.85s 0.2s both;
        }

        .lt-names h2.lt-b {
          animation-delay: 1.4s;
        }

        .lt-names p {
          font-size: calc(3.5 * var(--u));
          font-weight: 600;
          text-shadow: 0 calc(0.2 * var(--u)) calc(0.8 * var(--u)) #000;
          margin: calc(1 * var(--u)) 0;
          animation: lt-fade 0.8s 0.65s both;
        }

        .lt-names p.lt-w {
          font-size: calc(3.2 * var(--u));
          margin: calc(2 * var(--u)) 0 0;
          animation-delay: 1.05s;
        }

        .lt-names p.lt-d {
          animation-delay: 1.85s;
        }

        /* Final scene */
        .lt-end {
          left: 0;
          right: 0;
          top: 7%;
          text-align: center;
          color: #fff;
          font-size: calc(10 * var(--u));
          line-height: 1.12;
          font-weight: 700;
          padding: 0 calc(5 * var(--u));
          text-shadow:
            0 0 calc(3 * var(--u)) #7a5fc0,
            0 calc(0.3 * var(--u)) calc(1 * var(--u)) #4a3a80;
          z-index: 20;
          animation: lt-pop 1.1s 0.25s both;
        }

        .lt-end small {
          display: block;
          font-size: calc(4 * var(--u));
          margin-top: calc(2 * var(--u));
          letter-spacing: calc(0.4 * var(--u));
          font-weight: 600;
          animation: lt-fade 1s 0.85s both;
        }
      `}</style>
    </div>
  );
}
