'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCardStrings } from '@/lib/i18n/card-languages';
import { reportStudioActiveSection, suppressStudioReverseSync } from '@/lib/studio/studioSync';

const WEBP_BASE = '/lakeside-palace-assets/webp';
const ZIP_BASE = '/lakeside-palace-assets/zip';

export const LAKESIDE_ASSETS = {
  terraceBg: `${WEBP_BASE}/bg/terrace-bg.webp`,
  garlandMarigold: `${WEBP_BASE}/garlands/garland-marigold.webp`,
  garlandPinkWhite: `${WEBP_BASE}/garlands/garland-pink-white.webp`,
  garlandPeachDrapes: `${WEBP_BASE}/garlands/garland-peach-drapes.webp`,
  cornerHaldiLeft: `${WEBP_BASE}/corners/corner-haldi-left.webp`,
  cornerHaldiRight: `${WEBP_BASE}/corners/corner-haldi-right.webp`,
  cornerMehendiLeft: `${WEBP_BASE}/corners/corner-mehendi-left.webp`,
  cornerMehendiRight: `${WEBP_BASE}/corners/corner-mehendi-right.webp`,
  cornerRosesLeft: `${WEBP_BASE}/corners/corner-roses-left.webp`,
  cornerRosesRight: `${WEBP_BASE}/corners/corner-roses-right.webp`,
  waxSeal: `${WEBP_BASE}/props/wax-seal.webp`,
  easelCard: `${WEBP_BASE}/props/easel-card.webp`,
  groomDefault: `${WEBP_BASE}/characters/groom-ivory-sherwani.webp`,
  brideDefault: `${WEBP_BASE}/characters/bride-blush-lehenga.webp`,
  haldiGroom: `${WEBP_BASE}/characters/haldi-groom.webp`,
  haldiBride: `${WEBP_BASE}/characters/haldi-bride.webp`,
  mehendiGroom: `${WEBP_BASE}/characters/mehendi-groom.webp`,
  mehendiBride: `${WEBP_BASE}/characters/mehendi-bride.webp`,
  sangeetGroom: `${WEBP_BASE}/characters/sangeet-dancer-male.webp`,
  sangeetBride: `${WEBP_BASE}/characters/sangeet-dancer-female.webp`,
  receptionGroom: `${WEBP_BASE}/characters/reception-groom.webp`,
  receptionBride: `${WEBP_BASE}/characters/reception-bride.webp`,
  thankyouGroom: `${WEBP_BASE}/characters/thankyou-groom-namaste.webp`,
  thankyouBride: `${WEBP_BASE}/characters/thankyou-bride-namaste.webp`,
  gateSilk: `${ZIP_BASE}/gate.webp`,
  gateBow: `${ZIP_BASE}/bow.webp`,
  paperTexture: `${ZIP_BASE}/paper.jpg`,
};

const MONTH_INDEX = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2,
  april: 3, apr: 3, may: 4, june: 5, jun: 5, july: 6, jul: 6,
  august: 7, aug: 7, september: 8, sep: 8, sept: 8, october: 9, oct: 9,
  november: 10, nov: 10, december: 11, dec: 11,
};

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parseDateSafe(dateStr?: string, timeStr?: string, fallbackIso?: string): Date {
  if (fallbackIso) {
    const iso = new Date(fallbackIso);
    if (!Number.isNaN(iso.getTime())) return iso;
  }
  if (dateStr) {
    const clean = String(dateStr)
      .replace(/^(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s*/i, '')
      .replace(/\d+\s*[–-]\s*(?=\d+)/g, '')
      .trim();
    const m = clean.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (m && MONTH_INDEX[m[2].toLowerCase() as keyof typeof MONTH_INDEX] !== undefined) {
      const month = MONTH_INDEX[m[2].toLowerCase() as keyof typeof MONTH_INDEX];
      const day = parseInt(m[1], 10);
      const year = parseInt(m[3], 10);
      let hours = 19;
      let mins = 30;
      if (timeStr) {
        const tm = String(timeStr).match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
        if (tm) {
          hours = parseInt(tm[1], 10);
          mins = parseInt(tm[2] || '0', 10);
          if (tm[3]) {
            const mer = tm[3].toUpperCase();
            if (mer === 'PM' && hours < 12) hours += 12;
            if (mer === 'AM' && hours === 12) hours = 0;
          }
        }
      }
      return new Date(year, month, day, hours, mins, 0);
    }
    const direct = new Date(clean);
    if (!Number.isNaN(direct.getTime())) return direct;
  }
  return new Date('2027-02-13T19:30:00+05:30');
}

function getCeremonyVisuals(keyOrName: string) {
  const k = String(keyOrName || '').toLowerCase();
  if (k.includes('haldi')) {
    return {
      key: 'haldi',
      garland: LAKESIDE_ASSETS.garlandMarigold,
      cornerL: LAKESIDE_ASSETS.cornerHaldiLeft,
      cornerR: LAKESIDE_ASSETS.cornerHaldiRight,
      groom: LAKESIDE_ASSETS.haldiGroom,
      bride: LAKESIDE_ASSETS.haldiBride,
      skyOverlay: 'linear-gradient(180deg, rgba(255,244,206,0.34) 0%, rgba(255,228,158,0.12) 55%, rgba(246,204,132,0.32) 100%)',
      scrimColor: 'rgba(255, 245, 218, 0.94)',
    };
  }
  if (k.includes('mehendi') || k.includes('mehndi') || k.includes('henna')) {
    return {
      key: 'mehendi',
      garland: LAKESIDE_ASSETS.garlandMarigold,
      cornerL: LAKESIDE_ASSETS.cornerMehendiLeft,
      cornerR: LAKESIDE_ASSETS.cornerMehendiRight,
      groom: LAKESIDE_ASSETS.mehendiGroom,
      bride: LAKESIDE_ASSETS.mehendiBride,
      skyOverlay: 'linear-gradient(180deg, rgba(214,242,226,0.34) 0%, rgba(244,248,236,0.10) 55%, rgba(220,238,214,0.34) 100%)',
      scrimColor: 'rgba(244, 250, 240, 0.94)',
    };
  }
  if (k.includes('sangeet') || k.includes('dance') || k.includes('cocktail') || k.includes('music')) {
    return {
      key: 'sangeet',
      garland: LAKESIDE_ASSETS.garlandPeachDrapes,
      cornerL: LAKESIDE_ASSETS.cornerHaldiLeft,
      cornerR: LAKESIDE_ASSETS.cornerHaldiRight,
      groom: LAKESIDE_ASSETS.sangeetGroom,
      bride: LAKESIDE_ASSETS.sangeetBride,
      skyOverlay: 'linear-gradient(180deg, rgba(162,118,176,0.28) 0%, rgba(235,162,174,0.14) 52%, rgba(250,214,194,0.34) 100%)',
      scrimColor: 'rgba(253, 236, 228, 0.94)',
    };
  }
  if (k.includes('reception') || k.includes('evening') || k.includes('gala') || k.includes('dinner')) {
    return {
      key: 'reception',
      garland: LAKESIDE_ASSETS.garlandPeachDrapes,
      cornerL: LAKESIDE_ASSETS.cornerMehendiLeft,
      cornerR: LAKESIDE_ASSETS.cornerRosesRight,
      groom: LAKESIDE_ASSETS.receptionGroom,
      bride: LAKESIDE_ASSETS.receptionBride,
      skyOverlay: 'linear-gradient(180deg, rgba(84,64,124,0.34) 0%, rgba(182,126,162,0.18) 54%, rgba(242,216,222,0.36) 100%)',
      scrimColor: 'rgba(252, 240, 244, 0.94)',
    };
  }
  if (k.includes('thank') || k.includes('closing') || k.includes('blessing')) {
    return {
      key: 'thankyou',
      garland: LAKESIDE_ASSETS.garlandPinkWhite,
      cornerL: LAKESIDE_ASSETS.cornerRosesLeft,
      cornerR: LAKESIDE_ASSETS.cornerRosesRight,
      groom: LAKESIDE_ASSETS.thankyouGroom,
      bride: LAKESIDE_ASSETS.thankyouBride,
      skyOverlay: 'linear-gradient(180deg, rgba(253,242,232,0.32) 0%, rgba(248,214,220,0.10) 60%, rgba(251,238,224,0.28) 100%)',
      scrimColor: 'rgba(253, 245, 238, 0.94)',
    };
  }
  // Default / Wedding / Intro
  return {
    key: 'wedding',
    garland: LAKESIDE_ASSETS.garlandPinkWhite,
    cornerL: LAKESIDE_ASSETS.cornerRosesLeft,
    cornerR: LAKESIDE_ASSETS.cornerRosesRight,
    groom: LAKESIDE_ASSETS.groomDefault,
    bride: LAKESIDE_ASSETS.brideDefault,
    skyOverlay: 'linear-gradient(180deg, rgba(253,240,236,0.32) 0%, rgba(252,226,220,0.08) 56%, rgba(250,228,220,0.32) 100%)',
    scrimColor: 'rgba(253, 240, 236, 0.94)',
  };
}

export interface LakesideEventItem {
  name: string;
  icon?: string;
  date?: string;
  time?: string;
  venue?: string;
  photo?: string | null;
}

export interface LakesideCustomState {
  firstName: string;
  secondName: string;
  joiner: string;
  names: string;
  cardLanguage: string;
  eyebrow: string;
  headline: string;
  eldersBlessing: string;
  groomParents: string;
  brideParents: string;
  lovingMemory: string;
  host: string;
  littleOnes: string;
  mainDate: string;
  mainTime: string;
  mainVenue: string;
  mainCity: string;
  mapUrl: string;
  message: string;
  closingHeading: string;
  closingNote: string;
  rsvp: string;
  groomPhotoUrl?: string;
  bridePhotoUrl?: string;
  groomPhotoPositionX?: number;
  groomPhotoPositionY?: number;
  groomPhotoScale?: number;
  bridePhotoPositionX?: number;
  bridePhotoPositionY?: number;
  bridePhotoScale?: number;
  weddingDate?: string;
  events: LakesideEventItem[];
  audioSource: string;
  audioStart: number;
  audioEnd: number;
}

interface LakesidePalaceInvitationProps {
  customState: LakesideCustomState;
  viewMode: 'phone' | 'laptop';
  isStudio: boolean;
  isMuted: boolean;
  isPlaying: boolean;
  onToggleSound: () => void;
  onUserInteractAudio: () => void;
  focusRequest?: { section?: string; eventIndex?: number; eventName?: string; slotId?: string; nonce?: number } | null;
  navRequest?: { dir: 'prev' | 'next'; nonce: number } | null;
}

const PETALS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 13) % 94) + 3,
  size: 7 + (i % 5) * 1.8,
  dur: 6.5 + (i % 4) * 1.6,
  delay: -(i * 0.8),
  drift: ((i % 2 === 0 ? 1 : -1) * (24 + (i % 5) * 14)),
  color: ['#e5497f', '#f06292', '#f59e0b', '#fbd34b', '#f7b6c8'][i % 5],
}));

