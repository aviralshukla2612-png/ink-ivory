'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface EditorialEventItem {
  name: string;
  icon?: string;
  date?: string;
  time: string;
  venue: string;
}

export interface EditorialCustomState {
  firstName: string;
  secondName: string;
  nameJoiner: string;
  names: string;
  eyebrow: string;
  requestLine: string;
  date: string;
  time: string;
  venue: string;
  city: string;
  mapUrl: string;
  eventsHeading: string;
  events: EditorialEventItem[];
  detailsHeading: string;
  detail1Title: string;
  detail1Body: string;
  detail2Title: string;
  detail2Body: string;
  detail3Title: string;
  detail3Body: string;
  rsvpPrefix: string;
  rsvpDeadline: string;
  rsvp: string;
  closingNote: string;
  heroVideoUrl: string;
  programVideoUrl: string;
  closingVideoUrl: string;
  audioSource: string;
  audioStartTime: number;
  audioEndTime: number;
  audioClipDuration: number;
}

interface EditorialVideoInvitationProps {
  custom: EditorialCustomState;
  isStudio?: boolean;
  skipOpening?: boolean;
  autoAdvance?: boolean;
  viewMode?: 'phone' | 'laptop' | 'auto';
  focusCommand?: { slide: number; nonce: number } | null;
  onSlideChange?: (slideIndex: number) => void;
  onEnvelopeOpen?: () => void;
  isMuted?: boolean;
  onToggleAudio?: () => void;
}

const DEFAULT_HERO_VIDEO = '/editorial-video-assets/hero-sunset.mp4';
const DEFAULT_PROGRAM_VIDEO = '/editorial-video-assets/program-sunset.mp4';
const DEFAULT_CLOSING_VIDEO = '/editorial-video-assets/closing-sunset.mp4';

const DEFAULT_HERO_POSTER = '/editorial-video-assets/sunset-hero.webp';
const DEFAULT_PROGRAM_POSTER = '/editorial-video-assets/sunset-program.webp';
const DEFAULT_CLOSING_POSTER = '/editorial-video-assets/sunset-closing.webp';

const MONTHS_FULL = [
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
  'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
];
const WEEKDAYS_FULL = [
  'SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY',
];

function isVideoMediaUrl(url: string): boolean {
  const s = String(url || '').trim().toLowerCase();
  if (!s) return false;
  if (s.startsWith('data:image/')) return false;
  if (s.startsWith('data:video/')) return true;
  if (/\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(s)) return true;
  if (s.includes('/uploads/videos/') || s.includes('/video/upload/')) return true;
  // Blob URLs created by video uploader carry #video hint or default to video if not image
  if (s.startsWith('blob:')) return !s.includes('#image');
  return false;
}

function parseEditorialDate(dateStr: string, timeStr: string) {
  const raw = String(dateStr || '').trim();
  const rawTime = String(timeStr || '').trim();

  let monthIdx = 6; // July default
  let dayNum = 22;
  let yearNum = 2026;
  let weekday = 'SATURDAY';

  // Detect explicit weekday name in text
  const foundDayName = WEEKDAYS_FULL.find((d) => raw.toUpperCase().includes(d));
  if (foundDayName) weekday = foundDayName;

  // Detect month name in text
  const monthAbbr = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const upper = raw.toUpperCase();
  let matchedMonth = false;
  for (let i = 0; i < 12; i++) {
    if (upper.includes(MONTHS_FULL[i]) || new RegExp(`\\b${monthAbbr[i]}\\b`).test(upper)) {
      monthIdx = i;
      matchedMonth = true;
      break;
    }
  }

  // Try ISO YYYY-MM-DD or DD/MM/YYYY or MM/DD/YYYY
  const isoMatch = raw.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    yearNum = Number(isoMatch[1]);
    monthIdx = Math.max(0, Math.min(11, Number(isoMatch[2]) - 1));
    dayNum = Math.max(1, Math.min(31, Number(isoMatch[3])));
    matchedMonth = true;
  } else {
    const yearMatch = raw.match(/\b(20\d{2}|19\d{2})\b/);
    if (yearMatch) yearNum = Number(yearMatch[1]);

    // Find 1-2 digit day number not part of year
    const stripped = raw.replace(/\b(20\d{2}|19\d{2})\b/, '');
    const dayMatch = stripped.match(/\b([0-3]?\d)(?:st|nd|rd|th)?\b/i);
    if (dayMatch) {
      const parsedDay = Number(dayMatch[1]);
      if (parsedDay >= 1 && parsedDay <= 31) dayNum = parsedDay;
    }
  }

  // Compute weekday automatically if not explicitly typed
  if (!foundDayName) {
    try {
      const dt = new Date(Date.UTC(yearNum, monthIdx, dayNum));
      if (!Number.isNaN(dt.getTime())) {
        weekday = WEEKDAYS_FULL[dt.getUTCDay()];
      }
    } catch {}
  }

  // Format time label nicely ("AT 3:30 PM")
  let timeLabel = rawTime ? rawTime.toUpperCase() : 'AT 3:30 PM';
  if (timeLabel && !timeLabel.startsWith('AT ')) {
    timeLabel = `AT ${timeLabel}`;
  }

  return {
    month: matchedMonth ? MONTHS_FULL[monthIdx] : 'JULY',
    weekday,
    day: String(dayNum),
    dayPadded: String(dayNum).padStart(2, '0'),
    monthPadded: String(monthIdx + 1).padStart(2, '0'),
    year: String(yearNum),
    timeLabel,
  };
}

/**
 * Strips leading "The " if the user typed "The Program" / "The Details"
 * so the sweeping script "The" + uppercase serif heading stays clean.
 */
function splitTheHeading(raw: string, fallback: string): { prefix: string; main: string } {
  const clean = String(raw || '').trim() || fallback;
  const m = clean.match(/^the\s+(.+)$/i);
  if (m && m[1].trim()) {
    return { prefix: 'The', main: m[1].trim().toUpperCase() };
  }
  return { prefix: 'The', main: clean.toUpperCase() };
}

/**
 * Minimalist monoline black line-art SVG icons matching the Pinterest Program timeline.
 */
