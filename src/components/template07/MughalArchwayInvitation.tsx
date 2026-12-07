'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface MughalEventItem {
  name: string;
  icon?: string;
  date: string;
  time: string;
  venue: string;
}

export interface MughalCustomState {
  firstName: string;
  secondName: string;
  joiner: string;
  names: string;
  cardLanguage: string;
  eyebrow: string;
  requestLine: string;
  headline: string;
  introLine: string;
  brideParents: string;
  groomParents: string;
  host: string;
  mainDate: string;
  mainTime: string;
  venueLabel: string;
  mainVenue: string;
  mainCity: string;
  mapUrl: string;
  eventsHeading: string;
  message: string;
  closingHeading: string;
  closingNote: string;
  rsvp: string;
  weddingDate: string;
  events: MughalEventItem[];
  audioSource: string;
  audioStart: number;
  audioEnd: number;
}

interface MughalArchwayInvitationProps {
  customState: MughalCustomState;
  viewMode: 'phone' | 'laptop';
  isStudio?: boolean;
  isMuted: boolean;
  isPlaying: boolean;
  onToggleSound: () => void;
  onUserInteractAudio: () => void;
  focusRequest?: {
    section?: string;
    field?: string;
    eventIndex?: number;
    nonce?: number;
  } | null;
  navRequest?: { dir: 'prev' | 'next'; nonce: number } | null;
}

type StagePhase = 'envelope' | 'opening' | 'dolly' | 'hero';

const ASSETS = {
  envelope: '/mughal-archway-assets/envelope-closed.webp',
  courtyard: '/mughal-archway-assets/courtyard-wide.webp',
  hero: '/mughal-archway-assets/archway-hero.webp',
  courtyardLaptop: '/mughal-archway-assets/courtyard-wide-laptop.webp',
  heroLaptop: '/mughal-archway-assets/archway-hero-wide.webp',
};

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const MONTHS = [
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
  'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
];

function parseDisplayDate(rawDate: string, isoFallback?: string) {
  const clean = String(rawDate || '').trim();
  const upper = clean.toUpperCase();

  let weekday = '';
  for (const wd of WEEKDAYS) {
    if (upper.includes(wd) || upper.includes(wd.slice(0, 3))) {
      weekday = wd;
      break;
    }
  }

  let month = '';
  let monthIndex = -1;
  for (let i = 0; i < MONTHS.length; i++) {
    const m = MONTHS[i];
    if (upper.includes(m) || new RegExp(`\\b${m.slice(0, 3)}\\b`).test(upper)) {
      month = m;
      monthIndex = i;
      break;
    }
  }

  const yearMatch = clean.match(/\b(20\d{2}|19\d{2})\b/);
  let year = yearMatch ? yearMatch[1] : '';

  // Support single day ("27", "27th") or range ("25 – 26")
  const withoutYear = year ? clean.replace(year, '') : clean;
  const rangeMatch = withoutYear.match(/\b(\d{1,2})\s*[–—-]\s*(\d{1,2})\b/);
  const singleDayMatch = withoutYear.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/i);
  let day = rangeMatch
    ? `${rangeMatch[1]}–${rangeMatch[2]}`
    : singleDayMatch
      ? singleDayMatch[1]
      : '';

  // Try JS Date calculation if weekday or pieces missing
  const numericDay = singleDayMatch ? Number(singleDayMatch[1]) : NaN;
  if ((!weekday || !month || !year || !day) && (isoFallback || (year && monthIndex >= 0 && Number.isFinite(numericDay)))) {
    const candidate =
      year && monthIndex >= 0 && Number.isFinite(numericDay)
        ? new Date(Number(year), monthIndex, numericDay)
        : new Date(isoFallback || clean);
    if (!Number.isNaN(candidate.getTime())) {
      if (!weekday) weekday = WEEKDAYS[candidate.getDay()];
      if (!year) year = String(candidate.getFullYear());
      if (!month) month = MONTHS[candidate.getMonth()];
      if (!day) day = String(candidate.getDate());
    }
  }

  return {
    weekday: weekday || 'WEDNESDAY',
    year: year || '2027',
    day: day || '27',
    month: month || 'JANUARY',
  };
}

function splitVenueLines(venue: string, city: string): string[] {
  const v = String(venue || '').trim();
  const c = String(city || '').trim();
  const lines: string[] = [];

  if (v) {
    if (v.includes('\n')) {
      v.split('\n').forEach((p) => {
        const t = p.trim();
        if (t) lines.push(t);
      });
    } else if (v.includes(',')) {
      v.split(',').forEach((p) => {
        const t = p.trim();
        if (t) lines.push(t);
      });
    } else {
      // Split gracefully like "AL ZAHIYA" / "WEDDING HALL"
      const words = v.split(/\s+/);
      if (words.length >= 4) {
        const mid = Math.ceil(words.length / 2);
        lines.push(words.slice(0, mid).join(' '));
        lines.push(words.slice(mid).join(' '));
      } else {
        lines.push(v);
      }
    }
  }

  if (c && !lines.some((l) => l.toLowerCase().includes(c.toLowerCase()))) {
    lines.push(c);
  }
  return lines.length > 0 ? lines.slice(0, 4) : ['AL ZAHIYA', 'WEDDING HALL', 'DUBAI'];
}

function formatParentBlock(raw: string, fallbackPrefix: string): string[] {
  const clean = String(raw || '').trim();
  if (!clean) return [];
  if (clean.includes('\n')) {
    return clean.split('\n').map((s) => s.trim()).filter(Boolean);
  }
  if (clean.includes('•')) {
    return clean.split('•').map((s) => s.trim()).filter(Boolean);
  }
  // If user typed "DAUGHTER OF MR. & MRS. MALIK ARSHAD NASEEM", wrap nicely into 2 balanced lines
  const upper = clean.toUpperCase();
  const m = upper.match(/^((?:DAUGHTER|SON)\s+OF\s+(?:MR\.?\s*&\s*MRS\.?|DR\.?\s*&\s*MRS\.?|SMT\.?\s*&\s*SHRI)?)\s+(.+)$/i);
  if (m) {
    return [m[1].trim(), m[2].trim()];
  }
  if (/^(daughter|son)\s+of/i.test(clean)) {
    return [clean];
  }
  return [fallbackPrefix, clean];
}

function isBismillahEyebrow(eyebrow: string): boolean {
  const e = String(eyebrow || '').trim().toLowerCase();
  return e.includes('bismillah') || e.includes('بسم') || e.includes('allah');
}