const SCOPED_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&display=swap');

.lp-root {
  --lp-pk: #b3245f;
  --lp-or: #e8962e;
  --lp-gd: #c9a24b;
  --lp-cr: #fbf6ec;
  --lp-pl: #3a1f2b;
  --lp-sans: 'Baloo 2', system-ui, sans-serif;
  --lp-serif: 'Cormorant Garamond', Georgia, serif;
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--lp-sans);
  color: var(--lp-pl);
  overflow: hidden;
  user-select: none;
  background: radial-gradient(circle at 50% 40%, #4b2b3b, #1d0f18);
}

.lp-ambient-bg {
  position: fixed;
  inset: -24px;
  background-size: cover;
  background-position: center;
  filter: blur(18px) saturate(0.88) brightness(0.42);
  pointer-events: none;
  z-index: 0;
}

.lp-stage-wrap {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
  width: 100%;
  height: 100%;
}

.lp-phone-shell {
  position: relative;
  width: min(100vw, calc(100dvh * 9 / 16));
  height: min(100dvh, calc(100vw * 16 / 9));
  aspect-ratio: 9 / 16;
  overflow: hidden;
  container-type: size;
  background: #f6e7df;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.58);
}

.lp-root.lp-laptop .lp-phone-shell {
  height: min(93dvh, calc(100vw * 16 / 9));
  width: min(44vw, calc(93dvh * 9 / 16));
  max-width: 450px;
  border-radius: 26px;
  border: 2px solid rgba(201, 162, 75, 0.45);
  box-shadow: 0 28px 90px rgba(10, 4, 8, 0.72), 0 0 0 8px rgba(255, 255, 255, 0.04);
}

.lp-root.lp-phone .lp-phone-shell {
  width: 100%;
  height: 100%;
  max-width: none;
  border-radius: 0;
  border: 0;
  aspect-ratio: auto;
}

@media (max-width: 700px) {
  .lp-root .lp-phone-shell {
    width: 100%;
    height: 100%;
    border-radius: 0;
    border: 0;
    aspect-ratio: auto;
  }
}

.lp-desktop-arrow {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: rgba(58, 31, 43, 0.85);
  border: 1.5px solid rgba(201, 162, 75, 0.55);
  color: #fbf6ec;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  cursor: pointer;
  backdrop-filter: blur(8px);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.4);
  transition: transform 0.2s, background 0.2s;
  z-index: 6;
}
.lp-desktop-arrow:hover {
  transform: scale(1.08);
  background: rgba(179, 36, 95, 0.92);
}

.lp-desktop-aside {
  width: 280px;
  max-height: 82dvh;
  background: rgba(251, 246, 236, 0.94);
  border: 1.5px solid rgba(201, 162, 75, 0.55);
  border-radius: 22px;
  padding: 20px;
  color: #3a1f2b;
  box-shadow: 0 24px 60px rgba(10, 4, 8, 0.45);
  backdrop-filter: blur(12px);
  display: flex;
  flex-direction: column;
  gap: 12px;
  z-index: 5;
}

@media (max-width: 960px) {
  .lp-desktop-aside {
    display: none !important;
  }
}

.lp-studio-portrait-hint {
  position: absolute;
  top: -5.2cqw;
  left: 50%;
  transform: translateX(-50%);
  padding: 0.9cqw 2.4cqw;
  border-radius: 4cqw;
  background: rgba(58, 31, 43, 0.86);
  border: 1px solid rgba(201, 162, 75, 0.78);
  color: #fff8ec;
  font: 600 2.15cqw var(--lp-sans);
  white-space: nowrap;
  pointer-events: none;
  opacity: 0.94;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.25);
}

.lp-petal {
  position: absolute;
  top: -24px;
  border-radius: 50% 0 50% 0;
  pointer-events: none;
  animation: lpPetalFall var(--d) linear infinite;
  z-index: 25;
}

@keyframes lpPetalFall {
  to {
    transform: translate(var(--x), 115vh) rotate(520deg);
  }
}

@keyframes lpRise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes lpSway {
  0%, 100% { transform: translateX(-50%) rotate(0deg); }
  50% { transform: translateX(-50%) rotate(-3.5deg); }
}

@keyframes lpPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}

@keyframes lpCharLeft {
  from { opacity: 0; transform: translateX(-28px) translateY(8px); }
  to { opacity: 1; transform: translateX(0) translateY(0); }
}

@keyframes lpCharRight {
  from { opacity: 0; transform: translateX(28px) translateY(8px); }
  to { opacity: 1; transform: translateX(0) translateY(0); }
}

@keyframes lpEqBar {
  from { height: 28%; }
  to { height: 100%; }
}