function ProgramIcon({ name, icon }: { name: string; icon?: string }) {
  const key = `${icon || ''} ${name || ''}`.toLowerCase();

  // Ceremony / Wedding / Rings with tiny heart on top
  if (
    key.includes('ceremony') ||
    key.includes('ring') ||
    key.includes('wedding') ||
    key.includes('nikah') ||
    key.includes('vows') ||
    key.includes('phera')
  ) {
    return (
      <svg viewBox="0 0 48 48" className="w-9 h-9 text-[#161513]" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
        {/* Tiny heart crown on left ring */}
        <path d="M18 14.5 C18 12.2 14.7 11.4 14.7 13.8 C14.7 15.7 18 17.8 18 17.8 C18 17.8 21.3 15.7 21.3 13.8 C21.3 11.4 18 12.2 18 14.5 Z" />
        {/* Left ring double contour */}
        <circle cx="18" cy="28" r="10.2" />
        <circle cx="18" cy="28" r="8.0" strokeWidth="1.0" />
        {/* Right interlocked ring double contour */}
        <circle cx="29.5" cy="29" r="10.2" />
        <circle cx="29.5" cy="29" r="8.0" strokeWidth="1.0" />
      </svg>
    );
  }

  // Cocktail / Drinks / Toast
  if (key.includes('cocktail') || key.includes('drink') || key.includes('bar') || key.includes('toast') || key.includes('aperitif')) {
    return (
      <svg viewBox="0 0 48 48" className="w-9 h-9 text-[#161513]" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12,13 36,13 24,26.5" />
        <line x1="15.5" y1="16.8" x2="32.5" y2="16.8" strokeWidth="1.0" />
        <line x1="24" y1="26.5" x2="24" y2="39" />
        <line x1="17" y1="39" x2="31" y2="39" />
        {/* Garnish skewer & olive */}
        <line x1="16" y1="7" x2="26.5" y2="19.5" strokeWidth="1.2" />
        <circle cx="21.5" cy="13.5" r="2.1" fill="#161513" />
      </svg>
    );
  }

  // Photos / Camera with heart lens
  if (key.includes('photo') || key.includes('camera') || key.includes('portrait') || key.includes('shoot')) {
    return (
      <svg viewBox="0 0 48 48" className="w-9 h-9 text-[#161513]" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 17.5 C9 15.8 10.3 14.5 12 14.5 L16 14.5 L18.2 11.2 L29.8 11.2 L32 14.5 L36 14.5 C37.7 14.5 39 15.8 39 17.5 L39 33.5 C39 35.2 37.7 36.5 36 36.5 L12 36.5 C10.3 36.5 9 35.2 9 33.5 Z" />
        <circle cx="24" cy="25.5" r="7.2" />
        <circle cx="34.2" cy="19" r="1" fill="#161513" />
        {/* Small heart inside lens */}
        <path d="M24 24.4 C24 22.8 21.4 22.3 21.4 24.2 C21.4 25.8 24 27.9 24 27.9 C24 27.9 26.6 25.8 26.6 24.2 C26.6 22.3 24 22.8 24 24.4 Z" strokeWidth="1.15" />
      </svg>
    );
  }

  // Dinner / Lunch / Feast / Reception / Banquet
  if (key.includes('dinner') || key.includes('lunch') || key.includes('feast') || key.includes('banquet') || key.includes('reception') || key.includes('walima') || key.includes('brunch')) {
    return (
      <svg viewBox="0 0 48 48" className="w-9 h-9 text-[#161513]" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
        {/* Plate */}
        <circle cx="24" cy="25" r="10.2" />
        <circle cx="24" cy="25" r="6.8" strokeWidth="1.0" />
        {/* Fork on left */}
        <path d="M9 14 L9 22 C9 23.6 10.2 24.5 11 24.5 L11 36" />
        <line x1="7.2" y1="14" x2="7.2" y2="21.5" />
        <line x1="10.8" y1="14" x2="10.8" y2="21.5" />
        {/* Knife on right */}
        <path d="M38.5 36 L38.5 14 C36.2 15.2 35.8 19.5 35.8 24.5 L38.5 24.5" />
      </svg>
    );
  }

  // Party / Sangeet / Dance / Music (Loudspeaker w/ sound waves)
  if (key.includes('party') || key.includes('sangeet') || key.includes('dance') || key.includes('music') || key.includes('dj') || key.includes('after')) {
    return (
      <svg viewBox="0 0 48 48" className="w-9 h-9 text-[#161513]" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
        <rect x="15.5" y="10" width="17" height="28" rx="2.5" />
        <circle cx="24" cy="16.5" r="2.8" />
        <circle cx="24" cy="28.5" r="5.3" />
        <circle cx="24" cy="28.5" r="1.8" />
        {/* Radiating sound lines */}
        <line x1="11.5" y1="22" x2="8.5" y2="20" />
        <line x1="11.5" y1="26" x2="8" y2="26" />
        <line x1="11.5" y1="30" x2="8.5" y2="32" />
        <line x1="36.5" y1="22" x2="39.5" y2="20" />
        <line x1="36.5" y1="26" x2="40" y2="26" />
        <line x1="36.5" y1="30" x2="39.5" y2="32" />
      </svg>
    );
  }

  // Fallback elegant lotus / floral celebration emblem (great for Haldi / Mehendi / custom functions)
  return (
    <svg viewBox="0 0 48 48" className="w-9 h-9 text-[#161513]" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M24 11 C27 16.5 27 23.5 24 28 C21 23.5 21 16.5 24 11 Z" />
      <path d="M24 28 C18 24 14 19 14.5 14 C19 16 22 21 24 28 Z" />
      <path d="M24 28 C30 24 34 19 33.5 14 C29 16 26 21 24 28 Z" />
      <path d="M24 29 C17 28 11 26 9 21.5 C14.5 22 19.5 24.5 24 29 Z" />
      <path d="M24 29 C31 28 37 26 39 21.5 C33.5 22 28.5 24.5 24 29 Z" />
      <line x1="14" y1="34" x2="34" y2="34" strokeWidth="1.05" />
    </svg>
  );
}

/**
 * Full-bleed background media slot supporting BOTH replaceable looping videos (.mp4/.webm/.mov)
 * AND replaceable couple photos (rendered with gentle Ken Burns motion).
 */