function buildMapsHref(mapUrl: string, venue: string, city: string): string {
  const clean = String(mapUrl || '').trim();
  if (clean && /^https?:\/\//i.test(clean)) return clean;
  const query = encodeURIComponent([venue, city].filter(Boolean).join(', ') || 'Al Zahiya Wedding Hall, Dubai');
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

const ScrollworkDivider: React.FC<{ mirrored?: boolean; wide?: boolean }> = ({
  mirrored = false,
  wide = false,
}) => (
  <svg
    viewBox="0 0 240 16"
    className={`ma-divider ${wide ? 'ma-divider--wide' : ''}`}
    style={mirrored ? { transform: 'scaleY(-1)' } : undefined}
    aria-hidden="true"
  >
    <path
      d="M10 8 H96 M144 8 H230"
      stroke="currentColor"
      strokeWidth="0.95"
      strokeLinecap="round"
      opacity="0.72"
    />
    <path
      d="M96 8 C103 8, 106 3.5, 112 3.5 C116 3.5, 118 6.5, 120 8 C122 6.5, 124 3.5, 128 3.5 C134 3.5, 137 8, 144 8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.05"
      strokeLinecap="round"
    />
    <path
      d="M111 10.5 C115 12.2, 118 11.2, 120 9.5 C122 11.2, 125 12.2, 129 10.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="0.85"
      strokeLinecap="round"
      opacity="0.78"
    />
    <circle cx="120" cy="8" r="1.4" fill="currentColor" opacity="0.85" />
    <circle cx="88" cy="8" r="0.9" fill="currentColor" opacity="0.6" />
    <circle cx="152" cy="8" r="0.9" fill="currentColor" opacity="0.6" />
  </svg>
);

const BismillahOrnament: React.FC = () => (
  <div className="ma-bismillah-wrap" aria-label="Bismillah">
    <svg viewBox="0 0 320 42" className="ma-bismillah-svg">
      {/* Tapered fine hairline side strokes matching the reference video */}
      <path
        d="M18 28 Q54 27 88 26.5 M232 26.5 Q266 27 302 28"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeLinecap="round"
        fill="none"
        opacity="0.68"
      />
      <path
        d="M52 31 Q74 30 96 29.5 M224 29.5 Q246 30 268 31"
        stroke="currentColor"
        strokeWidth="0.55"
        strokeLinecap="round"
        fill="none"
        opacity="0.45"
      />
      <text
        x="160"
        y="27"
        textAnchor="middle"
        fill="currentColor"
        fontFamily="'Amiri', 'Scheherazade New', Georgia, serif"
        fontSize="19"
        fontWeight="400"
        letterSpacing="0.4"
      >
        بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ
      </text>
    </svg>
  </div>
);

const PETALS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${8 + ((i * 6.7) % 84)}%`,
  size: 7 + (i % 4) * 2.5,
  dur: `${11 + (i % 5) * 2.4}s`,
  delay: `${-(i * 1.35)}s`,
  drift: `${(i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 9)}px`,
  tone: i % 3 === 0 ? '#f4d3d0' : i % 3 === 1 ? '#fae4d8' : '#e8b9b4',
}));

const SPARKLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${12 + ((i * 5.3) % 76)}%`,
  top: `${10 + ((i * 7.9) % 58)}%`,
  size: 2 + (i % 3) * 1.1,
  dur: `${3.2 + (i % 4) * 0.9}s`,
  delay: `${-(i * 0.45)}s`,
}));

// Positions tuned precisely to the chandelier & 6 hanging lanterns + 2 column niches + floor lanterns in archway-hero.webp
const LANTERN_GLOWS = [
  { left: '50%', top: '14.5%', size: '24cqw', opacity: 0.36, delay: '0s' },     // Central crystal chandelier
  { left: '32.5%', top: '20.2%', size: '9.5cqw', opacity: 0.42, delay: '0.4s' }, // Inner left lantern
  { left: '26.2%', top: '24.6%', size: '11cqw', opacity: 0.44, delay: '0.9s' },  // Mid left lantern
  { left: '19.8%', top: '31.2%', size: '11cqw', opacity: 0.40, delay: '1.4s' },  // Outer left lantern
  { left: '67.6%', top: '20.2%', size: '9.5cqw', opacity: 0.42, delay: '0.7s' }, // Inner right lantern
  { left: '74.1%', top: '24.6%', size: '11cqw', opacity: 0.44, delay: '1.2s' },  // Mid right lantern
  { left: '80.1%', top: '31.2%', size: '11cqw', opacity: 0.40, delay: '0.2s' },  // Outer right lantern
  { left: '3.2%', top: '44.2%', size: '10cqw', opacity: 0.38, delay: '1.1s' },   // Left pillar niche
  { left: '96.8%', top: '44.2%', size: '10cqw', opacity: 0.38, delay: '0.5s' },  // Right pillar niche
  { left: '16.5%', top: '75.5%', size: '14cqw', opacity: 0.35, delay: '0.8s' },  // Floor brass lantern
];