.lp-char-left {
  animation: lpCharLeft 0.9s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.lp-char-right {
  animation: lpCharRight 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both;
}

.lp-gate {
  position: absolute;
  inset: 0;
  z-index: 20;
  background-size: cover;
  background-position: center;
  transition: transform 1.45s cubic-bezier(0.7, 0, 0.2, 1) 0.35s, opacity 0.6s ease 1.4s;
}
.lp-gate.open {
  transform: translateY(-105%);
  pointer-events: none;
}

.lp-gate-bow {
  position: absolute;
  left: 50%;
  top: 11%;
  width: 37cqw;
  transform: translateX(-50%);
  cursor: pointer;
  filter: drop-shadow(0 8px 14px rgba(0,0,0,0.35));
  animation: lpSway 3.2s ease-in-out infinite;
  transition: transform 0.55s, opacity 0.55s;
}
.lp-gate.open .lp-gate-bow {
  transform: translateX(-50%) scale(1.4) rotate(10deg);
  opacity: 0;
  animation: none;
}

.lp-gate-seal {
  position: absolute;
  left: 50%;
  top: 33%;
  width: 15.5cqw;
  height: 15.5cqw;
  transform: translate(-50%, -50%);
  filter: drop-shadow(0 6px 14px rgba(45, 10, 20, 0.42));
  cursor: pointer;
  transition: transform 0.3s ease;
}
.lp-gate-seal:hover {
  transform: translate(-50%, -50%) scale(1.06);
}

.lp-txt-rise > * {
  animation: lpRise 0.48s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.lp-txt-rise > *:nth-child(2) { animation-delay: 0.08s; }
.lp-txt-rise > *:nth-child(3) { animation-delay: 0.16s; }
.lp-txt-rise > *:nth-child(4) { animation-delay: 0.24s; }
.lp-txt-rise > *:nth-child(5) { animation-delay: 0.32s; }

.lp-eq-on i {
  animation: lpEqBar 0.8s ease-in-out infinite alternate;
}
.lp-eq-on i:nth-child(2) { animation-delay: 0.2s; }
.lp-eq-on i:nth-child(3) { animation-delay: 0.4s; }

.lp-inv-scroll {
  position: fixed;
  inset: 0;
  z-index: 40;
  overflow-y: auto;
  overflow-x: hidden;
  padding-bottom: 56px;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.lp-inv-scroll::-webkit-scrollbar {
  display: none;
}

.lp-arch-frame {
  position: relative;
  border-radius: 50% 50% 16% 16% / 36% 36% 12% 12%;
  border: 2.5px solid #c9a24b;
  box-shadow: 0 12px 28px rgba(58, 31, 43, 0.28), inset 0 0 0 2px rgba(255, 250, 240, 0.78);
  background: #fbf3e6;
  overflow: hidden;
}
`;

export default function LakesidePalaceInvitation({
  customState,
  viewMode,
  isStudio,
  isMuted,
  isPlaying,
  onToggleSound,
  onUserInteractAudio,
  focusRequest,
  navRequest,
}: LakesidePalaceInvitationProps) {
  const ui = useMemo(
    () => getCardStrings(customState.cardLanguage as any),
    [customState.cardLanguage]
  );

  const wedDate = useMemo(
    () => parseDateSafe(customState.mainDate, customState.mainTime, customState.weddingDate),
    [customState.mainDate, customState.mainTime, customState.weddingDate]
  );

  const [countdown, setCountdown] = useState({ d: 0, h: 0, m: 0, s: 0 });
  const [phase, setPhase] = useState<'gate' | 'cover' | 'story' | 'invite'>(
    isStudio ? 'cover' : 'gate'
  );
  const [gateOpening, setGateOpening] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestCount, setGuestCount] = useState('2 Guests');
  const [rsvpSent, setRsvpSent] = useState(false);

  const heldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heldActiveRef = useRef(false);
  const stepElapsedRef = useRef(0);
  const lastFrameRef = useRef(0);

  // Ticking Countdown
  useEffect(() => {
    const updateCd = () => {
      const diff = Math.max(0, wedDate.getTime() - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdown({ d, h, m, s });
    };
    updateCd();
    const timer = setInterval(updateCd, 1000);
    return () => clearInterval(timer);
  }, [wedDate]);

  const initials = useMemo(() => {
    const a = String(customState.firstName || 'R').trim()[0] || 'R';
    const b = String(customState.secondName || 'A').trim()[0] || 'A';
    return `${a.toUpperCase()} ${b.toUpperCase()}`;
  }, [customState.firstName, customState.secondName]);

  const formattedWedDate = useMemo(() => {
    if (customState.mainDate && customState.mainDate.trim()) return customState.mainDate.trim();
    return `${WEEKDAYS[wedDate.getDay()]}, ${wedDate.getDate()} ${MONTHS[wedDate.getMonth()]} ${wedDate.getFullYear()}`;
  }, [customState.mainDate, wedDate]);

  // Dynamic Story Chapters mapped 1:1 from editable fields + zip flow
  const chapters = useMemo(() => {
    const list: Array<{
      id: string;
      kind: 'blessing' | 'names' | 'elders' | 'parents' | 'hosts' | 'save-date' | 'event' | 'closing';
      label: string;
      visualKey: string;
      position: 'top' | 'mid' | 'bot';
      durationMs: number;
      showEasel?: boolean;
      eventIndex?: number;
      event?: LakesideEventItem;
    }> = [
      {
        id: 'blessing',
        kind: 'blessing',
        label: 'Blessings',
        visualKey: 'wedding',
        position: 'top',
        durationMs: 5500,
        showEasel: true,
      },
      {
        id: 'names',
        kind: 'names',
        label: 'The Couple',
        visualKey: 'wedding',
        position: 'mid',
        durationMs: 5500,
      },
      {
        id: 'elders',
        kind: 'elders',
        label: 'Elders',
        visualKey: 'wedding',
        position: 'top',
        durationMs: 5500,
        showEasel: true,
      },
      {
        id: 'parents',
        kind: 'parents',
        label: 'Families',
        visualKey: 'wedding',
        position: 'top',
        durationMs: 6000,
      },
      {
        id: 'hosts',
        kind: 'hosts',
        label: 'Hosts',
        visualKey: 'wedding',
        position: 'top',
        durationMs: 5500,
        showEasel: true,
      },
      {
        id: 'save-date',
        kind: 'save-date',
        label: 'Save the Date',
        visualKey: 'wedding',
        position: 'top',
        durationMs: 5500,
      },
      ...(customState.events || []).map((ev, idx) => ({
        id: `event-${idx}`,
        kind: 'event' as const,
        label: ev.name || `Event ${idx + 1}`,
        visualKey: ev.icon || ev.name || 'wedding',
        position: 'bot' as const,
        durationMs: 6500,
        eventIndex: idx,
        event: ev,
      })),
      {
        id: 'closing',
        kind: 'closing',
        label: 'Namaste',
        visualKey: 'thankyou',
        position: 'top',
        durationMs: 6500,
      },
    ];
    return list;
  }, [customState.events]);

  const safeStepIndex = Math.min(stepIndex, Math.max(0, chapters.length - 1));
  const activeChapter = chapters[safeStepIndex] || chapters[0];

  // Auto-advance timer inside Story mode
  useEffect(() => {
    if (phase !== 'story' || paused) return;
    let rafId = 0;
    lastFrameRef.current = performance.now();

    const loop = (now: number) => {
      const dt = now - lastFrameRef.current;
      lastFrameRef.current = now;
      stepElapsedRef.current += dt;
      const dur = activeChapter?.durationMs || 5500;
      const pct = Math.min(100, (stepElapsedRef.current / dur) * 100);
      setProgressPct(pct);
      if (stepElapsedRef.current >= dur) {
        if (safeStepIndex + 1 >= chapters.length) {
          setPhase('invite');
        } else {
          stepElapsedRef.current = 0;
          setProgressPct(0);
          setStepIndex(safeStepIndex + 1);
        }
        return;
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [phase, paused, safeStepIndex, chapters.length, activeChapter]);

  // Respond to Customize Studio focus requests seamlessly
  useEffect(() => {
    if (!focusRequest || !focusRequest.section) return;
    suppressStudioReverseSync(950);
    const sec = focusRequest.section;
    setGateOpening(false);
    stepElapsedRef.current = 0;
    setProgressPct(0);

    if (sec === 'hero' || sec === 'names') {
      setPhase('cover');
      return;
    }
    if (
      sec === 'photo' ||
      sec === 'groomPhotoUrl' ||
      sec === 'bridePhotoUrl' ||
      focusRequest.slotId === 'groomPhotoUrl' ||
      focusRequest.slotId === 'bridePhotoUrl' ||
      focusRequest.eventName === 'groomPhotoUrl' ||
      focusRequest.eventName === 'bridePhotoUrl'
    ) {
      setPhase('story');
      setStepIndex(1); // Couple spotlight stage!
      setPaused(true);
      return;
    }
    if (sec === 'family-elders') {
      setPhase('story');
      setStepIndex(2); // Elders stage
      setPaused(true);
      return;
    }
    if (sec === 'family') {
      setPhase('story');
      setStepIndex(3); // Parents stage
      setPaused(true);
      return;
    }
    if (sec === 'family-hosts') {
      setPhase('story');
      setStepIndex(4); // Hosts / Loving Memory / Little Ones stage
      setPaused(true);
      return;
    }
    if (sec === 'when_where' || sec === 'details') {
      setPhase('story');
      setStepIndex(5); // Save the date
      setPaused(true);
      return;
    }
    if (sec === 'event' && typeof focusRequest.eventIndex === 'number') {
      const targetIdx = chapters.findIndex(
        (c) => c.kind === 'event' && c.eventIndex === focusRequest.eventIndex
      );
      if (targetIdx >= 0) {
        setPhase('story');
        setStepIndex(targetIdx);
        setPaused(true);
        return;
      }
    }
    if (sec === 'closing') {
      const closingIdx = chapters.findIndex((c) => c.kind === 'closing');
      setPhase('story');
      setStepIndex(closingIdx >= 0 ? closingIdx : Math.max(0, chapters.length - 1));
      setPaused(true);
      return;
    }
    if (sec === 'words' || sec === 'rsvp') {
      setPhase('invite');
    }
  }, [focusRequest, chapters]);

  // Respond to external LiveDemoModal prevSlide / nextSlide navigation
  useEffect(() => {
    if (!navRequest) return;
    stepElapsedRef.current = 0;
    setProgressPct(0);
    if (navRequest.dir === 'next') {
      if (phase === 'gate') {
        setGateOpening(false);
        setPhase('cover');
      } else if (phase === 'cover') {
        setStepIndex(0);
        setPaused(false);
        setPhase('story');
      } else if (phase === 'story') {
        if (safeStepIndex + 1 >= chapters.length) {
          setPhase('invite');
        } else {
          setStepIndex(safeStepIndex + 1);
        }
      }
    } else {
      if (phase === 'invite') {
        setStepIndex(Math.max(0, chapters.length - 1));
        setPaused(true);
        setPhase('story');
      } else if (phase === 'story') {
        if (safeStepIndex <= 0) {
          setPhase('cover');
        } else {
          setStepIndex(safeStepIndex - 1);
        }
      } else if (phase === 'cover') {
        setPhase('gate');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navRequest]);

  const handleOpenGate = useCallback(() => {
    if (gateOpening) return;
    onUserInteractAudio();
    setGateOpening(true);
    setBurstKey((k) => k + 1);
    setTimeout(() => {
      setPhase('cover');
      setGateOpening(false);
    }, 1500);
  }, [gateOpening, onUserInteractAudio]);

  const handleContinueToStory = useCallback(() => {
    onUserInteractAudio();
    stepElapsedRef.current = 0;
    setProgressPct(0);
    setStepIndex(0);
    setPaused(false);
    setPhase('story');
  }, [onUserInteractAudio]);

  const goStep = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0) nextIdx = 0;
      if (nextIdx >= chapters.length) {
        setPhase('invite');
        return;
      }
      stepElapsedRef.current = 0;
      setProgressPct(0);
      setStepIndex(nextIdx);
    },
    [chapters.length]
  );

  const replayAll = useCallback(() => {
    stepElapsedRef.current = 0;
    setProgressPct(0);
    setStepIndex(0);
    setPaused(false);
    setGateOpening(false);
    setPhase('gate');
  }, []);

  const handleStudioSelectSlot = (section: any, slotId?: string, eventIndex?: number) => {
    if (!isStudio) return;
    reportStudioActiveSection(true, {
      section,
      slotId,
      eventIndex,
    });
  };

  // Render either our custom uploaded Portrait OR the matching generated Groom/Bride illustration
  const renderTerraceCouple = (
    visualKey: string,
    compactTop?: boolean
  ) => {
    const visuals = getCeremonyVisuals(visualKey);
    const hasCustomGroom = Boolean(customState.groomPhotoUrl);
    const hasCustomBride = Boolean(customState.bridePhotoUrl);
    const bottomOffset = compactTop ? '44cqw' : '15.5cqw';
    const figHeight = compactTop ? '46cqw' : '49cqw';
    const frameHeight = compactTop ? '40cqw' : '42cqw';

    return (
      <>
        {/* Groom Position (Left of Center) */}
        <div
          key={`g-${visualKey}-${hasCustomGroom ? 'custom' : 'art'}`}
          onClick={(e) => {
            if (!isStudio) return;
            e.stopPropagation();
            handleStudioSelectSlot('photo', 'groomPhotoUrl');
          }}
          style={{
            position: 'absolute',
            bottom: bottomOffset,
            left: hasCustomGroom ? '8cqw' : '4cqw',
            height: figHeight,
            width: hasCustomGroom ? '36cqw' : '42cqw',
            zIndex: 6,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            cursor: isStudio ? 'pointer' : 'default',
          }}
          className="lp-char-left"
        >
          {hasCustomGroom ? (
            <div className="lp-arch-frame" style={{ width: '100%', height: frameHeight, position: 'relative' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={customState.groomPhotoUrl}
                alt={customState.firstName || 'Groom'}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: `${customState.groomPhotoPositionX ?? 50}% ${customState.groomPhotoPositionY ?? 15}%`,
                  transform: `scale(${customState.groomPhotoScale ?? 1})`,
                  transition: 'transform 0.15s ease-out',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  padding: '1.2cqw 2cqw',
                  background: 'linear-gradient(transparent, rgba(58,31,43,0.86))',
                  color: '#fff8ec',
                  fontSize: '2.7cqw',
                  fontWeight: 600,
                  textAlign: 'center',
                }}
              >
                {customState.firstName}
              </div>
            </div>
          ) : (
            <div style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={visuals.groom}
                alt="Groom"
                style={{ height: '100%', width: 'auto', maxWidth: '100%', objectFit: 'contain', filter: 'drop-shadow(0 6px 12px rgba(58,31,43,0.16))' }}
              />
              {isStudio ? <span className="lp-studio-portrait-hint">Tap to change Groom</span> : null}
            </div>
          )}
        </div>

        {/* Bride Position (Right of Center) */}
        <div
          key={`b-${visualKey}-${hasCustomBride ? 'custom' : 'art'}`}
          onClick={(e) => {
            if (!isStudio) return;
            e.stopPropagation();
            handleStudioSelectSlot('photo', 'bridePhotoUrl');
          }}
          style={{
            position: 'absolute',
            bottom: bottomOffset,
            right: hasCustomBride ? '8cqw' : '3cqw',
            height: figHeight,
            width: hasCustomBride ? '36cqw' : '44cqw',
            zIndex: 6,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            cursor: isStudio ? 'pointer' : 'default',
          }}
          className="lp-char-right"
        >
          {hasCustomBride ? (
            <div className="lp-arch-frame" style={{ width: '100%', height: frameHeight, position: 'relative' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={customState.bridePhotoUrl}
                alt={customState.secondName || 'Bride'}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: `${customState.bridePhotoPositionX ?? 50}% ${customState.bridePhotoPositionY ?? 15}%`,
                  transform: `scale(${customState.bridePhotoScale ?? 1})`,
                  transition: 'transform 0.15s ease-out',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  padding: '1.2cqw 2cqw',
                  background: 'linear-gradient(transparent, rgba(58,31,43,0.86))',
                  color: '#fff8ec',
                  fontSize: '2.7cqw',
                  fontWeight: 600,
                  textAlign: 'center',
                }}
              >
                {customState.secondName}
              </div>
            </div>
          ) : (
            <div style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={visuals.bride}
                alt="Bride"
                style={{ height: '100%', width: 'auto', maxWidth: '100%', objectFit: 'contain', filter: 'drop-shadow(0 6px 12px rgba(58,31,43,0.16))' }}
              />
              {isStudio ? <span className="lp-studio-portrait-hint">Tap to change Bride</span> : null}
            </div>
          )}
        </div>
      </>
    );
  };

  // Layered generated stage background for active scene
  const renderTerraceBackdrop = (visualKey: string) => {
    const v = getCeremonyVisuals(visualKey);
    return (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 1 }}>
        {/* Base Terrace Palace Gouache Art */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LAKESIDE_ASSETS.terraceBg}
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
        {/* Gentle Atmospheric Palette Wash per Ceremony */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: v.skyOverlay,
            pointerEvents: 'none',
          }}
        />
        {/* Top Hanging Garland + Lanterns */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={v.garland}
          alt=""
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: 'auto',
            objectFit: 'cover',
            objectPosition: 'top center',
            zIndex: 4,
            pointerEvents: 'none',
          }}
        />
        {/* Bottom-Left & Bottom-Right Diya/Flower Clusters */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={v.cornerL}
          alt=""
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '40cqw',
            height: 'auto',
            zIndex: 5,
            pointerEvents: 'none',
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={v.cornerR}
          alt=""
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: '40cqw',
            height: 'auto',
            zIndex: 5,
            pointerEvents: 'none',
          }}
        />
      </div>
    );
  };

  const computeDaysTo = (dStr?: string, tStr?: string) => {
    const dt = parseDateSafe(dStr, tStr, customState.weddingDate);
    return Math.max(0, Math.ceil((dt.getTime() - Date.now()) / 86400000));
  };

  const openDirections = (venueText?: string) => {
    const q = venueText || customState.mainVenue || 'Udaipur';
    if (customState.mapUrl && customState.mapUrl.startsWith('http')) {
      window.open(customState.mapUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    window.open(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const submitRsvpWhatsApp = () => {
    const phoneDigits = String(customState.rsvp || '').replace(/[^\d]/g, '');
    const msg = encodeURIComponent(
      `Namaste! ${guestName || 'Warm wishes'} (${guestCount}) joyfully confirms presence for ${customState.firstName} & ${customState.secondName}'s Wedding Celebration on ${formattedWedDate} at ${customState.mainVenue}!`
    );
    setRsvpSent(true);
    if (phoneDigits.length >= 10) {
      window.open(`https://wa.me/${phoneDigits}?text=${msg}`, '_blank', 'noopener,noreferrer');
    }
  };

  const isDesktopLayout = viewMode === 'laptop';

  return (
    <div className={`lp-root ${isDesktopLayout ? 'lp-laptop' : 'lp-phone'}`}>
      <style dangerouslySetInnerHTML={{ __html: SCOPED_CSS }} />

      {/* Desktop Ambient Lakeside Backdrop */}
      <div
        className="lp-ambient-bg"
        style={{ backgroundImage: `url(${LAKESIDE_ASSETS.terraceBg})` }}
      />

      {/* Main Responsive Stage Container */}
      <div className="lp-stage-wrap">
        {/* Desktop Left Nav Arrow in Story Mode */}
        {isDesktopLayout && phase === 'story' && (
          <button
            type="button"
            className="lp-desktop-arrow"
            aria-label="Previous story"
            onClick={() => goStep(safeStepIndex - 1)}
          >
            ‹
          </button>
        )}

        {/* 9:16 Stage Frame (Full-Bleed on Phone, Framed Jewel Box on Desktop) */}
        <div className="lp-phone-shell">
          {/* Falling Petals on Cover / Story / Burst */}
          {(phase === 'cover' || phase === 'story' || burstKey > 0) &&
            PETALS.map((p) => (
              <i
                key={`${p.id}-${burstKey}`}
                className="lp-petal"
                style={
                  {
                    left: `${p.left}%`,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    background: p.color,
                    '--d': `${p.dur}s`,
                    '--x': `${p.drift}px`,
                    animationDelay: `${p.delay}s`,
                  } as React.CSSProperties
                }
              />
            ))}

          {/* ================== STAGE 1: COVER CARD ================== */}
          {phase === 'cover' && (
            <section style={{ position: 'absolute', inset: 0, zIndex: 10 }}>
              {renderTerraceBackdrop('wedding')}
              {renderTerraceCouple('wedding', false)}

              {/* Easel card prop on terrace floor */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={LAKESIDE_ASSETS.easelCard}
                alt=""
                style={{
                  position: 'absolute',
                  bottom: '13cqw',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  height: '20cqw',
                  width: 'auto',
                  zIndex: 4,
                  opacity: 0.96,
                  filter: 'drop-shadow(0 6px 10px rgba(58,31,43,0.22))',
                  pointerEvents: 'none',
                }}
              />

              {/* Double Gold Ring Border */}
              <div
                style={{
                  position: 'absolute',
                  inset: '3.2cqw',
                  border: '1.5px solid var(--lp-gd)',
                  borderRadius: '6cqw',
                  pointerEvents: 'none',
                  boxShadow: 'inset 0 0 0 4px rgba(201,162,75,0.28)',
                  zIndex: 6,
                }}
              />

              {/* Center Sky Text Panel (Crystal clear readability in sky zone) */}
              <div
                className="lp-txt-rise"
                onClick={() => handleStudioSelectSlot('hero')}
                style={{
                  position: 'absolute',
                  top: '13.5%',
                  left: '6cqw',
                  right: '6cqw',
                  textAlign: 'center',
                  zIndex: 8,
                  padding: '3.2cqw 4.2cqw',
                  borderRadius: '5cqw',
                  background: 'radial-gradient(circle, rgba(253,246,238,0.88) 45%, rgba(253,246,238,0) 100%)',
                  cursor: isStudio ? 'pointer' : 'default',
                }}
              >
                <small
                  style={{
                    display: 'block',
                    font: '600 3cqw var(--lp-sans)',
                    letterSpacing: '0.16em',
                    color: 'var(--lp-pk)',
                    textTransform: 'uppercase',
                  }}
                >
                  {customState.eyebrow || ui.ganeshBlessing}
                </small>
                <h1
                  style={{
                    font: '700 13.5cqw / 0.96 var(--lp-serif)',
                    margin: '1.8cqw 0',
                    color: 'var(--lp-pl)',
                  }}
                >
                  {customState.firstName}
                  <i
                    style={{
                      display: 'block',
                      fontStyle: 'italic',
                      fontWeight: 600,
                      fontSize: '5.5cqw',
                      lineHeight: 1.15,
                      color: 'var(--lp-pk)',
                    }}
                  >
                    {customState.joiner || '&'}
                  </i>
                  {customState.secondName}
                </h1>
                <p style={{ font: '500 3.4cqw var(--lp-sans)', color: '#5a3a46' }}>
                  {customState.headline || ui.inviteCelebrate}
                </p>
                <span
                  style={{
                    display: 'inline-block',
                    margin: '2.4cqw 0 1.6cqw',
                    padding: '1.7cqw 5.5cqw',
                    border: '1px solid var(--lp-gd)',
                    borderRadius: '5cqw',
                    background: 'rgba(251,246,236,0.9)',
                    font: '600 3.1cqw var(--lp-sans)',
                    letterSpacing: '0.13em',
                    color: 'var(--lp-pl)',
                  }}
                >
                  {formattedWedDate.toUpperCase()}
                </span>
                <p style={{ font: '600 3.3cqw var(--lp-sans)', color: '#4a2b37' }}>
                  {customState.mainVenue}
                </p>
              </div>

              {/* Sound + Continue CTA */}
              <button
                type="button"
                aria-label="Toggle music"
                onClick={onToggleSound}
                style={{
                  position: 'absolute',
                  left: '5.5cqw',
                  bottom: '4cqw',
                  zIndex: 9,
                  width: '9cqw',
                  height: '9cqw',
                  borderRadius: '50%',
                  background: 'rgba(58,31,43,0.82)',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  backdropFilter: 'blur(4px)',
                }}
              >
                <span
                  className={!isMuted && isPlaying ? 'lp-eq-on' : ''}
                  style={{ display: 'flex', gap: '2px', alignItems: 'flex-end', height: '3.8cqw' }}
                >
                  <i style={{ width: '1cqw', background: '#fff', height: '32%', display: 'block' }} />
                  <i style={{ width: '1cqw', background: '#fff', height: '60%', display: 'block' }} />
                  <i style={{ width: '1cqw', background: '#fff', height: '42%', display: 'block' }} />
                </span>
              </button>

              <button
                type="button"
                onClick={handleContinueToStory}
                style={{
                  position: 'absolute',
                  right: '5.5cqw',
                  bottom: '4cqw',
                  zIndex: 9,
                  padding: '2.1cqw 5cqw',
                  borderRadius: '6cqw',
                  background: 'rgba(58,31,43,0.9)',
                  border: '1px solid rgba(201,162,75,0.68)',
                  color: '#fff',
                  font: '600 2.9cqw var(--lp-sans)',
                  letterSpacing: '0.14em',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.28)',
                }}
              >
                {ui.continueBtn.toUpperCase()} ›
              </button>
            </section>
          )}

          {/* ================== STAGE 0: SILK RIBBON & WAX SEAL GATE ================== */}
          {(phase === 'gate' || gateOpening) && (
            <section
              onClick={handleOpenGate}
              className={`lp-gate ${gateOpening ? 'open' : ''}`}
              style={{ backgroundImage: `url(${LAKESIDE_ASSETS.gateSilk})` }}
            >
              {/* Striped Pink & Gold Silk Bow from Uploaded Zip */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={LAKESIDE_ASSETS.gateBow}
                alt="Tap the bow to open"
                className="lp-gate-bow"
              />

              {/* Glossy Red Lotus Wax Seal Generated Prop */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={LAKESIDE_ASSETS.waxSeal}
                alt="Wax seal"
                className="lp-gate-seal"
              />

              <div
                style={{
                  position: 'absolute',
                  left: '5.5cqw',
                  right: '5.5cqw',
                  top: '46%',
                  textAlign: 'center',
                  color: 'var(--lp-pl)',
                  opacity: gateOpening ? 0 : 1,
                  transition: 'opacity 0.45s ease',
                  padding: '3.6cqw 3.8cqw 3.4cqw',
                  borderRadius: '5.5cqw',
                  background: 'rgba(255, 250, 242, 0.86)',
                  border: '1px solid rgba(201, 162, 75, 0.74)',
                  boxShadow: '0 14px 36px rgba(38, 14, 24, 0.32)',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <div
                  style={{
                    width: '14cqw',
                    height: '14cqw',
                    margin: '0 auto 2cqw',
                    borderRadius: '50%',
                    background: 'rgba(255,250,242,0.72)',
                    border: '1.5px solid rgba(58,31,43,0.45)',
                    display: 'grid',
                    placeItems: 'center',
                    font: '600 4.8cqw var(--lp-serif)',
                    letterSpacing: '0.1em',
                    backdropFilter: 'blur(4px)',
                  }}
                >
                  {initials}
                </div>

                <div style={{ font: '700 3.6cqw var(--lp-sans)', letterSpacing: '0.26em' }}>
                  {`${customState.firstName} ${customState.joiner || '&'} ${customState.secondName}`.toUpperCase()}
                </div>

                {/* Live Countdown */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: '4.5cqw', margin: '3.8cqw 0 2.8cqw' }}>
                  {[
                    [countdown.d, ui.days.toUpperCase()],
                    [countdown.h, ui.hours.toUpperCase()],
                    [countdown.m, ui.minutes.toUpperCase()],
                    [countdown.s, ui.seconds.toUpperCase()],
                  ].map(([val, lbl]) => (
                    <div key={String(lbl)} style={{ font: '700 6.8cqw/1 var(--lp-serif)', minWidth: '11cqw' }}>
                      {String(val).padStart(2, '0')}
                      <small style={{ display: 'block', font: '600 2cqw var(--lp-sans)', letterSpacing: '0.14em', marginTop: '0.8cqw' }}>
                        {lbl}
                      </small>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    display: 'inline-block',
                    padding: '1cqw 3.8cqw',
                    borderRadius: '4cqw',
                    background: 'rgba(255,250,242,0.72)',
                    font: '600 3.2cqw var(--lp-sans)',
                    letterSpacing: '0.06em',
                    animation: 'lpPulse 2s infinite',
                  }}
                >
                  {ui.tapBowOpen}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '3cqw',
                    marginTop: '3.2cqw',
                    font: '600 2.8cqw var(--lp-sans)',
                  }}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUserInteractAudio();
                      setRsvpModalOpen(true);
                    }}
                    style={{ background: 'rgba(255,250,242,0.78)', borderRadius: '4cqw', padding: '1.2cqw 3.2cqw', textDecoration: 'underline', textUnderlineOffset: '3px' }}
                  >
                    {ui.replyInvitation}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUserInteractAudio();
                      setPhase('invite');
                    }}
                    style={{ background: 'rgba(255,250,242,0.78)', borderRadius: '4cqw', padding: '1.2cqw 3.2cqw', textDecoration: 'underline', textUnderlineOffset: '3px' }}
                  >
                    {ui.seeDetails}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* ================== STAGE 2: ANIMATED WATERCOLOR STORY DECK ================== */}
          {phase === 'story' && activeChapter && (
            <section
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                heldActiveRef.current = false;
                heldTimerRef.current = setTimeout(() => {
                  heldActiveRef.current = true;
                  setPaused(true);
                }, 220);
              }}
              onPointerUp={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                if (heldTimerRef.current) clearTimeout(heldTimerRef.current);
                if (heldActiveRef.current) {
                  heldActiveRef.current = false;
                  setPaused(false);
                  return;
                }
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                if (e.clientX - rect.left < rect.width * 0.32) {
                  goStep(safeStepIndex - 1);
                } else {
                  goStep(safeStepIndex + 1);
                }
              }}
              style={{ position: 'absolute', inset: 0, zIndex: 12, cursor: 'pointer' }}
            >
              {renderTerraceBackdrop(activeChapter.visualKey)}
              {renderTerraceCouple(
                activeChapter.visualKey,
                activeChapter.position === 'bot'
              )}

              {/* Easel card prop on selected story scenes */}
              {activeChapter.showEasel && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={LAKESIDE_ASSETS.easelCard}
                  alt=""
                  style={{
                    position: 'absolute',
                    bottom: '13cqw',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    height: '21cqw',
                    width: 'auto',
                    zIndex: 4,
                    filter: 'drop-shadow(0 6px 10px rgba(58,31,43,0.22))',
                    pointerEvents: 'none',
                  }}
                />
              )}

              {/* Story Progress Bars */}
              <div
                style={{
                  position: 'absolute',
                  top: '2.2cqw',
                  left: '3cqw',
                  right: '3cqw',
                  display: 'flex',
                  gap: '0.8cqw',
                  zIndex: 10,
                }}
              >
                {chapters.map((ch, idx) => (
                  <div
                    key={ch.id}
                    style={{
                      flex: 1,
                      height: '3px',
                      borderRadius: '2px',
                      background: 'rgba(255,255,255,0.65)',
                      overflow: 'hidden',
                    }}
                  >
                    <i
                      style={{
                        display: 'block',
                        height: '100%',
                        background: 'var(--lp-gd)',
                        width:
                          idx < safeStepIndex
                            ? '100%'
                            : idx === safeStepIndex
                            ? `${progressPct}%`
                            : '0%',
                      }}
                    />
                  </div>
                ))}
              </div>

              {/* Top Right Control Pills: Music / Pause / Close to Full Invite */}
              <div
                style={{
                  position: 'absolute',
                  top: '5.5cqw',
                  right: '3cqw',
                  display: 'flex',
                  gap: '2cqw',
                  zIndex: 10,
                }}
              >
                <button
                  type="button"
                  aria-label="Toggle music"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSound();
                  }}
                  style={{
                    width: '8.8cqw',
                    height: '8.8cqw',
                    borderRadius: '50%',
                    background: 'rgba(58,31,43,0.72)',
                    color: '#fff',
                    display: 'grid',
                    placeItems: 'center',
                    backdropFilter: 'blur(4px)',
                  }}
                >
                  <span
                    className={!isMuted && isPlaying ? 'lp-eq-on' : ''}
                    style={{ display: 'flex', gap: '2px', alignItems: 'flex-end', height: '3.6cqw' }}
                  >
                    <i style={{ width: '1cqw', background: '#fff', height: '30%', display: 'block' }} />
                    <i style={{ width: '1cqw', background: '#fff', height: '65%', display: 'block' }} />
                    <i style={{ width: '1cqw', background: '#fff', height: '42%', display: 'block' }} />
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={paused ? 'Play story' : 'Pause story'}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPaused((p) => !p);
                  }}
                  style={{
                    width: '8.8cqw',
                    height: '8.8cqw',
                    borderRadius: '50%',
                    background: 'rgba(58,31,43,0.72)',
                    color: '#fff',
                    fontSize: '3.2cqw',
                    display: 'grid',
                    placeItems: 'center',
                    backdropFilter: 'blur(4px)',
                  }}
                >
                  {paused ? '▶' : '❚❚'}
                </button>
                <button
                  type="button"
                  aria-label="Open full invitation"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPhase('invite');
                  }}
                  style={{
                    width: '8.8cqw',
                    height: '8.8cqw',
                    borderRadius: '50%',
                    background: 'rgba(58,31,43,0.72)',
                    color: '#fff',
                    fontSize: '3.5cqw',
                    display: 'grid',
                    placeItems: 'center',
                    backdropFilter: 'blur(4px)',
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Chapter Content Typography Layer */}
              {activeChapter.position === 'bot' && activeChapter.event ? (
                <>
                  {/* Frosted Cream Scrim Bottom Card */}
                  <div
                    className="lp-txt-rise"
                    onClick={() => handleStudioSelectSlot('event', undefined, activeChapter.eventIndex)}
                    style={{
                      position: 'absolute',
                      left: '5cqw',
                      right: '5cqw',
                      bottom: '10.2cqw',
                      padding: '2.8cqw 4.5cqw',
                      borderRadius: '4.5cqw',
                      border: '1px solid rgba(201,162,75,0.55)',
                      background: getCeremonyVisuals(activeChapter.visualKey).scrimColor,
                      boxShadow: '0 10px 26px rgba(58,31,43,0.14)',
                      textAlign: 'center',
                      zIndex: 8,
                    }}
                  >
                    <small
                      style={{
                        display: 'inline-block',
                        marginBottom: '1.2cqw',
                        padding: '0.8cqw 3.4cqw',
                        borderRadius: '4cqw',
                        background: '#fffaf2',
                        border: '1px solid var(--lp-gd)',
                        color: '#9c1c52',
                        fontSize: '2.9cqw',
                        fontWeight: 700,
                      }}
                    >
                      {ui.inDays(computeDaysTo(activeChapter.event.date, activeChapter.event.time))}
                    </small>
                    <h2 style={{ font: '700 8.8cqw/1.05 var(--lp-serif)', color: 'var(--lp-pl)', margin: '0.8cqw 0' }}>
                      {activeChapter.event.name}
                    </h2>
                    <b style={{ display: 'block', font: '700 4cqw/1.3 var(--lp-sans)', color: 'var(--lp-pl)' }}>
                      {activeChapter.event.date || formattedWedDate}
                    </b>
                    <p style={{ font: '600 3.6cqw/1.35 var(--lp-sans)', color: '#5a3a46', marginTop: '0.4cqw' }}>
                      {activeChapter.event.time}
                    </p>
                    <div
                      style={{
                        width: '10cqw',
                        height: '2px',
                        margin: '1.4cqw auto',
                        background: 'linear-gradient(90deg, transparent, var(--lp-gd), transparent)',
                      }}
                    />
                    <p style={{ font: '500 3.5cqw/1.35 var(--lp-sans)', color: '#4a2b37' }}>
                      {activeChapter.event.venue || customState.mainVenue}
                    </p>
                  </div>

                  {/* Directions Pill Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openDirections(activeChapter.event?.venue);
                    }}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      bottom: '3.2cqw',
                      transform: 'translateX(-50%)',
                      zIndex: 10,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '1.8cqw',
                      padding: '1.8cqw 4.4cqw',
                      borderRadius: '6cqw',
                      background: 'rgba(58,31,43,0.88)',
                      color: '#fff',
                      font: '600 3.1cqw var(--lp-sans)',
                      backdropFilter: 'blur(4px)',
                    }}
                  >
                    <span>📍 Directions</span>
                  </button>
                </>
              ) : (
                <div
                  key={activeChapter.id}
                  className="lp-txt-rise"
                  style={{
                    position: 'absolute',
                    left: '5.5cqw',
                    right: '5.5cqw',
                    top: activeChapter.position === 'mid' ? '26%' : '15.5%',
                    textAlign: 'center',
                    zIndex: 8,
                    padding: '3.6cqw 4cqw',
                    borderRadius: '5cqw',
                    background: 'radial-gradient(circle, rgba(253,246,238,0.88) 45%, rgba(253,246,238,0) 100%)',
                  }}
                >
                  {activeChapter.kind === 'blessing' && (
                    <>
                      <small style={{ display: 'block', font: '600 3cqw var(--lp-sans)', letterSpacing: '0.18em', color: 'var(--lp-pk)', textTransform: 'uppercase' }}>
                        {customState.eyebrow || ui.ganeshBlessing}
                      </small>
                      <h1 style={{ font: '700 13.5cqw/0.96 var(--lp-serif)', margin: '2cqw 0' }}>
                        {customState.firstName}
                        <i style={{ display: 'block', fontStyle: 'italic', fontSize: '5.5cqw', color: 'var(--lp-pk)' }}>
                          {customState.joiner || '&'}
                        </i>
                        {customState.secondName}
                      </h1>
                    </>
                  )}

                  {activeChapter.kind === 'names' && (
                    <>
                      <small style={{ display: 'block', font: '600 2.9cqw var(--lp-sans)', letterSpacing: '0.2em', color: 'var(--lp-pk)', textTransform: 'uppercase' }}>
                        {ui.weddingCelebrationOf}
                      </small>
                      <h1 style={{ font: '700 17cqw/0.92 var(--lp-serif)', margin: '2cqw 0' }}>
                        {customState.firstName}
                        <i style={{ display: 'block', fontStyle: 'italic', fontSize: '6.2cqw', color: 'var(--lp-pk)' }}>
                          {customState.joiner || '&'}
                        </i>
                        {customState.secondName}
                      </h1>
                    </>
                  )}

                  {activeChapter.kind === 'elders' && (
                    <div onClick={() => handleStudioSelectSlot('family')}>
                      <p style={{ font: '500 4cqw var(--lp-sans)', color: '#7a5865' }}>
                        {ui.togetherFamilies}
                      </p>
                      <small style={{ display: 'block', marginTop: '2.2cqw', font: '600 3cqw var(--lp-sans)', letterSpacing: '0.18em', color: 'var(--lp-pk)', textTransform: 'uppercase' }}>
                        {ui.divineBlessings}
                      </small>
                      <p style={{ font: '600 4.8cqw/1.4 var(--lp-serif)', marginTop: '1cqw' }}>
                        {customState.eldersBlessing}
                      </p>
                    </div>
                  )}

                  {activeChapter.kind === 'parents' && (
                    <div onClick={() => handleStudioSelectSlot('family')}>
                      <small style={{ display: 'block', font: '700 3.2cqw var(--lp-sans)', letterSpacing: '0.2em', color: 'var(--lp-pk)', textTransform: 'uppercase' }}>
                        {customState.firstName}
                      </small>
                      <p style={{ font: '500 4.1cqw/1.45 var(--lp-sans)', marginBottom: '2.5cqw' }}>
                        {customState.groomParents}
                      </p>
                      <small style={{ display: 'block', font: '700 3.2cqw var(--lp-sans)', letterSpacing: '0.2em', color: 'var(--lp-pk)', textTransform: 'uppercase' }}>
                        {customState.secondName}
                      </small>
                      <p style={{ font: '500 4.1cqw/1.45 var(--lp-sans)' }}>
                        {customState.brideParents}
                      </p>
                    </div>
                  )}

                  {activeChapter.kind === 'hosts' && (
                    <div onClick={() => handleStudioSelectSlot('family')}>
                      {customState.lovingMemory ? (
                        <>
                          <small style={{ display: 'block', font: '600 2.8cqw var(--lp-sans)', letterSpacing: '0.16em', color: 'var(--lp-pk)', textTransform: 'uppercase' }}>
                            In loving memory of
                          </small>
                          <p style={{ font: '600 4cqw/1.35 var(--lp-sans)', marginBottom: '2cqw' }}>
                            {customState.lovingMemory}
                          </p>
                        </>
                      ) : null}
                      <small style={{ display: 'block', font: '600 2.8cqw var(--lp-sans)', letterSpacing: '0.16em', color: 'var(--lp-pk)', textTransform: 'uppercase' }}>
                        {ui.hostedBy}
                      </small>
                      <p style={{ font: '600 4.1cqw/1.35 var(--lp-sans)', marginBottom: '2cqw' }}>
                        {customState.host}
                      </p>
                      {customState.littleOnes ? (
                        <>
                          <small style={{ display: 'block', font: '600 2.7cqw var(--lp-sans)', letterSpacing: '0.16em', color: 'var(--lp-pk)', textTransform: 'uppercase' }}>
                            From the little ones
                          </small>
                          <p style={{ font: 'italic 600 3.8cqw/1.35 var(--lp-serif)', color: '#5a3a46' }}>
                            {customState.littleOnes}
                          </p>
                        </>
                      ) : null}
                    </div>
                  )}

                  {activeChapter.kind === 'save-date' && (
                    <div onClick={() => handleStudioSelectSlot('when_where')}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={LAKESIDE_ASSETS.waxSeal}
                        alt=""
                        style={{ width: '11cqw', height: '11cqw', margin: '0 auto 1.2cqw' }}
                      />
                      <p style={{ font: '500 4.2cqw/1.4 var(--lp-sans)' }}>
                        {customState.headline || ui.inviteCelebrate}
                      </p>
                      <small style={{ display: 'block', marginTop: '1.5cqw', font: '700 3cqw var(--lp-sans)', letterSpacing: '0.2em', color: 'var(--lp-pk)', textTransform: 'uppercase' }}>
                        {ui.saveTheDate}
                      </small>
                      <div style={{ width: '10cqw', height: '2px', margin: '1.6cqw auto', background: 'var(--lp-gd)' }} />
                      <b style={{ display: 'block', font: '700 5.4cqw var(--lp-serif)' }}>
                        {formattedWedDate}
                      </b>
                      <p style={{ font: '500 3.6cqw var(--lp-sans)', color: '#5a3a46', marginTop: '1cqw' }}>
                        {customState.mainVenue}
                      </p>
                    </div>
                  )}

                  {activeChapter.kind === 'closing' && (
                    <div onClick={() => handleStudioSelectSlot('words')}>
                      <h2 style={{ font: '700 8.8cqw/1.05 var(--lp-serif)', color: 'var(--lp-pl)' }}>
                        {customState.closingHeading || ui.presenceBlessing}
                      </h2>
                      <p style={{ font: '600 3.9cqw/1.45 var(--lp-sans)', color: 'var(--lp-pk)', marginTop: '1.6cqw' }}>
                        {customState.closingNote || ui.waitingWelcome}
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPhase('invite');
                        }}
                        style={{
                          marginTop: '3.6cqw',
                          padding: '2.6cqw 6.5cqw',
                          borderRadius: '6cqw',
                          background: 'var(--lp-gd)',
                          color: 'var(--lp-pl)',
                          font: '700 3.8cqw var(--lp-sans)',
                          boxShadow: '0 8px 20px rgba(201,162,75,0.55)',
                        }}
                      >
                        {ui.seeDetails} ⌄
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Desktop Right Panel & Next Arrow in Story Mode */}
        {isDesktopLayout && phase === 'story' && (
          <button
            type="button"
            className="lp-desktop-arrow"
            aria-label="Next story"
            onClick={() => goStep(safeStepIndex + 1)}
          >
            ›
          </button>
        )}

        {isDesktopLayout && phase !== 'invite' && (
          <aside className="lp-desktop-aside">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#9c1c52' }}>
                Lakeside Palace Edition
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LAKESIDE_ASSETS.waxSeal} alt="" style={{ width: '34px', height: '34px' }} />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--lp-serif)', fontSize: '28px', fontWeight: 700, lineHeight: 1.1 }}>
                {customState.firstName} {customState.joiner || '&'} {customState.secondName}
              </div>
              <div style={{ fontSize: '13px', color: '#6b4755', marginTop: '4px' }}>
                {formattedWedDate} • {customState.mainVenue}
              </div>
            </div>

            <div style={{ display: 'grid', gap: '5px', maxHeight: '360px', overflowY: 'auto', paddingRight: '2px' }}>
              {chapters.map((ch, idx) => {
                const isAct = phase === 'story' && safeStepIndex === idx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      onUserInteractAudio();
                      setPhase('story');
                      setGateOpening(false);
                      goStep(idx);
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '6px 11px',
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontWeight: isAct ? 700 : 500,
                      background: isAct ? '#b3245f' : 'rgba(201,162,75,0.14)',
                      color: isAct ? '#fff' : '#3a1f2b',
                      border: isAct ? '1px solid #b3245f' : '1px solid rgba(201,162,75,0.35)',
                    }}
                  >
                    {idx + 1}. {ch.label}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: '8px', paddingTop: '4px' }}>
              <button
                type="button"
                onClick={onToggleSound}
                style={{
                  flex: 1,
                  padding: '9px 10px',
                  borderRadius: '10px',
                  background: '#3a1f2b',
                  color: '#fff',
                  fontSize: '12.5px',
                  fontWeight: 600,
                }}
              >
                {isMuted || !isPlaying ? '▶ Play Music' : '❚❚ Pause Music'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUserInteractAudio();
                  setPhase('invite');
                }}
                style={{
                  flex: 1,
                  padding: '9px 10px',
                  borderRadius: '10px',
                  background: '#c9a24b',
                  color: '#3a1f2b',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                Full Invite
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* ================== STAGE 3: FULL SCROLLABLE INVITATION PAGE (#inv) ================== */}
      {phase === 'invite' && (
        <section
          className="lp-inv-scroll"
          style={{
            background: `#fbf6ec url(${LAKESIDE_ASSETS.paperTexture}) center / cover fixed`,
          }}
        >
          {/* Repeating Watercolor Pink/White Garland Banner */}
          <div
            style={{
              width: '100%',
              height: 'clamp(96px, 16vw, 190px)',
              background: `url(${LAKESIDE_ASSETS.garlandPinkWhite}) repeat-x top center / auto 100%`,
            }}
          />

          <div
            style={{
              maxWidth: '1020px',
              margin: '10px auto 0',
              padding: '0 16px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '28px',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* Left Column: Floral Framed Couple Portrait Showcase */}
            <div
              style={{
                position: 'relative',
                width: 'clamp(240px, 42vw, 330px)',
                height: 'clamp(310px, 54vw, 420px)',
                flex: 'none',
                borderRadius: '50%',
                border: '3px solid #c9a24b',
                boxShadow: '0 16px 38px rgba(58,31,43,0.24), inset 0 0 0 8px rgba(255,250,242,0.8)',
                overflow: 'hidden',
                background: `url(${LAKESIDE_ASSETS.terraceBg}) center / cover`,
              }}
            >
              {/* Groom & Bride inside oval frame */}
              <div
                onClick={() => handleStudioSelectSlot('photo', 'groomPhotoUrl')}
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: '6%',
                  width: '45%',
                  height: customState.groomPhotoUrl ? '70%' : '82%',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  cursor: isStudio ? 'pointer' : 'default',
                }}
              >
                {customState.groomPhotoUrl ? (
                  <div className="lp-arch-frame" style={{ width: '100%', height: '100%' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={customState.groomPhotoUrl}
                      alt={customState.firstName}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: `${customState.groomPhotoPositionX ?? 50}% ${customState.groomPhotoPositionY ?? 15}%`,
                        transform: `scale(${customState.groomPhotoScale ?? 1})`,
                      }}
                    />
                  </div>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={LAKESIDE_ASSETS.thankyouGroom}
                    alt="Groom"
                    style={{ height: '100%', width: 'auto', objectFit: 'contain' }}
                  />
                )}
              </div>

              <div
                onClick={() => handleStudioSelectSlot('photo', 'bridePhotoUrl')}
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: '6%',
                  width: '45%',
                  height: customState.bridePhotoUrl ? '70%' : '82%',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  cursor: isStudio ? 'pointer' : 'default',
                }}
              >
                {customState.bridePhotoUrl ? (
                  <div className="lp-arch-frame" style={{ width: '100%', height: '100%' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={customState.bridePhotoUrl}
                      alt={customState.secondName}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: `${customState.bridePhotoPositionX ?? 50}% ${customState.bridePhotoPositionY ?? 15}%`,
                        transform: `scale(${customState.bridePhotoScale ?? 1})`,
                      }}
                    />
                  </div>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={LAKESIDE_ASSETS.thankyouBride}
                    alt="Bride"
                    style={{ height: '100%', width: 'auto', objectFit: 'contain' }}
                  />
                )}
              </div>

              {/* Wax seal crest at top of oval */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={LAKESIDE_ASSETS.waxSeal}
                alt=""
                style={{
                  position: 'absolute',
                  top: '12px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: '54px',
                  height: '54px',
                  filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.25))',
                }}
              />
            </div>

            {/* Right Column: Arched Cream Invitation Card */}
            <div
              style={{
                flex: '1 1 320px',
                maxWidth: '500px',
                padding: '50px 28px 34px',
                textAlign: 'center',
                background: '#fffaf5',
                border: '1.5px solid #c9a24b',
                borderRadius: '50% 50% 24px 24px / 110px 110px 24px 24px',
                outline: '1px solid #c9a24b',
                outlineOffset: '-9px',
                boxShadow: '0 16px 44px rgba(58,31,43,0.16)',
                position: 'relative',
              }}
            >
              <small style={{ font: '600 12px var(--lp-sans)', letterSpacing: '0.26em', color: '#6b3b4d', textTransform: 'uppercase' }}>
                {customState.eyebrow || ui.withJoy}
              </small>

              <h3
                onClick={() => handleStudioSelectSlot('names')}
                style={{ font: '600 clamp(48px, 8vw, 76px) / 0.94 var(--lp-serif)', margin: '14px 0 8px', color: 'var(--lp-pl)' }}
              >
                {customState.firstName}
                <i style={{ display: 'block', fontSize: '0.48em', lineHeight: 1.15, margin: '4px 0', color: 'var(--lp-pk)' }}>
                  {customState.joiner || '&'}
                </i>
                {customState.secondName}
              </h3>

              <p
                onClick={() => handleStudioSelectSlot('words')}
                style={{ font: '500 15.5px / 1.65 var(--lp-sans)', color: '#5a3a46', margin: '0 auto 14px', maxWidth: '390px' }}
              >
                {customState.message}
              </p>

              <div
                onClick={() => handleStudioSelectSlot('when_where')}
                style={{
                  margin: '16px 0',
                  padding: '10px',
                  borderBlock: '1px solid #c9a24b',
                  font: '700 clamp(17px, 2.8vw, 22px) var(--lp-serif)',
                  color: 'var(--lp-pl)',
                }}
              >
                {formattedWedDate} • {customState.mainTime}
              </div>

              <p style={{ font: '600 16px var(--lp-sans)', color: '#4a2b37' }}>
                {customState.mainVenue}
                {customState.mainCity ? ` • ${customState.mainCity}` : ''}
              </p>

              {/* Ceremony Events List */}
              <div style={{ margin: '18px 0', textAlign: 'left', display: 'grid', gap: '10px' }}>
                {(customState.events || []).map((ev, idx) => (
                  <div
                    key={`${ev.name}-${idx}`}
                    onClick={() => handleStudioSelectSlot('event', undefined, idx)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 14px',
                      borderRadius: '12px',
                      background: '#f6e9d6',
                      fontSize: '13.5px',
                      cursor: isStudio ? 'pointer' : 'default',
                    }}
                  >
                    <b style={{ fontFamily: 'var(--lp-serif)', fontSize: '19px', color: 'var(--lp-pl)' }}>
                      {ev.name}
                    </b>
                    <span style={{ textAlign: 'right', lineHeight: 1.35, color: '#5a3a46' }}>
                      {ev.date} • {ev.time}
                      <br />
                      <small style={{ color: '#7a5260' }}>{ev.venue}</small>
                    </span>
                  </div>
                ))}
              </div>

              {/* Family Credits */}
              <div
                onClick={() => handleStudioSelectSlot('family')}
                style={{ marginTop: '14px', fontSize: '13.5px', color: '#5a3a46', lineHeight: 1.6 }}
              >
                <div><strong>Groom&apos;s Family:</strong> {customState.groomParents}</div>
                <div><strong>Bride&apos;s Family:</strong> {customState.brideParents}</div>
                {customState.host ? <div style={{ marginTop: '4px', color: '#9c1c52', fontWeight: 600 }}>{customState.host}</div> : null}
              </div>

              {/* Action Buttons: Directions, RSVP, Music */}
              <div style={{ display: 'flex', gap: '10px', marginTop: '18px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setRsvpModalOpen(true)}
                  style={{
                    flex: '1 1 130px',
                    padding: '11px 14px',
                    borderRadius: '12px',
                    background: 'var(--lp-pk)',
                    color: '#fff',
                    font: '600 14.5px var(--lp-sans)',
                  }}
                >
                  {ui.replyInvitation}
                </button>
                <button
                  type="button"
                  onClick={() => openDirections(customState.mainVenue)}
                  style={{
                    flex: '1 1 130px',
                    padding: '11px 14px',
                    borderRadius: '12px',
                    background: '#fff',
                    color: 'var(--lp-pk)',
                    border: '1px solid var(--lp-pk)',
                    font: '600 14.5px var(--lp-sans)',
                  }}
                >
                  Venue Directions
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Controls: Sound Toggle + Replay Story */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '18px', marginTop: '26px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onToggleSound}
              style={{
                padding: '9px 18px',
                borderRadius: '24px',
                background: '#3a1f2b',
                color: '#fff',
                font: '600 13.5px var(--lp-sans)',
              }}
            >
              {isMuted || !isPlaying ? '♪ Play Music' : '❚❚ Pause Music'}
            </button>
            <button
              type="button"
              onClick={replayAll}
              style={{
                padding: '9px 18px',
                borderRadius: '24px',
                background: '#fffaf5',
                border: '1px solid #c9a24b',
                color: '#6b3b4d',
                font: '600 13.5px var(--lp-sans)',
              }}
            >
              ↺ {ui.watchAgain || 'Replay the invitation'}
            </button>
          </div>
        </section>
      )}

      {/* Interactive RSVP Blessing Dialog */}
      {rsvpModalOpen && (
        <div
          onClick={() => setRsvpModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(26, 12, 18, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            backdropFilter: 'blur(6px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '380px',
              background: '#fffaf5',
              borderRadius: '22px',
              border: '1.5px solid #c9a24b',
              padding: '24px',
              textAlign: 'center',
              boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LAKESIDE_ASSETS.waxSeal} alt="" style={{ width: '56px', height: '56px', margin: '0 auto 10px' }} />
            <h4 style={{ font: '700 26px var(--lp-serif)', color: 'var(--lp-pl)', marginBottom: '6px' }}>
              {ui.replyInvitation}
            </h4>
            <p style={{ fontSize: '13px', color: '#6b4755', marginBottom: '16px' }}>
              Send your loving confirmation for {customState.firstName} &amp; {customState.secondName}&apos;s wedding
            </p>
            {rsvpSent ? (
              <div style={{ padding: '14px', borderRadius: '12px', background: '#eef7f0', color: '#276738', fontSize: '14px', fontWeight: 600 }}>
                Thank you! With folded hands, we look forward to celebrating with you.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '10px' }}>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your Name & Family"
                  style={{
                    padding: '11px 14px',
                    borderRadius: '12px',
                    border: '1px solid #c9a24b',
                    background: '#fff',
                    font: '500 14px var(--lp-sans)',
                  }}
                />
                <input
                  type="text"
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  placeholder="Number of Guests (e.g. 2 Guests)"
                  style={{
                    padding: '11px 14px',
                    borderRadius: '12px',
                    border: '1px solid #c9a24b',
                    background: '#fff',
                    font: '500 14px var(--lp-sans)',
                  }}
                />
                <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                  <button
                    type="button"
                    onClick={submitRsvpWhatsApp}
                    style={{
                      flex: 1,
                      padding: '11px',
                      borderRadius: '12px',
                      background: 'var(--lp-pk)',
                      color: '#fff',
                      font: '600 14px var(--lp-sans)',
                    }}
                  >
                    Confirm Attendance
                  </button>
                  <button
                    type="button"
                    onClick={() => setRsvpModalOpen(false)}
                    style={{
                      padding: '11px 16px',
                      borderRadius: '12px',
                      background: '#fff',
                      color: '#6b3b4d',
                      border: '1px solid #c9a24b',
                      font: '600 14px var(--lp-sans)',
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