function MediaBackdrop({
  customUrl,
  defaultVideoUrl,
  posterUrl,
  active,
  objectPosition = 'center center',
}: {
  customUrl?: string;
  defaultVideoUrl: string;
  posterUrl: string;
  active: boolean;
  objectPosition?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const raw = String(customUrl || '').trim();
  const resolved = raw || defaultVideoUrl;
  const isVideo = raw ? isVideoMediaUrl(raw) : true;
  const effectivePoster = raw && !isVideo ? raw : posterUrl;

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !isVideo) return;
    if (active) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [active, resolved, isVideo]);

  if (!isVideo) {
    return (
      <div className="absolute inset-0 overflow-hidden bg-[#181412]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolved}
          alt=""
          style={{ objectPosition }}
          className="w-full h-full object-cover editorial-kenburns"
        />
      </div>
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#181412]">
      {/* Poster image underneath so zero flash during load or headless capture */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={effectivePoster}
        alt=""
        style={{ objectPosition }}
        className="absolute inset-0 w-full h-full object-cover"
      />
      <video
        ref={videoRef}
        key={resolved}
        src={resolved}
        poster={effectivePoster}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        style={{ objectPosition }}
        onCanPlay={(e) => {
          if (active) {
            e.currentTarget.play().catch(() => {});
          }
        }}
        className="relative w-full h-full object-cover"
      />
    </div>
  );
}

/**
 * Handcrafted metallic antique-gold molten wax seal embossed with interlocking wedding rings
 * (left ring crowned with a faceted diamond solitaire) matching Pinterest Frame 0:00.
 */
function GoldRingsWaxSealSVG({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-124 -124 248 248" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="t9SealDrop" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="-4" dy="10" stdDeviation="10" floodColor="#000000" floodOpacity="0.68" />
        </filter>
        <radialGradient id="t9GoldOuter" cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#E6CA88" />
          <stop offset="28%" stopColor="#C4A25A" />
          <stop offset="68%" stopColor="#967434" />
          <stop offset="92%" stopColor="#6E521F" />
          <stop offset="100%" stopColor="#4E3812" />
        </radialGradient>
        <radialGradient id="t9GoldInner" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#C9A962" />
          <stop offset="55%" stopColor="#A98844" />
          <stop offset="90%" stopColor="#86672A" />
          <stop offset="100%" stopColor="#6D511E" />
        </radialGradient>
        <linearGradient id="t9RimGlow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F8E5B8" stopOpacity="0.78" />
          <stop offset="48%" stopColor="#C8A458" stopOpacity="0.20" />
          <stop offset="100%" stopColor="#3E2B0C" stopOpacity="0.82" />
        </linearGradient>
      </defs>

      <g filter="url(#t9SealDrop)">
        {/* Organic molten wax outer silhouette */}
        <path
          d="M -6,-104 C 36,-108 74,-84 94,-48 C 111,-17 110,25 91,59 C 72,92 36,109 -2,107 C -41,105 -80,86 -100,50 C -117,19 -113,-24 -95,-57 C -77,-88 -43,-101 -6,-104 Z"
          fill="url(#t9GoldOuter)"
        />
        <path
          d="M -5,-97 C 33,-100 67,-78 85,-45 C 102,-16 101,23 84,54 C 66,84 33,100 -2,98 C -38,96 -73,78 -91,46 C -108,17 -104,-22 -87,-52 C -71,-80 -39,-94 -5,-97 Z"
          fill="none"
          stroke="url(#t9RimGlow)"
          strokeWidth="6"
        />
        {/* Stamped inner dish */}
        <circle cx="0" cy="0" r="78" fill="url(#t9GoldInner)" stroke="#5E4518" strokeWidth="3" />
        <circle cx="0" cy="0" r="74" fill="none" stroke="#E0C37C" strokeWidth="1.5" strokeOpacity="0.58" />

        {/* Fine line-art interlocking wedding rings with faceted diamond solitaire on left ring */}
        <g transform="translate(0, 6)">
          <g transform="translate(1.4, 1.8)" opacity="0.55" stroke="#533B12" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="-20" cy="8" r="28" strokeWidth="2.5" />
            <circle cx="-20" cy="8" r="23" strokeWidth="1.25" />
            <polygon points="-20,-21 -33,-34 -27,-43 -13,-43 -7,-34" strokeWidth="2.0" />
            <polyline points="-33,-34 -7,-34" strokeWidth="1.35" />
            <polyline points="-27,-43 -24,-34 -20,-21 -16,-34 -13,-43" strokeWidth="1.25" />
            <circle cx="20" cy="8" r="28" strokeWidth="2.5" />
            <circle cx="20" cy="8" r="23" strokeWidth="1.25" />
          </g>
          <g stroke="#F2DA9C" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.93">
            <circle cx="-20" cy="8" r="28" strokeWidth="2.2" />
            <circle cx="-20" cy="8" r="23" strokeWidth="1.15" />
            <polygon points="-20,-21 -33,-34 -27,-43 -13,-43 -7,-34" strokeWidth="1.9" />
            <polyline points="-33,-34 -7,-34" strokeWidth="1.25" />
            <polyline points="-27,-43 -24,-34 -20,-21 -16,-34 -13,-43" strokeWidth="1.15" />
            <circle cx="20" cy="8" r="28" strokeWidth="2.2" />
            <circle cx="20" cy="8" r="23" strokeWidth="1.15" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/**
 * Editorial Script Header ("The PROGRAM", "The DETAILS", "please") with tapering calligraphic swash tail.
 */
function CalligraphyWithFlourish({
  word,
  color = '#141210',
  sizeClass = 'text-[52px]',
  flourishWidth = 104,
  className = '',
}: {
  word: string;
  color?: string;
  sizeClass?: string;
  flourishWidth?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-baseline relative select-none ${className}`}>
      <span
        className={`${sizeClass} leading-none font-normal`}
        style={{
          fontFamily: "'T9Script', 'Mrs Saint Delafield', 'Great Vibes', cursive",
          color,
        }}
      >
        {word}
      </span>
      <svg
        width={flourishWidth}
        height="18"
        viewBox={`0 0 ${flourishWidth} 18`}
        className="-ml-2 self-center translate-y-1.5 overflow-visible pointer-events-none"
        fill="none"
      >
        <path
          d={`M 0 11 C ${flourishWidth * 0.28} 10, ${flourishWidth * 0.62} 6, ${flourishWidth * 0.92} 7 C ${flourishWidth * 0.98} 7.2, ${flourishWidth} 8.4, ${flourishWidth * 0.96} 9.6`}
          stroke={color}
          strokeWidth="0.95"
          strokeLinecap="round"
          opacity="0.88"
        />
      </svg>
    </span>
  );
}

const SLIDE_COUNT = 4;

export default function EditorialVideoInvitation({
  custom,
  isStudio = false,
  skipOpening = false,
  autoAdvance = true,
  viewMode = 'auto',
  focusCommand = null,
  onSlideChange,
  onEnvelopeOpen,
  isMuted = false,
  onToggleAudio,
}: EditorialVideoInvitationProps) {
  const [envelopeState, setEnvelopeState] = useState<'closed' | 'opening' | 'opened'>(
    skipOpening || isStudio ? 'opened' : 'closed'
  );
  const [slide, setSlide] = useState<number>(() =>
    focusCommand && focusCommand.slide >= 0 && focusCommand.slide < SLIDE_COUNT
      ? focusCommand.slide
      : 0
  );
  const [userInteracted, setUserInteracted] = useState<boolean>(false);
  const [isWideDesktop, setIsWideDesktop] = useState<boolean>(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Responsive check for phone full-bleed vs laptop warm linen flatlay stage
  useEffect(() => {
    if (viewMode === 'phone') {
      setIsWideDesktop(false);
      return;
    }
    if (viewMode === 'laptop') {
      setIsWideDesktop(true);
      return;
    }
    const update = () => {
      if (typeof window !== 'undefined') {
        setIsWideDesktop(window.innerWidth >= 768);
      }
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [viewMode]);

  // External Studio jump-to-section sync (triggered only on fresh focusCommand nonce)
  useEffect(() => {
    if (
      focusCommand &&
      typeof focusCommand.slide === 'number' &&
      focusCommand.slide >= 0 &&
      focusCommand.slide < SLIDE_COUNT
    ) {
      setEnvelopeState('opened');
      setSlide(focusCommand.slide);
      if (focusCommand.nonce > 0) {
        setUserInteracted(true);
      }
    }
  }, [focusCommand]);

  // Cleanup open timeout
  useEffect(() => {
    return () => {
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
    };
  }, []);

  // Report slide changes to parent
  useEffect(() => {
    if (envelopeState === 'opened' && onSlideChange) {
      onSlideChange(slide);
    }
  }, [slide, envelopeState, onSlideChange]);

  // Smooth cinema auto-advance after envelope opens (pauses in Studio or once user manually navigates)
  useEffect(() => {
    if (!autoAdvance || isStudio || userInteracted || envelopeState !== 'opened') return;
    const durations = [5600, 6200, 5800, 6500];
    const t = setTimeout(() => {
      setSlide((prev) => (prev + 1) % SLIDE_COUNT);
    }, durations[slide] || 5800);
    return () => clearTimeout(t);
  }, [slide, autoAdvance, isStudio, userInteracted, envelopeState]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (envelopeState === 'closed' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleOpenEnvelope();
        return;
      }
      if (envelopeState !== 'opened') return;
      if (e.key === 'ArrowRight') {
        setUserInteracted(true);
        setSlide((s) => (s + 1) % SLIDE_COUNT);
      } else if (e.key === 'ArrowLeft') {
        setUserInteracted(true);
        setSlide((s) => (s - 1 + SLIDE_COUNT) % SLIDE_COUNT);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleOpenEnvelope = () => {
    if (envelopeState !== 'closed') return;
    setEnvelopeState('opening');
    if (onEnvelopeOpen) onEnvelopeOpen();
    openTimerRef.current = setTimeout(() => {
      setEnvelopeState('opened');
    }, 4050);
  };

  const handleReplayEnvelope = () => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    setSlide(0);
    setUserInteracted(false);
    setEnvelopeState('closed');
  };

  const goPrev = () => {
    setUserInteracted(true);
    setSlide((s) => (s - 1 + SLIDE_COUNT) % SLIDE_COUNT);
  };

  const goNext = () => {
    setUserInteracted(true);
    setSlide((s) => (s + 1) % SLIDE_COUNT);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || envelopeState !== 'opened') return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const dateInfo = useMemo(
    () => parseEditorialDate(custom.date, custom.time),
    [custom.date, custom.time]
  );

  const programHead = useMemo(
    () => splitTheHeading(custom.eventsHeading, 'PROGRAM'),
    [custom.eventsHeading]
  );

  const detailsHead = useMemo(
    () => splitTheHeading(custom.detailsHeading, 'DETAILS'),
    [custom.detailsHeading]
  );

  const firstDisplay = (custom.firstName || 'RACHELLE').trim();
  const secondDisplay = (custom.secondName || 'MICHAEL').trim();
  const joinerDisplay = (custom.nameJoiner || 'and').trim() || 'and';
  const combinedNameLen = firstDisplay.length + secondDisplay.length;
  const heroNameSize = isWideDesktop
    ? combinedNameLen > 24
      ? 'text-[22px] lg:text-[26px]'
      : combinedNameLen > 18
        ? 'text-[26px] lg:text-[31px]'
        : 'text-[30px] lg:text-[36px]'
    : combinedNameLen > 24
      ? 'text-[15px] sm:text-[17px]'
      : combinedNameLen > 18
        ? 'text-[17px] sm:text-[20px]'
        : 'text-[19px] sm:text-[24px]';
  const shouldAnimateBlur = !isStudio && autoAdvance;

  const requestLines = useMemo(() => {
    const raw = String(custom.requestLine || 'INVITE YOU\nTO THEIR WEDDING CELEBRATION').trim();
    return raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  }, [custom.requestLine]);

  const eventsList = useMemo(() => {
    if (Array.isArray(custom.events) && custom.events.length > 0) {
      return custom.events.slice(0, 6);
    }
    return [
      { name: 'CEREMONY', icon: 'ceremony', time: '3:30 PM', venue: '8221 SUNSET BLVD, WEST HOLLYWOOD' },
      { name: 'COCKTAIL', icon: 'cocktail', time: '4:30 PM', venue: '8221 SUNSET BLVD, WEST HOLLYWOOD' },
      { name: 'PHOTOS', icon: 'photos', time: '5:00 PM', venue: '8221 SUNSET BLVD, WEST HOLLYWOOD' },
      { name: 'DINNER', icon: 'dinner', time: '6:30 PM', venue: '8221 SUNSET BLVD, WEST HOLLYWOOD' },
      { name: 'PARTY', icon: 'party', time: '8:00 PM', venue: '8221 SUNSET BLVD, WEST HOLLYWOOD' },
    ];
  }, [custom.events]);

  const detailBlocks = useMemo(() => {
    return [
      { title: custom.detail1Title, body: custom.detail1Body },
      { title: custom.detail2Title, body: custom.detail2Body },
      { title: custom.detail3Title, body: custom.detail3Body },
    ].filter((b) => (b.title && b.title.trim()) || (b.body && b.body.trim()));
  }, [
    custom.detail1Title, custom.detail1Body,
    custom.detail2Title, custom.detail2Body,
    custom.detail3Title, custom.detail3Body,
  ]);

  const isLightSlide = slide === 1 || slide === 2;
  const chromeToneClass =
    envelopeState !== 'opened'
      ? 'bg-black/45 text-[#F2DFB2] border-[#D8B872]/35 hover:bg-black/65'
      : isLightSlide
        ? 'bg-white/75 text-[#1A1816] border-black/15 hover:bg-white/95'
        : 'bg-black/35 text-white border-white/25 hover:bg-black/55';

  // Build the portrait card shell (full-bleed on phone; generous centered portrait stage over warm linen on laptop)
  const cardContent = (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full h-full overflow-hidden select-none bg-[#181615]"
      style={{
        fontFamily: "'T9Cormorant', 'Cormorant Garamond', Georgia, serif",
        fontVariantNumeric: 'lining-nums',
      }}
    >
      {/* ================================================================= */}
      {/* 5 EDITORIAL SLIDES (SMOOTH CROSS-DISSOLVE LAYER STACK)            */}
      {/* ================================================================= */}

      {/* SLIDE 0 — MAIN INVITATION OVER SUNSET COUPLE VIDEO */}
      <section
        aria-hidden={slide !== 0}
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          slide === 0 ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
        }`}
      >
        <MediaBackdrop
          customUrl={custom.heroVideoUrl}
          defaultVideoUrl={DEFAULT_HERO_VIDEO}
          posterUrl={DEFAULT_HERO_POSTER}
          active={slide === 0}
          objectPosition={isWideDesktop ? 'center 22%' : 'center center'}
        />
        {/* Warm cinematic lower scrim ensuring crisp pure-white text legibility */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, rgba(16,13,11,0.74) 0%, rgba(18,14,11,0.44) 30%, rgba(20,16,13,0.12) 55%, rgba(20,16,13,0.03) 100%)',
          }}
        />

        {/* Lower-third editorial invitation typography */}
        <div
          key={`s0-${slide === 0 && envelopeState === 'opened' ? 'on' : 'off'}`}
          className={`absolute inset-x-0 flex flex-col items-center text-center text-white ${
            isWideDesktop ? 'bottom-[7%] px-10' : 'bottom-[7.5%] px-5'
          }`}
        >
          {custom.eyebrow ? (
            <p
              className={`${
                isWideDesktop ? 'text-[11px] lg:text-[12px] mb-2.5' : 'text-[9px] sm:text-[10px] mb-2'
              } tracking-[0.18em] uppercase text-white/90 font-light ${
                shouldAnimateBlur && envelopeState === 'opened' ? 't9-blur-in t9-d1' : ''
              }`}
              style={{ fontFamily: "'Montserrat', sans-serif" }}
            >
              {custom.eyebrow}
            </p>
          ) : null}

          {/* RACHELLE and MICHAEL */}
          <h1
            className={`flex items-baseline justify-center whitespace-nowrap gap-x-2.5 leading-none tracking-[0.07em] uppercase font-light text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.42)] ${heroNameSize} ${
              shouldAnimateBlur && envelopeState === 'opened' ? 't9-blur-in t9-d2' : ''
            }`}
          >
            <span>{firstDisplay}</span>
            <span
              className={`normal-case tracking-normal leading-[0.65] -mx-0.5 text-white/95 ${
                isWideDesktop ? 'text-[42px] lg:text-[50px]' : 'text-[30px] sm:text-[36px]'
              }`}
              style={{
                fontFamily: "'T9Script', 'Mrs Saint Delafield', 'Great Vibes', cursive",
                transform: 'rotate(-6deg) translateY(2px)',
                display: 'inline-block',
              }}
            >
              {joinerDisplay}
            </span>
            <span>{secondDisplay}</span>
          </h1>

          {/* INVITE YOU / TO THEIR WEDDING CELEBRATION */}
          <div
            className={`${
              isWideDesktop
                ? 'mt-3 space-y-0.5 text-[10.5px] lg:text-[11.5px]'
                : 'mt-2.5 space-y-0.5 text-[8.5px] sm:text-[9.5px]'
            } tracking-[0.16em] uppercase text-white/88 font-light ${
              shouldAnimateBlur && envelopeState === 'opened' ? 't9-blur-in t9-d3' : ''
            }`}
            style={{ fontFamily: "'Montserrat', sans-serif" }}
          >
            {requestLines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>

          {/* JULY / SATURDAY | 22 | AT 3:30 PM / 2026 */}
          <div
            className={`${
              isWideDesktop ? 'mt-5 max-w-[360px]' : 'mt-4 max-w-[272px]'
            } w-full flex flex-col items-center ${
              shouldAnimateBlur && envelopeState === 'opened' ? 't9-blur-in t9-d4' : ''
            }`}
          >
            <span
              className={`${
                isWideDesktop ? 'text-[16px] lg:text-[18px]' : 'text-[14px] sm:text-[15px]'
              } tracking-[0.14em] uppercase font-normal text-white/95 mb-1`}
            >
              {dateInfo.month}
            </span>

            <div className={`w-full grid grid-cols-[1fr_auto_1fr] items-center ${isWideDesktop ? 'gap-4' : 'gap-3'}`}>
              <div
                className={`border-t border-b border-white/80 py-1 tracking-[0.12em] uppercase text-white/95 font-normal ${
                  isWideDesktop ? 'text-[12.5px] lg:text-[13.5px]' : 'text-[10.5px] sm:text-[11.5px]'
                }`}
              >
                {dateInfo.weekday}
              </div>
              <div
                className={`leading-none font-normal tracking-[0.02em] text-white px-0.5 ${
                  isWideDesktop ? 'text-[38px] lg:text-[44px]' : 'text-[31px] sm:text-[34px]'
                }`}
              >
                {dateInfo.day}
              </div>
              <div
                className={`border-t border-b border-white/80 py-1 tracking-[0.1em] uppercase text-white/95 font-normal whitespace-nowrap ${
                  isWideDesktop ? 'text-[12.5px] lg:text-[13.5px]' : 'text-[10.5px] sm:text-[11.5px]'
                }`}
              >
                {dateInfo.timeLabel}
              </div>
            </div>

            <span
              className={`${
                isWideDesktop ? 'text-[16px] lg:text-[18px]' : 'text-[14px] sm:text-[15px]'
              } tracking-[0.12em] font-normal text-white/95 mt-1`}
            >
              {dateInfo.year}
            </span>
          </div>
        </div>
      </section>

      {/* SLIDE 1 — "The PROGRAM" ALTERNATING VERTICAL TIMELINE */}
      <section
        aria-hidden={slide !== 1}
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          slide === 1 ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
        }`}
      >
        <MediaBackdrop
          customUrl={custom.programVideoUrl}
          defaultVideoUrl={DEFAULT_PROGRAM_VIDEO}
          posterUrl={DEFAULT_PROGRAM_POSTER}
          active={slide === 1}
          objectPosition={isWideDesktop ? 'center 60%' : 'center center'}
        />
        {/* Luminous warm-ivory frosted veil matching Pinterest 0:10 */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(251,249,246,0.84) 0%, rgba(248,245,240,0.74) 45%, rgba(246,242,236,0.76) 100%)',
          }}
        />

        <div
          key={`s1-${slide === 1 ? 'on' : 'off'}`}
          className={`relative h-full w-full flex flex-col justify-between text-[#161513] ${
            isWideDesktop ? 'px-12 pt-12 pb-10' : 'px-5 pt-11 pb-8'
          }`}
        >
          {/* Header: sweeping calligraphy "The" + uppercase serif "PROGRAM" */}
          <header
            className={`relative flex flex-col items-center shrink-0 mb-2 ${
              shouldAnimateBlur && slide === 1 ? 't9-blur-in t9-d1' : ''
            }`}
          >
            <div className="relative inline-flex flex-col items-start">
              <div className="-ml-6 -mb-1.5 z-10">
                <CalligraphyWithFlourish
                  word={programHead.prefix}
                  color="#161513"
                  sizeClass={isWideDesktop ? 'text-[58px] lg:text-[64px]' : 'text-[48px] sm:text-[52px]'}
                  flourishWidth={isWideDesktop ? 132 : 106}
                />
              </div>
              <h2
                className={`pl-7 tracking-[0.10em] uppercase font-normal leading-none text-[#161513] ${
                  isWideDesktop ? 'text-[36px] lg:text-[40px]' : 'text-[28px] sm:text-[31px]'
                }`}
              >
                {programHead.main}
              </h2>
            </div>
          </header>

          {/* Centered Vertical Black Spine + Alternating Nodes */}
          <div className="relative flex-1 flex flex-col justify-center my-1">
            {/* Continuous 1px vertical timeline spine */}
            <div
              className="absolute left-1/2 -translate-x-1/2 top-2 bottom-2 w-[1px] bg-[#161513]/85"
              aria-hidden="true"
            />

            <div
              className={`relative z-10 flex flex-col justify-between h-full py-2 ${
                isWideDesktop ? 'max-h-[640px]' : 'max-h-[540px]'
              }`}
            >
              {eventsList.map((ev, idx) => {
                const textOnLeft = idx % 2 === 0;
                const delayClass = `t9-d${Math.min(idx + 2, 6)}`;
                const venueLines = String(ev.venue || '')
                  .split(/,\s*/)
                  .filter(Boolean);
                return (
                  <div
                    key={idx}
                    className={`grid grid-cols-[1fr_24px_1fr] items-center gap-1.5 ${
                      shouldAnimateBlur && slide === 1 ? `t9-blur-in ${delayClass}` : ''
                    }`}
                  >
                    {/* LEFT COLUMN */}
                    <div className={textOnLeft ? 'text-center pr-1.5' : 'flex justify-end pr-3'}>
                      {textOnLeft ? (
                        <div className="flex flex-col items-center">
                          <span className="text-[14.5px] sm:text-[15.5px] tracking-[0.04em] font-normal leading-tight text-[#161513]">
                            {ev.time}
                          </span>
                          {/* Delicate divider with tiny heart */}
                          <div className="flex items-center justify-center gap-1 w-full max-w-[104px] my-0.5 text-[#161513]/70">
                            <span className="h-[0.75px] flex-1 bg-[#161513]/45" />
                            <span className="text-[7px] leading-none">♡</span>
                            <span className="h-[0.75px] flex-1 bg-[#161513]/45" />
                          </div>
                          <span className="text-[12.5px] sm:text-[13.5px] tracking-[0.07em] uppercase font-normal leading-tight text-[#161513]">
                            {ev.name}
                          </span>
                          {ev.venue ? (
                            <span
                              className="mt-0.5 text-[6.8px] sm:text-[7.2px] leading-[1.35] tracking-[0.07em] uppercase text-[#2A2724]/85 font-normal max-w-[130px]"
                              style={{ fontFamily: "'Montserrat', sans-serif" }}
                            >
                              {venueLines.length > 1 ? (
                                <>
                                  {venueLines[0]},
                                  <br />
                                  {venueLines.slice(1).join(', ')}
                                </>
                              ) : (
                                ev.venue
                              )}
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <ProgramIcon name={ev.name} icon={ev.icon} />
                      )}
                    </div>

                    {/* CENTER BLACK CIRCLE NODE */}
                    <div className="flex items-center justify-center">
                      <span className="w-[10.5px] h-[10.5px] rounded-full bg-[#141311] shadow-[0_0_0_2px_rgba(250,247,242,0.45)]" />
                    </div>

                    {/* RIGHT COLUMN */}
                    <div className={!textOnLeft ? 'text-center pl-1.5' : 'flex justify-start pl-3'}>
                      {!textOnLeft ? (
                        <div className="flex flex-col items-center">
                          <span className="text-[14.5px] sm:text-[15.5px] tracking-[0.04em] font-normal leading-tight text-[#161513]">
                            {ev.time}
                          </span>
                          <div className="flex items-center justify-center gap-1 w-full max-w-[104px] my-0.5 text-[#161513]/70">
                            <span className="h-[0.75px] flex-1 bg-[#161513]/45" />
                            <span className="text-[7px] leading-none">♡</span>
                            <span className="h-[0.75px] flex-1 bg-[#161513]/45" />
                          </div>
                          <span className="text-[12.5px] sm:text-[13.5px] tracking-[0.07em] uppercase font-normal leading-tight text-[#161513]">
                            {ev.name}
                          </span>
                          {ev.venue ? (
                            <span
                              className="mt-0.5 text-[6.8px] sm:text-[7.2px] leading-[1.35] tracking-[0.07em] uppercase text-[#2A2724]/85 font-normal max-w-[130px]"
                              style={{ fontFamily: "'Montserrat', sans-serif" }}
                            >
                              {venueLines.length > 1 ? (
                                <>
                                  {venueLines[0]},
                                  <br />
                                  {venueLines.slice(1).join(', ')}
                                </>
                              ) : (
                                ev.venue
                              )}
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <ProgramIcon name={ev.name} icon={ev.icon} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SLIDE 2 — "The DETAILS" RIGHT-ALIGNED 3-SECTION EDITORIAL PAGE */}
      <section
        aria-hidden={slide !== 2}
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          slide === 2 ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
        }`}
      >
        <MediaBackdrop
          customUrl={custom.programVideoUrl}
          defaultVideoUrl={DEFAULT_PROGRAM_VIDEO}
          posterUrl={DEFAULT_PROGRAM_POSTER}
          active={slide === 2}
          objectPosition={isWideDesktop ? 'center 60%' : 'center center'}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(251,248,244,0.86) 0%, rgba(246,243,238,0.78) 50%, rgba(245,241,236,0.82) 100%)',
          }}
        />

        <div
          key={`s2-${slide === 2 ? 'on' : 'off'}`}
          className={`relative h-full w-full flex flex-col text-[#161513] ${
            isWideDesktop ? 'px-12 pt-12 pb-10' : 'px-6 pt-11 pb-9'
          }`}
        >
          {/* Header: sweeping calligraphy "The" + uppercase serif "DETAILS" */}
          <header
            className={`relative flex flex-col items-center shrink-0 mb-3 ${
              shouldAnimateBlur && slide === 2 ? 't9-blur-in t9-d1' : ''
            }`}
          >
            <div className="relative inline-flex flex-col items-start">
              <div className="-ml-7 -mb-1.5 z-10">
                <CalligraphyWithFlourish
                  word={detailsHead.prefix}
                  color="#161513"
                  sizeClass={isWideDesktop ? 'text-[58px] lg:text-[64px]' : 'text-[48px] sm:text-[52px]'}
                  flourishWidth={isWideDesktop ? 132 : 106}
                />
              </div>
              <h2
                className={`pl-8 tracking-[0.10em] uppercase font-normal leading-none text-[#161513] ${
                  isWideDesktop ? 'text-[36px] lg:text-[40px]' : 'text-[28px] sm:text-[31px]'
                }`}
              >
                {detailsHead.main}
              </h2>
            </div>
          </header>

          {/* Right-aligned editorial sections with vertical black stem + circle pin */}
          <div className={`flex-1 flex flex-col justify-center ${isWideDesktop ? 'space-y-6 pr-8' : 'space-y-5 pr-5'}`}>
            {detailBlocks.map((sec, idx) => (
              <div
                key={idx}
                className={`flex flex-col items-end text-right ${
                  shouldAnimateBlur && slide === 2 ? `t9-blur-in t9-d${idx + 2}` : ''
                }`}
              >
                {/* Right-margin vertical hairline + solid black dot anchor (|●) */}
                <div className="flex flex-col items-center mb-1.5 mr-0.5" aria-hidden="true">
                  <span className="w-[1px] h-7 bg-[#161513]/85" />
                  <span className="w-[11px] h-[11px] rounded-full bg-[#161513] -my-1" />
                  <span className="w-[1px] h-2 bg-[#161513]/85" />
                </div>

                {sec.title ? (
                  <h3
                    className={`tracking-[0.09em] uppercase font-normal text-[#161513] mb-1 ${
                      isWideDesktop ? 'text-[18px] lg:text-[20px]' : 'text-[15.5px] sm:text-[16.5px]'
                    }`}
                  >
                    {sec.title}
                  </h3>
                ) : null}

                {sec.body ? (
                  <p
                    className={`leading-[1.52] text-[#1E1C1A]/90 font-normal ${
                      isWideDesktop ? 'text-[14px] lg:text-[15px] max-w-[380px]' : 'text-[12px] sm:text-[12.8px] max-w-[270px]'
                    }`}
                  >
                    {sec.body}
                  </p>
                ) : null}
              </div>
            ))}

            {custom.mapUrl && /^https?:\/\//i.test(String(custom.mapUrl).trim()) ? (
              <div className="flex justify-end pt-1">
                <a
                  href={String(custom.mapUrl).trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[9.5px] tracking-[0.14em] uppercase border-b border-[#161513]/60 pb-0.5 text-[#161513] hover:opacity-70 transition-opacity"
                  style={{ fontFamily: "'Montserrat', sans-serif" }}
                >
                  <span>View Venue Directions</span>
                  <span>↗</span>
                </a>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* SLIDE 3 — "07·22 / 2026" SAVE THE DATE CLOSING CARD */}
      <section
        aria-hidden={slide !== 3}
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          slide === 3 ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
        }`}
      >
        <MediaBackdrop
          customUrl={custom.closingVideoUrl}
          defaultVideoUrl={DEFAULT_CLOSING_VIDEO}
          posterUrl={DEFAULT_CLOSING_POSTER}
          active={slide === 3}
          objectPosition={isWideDesktop ? 'center 52%' : 'center center'}
        />
        {/* Gentle dark twilight scrim over lower wet sand */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, rgba(12,10,9,0.68) 0%, rgba(16,13,11,0.34) 36%, rgba(16,13,11,0.04) 68%, transparent 100%)',
          }}
        />

        <div
          key={`s3-${slide === 3 ? 'on' : 'off'}`}
          className={`relative z-10 h-full w-full flex flex-col items-center justify-end text-center text-white ${
            isWideDesktop ? 'px-10 pb-9' : 'px-5 pb-7'
          }`}
        >
          {/* Giant high-contrast editorial serif 07·22 stacked over 2026 */}
          <div
            className={`flex flex-col items-center leading-[0.9] text-white drop-shadow-[0_3px_18px_rgba(0,0,0,0.42)] ${
              shouldAnimateBlur && slide === 3 ? 't9-blur-in t9-d1' : ''
            }`}
            style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
          >
            <div
              className={`flex items-center justify-center font-light tracking-[0.03em] ${
                isWideDesktop ? 'text-[82px] lg:text-[94px]' : 'text-[66px] sm:text-[76px]'
              }`}
            >
              <span>{dateInfo.monthPadded}</span>
              <span
                className={`mx-1.5 leading-none -translate-y-1 ${
                  isWideDesktop ? 'text-[56px] lg:text-[64px]' : 'text-[44px] sm:text-[50px]'
                }`}
              >
                ·
              </span>
              <span>{dateInfo.dayPadded}</span>
            </div>
            <div
              className={`font-light tracking-[0.04em] mt-1 ${
                isWideDesktop ? 'text-[82px] lg:text-[94px]' : 'text-[66px] sm:text-[76px]'
              }`}
            >
              {dateInfo.year}
            </div>
          </div>

          {/* Delicate white handwritten signature along bottom edge */}
          <p
            className={`mt-5 leading-none font-normal text-white/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)] ${
              isWideDesktop ? 'text-[44px] lg:text-[50px]' : 'text-[34px] sm:text-[40px]'
            } ${shouldAnimateBlur && slide === 3 ? 't9-blur-in t9-d2' : ''}`}
            style={{ fontFamily: "'T9Script', 'Mrs Saint Delafield', 'Great Vibes', cursive" }}
          >
            {firstDisplay} {joinerDisplay === 'and' ? '&' : joinerDisplay} {secondDisplay}
          </p>
        </div>
      </section>

      {/* ================================================================= */}
      {/* ACT 1: MATTE BLACK COTTON ENVELOPE + GOLD RINGS WAX SEAL          */}
      {/* Exact 2D flat sliding split revealing live Slide 0 underneath!    */}
      {/* ================================================================= */}
      {envelopeState !== 'opened' && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Open wedding invitation envelope"
          onClick={handleOpenEnvelope}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpenEnvelope();
            }
          }}
          className={`absolute inset-0 z-30 cursor-pointer overflow-hidden ${
            envelopeState === 'opening' ? 'pointer-events-none' : ''
          }`}
        >
          {/* 1. UPPER-LEFT CHARCOAL COTTON FLAP — unhurried velvet cotton glide */}
          <div
            className={`absolute inset-0 ${envelopeState === 'opening' ? 't9-flap-ul-open' : ''}`}
            style={{ willChange: 'transform, opacity' }}
          >
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: "url('/editorial-video-assets/black-paper.webp')",
                clipPath: 'polygon(0% 0%, 100% 0%, 100% 10%, 43% 50%, 0% 51%)',
                filter: 'brightness(0.92)',
              }}
            />
            {/* Top-left tucked diagonal seam line */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              <line x1="15" y1="0" x2="58" y2="38" stroke="#080808" strokeWidth="0.6" strokeOpacity="0.72" />
              <line x1="15.3" y1="0" x2="58.3" y2="38" stroke="#3F3F3F" strokeWidth="0.18" strokeOpacity="0.45" />
            </svg>
          </div>

          {/* 2. LOWER-LEFT CHARCOAL COTTON FLAP — unhurried velvet cotton glide */}
          <div
            className={`absolute inset-0 ${envelopeState === 'opening' ? 't9-flap-ll-open' : ''}`}
            style={{ willChange: 'transform, opacity' }}
          >
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: "url('/editorial-video-assets/black-paper.webp')",
                clipPath: 'polygon(0% 49%, 43% 50%, 100% 90%, 100% 100%, 0% 100%)',
                filter: 'brightness(0.88)',
              }}
            />
            {/* Bottom-left tucked diagonal seam line */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              <line x1="12" y1="100" x2="58" y2="62" stroke="#080808" strokeWidth="0.6" strokeOpacity="0.76" />
              <line x1="12.3" y1="100" x2="58.3" y2="62" stroke="#3D3D3D" strokeWidth="0.18" strokeOpacity="0.42" />
            </svg>
          </div>

          {/* 3. RIGHT TRIANGULAR FLAP + ANTIQUE GOLD INTERLOCKING-RINGS WAX SEAL — glides open slowly first */}
          <div
            className={`absolute inset-0 ${envelopeState === 'opening' ? 't9-flap-r-open' : ''}`}
            style={{
              filter: 'drop-shadow(-8px 6px 14px rgba(0, 0, 0, 0.72))',
              willChange: 'transform, opacity',
            }}
          >
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: "url('/editorial-video-assets/black-paper.webp')",
                clipPath: 'polygon(43% 50%, 100% 8%, 100% 92%)',
                filter: 'brightness(1.06)',
              }}
            />
            {/* Subtle edge highlight along the right triangular fold */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline
                points="100,8 43,50 100,92"
                fill="none"
                stroke="#4D4D4D"
                strokeWidth="0.22"
                strokeOpacity="0.5"
              />
            </svg>

            {/* Antique-Gold Molten Wax Seal centered right over the triangular apex (43%, 50%) */}
            <div
              className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-500 hover:scale-[1.05] active:scale-[0.96] ${
                envelopeState === 'opening' ? 't9-seal-lift' : ''
              }`}
              style={{
                left: '43%',
                top: '50%',
                width: isWideDesktop ? '25%' : '28%',
                maxWidth: isWideDesktop ? '164px' : '124px',
                minWidth: '88px',
                aspectRatio: '1 / 1',
              }}
            >
              <GoldRingsWaxSealSVG className="w-full h-full" />
            </div>
          </div>

          {/* Subtle minimal invitation prompt at bottom */}
          <div
            className={`absolute inset-x-0 bottom-8 flex flex-col items-center pointer-events-none transition-opacity duration-500 ${
              envelopeState === 'opening' ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <span
              className="px-4 py-1.5 rounded-full bg-black/45 border border-[#D8B872]/35 text-[9.5px] tracking-[0.22em] uppercase text-[#F1DFB6]/95 backdrop-blur-sm animate-pulse"
              style={{ fontFamily: "'Montserrat', sans-serif" }}
            >
              Tap Seal To Open
            </span>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MINIMAL EDITORIAL CHROME (TOP PROGRESS + AUDIO + REPLAY + NAV)    */}
      {/* ================================================================= */}
      {envelopeState === 'opened' && (
        <>
          {/* Whisper-thin Instagram-style 5-segment progress bar along top edge */}
          <div className="absolute top-2.5 inset-x-3 z-20 flex items-center gap-1.5">
            {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => {
                  setUserInteracted(true);
                  setSlide(i);
                }}
                className="flex-1 h-[2.5px] rounded-full overflow-hidden cursor-pointer transition-opacity hover:opacity-100"
                style={{
                  backgroundColor: isLightSlide ? 'rgba(20,18,16,0.16)' : 'rgba(255,255,255,0.28)',
                }}
              >
                <span
                  className="block h-full rounded-full transition-all duration-500"
                  style={{
                    width: i <= slide ? '100%' : '0%',
                    backgroundColor: isLightSlide ? '#161513' : '#FFFFFF',
                  }}
                />
              </button>
            ))}
          </div>

          {/* Top-right compact audio & replay envelope buttons */}
          <div className="absolute top-5 right-3 z-20 flex items-center gap-1.5">
            {onToggleAudio ? (
              <button
                type="button"
                onClick={onToggleAudio}
                title={isMuted ? 'Unmute music' : 'Mute music'}
                aria-label={isMuted ? 'Unmute music' : 'Mute music'}
                className={`w-7 h-7 rounded-full border backdrop-blur-md flex items-center justify-center transition-all cursor-pointer ${chromeToneClass}`}
              >
                {isMuted ? (
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <line x1="23" y1="9" x2="17" y2="15" />
                    <line x1="17" y1="9" x2="23" y2="15" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                  </svg>
                )}
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleReplayEnvelope}
              title="Replay Envelope"
              aria-label="Replay Envelope"
              className={`w-7 h-7 rounded-full border backdrop-blur-md flex items-center justify-center transition-all cursor-pointer ${chromeToneClass}`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="M22 6l-10 7L2 6" />
              </svg>
            </button>
          </div>

          {/* Subtle left / right edge navigation buttons */}
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className={`absolute left-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full border backdrop-blur-sm flex items-center justify-center opacity-55 hover:opacity-100 transition-all cursor-pointer ${chromeToneClass}`}
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className={`absolute right-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full border backdrop-blur-sm flex items-center justify-center opacity-55 hover:opacity-100 transition-all cursor-pointer ${chromeToneClass}`}
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </>
      )}

      {/* Embedded Local + Google Typography & Canva Blur-Burst Motion Styles */}
      <style jsx global>{`
        @font-face {
          font-family: 'T9Cormorant';
          src: url('/fonts/CormorantGaramond-Regular.ttf') format('truetype');
          font-weight: 300 500;
          font-style: normal;
          font-display: swap;
        }
        @font-face {
          font-family: 'T9Cormorant';
          src: url('/fonts/CormorantGaramond-SemiBold.ttf') format('truetype');
          font-weight: 600 700;
          font-style: normal;
          font-display: swap;
        }
        @font-face {
          font-family: 'T9Script';
          src: url('/fonts/GreatVibes-Regular.ttf') format('truetype');
          font-weight: 400;
          font-style: normal;
          font-display: swap;
        }

        @keyframes t9BlurReveal {
          0% {
            opacity: 0;
            filter: blur(7px);
            transform: translateY(8px) scale(0.985);
          }
          100% {
            opacity: 1;
            filter: blur(0px);
            transform: translateY(0px) scale(1);
          }
        }

        .t9-blur-in {
          opacity: 0;
          animation: t9BlurReveal 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .t9-d1 { animation-delay: 0.04s; }
        .t9-d2 { animation-delay: 0.14s; }
        .t9-d3 { animation-delay: 0.24s; }
        .t9-d4 { animation-delay: 0.34s; }
        .t9-d5 { animation-delay: 0.44s; }
        .t9-d6 { animation-delay: 0.54s; }

        @keyframes t9SealLift {
          0% { transform: translate(-50%, -50%) scale(1); }
          14% { transform: translate(-50%, -50%) scale(0.95); }
          32% { transform: translate(-50%, -50%) scale(1.06); }
          100% { transform: translate(-50%, -50%) scale(1.03); }
        }
        @keyframes t9FlapRightOpen {
          0% { transform: translate3d(0, 0, 0); opacity: 1; }
          78% { opacity: 1; }
          100% { transform: translate3d(126%, 0, 0); opacity: 0.72; }
        }
        @keyframes t9FlapUpperLeftOpen {
          0% { transform: translate3d(0, 0, 0); opacity: 1; }
          72% { opacity: 1; }
          100% { transform: translate3d(-112%, -28%, 0); opacity: 0.08; }
        }
        @keyframes t9FlapLowerLeftOpen {
          0% { transform: translate3d(0, 0, 0); opacity: 1; }
          72% { opacity: 1; }
          100% { transform: translate3d(-112%, 28%, 0); opacity: 0.08; }
        }
        .t9-seal-lift {
          animation: t9SealLift 1.1s cubic-bezier(0.37, 0, 0.63, 1) forwards;
        }
        .t9-flap-r-open {
          animation: t9FlapRightOpen 3.25s cubic-bezier(0.37, 0, 0.63, 1) 0.3s forwards;
        }
        .t9-flap-ul-open {
          animation: t9FlapUpperLeftOpen 3.1s cubic-bezier(0.37, 0, 0.63, 1) 0.85s forwards;
        }
        .t9-flap-ll-open {
          animation: t9FlapLowerLeftOpen 3.1s cubic-bezier(0.37, 0, 0.63, 1) 0.85s forwards;
        }

        @keyframes t9KenBurns {
          0% { transform: scale(1.0) translate3d(0, 0, 0); }
          50% { transform: scale(1.07) translate3d(-1.2%, -0.8%, 0); }
          100% { transform: scale(1.0) translate3d(0, 0, 0); }
        }
        .editorial-kenburns {
          animation: t9KenBurns 14s ease-in-out infinite;
          will-change: transform;
        }
      `}</style>
    </div>
  );

  // Full-bleed edge-to-edge on mobile / Studio phone frame
  if (!isWideDesktop) {
    return (
      <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#181615]">
        {cardContent}
      </div>
    );
  }

  // Grand enlarged editorial cinema card floating over warm draped cream-linen flatlay on laptop/desktop
  return (
    <div
      className="fixed inset-0 w-full h-full overflow-hidden flex items-center justify-center p-2.5 sm:p-4"
      style={{
        backgroundColor: '#E8E1D5',
        backgroundImage: "url('/stage-bgs/template-09.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Subtle warm editorial vignette over linen stage */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at center, rgba(255,252,247,0.06) 0%, rgba(44,34,24,0.28) 100%)',
        }}
      />

      {/* Grand enlarged editorial laptop stage (nearly 2x wider than mobile, crisp luxury framing) */}
      <div
        className="relative z-10 overflow-hidden rounded-[22px] border-[2px] border-[#D8B872]/55 shadow-[0_32px_90px_rgba(24,18,12,0.52),0_10px_28px_rgba(24,18,12,0.28)]"
        style={{
          height: 'min(95dvh, 920px)',
          width: 'min(92vw, clamp(540px, 90dvh, 760px))',
        }}
      >
        {cardContent}
      </div>
    </div>
  );
}