export default function MughalArchwayInvitation({
  customState,
  viewMode,
  isStudio = false,
  isMuted,
  isPlaying,
  onToggleSound,
  onUserInteractAudio,
  focusRequest,
  navRequest,
}: MughalArchwayInvitationProps) {
  const [phase, setPhase] = useState<StagePhase>(isStudio ? 'hero' : 'envelope');
  const [activeCard, setActiveCard] = useState<number>(0);
  const [cardAnimKey, setCardAnimKey] = useState<number>(1);
  const [cardExiting, setCardExiting] = useState<boolean>(false);
  const [freshFromDolly, setFreshFromDolly] = useState<boolean>(false);
  const [bloomActive, setBloomActive] = useState<boolean>(false);
  const [autoAdvanceEnabled, setAutoAdvanceEnabled] = useState<boolean>(!isStudio);

  const timersRef = useRef<number[]>([]);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const hasEvents = Array.isArray(customState.events) && customState.events.length > 0;
  const totalCards = hasEvents ? 3 : 2;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  // Preload high-res WebP assets immediately so Act 1 -> Act 2 -> Act 3 transitions have zero flicker
  useEffect(() => {
    const list =
      viewMode === 'laptop'
        ? [ASSETS.envelope, ASSETS.courtyardLaptop, ASSETS.heroLaptop]
        : [ASSETS.envelope, ASSETS.courtyard, ASSETS.hero];
    list.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [viewMode]);

  const triggerEnvelopeOpen = useCallback(() => {
    if (phase !== 'envelope') return;
    onUserInteractAudio();
    clearTimers();
    setPhase('opening');
    setAutoAdvanceEnabled(true);

    // 1.55s: Flap hinged open & invitation card pulled cleanly out -> enter Act 2 Wide Courtyard Dolly
    timersRef.current.push(
      window.setTimeout(() => {
        setPhase('dolly');
      }, 1520)
    );

    // 3.10s: Swell warm creamy-gold lens-bloom Gaussian glow at peak of dolly push-in
    timersRef.current.push(
      window.setTimeout(() => {
        setBloomActive(true);
      }, 3050)
    );

    // 3.55s: Cross-dissolve cleanly into Locked Mughal Archway Hero + 1-by-1 reveal starts AFTER bloom clears
    timersRef.current.push(
      window.setTimeout(() => {
        setFreshFromDolly(true);
        setCardExiting(false);
        setPhase('hero');
        setActiveCard(0);
        setCardAnimKey((k) => k + 1);
      }, 3520)
    );

    // 4.10s: Dissolve golden lens-bloom away leaving razor-sharp hero archway before line 1 fades in
    timersRef.current.push(
      window.setTimeout(() => {
        setBloomActive(false);
      }, 4080)
    );
  }, [phase, onUserInteractAudio, clearTimers]);

  const replayIntro = useCallback(() => {
    clearTimers();
    setBloomActive(false);
    setCardExiting(false);
    setFreshFromDolly(false);
    setActiveCard(0);
    setPhase('envelope');
  }, [clearTimers]);

  const goCard = useCallback(
    (nextIdx: number, manual = true) => {
      if (manual) setAutoAdvanceEnabled(false);
      setFreshFromDolly(false);
      const bounded = ((nextIdx % totalCards) + totalCards) % totalCards;
      setCardExiting(true);
      window.setTimeout(() => {
        setActiveCard(bounded);
        setCardAnimKey((k) => k + 1);
        setCardExiting(false);
      }, manual ? 220 : 480);
    },
    [totalCards]
  );

  // Automatic gentle cross-fade across cards after every single line finishes its 1-by-1 reveal
  useEffect(() => {
    if (phase !== 'hero' || !autoAdvanceEnabled || isStudio) return;
    if (activeCard >= totalCards - 1) return;
    const holdMs =
      activeCard === 0
        ? (freshFromDolly ? 8900 : 8100)
        : activeCard === 1
          ? 7800
          : 6800;
    const id = window.setTimeout(() => {
      setFreshFromDolly(false);
      setCardExiting(true);
      timersRef.current.push(
        window.setTimeout(() => {
          setActiveCard((prev) => Math.min(prev + 1, totalCards - 1));
          setCardAnimKey((k) => k + 1);
          setCardExiting(false);
        }, 480)
      );
    }, holdMs);
    return () => window.clearTimeout(id);
  }, [phase, activeCard, autoAdvanceEnabled, isStudio, totalCards, freshFromDolly]);

  // Respond to external LiveDemoModal prev/next controls
  useEffect(() => {
    if (!navRequest) return;
    if (phase === 'envelope') {
      triggerEnvelopeOpen();
      return;
    }
    if (phase === 'hero') {
      goCard(navRequest.dir === 'next' ? activeCard + 1 : activeCard - 1, true);
    }
  }, [navRequest]); // eslint-disable-line react-hooks/exhaustive-deps

  // Respond to Studio live-editing section focus
  useEffect(() => {
    if (!focusRequest) return;
    clearTimers();
    setBloomActive(false);
    setPhase('hero');
    setAutoAdvanceEnabled(false);
    const sec = String(focusRequest.section || focusRequest.field || '').toLowerCase();
    if (sec.includes('event') || sec.includes('schedule') || sec.includes('itinerary')) {
      if (hasEvents) goCard(2, true);
    } else if (
      sec.includes('date') ||
      sec.includes('time') ||
      sec.includes('venue') ||
      sec.includes('city') ||
      sec.includes('map') ||
      sec.includes('when_where') ||
      sec.includes('details')
    ) {
      goCard(1, true);
    } else {
      goCard(0, true);
    }
  }, [focusRequest]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === 'envelope' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        triggerEnvelopeOpen();
        return;
      }
      if (phase !== 'hero') return;
      if (e.key === 'ArrowRight') goCard(activeCard + 1, true);
      if (e.key === 'ArrowLeft') goCard(activeCard - 1, true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, activeCard, goCard, triggerEnvelopeOpen]);

  const parsedDate = useMemo(
    () => parseDisplayDate(customState.mainDate, customState.weddingDate),
    [customState.mainDate, customState.weddingDate]
  );

  const venueLines = useMemo(
    () => splitVenueLines(customState.mainVenue, customState.mainCity),
    [customState.mainVenue, customState.mainCity]
  );

  const firstParentLines = useMemo(
    () => formatParentBlock(customState.brideParents, 'DAUGHTER OF MR. & MRS.'),
    [customState.brideParents]
  );

  const secondParentLines = useMemo(
    () => formatParentBlock(customState.groomParents, 'SON OF MR. & MRS.'),
    [customState.groomParents]
  );

  const showEyebrow = String(customState.eyebrow || '').trim().length > 0;
  const showBismillah = showEyebrow && isBismillahEyebrow(customState.eyebrow);
  const requestLines = useMemo(
    () =>
      String(customState.requestLine ?? '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    [customState.requestLine]
  );
  const mapsHref = buildMapsHref(customState.mapUrl, customState.mainVenue, customState.mainCity);

  const onPointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a')) return;
    touchStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!touchStartRef.current) return;
    const dx = e.clientX - touchStartRef.current.x;
    const dy = e.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (phase === 'hero' && Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
      goCard(dx < 0 ? activeCard + 1 : activeCard - 1, true);
    }
  };

  const isPhone = viewMode === 'phone';
  const courtyardImg = isPhone ? ASSETS.courtyard : ASSETS.courtyardLaptop;
  const heroImg = isPhone ? ASSETS.hero : ASSETS.heroLaptop;
  const cardLabels = hasEvents
    ? ['Invitation', 'Date & Venue', 'Celebrations']
    : ['Invitation', 'Date & Venue'];

  return (
    <div className={`ma-viewport ${isPhone ? 'ma-viewport--phone' : 'ma-viewport--laptop'}`}>
      <style>{MUGHAL_ARCHWAY_CSS}</style>

      {/* Soft warm blurred royal backdrop for desktop/laptop framing */}
      {!isPhone && (
        <div className="ma-ambient-bg" aria-hidden="true">
          <img
            src={phase === 'envelope' ? ASSETS.envelope : heroImg}
            alt=""
            className="ma-ambient-img"
          />
          <div className="ma-ambient-veil" />
        </div>
      )}

      {/* Main Royal Invitation Stage (9:16 full-bleed on phone, grand wide 3:4 portico on laptop) */}
      <main
        className={`ma-stage ${isPhone ? 'ma-stage--phone' : 'ma-stage--laptop'}`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        {/* ============================================================
            ACT 1: EMBOSSED FLORAL DAMASK ENVELOPE + 3D FLAP & PULL-OUT
            ============================================================ */}
        {(phase === 'envelope' || phase === 'opening') && (
          <section
            className={`ma-envelope-scene ${phase === 'opening' ? 'is-opening' : ''}`}
            onClick={phase === 'envelope' ? triggerEnvelopeOpen : undefined}
            role="button"
            tabIndex={0}
            aria-label="Open Royal Wedding Envelope"
          >
            {/* Wide laptop luxury champagne damask tabletop behind the centered tactile envelope */}
            {!isPhone && <div className="ma-env-desk" aria-hidden="true" />}

            {/* Physical 9:16 Embossed Envelope Frame (100% full-bleed on phone, elevated full-height royal envelope on laptop) */}
            <div className="ma-env-folio">
              {/* Inner Champagne Silk Envelope Interior */}
              <div className="ma-env-interior" aria-hidden="true" />

              {/* Tucked Inner Invitation Card (slides out of pocket & expands to full-bleed) */}
              <div className="ma-env-card-wrap">
                <img src={courtyardImg} alt="Palace Courtyard Invitation" className="ma-env-card-img" />
                <div className="ma-env-card-sheen" />
              </div>

              {/* Bottom Embossed Envelope Pocket (clipped cleanly along exact 32.8% -> 51.6% seam) */}
              <div className="ma-env-pocket" aria-hidden="true">
                <img src={ASSETS.envelope} alt="" className="ma-env-art" />
                <div className="ma-env-pocket-shadow" />
              </div>

              {/* Top Triangular Scalloped Mughal Flap (hinges open in real 3D rotateX) */}
              <div className="ma-env-flap-pivot" aria-hidden="true">
                <div className="ma-env-flap-face">
                  <img src={ASSETS.envelope} alt="" className="ma-env-art" />
                </div>
                <div className="ma-env-flap-back" />
              </div>

              {/* Center 3D Bronze Rose Wax Seal (exact pixel-aligned medallion + breathing golden halo) */}
              <div className="ma-env-seal-layer" aria-hidden="true">
                <div className="ma-env-seal-halo" />
                <img src={ASSETS.envelope} alt="" className="ma-env-art ma-env-seal-clip" />
              </div>

              {/* Subtle luxury ambient sheen over closed envelope */}
              <div className="ma-env-ambient-sheen" aria-hidden="true" />

              {/* Delicate minimal invitation prompt below seal */}
              {phase === 'envelope' && (
                <div className="ma-env-cta">
                  <span className="ma-env-cta-line" />
                  <span className="ma-env-cta-text">TAP SEAL TO OPEN</span>
                  <span className="ma-env-cta-line" />
                </div>
              )}
            </div>
          </section>
        )}

        {/* ============================================================
            ACT 2: WIDE COURTYARD FORWARD CAMERA DOLLY PUSH-IN
            ============================================================ */}
        {phase === 'dolly' && (
          <section className="ma-dolly-scene" aria-hidden="true">
            <img src={courtyardImg} alt="Entering Mughal Palace Courtyard" className="ma-dolly-img" />
            <div className="ma-dolly-vignette" />
          </section>
        )}

        {/* ============================================================
            ACT 3 & 4: LOCKED MUGHAL ARCHWAY HERO + LIVE SKY CARDS
            ============================================================ */}
        {phase === 'hero' && (
          <section className="ma-hero-scene">
            {/* Hero Mughal Archway Artwork */}
            <img
              src={heroImg}
              alt="Royal Mughal Palace Archway"
              className="ma-hero-art"
            />

            {/* Living Lantern & Chandelier Warm Candlelight Halos */}
            <div className="ma-lantern-layer" aria-hidden="true">
              {LANTERN_GLOWS.map((g, idx) => {
                const rawX = parseFloat(g.left);
                const mappedX = isPhone ? g.left : `${(11.905 + rawX * 0.7619).toFixed(2)}%`;
                return (
                  <span
                    key={idx}
                    className="ma-lantern-glow"
                    style={{
                      left: mappedX,
                      top: g.top,
                      width: g.size,
                      height: g.size,
                      animationDelay: g.delay,
                      ['--base-op' as string]: g.opacity,
                    }}
                  />
                );
              })}
            </div>

            {/* Subtle Reflection Pool Water Shimmer */}
            <div className="ma-water-shimmer" aria-hidden="true" />

            {/* Drifting Blush Rose Petals & Microscopic Golden Fairy Dust */}
            <div className="ma-atmosphere-layer" aria-hidden="true">
              {PETALS.map((p) => (
                <span
                  key={p.id}
                  className="ma-petal"
                  style={{
                    left: p.left,
                    width: `${p.size}px`,
                    height: `${p.size * 0.68}px`,
                    backgroundColor: p.tone,
                    animationDuration: p.dur,
                    animationDelay: p.delay,
                    ['--drift' as string]: p.drift,
                  }}
                />
              ))}
              {SPARKLES.map((s) => (
                <span
                  key={s.id}
                  className="ma-sparkle"
                  style={{
                    left: s.left,
                    top: s.top,
                    width: `${s.size}px`,
                    height: `${s.size}px`,
                    animationDuration: s.dur,
                    animationDelay: s.delay,
                  }}
                />
              ))}
            </div>

            {/* ========================================================
                CENTER ARCHWAY SKY TYPOGRAPHY STAGE (Zero card box!)
                Every line reveals smoothly 1 by 1
                ======================================================== */}
            <div
              className={`ma-sky-canvas ${cardExiting ? 'is-exiting' : ''} ${isStudio ? 'is-studio' : ''} ${freshFromDolly ? 'from-dolly' : ''}`}
              key={`card-${activeCard}-${cardAnimKey}`}
            >
              {/* CARD 0 (ACT 3): Exact Pinterest Couple & Parents — 1 by 1 Reveal */}
              {activeCard === 0 && (
                <div className="ma-card ma-card-couple">
                  {showEyebrow && (
                    <div className="ma-step ma-s1">
                      {showBismillah ? (
                        <BismillahOrnament />
                      ) : (
                        <div className="ma-custom-eyebrow">
                          <ScrollworkDivider />
                          <span>{customState.eyebrow}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {requestLines.length > 0 && (
                    <p className="ma-request-lines ma-step ma-s2">
                      {requestLines.map((line, i) => (
                        <React.Fragment key={i}>
                          {i > 0 && <br />}
                          {line}
                        </React.Fragment>
                      ))}
                    </p>
                  )}

                  {String(customState.headline || '').trim() && (
                    <h1 className="ma-ceremony-script ma-step ma-s3">
                      {customState.headline}
                    </h1>
                  )}

                  <div className="ma-couple-block">
                    {String(customState.joiner || '').trim() && (
                      <span className="ma-amp-watermark ma-step ma-s6" aria-hidden="true">
                        {customState.joiner}
                      </span>
                    )}

                    {String(customState.introLine || '').trim() && (
                      <p className="ma-beloved-line ma-step ma-s4">{customState.introLine}</p>
                    )}

                    <h2 className="ma-person-name ma-step ma-s5">
                      {customState.firstName || 'SHANAYA ARSHAD'}
                    </h2>

                    {firstParentLines.length > 0 && (
                      <div className="ma-parents-block ma-step ma-s6">
                        {firstParentLines.map((line, i) => (
                          <p key={i} className="ma-parent-line">
                            {line}
                          </p>
                        ))}
                      </div>
                    )}

                    <div className="ma-second-person-wrap ma-step ma-s7">
                      <h2 className="ma-person-name">
                        {customState.secondName || 'FARAN SUHAIL'}
                      </h2>
                    </div>

                    {secondParentLines.length > 0 && (
                      <div className="ma-parents-block ma-step ma-s8">
                        {secondParentLines.map((line, i) => (
                          <p key={i} className="ma-parent-line">
                            {line}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CARD 1 (ACT 4): Exact Pinterest Date, Time & Venue — 1 by 1 Reveal */}
              {activeCard === 1 && (
                <div className="ma-card ma-card-date">
                  <div className="ma-date-top ma-step ma-s1">
                    <ScrollworkDivider wide />
                    <p className="ma-weekday">{parsedDate.weekday}</p>
                    <ScrollworkDivider mirrored wide />
                  </div>

                  <div className="ma-date-center">
                    <p className="ma-year ma-step ma-s2">{parsedDate.year}</p>
                    <p className="ma-day-num ma-step ma-s3">{parsedDate.day}</p>
                    <p className="ma-month ma-step ma-s4">{parsedDate.month}</p>
                  </div>

                  <div className="ma-time-wrap ma-step ma-s5">
                    <ScrollworkDivider />
                    <p className="ma-time-text">{customState.mainTime || '6:30 PM'}</p>
                    <ScrollworkDivider mirrored />
                  </div>

                  <div className="ma-venue-wrap">
                    {String(customState.venueLabel ?? 'VENUE:').trim() && (
                      <p className="ma-venue-label ma-step ma-s6">
                        {customState.venueLabel || 'VENUE:'}
                      </p>
                    )}
                    <div className="ma-venue-lines ma-step ma-s7">
                      {venueLines.map((line, idx) => (
                        <p key={idx} className="ma-venue-line">
                          {line}
                        </p>
                      ))}
                    </div>
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ma-sky-pill ma-step ma-s8"
                    >
                      GET DIRECTIONS
                    </a>
                  </div>
                </div>
              )}

              {/* CARD 2: Celebrations Itinerary — 1 by 1 Reveal */}
              {hasEvents && activeCard === 2 && (
                <div className="ma-card ma-card-events">
                  <div className="ma-step ma-s1">
                    <ScrollworkDivider wide />
                    <h2 className="ma-events-script">
                      {customState.eventsHeading || 'Celebrations'}
                    </h2>
                    <ScrollworkDivider mirrored />
                  </div>

                  <div className="ma-events-list">
                    {customState.events.slice(0, 4).map((ev, idx) => (
                      <div key={idx} className={`ma-event-row ma-step ma-s${idx + 2}`}>
                        <p className="ma-event-name">{ev.name}</p>
                        <p className="ma-event-meta">
                          {ev.date}
                          {ev.time ? `  •  ${ev.time}` : ''}
                        </p>
                        {ev.venue && <p className="ma-event-venue">{ev.venue}</p>}
                        {idx < Math.min(customState.events.length, 4) - 1 && (
                          <span className="ma-event-sep" aria-hidden="true" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Subtle Edge Chevrons for Manual Navigation */}
            <button
              type="button"
              className="ma-nav-arrow ma-nav-arrow--left"
              onClick={() => goCard(activeCard - 1, true)}
              aria-label="Previous card"
            >
              ‹
            </button>
            <button
              type="button"
              className="ma-nav-arrow ma-nav-arrow--right"
              onClick={() => goCard(activeCard + 1, true)}
              aria-label="Next card"
            >
              ›
            </button>

            {/* Minimal Bottom Progress Dots (discreetly resting at bottom edge) */}
            <nav className="ma-dots" aria-label="Invitation slides">
              {cardLabels.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => goCard(idx, true)}
                  aria-label={label}
                  title={label}
                  className={`ma-dot ${activeCard === idx ? 'is-active' : ''}`}
                />
              ))}
            </nav>
          </section>
        )}

        {/* Warm Creamy-Gold Gaussian Lens-Bloom Crossfade Curtain (Act 2 -> Act 3) */}
        <div
          className={`ma-bloom-curtain ${bloomActive ? 'is-blooming' : ''}`}
          aria-hidden="true"
        />

        {/* Top Utility Controls: Replay Envelope (in hero) & Music Toggle */}
        <div className="ma-top-controls">
          {phase === 'hero' ? (
            <button
              type="button"
              onClick={replayIntro}
              className="ma-icon-pill"
              title="Replay Envelope Reveal"
              aria-label="Replay Envelope Reveal"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              {isStudio && <span className="ma-pill-label">Envelope</span>}
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onToggleSound}
            className="ma-icon-pill"
            title={isMuted || !isPlaying ? 'Play Royal Music' : 'Mute Music'}
            aria-label={isMuted || !isPlaying ? 'Play Royal Music' : 'Mute Music'}
          >
            {isMuted || !isPlaying ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
          </button>
        </div>
      </main>
    </div>
  );
}

const MUGHAL_ARCHWAY_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cinzel:wght@400;500;600&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500&family=Great+Vibes&family=Montserrat:wght@300;400;500&display=swap');

@font-face {
  font-family: 'Great Vibes Local';
  src: url('/fonts/GreatVibes-Regular.ttf') format('truetype');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'Cormorant Local';
  src: url('/fonts/CormorantGaramond-Regular.ttf') format('truetype');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'Cormorant Local';
  src: url('/fonts/CormorantGaramond-SemiBold.ttf') format('truetype');
  font-weight: 600;
  font-style: normal;
  font-display: swap;
}

.ma-viewport {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ede1d3;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.ma-viewport--laptop {
  background: #2b1f1a;
}

.ma-ambient-bg {
  position: absolute;
  inset: -40px;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.ma-ambient-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(34px) saturate(0.95) brightness(0.74);
  transform: scale(1.08);
  transition: opacity 0.8s ease;
}

.ma-ambient-veil {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 42%, rgba(246, 226, 206, 0.28) 0%, rgba(44, 29, 23, 0.68) 78%);
}

.ma-stage {
  position: relative;
  z-index: 2;
  overflow: hidden;
  background: #efe3d5;
  container-type: size;
  --u: min(1cqw, 0.5625cqh);
}

.ma-stage--phone {
  width: 100%;
  height: 100%;
}

.ma-stage--laptop {
  width: min(92vw, clamp(560px, 78dvh, 760px));
  height: min(97dvh, 1020px);
  --u: min(0.762cqw, 0.56cqh);
  border-radius: 22px;
  box-shadow:
    0 32px 86px rgba(24, 14, 10, 0.58),
    0 0 0 1px rgba(235, 208, 174, 0.45),
    inset 0 0 0 1px rgba(255, 248, 238, 0.28);
}

/* ================================================================
   ACT 1: EMBOSSED FLORAL DAMASK ENVELOPE + 3D FLAP + CARD PULL-OUT
   ================================================================ */
.ma-envelope-scene {
  position: absolute;
  inset: 0;
  cursor: pointer;
  overflow: hidden;
  background: #e9dac9;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ma-env-desk {
  position: absolute;
  inset: 0;
  z-index: 0;
  background:
    radial-gradient(ellipse at 50% 44%, #f4e8d9 0%, #dfccb7 56%, #cbb399 100%);
  box-shadow: inset 0 0 90px rgba(82, 52, 36, 0.24);
}

.ma-env-desk::after {
  content: '';
  position: absolute;
  inset: 14px;
  border-radius: 14px;
  border: 1px solid rgba(176, 134, 102, 0.36);
  pointer-events: none;
}

.ma-env-folio {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  perspective: 1400px;
  perspective-origin: 50% 24%;
  overflow: hidden;
}

.ma-stage--laptop .ma-env-folio {
  width: auto;
  height: 95.5%;
  aspect-ratio: 768 / 1376;
  max-width: 92%;
  border-radius: 14px;
  box-shadow:
    0 24px 64px rgba(56, 34, 22, 0.34),
    0 0 0 1px rgba(202, 166, 132, 0.55);
  transition: width 0.72s cubic-bezier(0.22, 1, 0.36, 1) 0.58s, height 0.72s cubic-bezier(0.22, 1, 0.36, 1) 0.58s, border-radius 0.72s ease 0.58s;
}

.ma-stage--laptop .ma-envelope-scene.is-opening .ma-env-folio {
  width: 100%;
  height: 100%;
  max-width: 100%;
  border-radius: 0;
}

.ma-env-interior {
  position: absolute;
  inset: 0;
  z-index: 1;
  background:
    radial-gradient(ellipse at 50% 28%, #f8efe4 0%, #e4cfb9 58%, #cfb499 100%);
  box-shadow: inset 0 24px 54px rgba(84, 52, 36, 0.28);
}

.ma-env-art {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
  pointer-events: none;
}

/* Inner Palace Courtyard Card tucked inside the envelope pocket */
.ma-env-card-wrap {
  position: absolute;
  inset: 0;
  z-index: 2;
  transform: translateY(8%) scale(0.84);
  opacity: 0;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 14px 40px rgba(68, 42, 28, 0.34), 0 0 0 1.5px rgba(212, 182, 142, 0.65);
  transition: transform 0.92s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease, border-radius 0.7s ease;
}

.ma-env-card-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.ma-env-card-sheen {
  position: absolute;
  inset: 0;
  background: linear-gradient(125deg, transparent 22%, rgba(255, 248, 236, 0.32) 48%, transparent 72%);
  pointer-events: none;
}

.ma-envelope-scene.is-opening .ma-env-card-wrap {
  animation: maCardPullOut 1.48s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

@keyframes maCardPullOut {
  0% {
    opacity: 0;
    transform: translateY(10%) scale(0.84);
    z-index: 2;
    border-radius: 12px;
  }
  26% {
    opacity: 1;
    transform: translateY(6%) scale(0.85);
    z-index: 2;
    border-radius: 12px;
  }
  58% {
    opacity: 1;
    transform: translateY(-13%) scale(0.90);
    z-index: 2;
    border-radius: 10px;
  }
  72% {
    opacity: 1;
    transform: translateY(-6%) scale(0.95);
    z-index: 6;
    border-radius: 6px;
  }
  100% {
    opacity: 1;
    transform: translateY(0%) scale(1.0);
    z-index: 6;
    border-radius: 0px;
  }
}

/* Bottom Embossed Envelope Pocket (exact sub-pixel match at 32.8% -> 51.6%) */
.ma-env-pocket {
  position: absolute;
  inset: 0;
  z-index: 3;
  clip-path: polygon(0% 32.8%, 50% 51.6%, 100% 32.8%, 100% 100%, 0% 100%);
  transition: transform 0.85s cubic-bezier(0.4, 0, 0.2, 1) 0.62s, opacity 0.55s ease 0.88s;
  will-change: transform, opacity;
}

.ma-env-pocket-shadow {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(84, 52, 36, 0.16) 32%, transparent 56%);
  opacity: 0;
  transition: opacity 0.4s ease 0.2s;
  pointer-events: none;
}

.ma-envelope-scene.is-opening .ma-env-pocket {
  transform: translateY(34%);
  opacity: 0;
}

.ma-envelope-scene.is-opening .ma-env-pocket-shadow {
  opacity: 1;
}

/* Top Triangular Scalloped Mughal Flap */
.ma-env-flap-pivot {
  position: absolute;
  inset: 0;
  z-index: 4;
  transform-origin: 50% 0%;
  transform-style: preserve-3d;
  transition: transform 0.86s cubic-bezier(0.32, 0.04, 0.18, 1) 0.16s, opacity 0.35s ease 0.92s;
  will-change: transform, opacity;
}

.ma-env-flap-face {
  position: absolute;
  inset: 0;
  clip-path: polygon(0% 0%, 100% 0%, 100% 32.95%, 50% 51.8%, 0% 32.95%);
  backface-visibility: hidden;
  filter: drop-shadow(0 6px 12px rgba(72, 46, 32, 0.18));
}

.ma-env-flap-back {
  position: absolute;
  inset: 0;
  clip-path: polygon(0% 0%, 100% 0%, 100% 32.95%, 50% 51.8%, 0% 32.95%);
  background: linear-gradient(180deg, #e7d5c2 0%, #f4eadf 100%);
  transform: rotateX(180deg);
  backface-visibility: hidden;
}

.ma-envelope-scene.is-opening .ma-env-flap-pivot {
  transform: rotateX(162deg);
  opacity: 0;
}

/* Exact Pixel-Aligned 3D Bronze Rose Wax Seal Medallion */
.ma-env-seal-layer {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.34s ease, filter 0.3s ease;
  transform-origin: 50% 50.75%;
}

.ma-env-seal-clip {
  clip-path: ellipse(14.3% 8.1% at 50% 50.75%);
}

.ma-env-seal-halo {
  position: absolute;
  left: 50%;
  top: 50.75%;
  width: 31%;
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 999px;
  border: 1.5px solid rgba(196, 152, 108, 0.62);
  box-shadow: 0 0 26px rgba(214, 168, 114, 0.45), inset 0 0 18px rgba(255, 240, 214, 0.35);
  animation: maSealPulse 2.6s ease-in-out infinite;
}

@keyframes maSealPulse {
  0%, 100% {
    transform: translate(-50%, -50%) scale(0.95);
    opacity: 0.42;
  }
  50% {
    transform: translate(-50%, -50%) scale(1.07);
    opacity: 0.92;
  }
}

.ma-envelope-scene.is-opening .ma-env-seal-layer {
  transform: scale(1.16);
  filter: brightness(1.22);
  opacity: 0;
}

.ma-env-ambient-sheen {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  background: linear-gradient(115deg, transparent 28%, rgba(255, 249, 240, 0.22) 48%, transparent 66%);
  background-size: 260% 100%;
  animation: maSheenGlide 6.5s ease-in-out infinite;
}

@keyframes maSheenGlide {
  0% { background-position: 140% 0; }
  100% { background-position: -140% 0; }
}

.ma-envelope-scene.is-opening .ma-env-ambient-sheen {
  opacity: 0;
}

.ma-env-cta {
  position: absolute;
  left: 50%;
  bottom: 7.5%;
  transform: translateX(-50%);
  z-index: 6;
  display: flex;
  align-items: center;
  gap: calc(2.2 * var(--u));
  padding: calc(1.5 * var(--u)) calc(4.2 * var(--u));
  border-radius: 999px;
  background: rgba(246, 236, 224, 0.84);
  border: 1px solid rgba(176, 134, 102, 0.48);
  box-shadow: 0 8px 24px rgba(82, 52, 36, 0.14);
  backdrop-filter: blur(8px);
  animation: maCtaFloat 2.8s ease-in-out infinite;
}

.ma-env-cta-text {
  font-family: 'Montserrat', sans-serif;
  font-size: calc(2.15 * var(--u));
  font-weight: 500;
  letter-spacing: 0.24em;
  color: #6d4c42;
  white-space: nowrap;
}

.ma-env-cta-line {
  width: calc(3.2 * var(--u));
  height: 1px;
  background: rgba(148, 102, 86, 0.55);
}

@keyframes maCtaFloat {
  0%, 100% { transform: translate(-50%, 0); }
  50% { transform: translate(-50%, -3px); }
}

/* ================================================================
   ACT 2: WIDE PALACE COURTYARD FORWARD CAMERA DOLLY + GOLDEN BLOOM
   ================================================================ */
.ma-dolly-scene {
  position: absolute;
  inset: 0;
  z-index: 3;
  overflow: hidden;
  background: #f5e6d6;
}

.ma-dolly-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  transform-origin: 50% 48%;
  animation: maForwardDolly 2.18s cubic-bezier(0.32, 0.02, 0.42, 1) forwards;
  will-change: transform, filter;
}

@keyframes maForwardDolly {
  0% {
    transform: scale(1.0) translateY(0%);
    filter: blur(0px) brightness(1.0);
  }
  68% {
    transform: scale(1.22) translateY(-2.4%);
    filter: blur(0.6px) brightness(1.04);
  }
  100% {
    transform: scale(1.36) translateY(-4.5%);
    filter: blur(8px) brightness(1.16);
  }
}

.ma-dolly-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(circle at 50% 44%, transparent 55%, rgba(80, 50, 34, 0.16) 100%);
}

/* Warm Creamy-Gold Lens-Bloom Crossfade Curtain */
.ma-bloom-curtain {
  position: absolute;
  inset: 0;
  z-index: 25;
  pointer-events: none;
  opacity: 0;
  background: radial-gradient(circle at 50% 44%, #fffaf0 0%, #f8e5cc 46%, #ebd0b4 100%);
  transition: opacity 0.58s cubic-bezier(0.35, 0, 0.25, 1);
}

.ma-bloom-curtain.is-blooming {
  opacity: 0.94;
}

/* ================================================================
   ACT 3 & 4: LOCKED MUGHAL ARCHWAY HERO + LIVING ATMOSPHERE
   ================================================================ */
.ma-hero-scene {
  position: absolute;
  inset: 0;
  z-index: 4;
  overflow: hidden;
  animation: maHeroSettle 0.95s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

@keyframes maHeroSettle {
  0% {
    transform: scale(1.06);
    filter: blur(4px) brightness(1.08);
  }
  100% {
    transform: scale(1.0);
    filter: blur(0px) brightness(1.0);
  }
}

.ma-hero-art {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
  pointer-events: none;
}

/* Warm Candlelight & Chandelier Halos */
.ma-lantern-layer {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  mix-blend-mode: screen;
}

.ma-lantern-glow {
  position: absolute;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 224, 154, 0.9) 0%, rgba(255, 192, 102, 0.36) 44%, transparent 72%);
  opacity: var(--base-op, 0.38);
  animation: maCandleBreath 3.6s ease-in-out infinite alternate;
}

@keyframes maCandleBreath {
  0% {
    transform: translate(-50%, -50%) scale(0.92);
    opacity: calc(var(--base-op, 0.38) * 0.72);
  }
  50% {
    transform: translate(-50%, -50%) scale(1.06);
    opacity: calc(var(--base-op, 0.38) * 1.12);
  }
  100% {
    transform: translate(-50%, -50%) scale(0.97);
    opacity: calc(var(--base-op, 0.38) * 0.88);
  }
}

/* Soft Water Shimmer over the Twilight Reflection Pool */
.ma-water-shimmer {
  position: absolute;
  left: 22%;
  top: 68.5%;
  width: 44%;
  height: 9.5%;
  z-index: 5;
  pointer-events: none;
  mix-blend-mode: soft-light;
  background: repeating-linear-gradient(
    180deg,
    rgba(255, 238, 206, 0.36) 0px,
    rgba(255, 238, 206, 0.04) 2px,
    transparent 5px
  );
  mask-image: radial-gradient(ellipse at 50% 50%, black 35%, transparent 76%);
  -webkit-mask-image: radial-gradient(ellipse at 50% 50%, black 35%, transparent 76%);
  animation: maWaterRipple 4.8s ease-in-out infinite alternate;
}

@keyframes maWaterRipple {
  0% { opacity: 0.25; transform: translateY(0px) scaleX(0.98); }
  100% { opacity: 0.62; transform: translateY(1.5px) scaleX(1.03); }
}

/* Floating Rose Petals & Fairy-Dust Motes */
.ma-atmosphere-layer {
  position: absolute;
  inset: 0;
  z-index: 6;
  pointer-events: none;
  overflow: hidden;
}

.ma-petal {
  position: absolute;
  top: -4%;
  border-radius: 68% 32% 62% 38% / 58% 42% 58% 42%;
  opacity: 0;
  box-shadow: 0 2px 5px rgba(140, 88, 76, 0.14);
  animation: maPetalFall linear infinite;
}

@keyframes maPetalFall {
  0% {
    transform: translate3d(0, 0, 0) rotate(0deg);
    opacity: 0;
  }
  12% {
    opacity: 0.72;
  }
  84% {
    opacity: 0.56;
  }
  100% {
    transform: translate3d(var(--drift, 24px), 104cqh, 0) rotate(240deg);
    opacity: 0;
  }
}

.ma-sparkle {
  position: absolute;
  border-radius: 999px;
  background: radial-gradient(circle, #fff8e4 0%, rgba(255, 218, 146, 0.75) 55%, transparent 100%);
  animation: maSparkleTwinkle ease-in-out infinite;
}

@keyframes maSparkleTwinkle {
  0%, 100% { opacity: 0.08; transform: scale(0.7); }
  50% { opacity: 0.82; transform: scale(1.35); }
}

/* ================================================================
   SKY TYPOGRAPHY STAGE — DIRECTLY ON PASTEL PEACH-IVORY SKY
   Exact safe zone inside archway-hero.webp: top 23.2%..61.8%, sides 18%..82%
   ================================================================ */
.ma-sky-canvas {
  position: absolute;
  top: 21.8%;
  left: 15.5%;
  width: 69%;
  height: 36.8%;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  pointer-events: auto;
  --d-base: 0.25s;
  transition: opacity 0.45s ease, transform 0.45s ease;
}

.ma-stage--laptop .ma-sky-canvas {
  left: 23.2%;
  width: 53.6%;
}

.ma-stage--laptop .ma-water-shimmer {
  left: 28.6%;
  width: 33.5%;
}

.ma-sky-canvas.from-dolly {
  --d-base: 0.92s;
}

.ma-sky-canvas.is-exiting {
  opacity: 0;
  transform: translateY(-6px);
  pointer-events: none;
}

.ma-card {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

/* Cinematic 1-by-1 Sequential Reveal (8 distinct beats, 0.62s cadence) */
.ma-step {
  opacity: 0;
  transform: translateY(10px);
  animation: maStepIn 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.ma-s1 { animation-delay: calc(var(--d-base) + 0.00s); }
.ma-s2 { animation-delay: calc(var(--d-base) + 0.62s); }
.ma-s3 { animation-delay: calc(var(--d-base) + 1.24s); }
.ma-s4 { animation-delay: calc(var(--d-base) + 1.88s); }
.ma-s5 { animation-delay: calc(var(--d-base) + 2.50s); }
.ma-s6 { animation-delay: calc(var(--d-base) + 3.12s); }
.ma-s7 { animation-delay: calc(var(--d-base) + 3.74s); }
.ma-s8 { animation-delay: calc(var(--d-base) + 4.36s); }

/* Special fade-in preserving translucent watermark opacity on '&' */
.ma-amp-watermark.ma-step {
  animation: maAmpIn 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  animation-delay: calc(var(--d-base) + 3.15s);
}

@keyframes maAmpIn {
  0% {
    opacity: 0;
    transform: translate(-50%, -44%) scale(0.92);
  }
  100% {
    opacity: 0.36;
    transform: translate(-50%, -50%) scale(1);
  }
}

/* Instant crisp display inside Studio live editor so typing never waits */
.ma-sky-canvas.is-studio .ma-step {
  animation-duration: 0.25s;
  animation-delay: 0s !important;
}

@keyframes maStepIn {
  0% {
    opacity: 0;
    transform: translateY(10px);
    filter: blur(2.5px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
    filter: blur(0px);
  }
}

/* ---------- CARD 0: COUPLE & PARENTS (EXACT PINTEREST ACT 3) ---------- */
.ma-card-couple {
  gap: calc(1.1 * var(--u));
}

.ma-bismillah-wrap {
  width: calc(44 * var(--u));
  margin: 0 auto calc(0.5 * var(--u));
  color: #8E5A58;
}

.ma-bismillah-svg {
  width: 100%;
  height: auto;
  display: block;
}

.ma-custom-eyebrow {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(0.6 * var(--u));
  margin-bottom: calc(0.8 * var(--u));
  color: #8E5A58;
}

.ma-custom-eyebrow span {
  font-family: 'Cinzel', serif;
  font-size: calc(2.2 * var(--u));
  letter-spacing: 0.16em;
  text-transform: uppercase;
  line-height: 1.3;
}

.ma-request-lines {
  margin: 0;
  font-family: 'Montserrat', 'Cormorant Garamond', sans-serif;
  font-size: calc(2.15 * var(--u));
  font-weight: 400;
  letter-spacing: 0.17em;
  line-height: 1.52;
  color: #6B504B;
  text-transform: uppercase;
}

.ma-ceremony-script {
  margin: calc(0.6 * var(--u)) 0 calc(0.4 * var(--u));
  font-family: 'Great Vibes Local', 'Great Vibes', 'Cormorant Local', Georgia, serif;
  font-size: calc(8.4 * var(--u));
  font-weight: 400;
  line-height: 1.06;
  white-space: nowrap;
  color: #855F5B;
  text-shadow: 0 1px 12px rgba(255, 246, 236, 0.72);
}

.ma-couple-block {
  position: relative;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: calc(0.3 * var(--u));
}

/* Ethereal Translucent '&' Watermark behind names (exact video touch) */
.ma-amp-watermark {
  position: absolute;
  left: 50%;
  top: 56%;
  transform: translate(-50%, -50%);
  font-family: 'Great Vibes Local', 'Great Vibes', 'Cormorant Local', Georgia, serif;
  font-size: calc(21 * var(--u));
  line-height: 1;
  color: #C6A895;
  opacity: 0.36;
  pointer-events: none;
  z-index: 0;
}

.ma-couple-block > *:not(.ma-amp-watermark) {
  position: relative;
  z-index: 1;
}

.ma-beloved-line {
  margin: 0 0 calc(1.0 * var(--u));
  font-family: 'Montserrat', sans-serif;
  font-size: calc(1.92 * var(--u));
  font-weight: 400;
  letter-spacing: 0.16em;
  color: #7A5D57;
  text-transform: uppercase;
}

.ma-person-name {
  margin: 0;
  font-family: 'Montserrat', 'Cinzel', sans-serif;
  font-size: calc(4.95 * var(--u));
  font-weight: 400;
  letter-spacing: 0.13em;
  line-height: 1.18;
  color: #9C5B53;
  text-transform: uppercase;
  text-shadow: 0 1px 10px rgba(255, 248, 240, 0.7);
}

.ma-second-person-wrap {
  margin-top: calc(2.35 * var(--u));
}

.ma-parents-block {
  margin-top: calc(0.75 * var(--u));
}

.ma-parent-line {
  margin: 0;
  font-family: 'Montserrat', sans-serif;
  font-size: calc(1.78 * var(--u));
  font-weight: 400;
  letter-spacing: 0.12em;
  line-height: 1.48;
  color: #6F5550;
  text-transform: uppercase;
}

/* ---------- CARD 1: DATE, TIME & VENUE (EXACT PINTEREST ACT 4) ---------- */
.ma-card-date {
  gap: calc(0.9 * var(--u));
}

.ma-divider {
  width: calc(32 * var(--u));
  height: auto;
  display: block;
  margin: 0 auto;
  color: #9A7268;
}

.ma-divider--wide {
  width: calc(38 * var(--u));
}

.ma-date-top {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(0.5 * var(--u));
}

.ma-weekday {
  margin: 0;
  font-family: 'Cinzel', 'Cormorant Local', 'Cormorant Garamond', serif;
  font-size: calc(3.45 * var(--u));
  font-weight: 400;
  letter-spacing: 0.14em;
  color: #6D4E48;
  text-transform: uppercase;
}

.ma-date-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(0.1 * var(--u));
}

.ma-year {
  margin: 0;
  font-family: 'Cormorant Local', 'Cormorant Garamond', serif;
  font-size: calc(3.3 * var(--u));
  font-weight: 400;
  letter-spacing: 0.12em;
  color: #7A564F;
}

.ma-day-num {
  margin: calc(-0.6 * var(--u)) 0 calc(-0.3 * var(--u));
  font-family: 'Cormorant Garamond', 'Cormorant Local', Georgia, serif;
  font-style: italic;
  font-size: calc(10.2 * var(--u));
  font-weight: 400;
  line-height: 0.92;
  color: #8C4C48;
  text-shadow: 0 1px 12px rgba(255, 246, 236, 0.72);
}

.ma-month {
  margin: 0;
  font-family: 'Cinzel', 'Cormorant Local', 'Cormorant Garamond', serif;
  font-size: calc(3.35 * var(--u));
  font-weight: 400;
  letter-spacing: 0.14em;
  color: #6D4E48;
  text-transform: uppercase;
}

.ma-time-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(0.5 * var(--u));
}

.ma-time-text {
  margin: 0;
  font-family: 'Cormorant Local', 'Cormorant Garamond', serif;
  font-size: calc(3.85 * var(--u));
  font-weight: 400;
  letter-spacing: 0.08em;
  color: #6D4E48;
  text-transform: uppercase;
}

.ma-venue-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(0.35 * var(--u));
}

.ma-venue-label {
  margin: 0;
  font-family: 'Cormorant Local', 'Cormorant Garamond', serif;
  font-size: calc(3.75 * var(--u));
  font-weight: 400;
  letter-spacing: 0.13em;
  color: #7E4F48;
  text-transform: uppercase;
}

.ma-venue-lines {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.ma-venue-line {
  margin: 0;
  font-family: 'Montserrat', 'Cormorant Local', 'Cormorant Garamond', sans-serif;
  font-size: calc(2.85 * var(--u));
  font-weight: 400;
  letter-spacing: 0.12em;
  line-height: 1.36;
  color: #5E4742;
  text-transform: uppercase;
}

.ma-sky-pill {
  margin-top: calc(0.85 * var(--u));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: calc(0.9 * var(--u)) calc(3.2 * var(--u));
  border-radius: 999px;
  border: 1px solid rgba(140, 76, 72, 0.44);
  background: rgba(255, 248, 240, 0.56);
  color: #7A4742;
  font-family: 'Montserrat', sans-serif;
  font-size: calc(1.7 * var(--u));
  font-weight: 500;
  letter-spacing: 0.19em;
  text-transform: uppercase;
  text-decoration: none;
  backdrop-filter: blur(4px);
  transition: background 0.25s ease, transform 0.2s ease, border-color 0.25s ease;
}

.ma-sky-pill:hover {
  background: rgba(255, 248, 240, 0.86);
  border-color: rgba(140, 76, 72, 0.78);
  transform: translateY(-1px);
}

.ma-sky-pill--primary {
  background: rgba(142, 82, 76, 0.88);
  border-color: rgba(142, 82, 76, 0.95);
  color: #fff9f2;
}

.ma-sky-pill--primary:hover {
  background: rgba(124, 68, 62, 0.96);
  color: #ffffff;
}

/* ---------- CARD 2: CELEBRATIONS SCHEDULE ---------- */
.ma-card-events {
  gap: calc(0.95 * var(--u));
}

.ma-events-script {
  margin: calc(0.2 * var(--u)) 0;
  font-family: 'Great Vibes Local', 'Great Vibes', 'Cormorant Local', Georgia, serif;
  font-size: calc(7.6 * var(--u));
  font-weight: 400;
  line-height: 1.04;
  color: #855F5B;
}

.ma-events-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(0.85 * var(--u));
}

.ma-event-row {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(0.18 * var(--u));
}

.ma-event-name {
  margin: 0;
  font-family: 'Cinzel', 'Cormorant Local', serif;
  font-size: calc(2.75 * var(--u));
  font-weight: 500;
  letter-spacing: 0.13em;
  color: #9C5B53;
  text-transform: uppercase;
}

.ma-event-meta {
  margin: 0;
  font-family: 'Montserrat', sans-serif;
  font-size: calc(1.78 * var(--u));
  letter-spacing: 0.07em;
  color: #6B504B;
}

.ma-event-venue {
  margin: 0;
  font-family: 'Cormorant Local', 'Cormorant Garamond', serif;
  font-style: italic;
  font-size: calc(2.25 * var(--u));
  color: #7A5C56;
}

.ma-event-sep {
  margin-top: calc(0.55 * var(--u));
  width: calc(14 * var(--u));
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(154, 114, 104, 0.5), transparent);
}

/* ---------- CARD 3: WARM WISHES & RSVP ---------- */
.ma-card-rsvp {
  gap: calc(1.35 * var(--u));
  max-width: 82%;
}

.ma-card-rsvp .ma-events-script {
  font-size: calc(6.2 * var(--u));
}

.ma-rsvp-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(1.0 * var(--u));
  padding: 0 calc(2.4 * var(--u));
}

.ma-wishes-text {
  margin: 0;
  font-family: 'Cormorant Local', 'Cormorant Garamond', serif;
  font-size: calc(3.05 * var(--u));
  font-weight: 400;
  line-height: 1.46;
  color: #644A45;
}

.ma-host-line {
  margin: 0;
  font-family: 'Cinzel', 'Cormorant Local', serif;
  font-size: calc(2.25 * var(--u));
  letter-spacing: 0.12em;
  color: #9C5B53;
  text-transform: uppercase;
}

.ma-closing-note {
  margin: 0;
  font-family: 'Cormorant Local', 'Cormorant Garamond', serif;
  font-style: italic;
  font-size: calc(2.55 * var(--u));
  color: #7B5B54;
}

.ma-rsvp-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(1.1 * var(--u));
}

.ma-rsvp-phone {
  margin: 0;
  font-family: 'Montserrat', sans-serif;
  font-size: calc(2.15 * var(--u));
  letter-spacing: 0.14em;
  color: #6B504B;
}

.ma-replay-link {
  margin-top: calc(0.6 * var(--u));
  background: transparent;
  border: none;
  padding: calc(0.6 * var(--u)) calc(1.6 * var(--u));
  font-family: 'Montserrat', sans-serif;
  font-size: calc(1.85 * var(--u));
  letter-spacing: 0.12em;
  color: #8E5A58;
  cursor: pointer;
  opacity: 0.82;
  transition: opacity 0.2s ease;
}

.ma-replay-link:hover {
  opacity: 1;
}

/* ================================================================
   MINIMAL FLOATING CONTROLS & PROGRESS DOTS
   ================================================================ */
.ma-nav-arrow {
  position: absolute;
  top: 43%;
  transform: translateY(-50%);
  z-index: 16;
  width: calc(7.4 * var(--u));
  height: calc(7.4 * var(--u));
  border-radius: 999px;
  border: 1px solid rgba(176, 134, 114, 0.34);
  background: rgba(255, 248, 240, 0.38);
  color: #7E4E48;
  font-size: calc(4.8 * var(--u));
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  backdrop-filter: blur(4px);
  opacity: 0.62;
  transition: opacity 0.22s ease, background 0.22s ease, transform 0.22s ease;
}

.ma-nav-arrow:hover {
  opacity: 1;
  background: rgba(255, 248, 240, 0.78);
}

.ma-nav-arrow--left {
  left: calc(2.2 * var(--u));
  padding-right: 2px;
}

.ma-nav-arrow--right {
  right: calc(2.2 * var(--u));
  padding-left: 2px;
}

.ma-dots {
  position: absolute;
  left: 50%;
  bottom: calc(2.6 * var(--u));
  transform: translateX(-50%);
  z-index: 16;
  display: flex;
  align-items: center;
  gap: calc(1.6 * var(--u));
  padding: calc(1.1 * var(--u)) calc(2.4 * var(--u));
  border-radius: 999px;
  background: rgba(38, 24, 19, 0.36);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(244, 218, 188, 0.28);
}

.ma-dot {
  width: calc(1.6 * var(--u));
  height: calc(1.6 * var(--u));
  border-radius: 999px;
  border: none;
  padding: 0;
  background: rgba(255, 242, 224, 0.45);
  cursor: pointer;
  transition: width 0.28s ease, background 0.28s ease;
}

.ma-dot.is-active {
  width: calc(4.8 * var(--u));
  background: #f5d8b2;
}

.ma-top-controls {
  position: absolute;
  top: calc(2.6 * var(--u));
  left: calc(2.8 * var(--u));
  right: calc(2.8 * var(--u));
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
}

.ma-icon-pill {
  pointer-events: auto;
  height: calc(7.4 * var(--u));
  min-width: calc(7.4 * var(--u));
  padding: 0 calc(2.0 * var(--u));
  border-radius: 999px;
  border: 1px solid rgba(212, 174, 134, 0.48);
  background: rgba(42, 26, 20, 0.42);
  color: #fbf0e2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: calc(1.2 * var(--u));
  cursor: pointer;
  backdrop-filter: blur(8px);
  transition: background 0.2s ease, transform 0.2s ease;
}

.ma-icon-pill:hover {
  background: rgba(42, 26, 20, 0.68);
  transform: scale(1.04);
}

.ma-pill-label {
  font-family: 'Montserrat', sans-serif;
  font-size: calc(1.85 * var(--u));
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
`;
