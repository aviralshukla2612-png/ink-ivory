'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Music,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';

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
  onSceneChange?: (sceneIdx: number, totalScenes: number, sceneKind: 'ganesh' | 'couple' | 'event' | 'closing', eventIdx?: number) => void;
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

interface StorySceneDescriptor {
  key: string;
  kind: 'ganesh' | 'couple' | 'event' | 'closing';
  label: string;
  durationSec: number;
  image: string;
  origin: string;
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
  autoAdvance,
  viewMode,
  focusCommand,
  navCommand,
  isMuted,
  isAudioPlaying,
  onUnlockAudio,
  onToggleAudio,
  onSceneChange,
}: LotusStoryInvitationProps) {
  const scenes = useMemo<StorySceneDescriptor[]>(() => {
    const list: StorySceneDescriptor[] = [
      {
        key: 'ganesh',
        kind: 'ganesh',
        label: 'Ganesh',
        durationSec: 10,
        image: custom.sceneImg1 || DEFAULT_LOTUS_SCENE_IMAGES.ganesh,
        origin: '50% 45%',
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
        durationSec: 11,
        image: custom.sceneImg2 || DEFAULT_LOTUS_SCENE_IMAGES.couple,
        origin: '50% 65%',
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
        durationSec: 8,
        image: ev.photo || fallbackImg,
        origin: preset.origin,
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
      durationSec: 8,
      image: custom.sceneImg9 || DEFAULT_LOTUS_SCENE_IMAGES.final,
      origin: '50% 65%',
      bokehColor: '#ffffff',
      bokehCount: 30,
      y0: 0,
      y1: 60,
      petals: ['#f8a5c2', '#ffffff'],
    });

    return list;
  }, [custom.sceneImg1, custom.sceneImg2, custom.sceneImg9, custom.events]);

  const totalScenes = scenes.length;
  const [activeIdx, setActiveIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [sceneRunId, setSceneRunId] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isNarrow, setIsNarrow] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const remainingMsRef = useRef<number>((scenes[0]?.durationSec || 10) * 1000);
  const petalsHostRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const scenesRef = useRef(scenes);
  scenesRef.current = scenes;

  useEffect(() => {
    if (viewMode !== 'auto') return;
    const sync = () => setIsNarrow(window.innerWidth < 768);
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [viewMode]);

  const isLaptopLayout = viewMode === 'laptop' || (viewMode === 'auto' && !isNarrow);

  // Clamp active index if events are removed in Studio
  useEffect(() => {
    if (activeIdx >= totalScenes) {
      setActiveIdx(Math.max(0, totalScenes - 1));
    }
  }, [activeIdx, totalScenes]);

  const scheduleNext = useCallback((ms: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    remainingMsRef.current = ms;
    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      const next = (activeIdxRef.current + 1) % scenesRef.current.length;
      goToScene(next, false);
    }, ms);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goToScene = useCallback(
    (targetIdx: number, pauseAfter = false) => {
      const count = scenesRef.current.length;
      if (count <= 0) return;
      const clamped = ((targetIdx % count) + count) % count;
      const current = activeIdxRef.current;

      if (timerRef.current) clearTimeout(timerRef.current);
      if (prevClearTimerRef.current) clearTimeout(prevClearTimerRef.current);

      if (current !== clamped) {
        setPrevIdx(current);
        prevClearTimerRef.current = setTimeout(() => {
          setPrevIdx(null);
        }, 1050);
      }

      setActiveIdx(clamped);
      setSceneRunId((r) => r + 1);

      const durMs = (scenesRef.current[clamped]?.durationSec || 8) * 1000;
      remainingMsRef.current = durMs;
      startedAtRef.current = Date.now();

      if (pauseAfter) {
        setIsPaused(true);
      } else if (!isPausedRef.current) {
        scheduleNext(durMs);
      }

      const targetScene = scenesRef.current[clamped];
      if (targetScene && onSceneChange) {
        onSceneChange(clamped, count, targetScene.kind, targetScene.eventIndex);
      }
    },
    [onSceneChange, scheduleNext]
  );

  // Initial timer boot
  useEffect(() => {
    if (!isPaused) {
      scheduleNext((scenesRef.current[activeIdxRef.current]?.durationSec || 10) * 1000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (prevClearTimerRef.current) clearTimeout(prevClearTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const togglePause = useCallback(() => {
    onUnlockAudio();
    setIsPaused((wasPaused) => {
      const nextPaused = !wasPaused;
      if (nextPaused) {
        if (timerRef.current) clearTimeout(timerRef.current);
        const elapsed = Date.now() - startedAtRef.current;
        remainingMsRef.current = Math.max(800, remainingMsRef.current - elapsed);
      } else {
        scheduleNext(remainingMsRef.current > 400 ? remainingMsRef.current : 5000);
      }
      return nextPaused;
    });
  }, [onUnlockAudio, scheduleNext]);

  // Respond to Studio focus jumps
  useEffect(() => {
    if (!focusCommand) return;
    goToScene(focusCommand.sceneIndex, Boolean(focusCommand.pauseForEdit));
  }, [focusCommand, goToScene]);

  // Respond to LiveDemoModal prev/next arrows
  useEffect(() => {
    if (!navCommand) return;
    goToScene(activeIdxRef.current + (navCommand.dir === 'next' ? 1 : -1), false);
  }, [navCommand, goToScene]);

  // Keyboard navigation (Left / Right / Space)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToScene(activeIdxRef.current + 1, false);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToScene(activeIdxRef.current - 1, false);
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToScene, togglePause]);

  // Falling petals emitter (faithful to original app.js)
  useEffect(() => {
    const interval = setInterval(() => {
      if (isPausedRef.current) return;
      const host = petalsHostRef.current;
      const currentScene = scenesRef.current[activeIdxRef.current];
      if (!host || !currentScene) return;

      const palette = currentScene.petals;
      const petal = document.createElement('s');
      const left = Math.random() * 100;
      const dx = -20 + Math.random() * 40;
      const dur = 5 + Math.random() * 4;
      const bg = palette[Math.floor(Math.random() * palette.length)];
      petal.style.cssText = `left:${left}%;background:${bg};--dx:${dx}cqw;animation-duration:${dur}s`;
      host.appendChild(petal);
      setTimeout(() => petal.remove(), 9500);
    }, 280);

    return () => clearInterval(interval);
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchStartXRef.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || !e.changedTouches[0]) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 42) {
      onUnlockAudio();
      goToScene(activeIdxRef.current + (dx < 0 ? 1 : -1), false);
    }
  };

  const activeScene = scenes[activeIdx] || scenes[0];
  const joinerText = (custom.nameJoiner || 'Weds').trim() || 'Weds';
  const coupleDisplay =
    custom.closingHeading?.trim() ||
    [custom.firstName, custom.secondName].filter(Boolean).join(' & ') ||
    custom.names ||
    'Rahul & Soniya';

  const renderSceneContent = (scene: StorySceneDescriptor, idx: number) => {
    const bokehDots = makeBokehDots(idx + 1, scene.bokehCount, scene.y0, scene.y1);

    return (
      <>
        <div
          className="lt-bg"
          style={{
            backgroundImage: `url("${scene.image}")`,
            transformOrigin: scene.origin,
          }}
        />

        {scene.kind === 'ganesh' && (
          <>
            <div className="lt-sun" />
            {!(isStudio && isPaused) && (
              <>
                <div className="lt-door lt-door-l" />
                <div className="lt-door lt-door-r" />
              </>
            )}
            <h1 className="lt-skt">{custom.eyebrow || '॥ श्री गणेशाय नमः ॥'}</h1>
          </>
        )}

        {scene.kind === 'couple' && (
          <div className="lt-names">
            <h2>{custom.firstName || 'Rahul'}</h2>
            {custom.groomParents ? <p>{custom.groomParents}</p> : null}
            <p className="lt-w">{`---${joinerText}---`}</p>
            <h2 className="lt-b">{custom.secondName || 'Soniya'}</h2>
            {custom.brideParents ? <p className="lt-d">{custom.brideParents}</p> : null}
          </div>
        )}

        {scene.kind === 'event' && scene.event && (
          <div className="lt-plate">
            <h3 style={{ color: scene.plateColor || '#c7324a' }}>{scene.event.name}</h3>
            {formatDateTimeLine(scene.event.date, scene.event.time) ? (
              <p>{formatDateTimeLine(scene.event.date, scene.event.time)}</p>
            ) : null}
            {scene.event.venue ? <p>{scene.event.venue}</p> : null}
          </div>
        )}

        {scene.kind === 'closing' && (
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
              left: `${dot.left}%`,
              top: `${dot.top}%`,
              width: `${dot.size}cqw`,
              height: `${dot.size}cqw`,
              background: scene.bokehColor,
              boxShadow: `0 0 2cqw ${scene.bokehColor}`,
              animationDelay: `${dot.delay}s`,
              animationDuration: `${dot.dur}s`,
            }}
          />
        ))}
      </>
    );
  };

  return (
    <div
      className={`lt-root ${isLaptopLayout ? 'lt-laptop' : 'lt-phone'}`}
      style={{
        fontFamily: "'Playfair Display', Georgia, serif",
      }}
    >
      {/* Google Fonts matching the exact original template */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Tiro+Devanagari+Hindi&display=swap"
      />

      {/* Ambient full-bleed blurred backdrop on Laptop / Widescreen */}
      {isLaptopLayout && activeScene && (
        <div className="lt-ambient-wrap" aria-hidden="true">
          <div
            className="lt-ambient-img"
            style={{ backgroundImage: `url("${activeScene.image}")` }}
          />
          <div className="lt-ambient-scrim" />
        </div>
      )}

      {/* Main 9:16 Stage (fills 100% on Phone, centered framed cinema stage on Laptop) */}
      <div
        className={`lt-stage ${isPaused ? 'lt-pause' : ''}`}
        onClick={togglePause}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        role="region"
        aria-label="Animated Wedding Invitation Story"
      >
        {/* Top Story Progress Bars (Clickable per scene!) */}
        <div className="lt-pg" onClick={(e) => e.stopPropagation()}>
          {scenes.map((sc, idx) => {
            const stateClass = idx < activeIdx ? 'done' : idx === activeIdx ? 'cur' : '';
            return (
              <button
                key={sc.key}
                type="button"
                aria-label={`Jump to ${sc.label}`}
                onClick={() => {
                  onUnlockAudio();
                  goToScene(idx, false);
                }}
                className={`lt-pg-bar ${stateClass}`}
              >
                <b
                  key={idx === activeIdx ? `run-${sceneRunId}` : `idle-${idx}`}
                  style={
                    idx === activeIdx
                      ? { animationDuration: `${sc.durationSec}s` }
                      : undefined
                  }
                />
              </button>
            );
          })}
        </div>

        {/* Falling Petals Layer */}
        <div className="lt-petals" ref={petalsHostRef} />

        {/* Rendered Scenes (active + outgoing crossfade scene) */}
        {scenes.map((sc, idx) => {
          const isCurrent = idx === activeIdx;
          const isOutgoing = idx === prevIdx && idx !== activeIdx;
          if (!isCurrent && !isOutgoing) return null;
          return (
            <div
              key={isCurrent ? `${sc.key}-${sceneRunId}` : `${sc.key}-prev`}
              className={`lt-scene ${isCurrent ? 'on' : 'out'}`}
              style={{ zIndex: isCurrent ? 12 : 8 }}
            >
              {renderSceneContent(sc, idx)}
            </div>
          );
        })}

        {/* Floating Tap-for-Music Prompt (only shown while muted / audio blocked in guest/demo mode) */}
        {!isStudio && (!isAudioPlaying || isMuted) && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleAudio();
            }}
            className="lt-music-hint"
          >
            <Music className="w-3.5 h-3.5" />
            <span>Tap for Music</span>
          </button>
        )}

        {/* Bottom Subtle Glass Control Pill */}
        <div className="lt-controls" onClick={(e) => e.stopPropagation()}>
          <div className="lt-controls-left">
            <button
              type="button"
              onClick={() => {
                onUnlockAudio();
                goToScene(activeIdx - 1, false);
              }}
              aria-label="Previous Scene"
              className="lt-ctrl-btn"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={togglePause}
              aria-label={isPaused ? 'Play Story' : 'Pause Story'}
              className="lt-ctrl-btn"
            >
              {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                onUnlockAudio();
                goToScene(activeIdx + 1, false);
              }}
              aria-label="Next Scene"
              className="lt-ctrl-btn"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                onUnlockAudio();
                goToScene(0, false);
              }}
              aria-label="Replay From Temple Doors"
              className="lt-ctrl-btn"
              title="Replay"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="lt-scene-pill">
            {activeIdx + 1} / {totalScenes} · {activeScene?.label}
          </span>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={isMuted || !isAudioPlaying ? 'Unmute Music' : 'Mute Music'}
            className={`lt-ctrl-btn ${!isMuted && isAudioPlaying ? 'lt-ctrl-sound-on' : ''}`}
            title={custom.songTitle || 'Background Music'}
          >
            {isMuted || !isAudioPlaying ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Laptop Chapter Rail (Right Side Quick Scene Switcher for Widescreen Showcase) */}
      {isLaptopLayout && (
        <aside
          className="lt-laptop-rail"
          onClick={(e) => e.stopPropagation()}
          aria-label="Story Chapters"
        >
          <div className="lt-rail-header">
            <span className="lt-rail-eyebrow">STORY CHAPTERS</span>
            <h2 className="lt-rail-title">{coupleDisplay}</h2>
          </div>
          <div className="lt-rail-list">
            {scenes.map((sc, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={sc.key}
                  type="button"
                  onClick={() => {
                    onUnlockAudio();
                    goToScene(idx, false);
                  }}
                  className={`lt-rail-item ${active ? 'active' : ''}`}
                >
                  <span className="lt-rail-num">{String(idx + 1).padStart(2, '0')}</span>
                  <span className="lt-rail-name">{sc.label}</span>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      <style jsx global>{`
        .lt-root {
          position: fixed;
          inset: 0;
          width: 100%;
          height: 100%;
          background: #120b08;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          user-select: none;
          -webkit-user-select: none;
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
          transition: background-image 0.9s ease;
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
          container-type: inline-size;
          background: #000;
          cursor: pointer;
          z-index: 2;
        }

        .lt-laptop .lt-stage {
          position: relative;
          height: min(92dvh, 900px);
          aspect-ratio: 9 / 16;
          max-width: calc(100vw - 32px);
          overflow: hidden;
          container-type: inline-size;
          background: #000;
          cursor: pointer;
          z-index: 2;
          border-radius: 26px;
          border: 2px solid rgba(212, 175, 55, 0.55);
          box-shadow:
            0 28px 90px rgba(0, 0, 0, 0.75),
            0 0 0 8px rgba(18, 11, 8, 0.55),
            0 0 42px rgba(201, 162, 74, 0.22);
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
          animation: lt-fade 0.95s both;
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
          animation: lt-kb 12s ease-out both;
        }

        @keyframes lt-kb {
          from {
            transform: scale(1);
          }
          to {
            transform: scale(1.1);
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
            transform: translateY(-12cqw);
          }
          to {
            opacity: 1;
            transform: none;
          }
        }
        @keyframes lt-pop {
          from {
            opacity: 0;
            transform: scale(0.8);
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
        @keyframes lt-bar {
          from {
            width: 0;
          }
          to {
            width: 100%;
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

        /* Progress bars */
        .lt-pg {
          position: absolute;
          z-index: 99;
          top: max(1.6cqw, env(safe-area-inset-top, 0px));
          left: 2cqw;
          right: 2cqw;
          display: flex;
          gap: 1cqw;
          padding: 4px 0;
        }

        .lt-pg-bar {
          flex: 1;
          height: 0.9cqw;
          min-height: 3px;
          border-radius: 1cqw;
          background: rgba(255, 255, 255, 0.34);
          overflow: hidden;
          border: none;
          padding: 0;
          cursor: pointer;
          transition: transform 0.2s;
        }

        .lt-pg-bar:hover {
          transform: scaleY(1.4);
        }

        .lt-pg-bar b {
          display: block;
          height: 100%;
          width: 0;
          background: #fff;
        }

        .lt-pg-bar.done b {
          width: 100%;
        }

        .lt-pg-bar.cur b {
          animation: lt-bar linear forwards;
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
          left: 8%;
          top: 5%;
          width: 84%;
          text-align: center;
          padding: 3.4cqw 4cqw 3.6cqw;
          color: #2a2118;
          background: radial-gradient(ellipse at 50% 30%, #fffaf0, #f1dba4);
          border: 0.7cqw solid #c9a24a;
          border-radius: 7cqw / 5cqw;
          box-shadow:
            inset 0 0 0 0.6cqw #f8ebbf,
            inset 0 0 0 1cqw #c9a24a,
            0 1.4cqw 3.5cqw rgba(0, 0, 0, 0.4);
          animation: lt-drop 1s 0.5s both;
          z-index: 20;
        }

        .lt-plate:before,
        .lt-plate:after {
          content: '';
          position: absolute;
          top: 50%;
          width: 3cqw;
          height: 3cqw;
          margin-top: -1.5cqw;
          border-radius: 50%;
          background: radial-gradient(#fff3c4, #c9a24a);
        }

        .lt-plate:before {
          left: -1.4cqw;
        }

        .lt-plate:after {
          right: -1.4cqw;
        }

        .lt-plate h3 {
          font-size: 9cqw;
          line-height: 1.1;
          font-weight: 700;
          margin: 0;
        }

        .lt-plate p {
          font-size: 4.4cqw;
          margin-top: 1.2cqw;
          font-weight: 600;
          line-height: 1.25;
        }

        .lt-plate p + p {
          font-size: 4.6cqw;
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
          z-index: 6;
        }

        .lt-door-l {
          left: 0;
          background-image: url('/storybook-lotus-assets/00-door-left.webp');
          background-position: right center;
          transform-origin: left center;
          animation: lt-openL 3.5s 0.85s cubic-bezier(0.32, 0.05, 0.22, 1) forwards;
        }

        .lt-door-r {
          right: 0;
          background-image: url('/storybook-lotus-assets/00-door-right.webp');
          background-position: left center;
          transform-origin: right center;
          animation: lt-openR 3.5s 0.85s cubic-bezier(0.32, 0.05, 0.22, 1) forwards;
        }

        .lt-skt {
          left: 0;
          right: 0;
          bottom: 14%;
          text-align: center;
          font-family: 'Tiro Devanagari Hindi', serif;
          font-size: 8.6cqw;
          color: #c1121f;
          text-shadow:
            0 0 2.2cqw #fff,
            0 0 0.6cqw #fff;
          z-index: 9;
          padding: 0 4cqw;
          animation: lt-pop 1.5s 1.4s both;
        }

        /* Couple names scene */
        .lt-names {
          left: 0;
          right: 0;
          top: 4.5%;
          text-align: center;
          color: #fff;
          z-index: 20;
          padding: 0 4cqw;
        }

        .lt-names h2 {
          font-size: 10.5cqw;
          line-height: 1.08;
          font-weight: 700;
          color: #c1121f;
          text-shadow:
            0 0 1.8cqw #fff,
            0 0 0.5cqw #fff;
          animation: lt-pop 1s 0.4s both;
        }

        .lt-names h2.lt-b {
          animation-delay: 3.2s;
        }

        .lt-names p {
          font-size: 3.5cqw;
          font-weight: 600;
          text-shadow: 0 0.2cqw 0.8cqw #000;
          margin: 1cqw 0;
          animation: lt-fade 1s 1.4s both;
        }

        .lt-names p.lt-w {
          font-size: 3.2cqw;
          margin: 2cqw 0 0;
          animation-delay: 2.6s;
        }

        .lt-names p.lt-d {
          animation-delay: 4.4s;
        }

        /* Final scene */
        .lt-end {
          left: 0;
          right: 0;
          top: 6%;
          text-align: center;
          color: #fff;
          font-size: 10cqw;
          line-height: 1.12;
          font-weight: 700;
          padding: 0 5cqw;
          text-shadow:
            0 0 3cqw #7a5fc0,
            0 0.3cqw 1cqw #4a3a80;
          z-index: 20;
          animation: lt-pop 2s 0.6s both;
        }

        .lt-end small {
          display: block;
          font-size: 4cqw;
          margin-top: 2cqw;
          letter-spacing: 0.4cqw;
          font-weight: 600;
          animation: lt-fade 2s 2s both;
        }

        /* Tap for music subtle pill */
        .lt-music-hint {
          position: absolute;
          top: 5.5cqw;
          right: 3cqw;
          z-index: 95;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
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
          transition: transform 0.2s, background 0.2s;
        }

        .lt-music-hint:hover {
          transform: scale(1.04);
          background: rgba(38, 22, 14, 0.88);
        }

        /* Bottom interactive controls */
        .lt-controls {
          position: absolute;
          left: 3cqw;
          right: 3cqw;
          bottom: max(2.6cqw, env(safe-area-inset-bottom, 0px));
          z-index: 95;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          pointer-events: auto;
        }

        .lt-controls-left {
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .lt-ctrl-btn {
          width: 32px;
          height: 32px;
          border-radius: 999px;
          border: 1px solid rgba(241, 219, 164, 0.45);
          background: rgba(20, 12, 8, 0.56);
          backdrop-filter: blur(8px);
          color: #fff6dc;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.2s, transform 0.15s, border-color 0.2s;
        }

        .lt-ctrl-btn:hover {
          background: rgba(34, 20, 13, 0.82);
          border-color: rgba(241, 219, 164, 0.85);
        }

        .lt-ctrl-btn:active {
          transform: scale(0.94);
        }

        .lt-ctrl-sound-on {
          background: rgba(193, 138, 42, 0.82);
          border-color: #fff2c4;
          color: #1a0f08;
        }

        .lt-scene-pill {
          padding: 5px 10px;
          border-radius: 999px;
          background: rgba(20, 12, 8, 0.52);
          backdrop-filter: blur(8px);
          border: 1px solid rgba(241, 219, 164, 0.3);
          color: #f8ebbf;
          font-size: 10.5px;
          font-family: system-ui, -apple-system, sans-serif;
          font-weight: 600;
          letter-spacing: 0.03em;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 44%;
        }

        /* Laptop chapter sidebar */
        .lt-laptop-rail {
          position: relative;
          z-index: 3;
          margin-left: 28px;
          width: 230px;
          max-height: min(86dvh, 760px);
          overflow-y: auto;
          padding: 18px 16px;
          border-radius: 20px;
          background: rgba(24, 14, 10, 0.72);
          border: 1px solid rgba(212, 175, 55, 0.35);
          backdrop-filter: blur(14px);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
          display: none;
          flex-direction: column;
          gap: 12px;
        }

        @media (min-width: 960px) {
          .lt-laptop .lt-laptop-rail {
            display: flex;
          }
        }

        .lt-rail-header {
          padding-bottom: 10px;
          border-bottom: 1px solid rgba(212, 175, 55, 0.22);
        }

        .lt-rail-eyebrow {
          display: block;
          font-family: system-ui, -apple-system, sans-serif;
          font-size: 9.5px;
          font-weight: 700;
          letter-spacing: 0.16em;
          color: #e5b94c;
        }

        .lt-rail-title {
          margin-top: 4px;
          font-size: 17px;
          font-weight: 700;
          color: #fff6df;
          line-height: 1.2;
        }

        .lt-rail-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .lt-rail-item {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          padding: 8px 10px;
          border-radius: 12px;
          border: 1px solid transparent;
          background: rgba(255, 248, 226, 0.04);
          color: #e9d9b7;
          font-family: system-ui, -apple-system, sans-serif;
          font-size: 12px;
          font-weight: 600;
          text-align: left;
          cursor: pointer;
          transition: all 0.2s;
        }

        .lt-rail-item:hover {
          background: rgba(212, 175, 55, 0.16);
          border-color: rgba(212, 175, 55, 0.35);
        }

        .lt-rail-item.active {
          background: linear-gradient(135deg, rgba(212, 175, 55, 0.28), rgba(193, 18, 31, 0.24));
          border-color: rgba(241, 219, 164, 0.65);
          color: #fffaf0;
        }

        .lt-rail-num {
          font-family: ui-monospace, SFMono-Regular, monospace;
          font-size: 10px;
          color: #e5b94c;
          opacity: 0.9;
        }

        .lt-rail-name {
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      `}</style>
    </div>
  );
}
