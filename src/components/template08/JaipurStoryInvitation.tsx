'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface JaipurEventItem {
  name: string;
  icon?: string;
  date: string;
  time: string;
  venue: string;
}

export interface JaipurCustomState {
  firstName: string;
  secondName: string;
  joiner: string;
  names: string;
  cardLanguage: string;
  eyebrow: string;
  headline: string;
  brideParents: string;
  groomParents: string;
  host: string;
  mainDate: string;
  mainTime: string;
  mainVenue: string;
  mainCity: string;
  mapUrl: string;
  message: string;
  closingHeading: string;
  closingNote: string;
  rsvp: string;
  groomPhotoUrl: string;
  bridePhotoUrl: string;
  groomPhotoPositionX: number;
  groomPhotoPositionY: number;
  groomPhotoScale: number;
  bridePhotoPositionX: number;
  bridePhotoPositionY: number;
  bridePhotoScale: number;
  weddingDate: string;
  events: JaipurEventItem[];
  audioSource: string;
  audioStart: number;
  audioEnd: number;
}

interface JaipurStoryInvitationProps {
  customState: JaipurCustomState;
  viewMode: 'phone' | 'laptop';
  isStudio?: boolean;
  initialTime?: number | null;
  skipGate?: boolean;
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

const ASSETS = {
  gate: '/jaipur-story-assets/webp/01_gate.webp',
  court: '/jaipur-story-assets/webp/02_courtyard.webp',
  drum: '/jaipur-story-assets/webp/03_drummers.webp',
  dance: '/jaipur-story-assets/webp/04_dancer.webp',
  gan: '/jaipur-story-assets/webp/05_ganesha.webp',
  inv: '/jaipur-story-assets/webp/06_invite_blank.webp',
  wom: '/jaipur-story-assets/webp/07_women_sangeet.webp',
  meh: '/jaipur-story-assets/webp/08_mehndi.webp',
  hcrowd: '/jaipur-story-assets/webp/09_haldi_crowd.webp',
  hal: '/jaipur-story-assets/webp/10_haldi.webp',
  sdance: '/jaipur-story-assets/webp/11_sangeet_dance.webp',
  sang: '/jaipur-story-assets/webp/12_sangeet.webp',
  bar: '/jaipur-story-assets/webp/13_baraat.webp',
  var: '/jaipur-story-assets/webp/14_varmala.webp',
  coup: '/jaipur-story-assets/webp/15_couple.webp',
  cer: '/jaipur-story-assets/webp/16_ceremony_blank.webp',
  vid: '/jaipur-story-assets/webp/19_vidaai.webp',
};

const END_SEC = 104.6;
const IW = 1376;
const IH = 768;

type CamKey = [number, number, number, number];
interface SceneDef {
  id: string;
  img: keyof typeof ASSETS;
  s: number;
  f: number;
  pet: number;
  blur?: boolean;
  cam: CamKey[];
}

const cardCam = (cx: number): CamKey[] => [
  [0, cx, 0.5, 1],
  [1.0, cx + 0.008, 0.5, 1.03],
  [2.3, 0.212, 0.5, 1],
  [9.0, 0.212, 0.5, 1.02],
];

const SCENES: SceneDef[] = [
  { id: 'gate', img: 'gate', s: 0, f: 0, pet: 0.2, cam: [[0, 0.5, 0.5, 1], [4.2, 0.5, 0.62, 1.9]] },
  { id: 'court', img: 'court', s: 4.2, f: 1.2, pet: 1.0, cam: [[0, 0.5, 0.55, 1.32], [1.6, 0.44, 0.5, 1.05], [3.4, 0.58, 0.5, 1.05]] },
  { id: 'drum', img: 'drum', s: 7.3, f: 1.0, pet: 0.9, cam: [[0, 0.34, 0.5, 1.05], [2.2, 0.66, 0.5, 1.05]] },
  { id: 'dance', img: 'dance', s: 9.4, f: 1.2, pet: 1.0, cam: [[0, 0.5, 0.5, 1], [3.0, 0.5, 0.46, 1.2]] },
  { id: 'gan', img: 'gan', s: 12.3, f: 1.2, pet: 0.85, cam: [[0, 0.5, 0.4, 1.38], [5.2, 0.5, 0.6, 1.1]] },
  { id: 'inv', img: 'inv', s: 17.2, f: 1.4, pet: 0.18, cam: [[0, 0.5, 0.5, 1], [13.4, 0.5, 0.5, 1.035]] },
  { id: 'wom', img: 'wom', s: 30.4, f: 1.2, pet: 0.3, cam: [[0, 0.3, 0.5, 1], [3.9, 0.7, 0.5, 1.02]] },
  { id: 'meh', img: 'meh', s: 34.0, f: 1.0, pet: 0.2, cam: cardCam(0.655) },
  { id: 'hcrowd', img: 'hcrowd', s: 41.4, f: 0.9, pet: 0.5, cam: [[0, 0.36, 0.55, 1], [3.7, 0.64, 0.55, 1.05]] },
  { id: 'hal', img: 'hal', s: 45.0, f: 0.9, pet: 0.2, cam: cardCam(0.69) },
  { id: 'sdance', img: 'sdance', s: 52.3, f: 1.3, pet: 0.2, cam: [[0, 0.5, 0.52, 1.12], [3.5, 0.5, 0.5, 1]] },
  { id: 'sang', img: 'sang', s: 55.4, f: 1.0, pet: 0.1, cam: cardCam(0.69) },
  { id: 'bar', img: 'bar', s: 62.1, f: 0.9, pet: 1.0, cam: [[0, 0.5, 0.36, 1], [2.7, 0.5, 0.36, 1.02], [5.4, 0.62, 0.55, 1.04]] },
  { id: 'var', img: 'var', s: 67.8, f: 0.9, pet: 0.5, cam: [[0, 0.5, 0.48, 1], [6.8, 0.5, 0.47, 2.05]] },
  { id: 'coup', img: 'coup', s: 74.6, f: 2.2, pet: 0.85, blur: true, cam: [[0, 0.5, 0.52, 0.56], [6.8, 0.5, 0.52, 0.74]] },
  { id: 'cer', img: 'cer', s: 79.3, f: 2.3, pet: 0.1, cam: [[0, 0.5, 0.5, 1], [9.0, 0.5, 0.5, 1.035]] },
  { id: 'pher', img: 'var', s: 88.0, f: 2.4, pet: 0.4, cam: [[0, 0.5, 0.49, 2.3], [6.8, 0.5, 0.49, 3.0]] },
  { id: 'clos', img: 'cer', s: 94.8, f: 0.9, pet: 0.3, cam: [[0, 0.5, 0.5, 1], [6.0, 0.5, 0.5, 1.035]] },
  { id: 'vid', img: 'vid', s: 100.7, f: 1.9, pet: 0.7, cam: [[0, 0.27, 0.55, 1.12], [3.4, 0.78, 0.5, 1.16]] },
];

// Key chapter checkpoints for quick Prev/Next skipping & Studio focus
const CHAPTER_TIMES = [
  { label: 'Gate', t: 0.6 },
  { label: 'Ganesha', t: 14.5 },
  { label: 'Invite', t: 29.8 },
  { label: 'Mehndi', t: 40.6 },
  { label: 'Haldi', t: 51.6 },
  { label: 'Sangeet', t: 61.6 },
  { label: 'Baraat', t: 64.5 },
  { label: 'Couple', t: 77.6 },
  { label: 'Wedding', t: 87.6 },
  { label: 'Closing', t: 100.2 },
];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);

function camAt(keys: CamKey[], lt: number): CamKey {
  if (lt <= keys[0][0]) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (lt <= keys[i][0]) {
      const a = keys[i - 1];
      const b = keys[i];
      const p = ease((lt - a[0]) / (b[0] - a[0]));
      return [0, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p, a[3] + (b[3] - a[3]) * p];
    }
  }
  return keys[keys.length - 1];
}

function fmtSec(x: number): string {
  const safe = Math.max(0, x);
  return `${Math.floor(safe / 60)}:${String(Math.floor(safe % 60)).padStart(2, '0')}`;
}

function splitIntoBalancedLines(text: string, maxChars = 18): string[] {
  const clean = String(text || '').trim();
  if (!clean) return [];
  if (clean.includes('\n')) return clean.split('\n').map((s) => s.trim()).filter(Boolean);
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if ((cur + ' ' + w).length <= maxChars) {
      cur += ' ' + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 12);
}

function splitParentPair(raw: string): [string, string] {
  const clean = String(raw || '').trim();
  if (!clean) return ['', ''];
  if (clean.includes('\n')) {
    const parts = clean.split('\n').map((s) => s.trim()).filter(Boolean);
    return [parts[0] || '', parts.slice(1).join(' ')];
  }
  const ampParts = clean.split(/\s*(?:&|\band\b)\s*/i).map((s) => s.trim()).filter(Boolean);
  if (ampParts.length >= 2) {
    return [ampParts[0], ampParts.slice(1).join(' & ')];
  }
  return [clean, ''];
}

function splitVenueTwoLines(venue: string, fallbackCity?: string): string[] {
  const v = String(venue || '').trim();
  if (!v) return fallbackCity ? [fallbackCity] : ['Jai Mahal Palace', 'Jaipur'];
  if (v.includes('\n')) return v.split('\n').map((s) => s.trim()).filter(Boolean);
  if (v.includes(',')) return v.split(',').map((s) => s.trim()).filter(Boolean);
  return fallbackCity && !v.toLowerCase().includes(fallbackCity.toLowerCase()) ? [v, fallbackCity] : [v];
}

function buildMapsHref(mapUrl: string, venue: string, city: string): string {
  const clean = String(mapUrl || '').trim();
  if (clean && /^https?:\/\//i.test(clean)) return clean;
  const query = encodeURIComponent([venue, city].filter(Boolean).join(', ') || 'Jai Mahal Palace, Jaipur');
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

function buildWhatsappHref(rsvp: string, names: string): string {
  const digits = String(rsvp || '').replace(/[^\d]/g, '');
  const msg = encodeURIComponent(`Warmest congratulations to ${names}! We would love to celebrate your royal wedding.`);
  if (digits.length >= 8) {
    const phone = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${phone}?text=${msg}`;
  }
  return `https://wa.me/?text=${msg}`;
}

const OrnSvg: React.FC = () => (
  <svg className="jp-orn" viewBox="0 0 160 20" aria-hidden="true">
    <path d="M4 10H64M96 10H156" stroke="#8c1130" strokeWidth="1.6" />
    <path d="M80 2L88 10 80 18 72 10Z" fill="#8c1130" />
    <circle cx="66" cy="10" r="2.4" fill="#8c1130" />
    <circle cx="94" cy="10" r="2.4" fill="#8c1130" />
  </svg>
);

const HeartSvg: React.FC = () => (
  <svg className="jp-orn" viewBox="0 0 160 20" aria-hidden="true">
    <path d="M4 10H64M96 10H156" stroke="#8c1130" strokeWidth="1.6" />
    <path d="M80 17C64 7 70 0 80 5 90 0 96 7 80 17Z" fill="#8c1130" />
  </svg>
);

const EmblemSvg: React.FC = () => (
  <svg className="jp-emb" viewBox="0 0 100 100" aria-hidden="true">
    <polygon points="50,3 90,26 90,74 50,97 10,74 10,26" fill="none" stroke="#8c1130" strokeWidth="4" />
    <circle cx="50" cy="50" r="30" fill="#8c1130" />
    <path
      d="M50 22Q64 38 50 62Q36 38 50 22ZM28 48Q44 44 50 62 34 66 28 48ZM72 48Q56 44 50 62 66 66 72 48Z"
      fill="#f7e6c4"
    />
    <circle cx="50" cy="66" r="4" fill="#f7e6c4" />
  </svg>
);

interface PortraitOverlayProps {
  src: string;
  alt: string;
  posX: number;
  posY: number;
  scale: number;
  style: React.CSSProperties;
  variant?: 'wreath' | 'medallion';
}

const RoyalPortraitFrame: React.FC<PortraitOverlayProps> = ({
  src,
  alt,
  posX,
  posY,
  scale,
  style,
  variant = 'wreath',
}) => {
  if (!src) return null;
  const safeScale = Math.max(0.7, Math.min(2.4, Number(scale) || 1));
  return (
    <div
      className={`jp-portrait-frame ${variant === 'medallion' ? 'jp-portrait-frame--medallion' : ''}`}
      style={style}
    >
      <div className="jp-portrait-inner">
        <img
          src={src}
          alt={alt}
          className="jp-portrait-img"
          style={{
            objectPosition: `${Number.isFinite(posX) ? posX : 50}% ${Number.isFinite(posY) ? posY : 18}%`,
            transform: `scale(${safeScale})`,
          }}
        />
      </div>
    </div>
  );
};

export default function JaipurStoryInvitation({
  customState,
  viewMode,
  isStudio = false,
  initialTime = null,
  skipGate = false,
  isMuted,
  isPlaying,
  onToggleSound,
  onUserInteractAudio,
  focusRequest,
  navRequest,
}: JaipurStoryInvitationProps) {
  const startAt =
    initialTime !== null && Number.isFinite(initialTime)
      ? clamp(initialTime, 0, END_SEC - 0.1)
      : isStudio
        ? 29.8
        : 0;

  const [gateOpen, setGateOpen] = useState<boolean>(isStudio || skipGate || initialTime !== null);
  const [moviePlaying, setMoviePlaying] = useState<boolean>(!isStudio && initialTime === null);
  const [sliderVal, setSliderVal] = useState<number>(Math.round((startAt / END_SEC) * 1000));
  const [timeLabel, setTimeLabel] = useState<string>(`${fmtSec(startAt)} / ${fmtSec(END_SEC)}`);
  const [uiVisible, setUiVisible] = useState<boolean>(true);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fadeRef = useRef<HTMLDivElement | null>(null);
  const sceneElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const layElsRef = useRef<(HTMLDivElement | null)[]>([]);

  const timeRef = useRef<number>(startAt);
  const playingRef = useRef<boolean>(moviePlaying && gateOpen);
  const gateOpenRef = useRef<boolean>(gateOpen);
  const lastFrameRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);
  const partsRef = useRef<any[]>([]);
  const starsRef = useRef<any[]>([]);
  const uiHideTimerRef = useRef<number | null>(null);

  gateOpenRef.current = gateOpen;
  playingRef.current = moviePlaying && gateOpen;

  // Derived editable content for scenes
  const blessingLines = useMemo(() => {
    const raw = String(customState.message || '').trim();
    if (!raw || raw.startsWith('With the blessings of our beloved elders')) {
      return [
        'With',
        'the blessings of',
        'our beloved',
        'elders and',
        'the love of our',
        'family and',
        'friends, we',
        'joyfully invite',
        'you to celebrate',
        'the beautiful',
        'wedding',
        'journey of',
      ];
    }
    return splitIntoBalancedLines(raw, 19);
  }, [customState.message]);

  const brideParentPair = useMemo(() => splitParentPair(customState.brideParents), [customState.brideParents]);
  const groomParentPair = useMemo(() => splitParentPair(customState.groomParents), [customState.groomParents]);

  const mehndiEvent = customState.events?.[0] || {
    name: 'Mehndi',
    date: '15 July 2026',
    time: '4:00 PM Onwards',
    venue: 'Jai Mahal Palace, Jaipur',
  };
  const haldiEvent = customState.events?.[1] || {
    name: 'Haldi',
    date: '16 July 2026',
    time: '10:00 AM Onwards',
    venue: 'Jai Mahal Palace, Jaipur',
  };
  const sangeetEvent = customState.events?.[2] || {
    name: 'Sangeet',
    date: '16 July 2026',
    time: '07:00 PM Onwards',
    venue: 'Jai Mahal Palace, Jaipur',
  };

  const ceremonyVenueLines = useMemo(
    () => splitVenueTwoLines(customState.mainVenue, customState.mainCity),
    [customState.mainVenue, customState.mainCity]
  );

  const closingLines = useMemo(() => {
    const raw = String(customState.closingNote || '').trim();
    if (!raw || raw.startsWith('Together, we seek your presence')) {
      return [
        'Together, we seek',
        'your presence',
        'and blessings',
        'as we begin',
        'this new',
        'chapter of love,',
        'happiness, and',
        'togetherness.',
      ];
    }
    return splitIntoBalancedLines(raw, 20);
  }, [customState.closingNote]);

  const hostLines = useMemo(() => {
    const h = String(customState.host || 'The Chauhan & Chandel Families').trim();
    if (h.includes('\n')) return h.split('\n').map((s) => s.trim()).filter(Boolean);
    const m = h.match(/^(.+?)\s*&\s*(.+)$/);
    if (m) return [m[1].trim(), '&', m[2].trim()];
    return [h];
  }, [customState.host]);

  const mapsHref = buildMapsHref(customState.mapUrl, customState.mainVenue, customState.mainCity);
  const whatsappHref = buildWhatsappHref(customState.rsvp, customState.names);

  // Preload initial scenes smoothly
  useEffect(() => {
    ['gate', 'court', 'gan', 'inv', 'meh', 'hal', 'sang', 'coup', 'cer'].forEach((k) => {
      const img = new Image();
      img.src = ASSETS[k as keyof typeof ASSETS];
    });
  }, []);

  const flashControls = useCallback(() => {
    setUiVisible(true);
    if (uiHideTimerRef.current) window.clearTimeout(uiHideTimerRef.current);
    uiHideTimerRef.current = window.setTimeout(() => {
      if (playingRef.current && !isStudio) setUiVisible(false);
    }, 2800);
  }, [isStudio]);

  const jumpToTime = useCallback(
    (targetSec: number, shouldPlay?: boolean) => {
      const bounded = clamp(targetSec, 0, END_SEC - 0.05);
      timeRef.current = bounded;
      partsRef.current = [];
      setSliderVal(Math.round((bounded / END_SEC) * 1000));
      setTimeLabel(`${fmtSec(bounded)} / ${fmtSec(END_SEC)}`);
      if (shouldPlay !== undefined) {
        setMoviePlaying(shouldPlay);
      }
      flashControls();
    },
    [flashControls]
  );

  // Sync URL initialTime if provided
  useEffect(() => {
    if (initialTime !== null && Number.isFinite(initialTime)) {
      setGateOpen(true);
      jumpToTime(initialTime, false);
    }
  }, [initialTime, jumpToTime]);

  // Handle Live Studio focus requests cleanly (parks immediately on exact readable text frame!)
  useEffect(() => {
    if (!focusRequest) return;
    setGateOpen(true);
    const sec = String(focusRequest.section || focusRequest.field || '').toLowerCase();
    const evIdx = focusRequest.eventIndex;

    if (sec === 'event' && typeof evIdx === 'number') {
      if (evIdx === 0) jumpToTime(40.6, false);
      else if (evIdx === 1) jumpToTime(51.6, false);
      else if (evIdx === 2) jumpToTime(61.6, false);
      else jumpToTime(87.6, false);
      return;
    }
    if (sec.includes('photo') || sec.includes('groomphotourl') || sec.includes('bridephotourl')) {
      jumpToTime(77.6, false);
    } else if (sec.includes('words') || sec.includes('message')) {
      jumpToTime(23.8, false);
    } else if (sec.includes('event') || sec.includes('schedule')) {
      jumpToTime(40.6, false);
    } else if (sec.includes('when_where') || sec.includes('details') || sec.includes('venue') || sec.includes('date') || sec.includes('time')) {
      jumpToTime(87.6, false);
    } else if (sec.includes('closing') || sec.includes('rsvp') || sec.includes('host')) {
      jumpToTime(100.2, false);
    } else {
      jumpToTime(29.8, false);
    }
  }, [focusRequest, jumpToTime]);

  // Handle LiveDemoModal Prev / Next navigation arrows
  useEffect(() => {
    if (!navRequest) return;
    if (!gateOpenRef.current) {
      setGateOpen(true);
      setMoviePlaying(true);
      onUserInteractAudio();
      return;
    }
    const curT = timeRef.current;
    if (navRequest.dir === 'next') {
      const nextChap = CHAPTER_TIMES.find((c) => c.t > curT + 1.2) || CHAPTER_TIMES[0];
      jumpToTime(nextChap.t);
    } else {
      const prevChaps = CHAPTER_TIMES.filter((c) => c.t < curT - 1.2);
      const prevChap = prevChaps.length ? prevChaps[prevChaps.length - 1] : CHAPTER_TIMES[CHAPTER_TIMES.length - 1];
      jumpToTime(prevChap.t);
    }
  }, [navRequest, jumpToTime, onUserInteractAudio]);

  // Main 60fps virtual camera + staggered text reveal + canvas petals/stars loop
  useEffect(() => {
    const stage = stageRef.current;
    const cv = canvasRef.current;
    if (!stage || !cv) return;
    const cx = cv.getContext('2d');
    if (!cx) return;

    const PC = ['#ff4d8d', '#ff9d2f', '#f9d423', '#e63462', '#ffb3c7', '#ff6b6b', '#ffd1dc'];
    let W = stage.clientWidth || 405;
    let H = stage.clientHeight || 720;
    let DPR = Math.min(2, window.devicePixelRatio || 1);

    const fit = () => {
      if (!stageRef.current || !canvasRef.current) return;
      W = stageRef.current.clientWidth || 405;
      H = stageRef.current.clientHeight || 720;
      stageRef.current.style.setProperty('--u', (H / IH).toFixed(5));
      DPR = Math.min(2, window.devicePixelRatio || 1);
      canvasRef.current.width = Math.round(W * DPR);
      canvasRef.current.height = Math.round(H * DPR);
    };

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);

    const spawnPetal = (init: boolean) => {
      partsRef.current.push({
        x: Math.random() * W * 1.1 - W * 0.05,
        y: init ? Math.random() * H : -20,
        vx: -8 + Math.random() * 30,
        vy: 40 + Math.random() * 80,
        r: (0.008 + Math.random() * 0.012) * W,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 4,
        ph: Math.random() * 6.28,
        vp: 2 + Math.random() * 3,
        c: PC[(Math.random() * PC.length) | 0],
        sw: Math.random() * 6.28,
      });
    };

    const renderSceneAt = (t: number) => {
      let curIdx = 0;
      for (let i = 0; i < SCENES.length; i++) {
        const sc = SCENES[i];
        const el = sceneElsRef.current[i];
        const lay = layElsRef.current[i];
        if (!el || !lay) continue;

        const nx = SCENES[i + 1];
        const endV = nx ? nx.s + nx.f : END_SEC + 1;
        const lt = t - sc.s;
        const vis = t >= sc.s && t < endV;

        if (vis) {
          curIdx = i;
          el.style.display = 'block';
          el.style.opacity = String(sc.f ? ease(clamp(lt / sc.f)) : 1);

          const [, fx, fy, rawZ] = camAt(sc.cam, lt);
          const isWide = W / Math.max(1, H) > 1.15;
          const z = isWide && sc.id === 'coup' ? Math.max(1.0, rawZ + 0.44) : rawZ;
          const Wl = ((H * IW) / IH) * z;
          const Hl = H * z;
          let left = W / 2 - fx * Wl;
          let top = H / 2 - fy * Hl;
          left = Wl >= W ? clamp(left, W - Wl, 0) : (W - Wl) / 2;
          top = Hl >= H ? clamp(top, H - Hl, 0) : (H - Hl) / 2;
          lay.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px) scale(${z.toFixed(4)})`;

          const nodes = el.querySelectorAll<HTMLElement>('[data-at]');
          nodes.forEach((node) => {
            const at = Number(node.dataset.at || 0);
            const out = node.dataset.out ? Number(node.dataset.out) : Infinity;
            const on = lt >= at && lt < out;
            node.classList.toggle('on', on);
          });
        } else {
          el.style.display = 'none';
          if (t < sc.s) {
            el.querySelectorAll<HTMLElement>('[data-at].on').forEach((n) => n.classList.remove('on'));
          }
        }
      }

      if (fadeRef.current) {
        const f = !gateOpenRef.current
          ? 0
          : t < 0.5
            ? 1 - t / 0.5
            : t > END_SEC - 0.7
              ? (t - (END_SEC - 0.7)) / 0.7
              : 0;
        fadeRef.current.style.opacity = clamp(f).toFixed(3);
      }

      return SCENES[curIdx].pet;
    };

    let rafId = 0;
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      if (playingRef.current) {
        timeRef.current += dt;
        if (timeRef.current >= END_SEC) {
          timeRef.current = 0;
          partsRef.current = [];
        }
      }

      const pet = renderSceneAt(timeRef.current);

      // Step petals & golden sparkles
      const stepDt = playingRef.current ? dt : 0;
      const parts = partsRef.current;
      const stars = starsRef.current;
      const target = Math.round(pet * 85);
      while (parts.length < target) spawnPetal(parts.length < 10);

      cx.setTransform(DPR, 0, 0, DPR, 0, 0);
      cx.clearRect(0, 0, W, H);

      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.sw += stepDt * 1.6;
        p.x += (p.vx + Math.sin(p.sw) * 26) * stepDt;
        p.y += p.vy * stepDt;
        p.rot += p.vr * stepDt;
        p.ph += p.vp * stepDt;
        if (p.y > H + 20 || p.x > W + 30 || p.x < -40) {
          if (parts.length > target) {
            parts.splice(i, 1);
            continue;
          }
          p.y = -20;
          p.x = Math.random() * W;
        }
        cx.save();
        cx.translate(p.x, p.y);
        cx.rotate(p.rot);
        cx.scale(1, Math.max(0.15, Math.abs(Math.cos(p.ph))));
        cx.fillStyle = p.c;
        cx.globalAlpha = 0.92;
        cx.beginPath();
        cx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, 6.283);
        cx.fill();
        cx.restore();
      }

      if (stepDt > 0 && Math.random() < stepDt * 7) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H * 0.85,
          l: 0,
          d: 0.7 + Math.random() * 0.9,
          r: W * (0.008 + Math.random() * 0.012),
        });
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.l += stepDt;
        if (s.l > s.d) {
          stars.splice(i, 1);
          continue;
        }
        const a = Math.sin((s.l / s.d) * Math.PI);
        cx.save();
        cx.translate(s.x, s.y);
        cx.globalAlpha = a * 0.9;
        cx.fillStyle = '#fff2b8';
        cx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const rr = k % 2 ? s.r * 0.28 : s.r;
          cx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        }
        cx.closePath();
        cx.fill();
        cx.restore();
      }

      if (now - lastUiSyncRef.current > 180) {
        lastUiSyncRef.current = now;
        setSliderVal(Math.round((timeRef.current / END_SEC) * 1000));
        setTimeLabel(`${fmtSec(timeRef.current)} / ${fmtSec(END_SEC)}`);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!gateOpenRef.current) {
          setGateOpen(true);
          setMoviePlaying(true);
          onUserInteractAudio();
        } else {
          setMoviePlaying((p) => !p);
        }
        flashControls();
      } else if (e.code === 'ArrowRight') {
        jumpToTime(timeRef.current + 5);
      } else if (e.code === 'ArrowLeft') {
        jumpToTime(timeRef.current - 5);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [jumpToTime, flashControls, onUserInteractAudio]);

  const handleOpenGate = () => {
    setGateOpen(true);
    setMoviePlaying(true);
    timeRef.current = 0;
    onUserInteractAudio();
    flashControls();
  };

  const handleStageTap = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input')) return;
    if (!gateOpen) {
      handleOpenGate();
      return;
    }
    setMoviePlaying((p) => !p);
    flashControls();
  };

  const isPhone = viewMode === 'phone';
  const hasCustomPortraits = Boolean(customState.bridePhotoUrl || customState.groomPhotoUrl);

  const renderEventCard = (ev: JaipurEventItem, t0: number) => {
    const venueLines = splitVenueTwoLines(ev.venue, customState.mainCity);
    return (
      <div
        className="jp-bx"
        style={{ left: `${125 / 13.76}%`, top: `${158 / 7.68}%`, width: `${333 / 13.76}%`, height: `${510 / 7.68}%` }}
      >
        <div className="jp-rv" data-at={t0}>
          <h2 className="jp-evh">{ev.name}</h2>
        </div>
        <div className="jp-rv" data-at={t0 + 0.9}>
          <div className="jp-lb">Date</div>
        </div>
        <div className="jp-rv" data-at={t0 + 1.25}>
          <div className="jp-vl">{ev.date}</div>
        </div>
        <div className="jp-rv" data-at={t0 + 2.3}>
          <div className="jp-lb">Time</div>
        </div>
        <div className="jp-rv" data-at={t0 + 2.65}>
          <div className="jp-vl">{ev.time}</div>
        </div>
        <div className="jp-rv" data-at={t0 + 3.7}>
          <div className="jp-lb">Venue</div>
        </div>
        <div className="jp-rv" data-at={t0 + 4.05}>
          <div className="jp-vl">
            {venueLines.map((line, i) => (
              <React.Fragment key={i}>
                {i > 0 && <br />}
                {line}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderEventCouplePortraits = (brideLeftPct: number, groomLeftPct: number) => {
    if (!hasCustomPortraits) return null;
    return (
      <>
        {customState.bridePhotoUrl && (
          <RoyalPortraitFrame
            src={customState.bridePhotoUrl}
            alt={customState.firstName || 'Bride'}
            posX={customState.bridePhotoPositionX}
            posY={customState.bridePhotoPositionY}
            scale={customState.bridePhotoScale}
            variant="medallion"
            style={{
              left: `${brideLeftPct}%`,
              top: '33%',
              width: '12.5%',
              height: '44%',
            }}
          />
        )}
        {customState.groomPhotoUrl && (
          <RoyalPortraitFrame
            src={customState.groomPhotoUrl}
            alt={customState.secondName || 'Groom'}
            posX={customState.groomPhotoPositionX}
            posY={customState.groomPhotoPositionY}
            scale={customState.groomPhotoScale}
            variant="medallion"
            style={{
              left: `${groomLeftPct}%`,
              top: '25%',
              width: '13.2%',
              height: '51%',
            }}
          />
        )}
      </>
    );
  };

  return (
    <div className={`jp-viewport ${isPhone ? 'jp-viewport--phone' : 'jp-viewport--laptop'}`}>
      <style>{JAIPUR_STORY_CSS}</style>

      {/* Soft warm blurred Jaipur Palace ambient backdrop on laptop/desktop */}
      {!isPhone && (
        <div className="jp-ambient-bg" aria-hidden="true">
          <img src={ASSETS.gate} alt="" className="jp-ambient-img" />
          <div className="jp-ambient-veil" />
        </div>
      )}

      <div
        ref={stageRef}
        className={`jp-stage ${isPhone ? 'jp-stage--phone' : 'jp-stage--laptop'} ${!moviePlaying ? 'paused' : ''}`}
        onClick={handleStageTap}
        onMouseMove={flashControls}
      >
        {/* 19 Animated Royal Wedding Scenes */}
        {SCENES.map((sc, idx) => (
          <div
            key={sc.id}
            ref={(el) => {
              sceneElsRef.current[idx] = el;
            }}
            className="jp-scene"
            style={{ zIndex: idx + 1 }}
          >
            {sc.blur && (
              <div
                className="jp-bgb"
                style={{ backgroundImage: `url(${ASSETS[sc.img]})` }}
              />
            )}

            <div
              ref={(el) => {
                layElsRef.current[idx] = el;
              }}
              className="jp-lay"
              style={{ backgroundImage: `url(${ASSETS[sc.img]})` }}
            >
              {/* Scene 5: Ganesha halo glow */}
              {sc.id === 'gan' && (
                <div
                  className="jp-glow jp-pulse"
                  style={{
                    left: `${(690 - 210) / 13.76}%`,
                    top: `${(262 - 210) / 7.68}%`,
                    width: `${420 / 13.76}%`,
                    height: `${420 / 7.68}%`,
                    background: 'radial-gradient(circle, rgba(255,236,150,.85), transparent 68%)',
                  }}
                />
              )}

              {/* Scene 6: Main Arched Invitation Card (Blessing -> Names & Parents) */}
              {sc.id === 'inv' && (
                <>
                  <div
                    className="jp-bx"
                    style={{ left: `${490 / 13.76}%`, top: `${104 / 7.68}%`, width: `${400 / 13.76}%`, height: `${50 / 7.68}%` }}
                  >
                    <div className="jp-rv" data-at={1.8} data-out={7.1}>
                      <EmblemSvg />
                    </div>
                  </div>
                  <div
                    className="jp-bx"
                    style={{ left: `${490 / 13.76}%`, top: `${150 / 7.68}%`, width: `${400 / 13.76}%`, height: `${500 / 7.68}%` }}
                  >
                    <div style={{ margin: 'auto 0' }}>
                      {blessingLines.map((line, i) => (
                        <div key={i} className="jp-rv" data-at={(2.3 + i * 0.36).toFixed(2)} data-out={7.1}>
                          <div className="jp-body">{line}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div
                    className="jp-bx"
                    style={{ left: `${486 / 13.76}%`, top: `${110 / 7.68}%`, width: `${408 / 13.76}%`, height: `${544 / 7.68}%` }}
                  >
                    <div style={{ margin: 'auto 0' }}>
                      <div className="jp-rv" data-at={7.5}>
                        <div className="jp-nm">{customState.firstName || 'Kunwari Shreya Kanwar'}</div>
                      </div>
                      {brideParentPair[0] && (
                        <div className="jp-rv" data-at={8.4}>
                          <div className="jp-par">{brideParentPair[0]}</div>
                        </div>
                      )}
                      {brideParentPair[1] && (
                        <>
                          <div className="jp-rv" data-at={9.1}>
                            <div className="jp-amp">&amp;</div>
                          </div>
                          <div className="jp-rv" data-at={9.5}>
                            <div className="jp-par">{brideParentPair[1]}</div>
                          </div>
                        </>
                      )}
                      <div className="jp-rv" data-at={10.1}>
                        <HeartSvg />
                      </div>
                      <div className="jp-rv" data-at={10.5}>
                        <div className="jp-nm">{customState.secondName || 'Kunwar Jay Pratap Chandel'}</div>
                      </div>
                      {groomParentPair[0] && (
                        <div className="jp-rv" data-at={11.1}>
                          <div className="jp-par">{groomParentPair[0]}</div>
                        </div>
                      )}
                      {groomParentPair[1] && (
                        <>
                          <div className="jp-rv" data-at={11.5}>
                            <div className="jp-amp">&amp;</div>
                          </div>
                          <div className="jp-rv" data-at={11.9}>
                            <div className="jp-par">{groomParentPair[1]}</div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Scene 8: Mehndi Event Card + Optional Replaceable Portraits */}
              {sc.id === 'meh' && (
                <>
                  {renderEventCard(mehndiEvent, 2.4)}
                  {renderEventCouplePortraits(59.2, 70.6)}
                </>
              )}

              {/* Scene 10: Haldi Event Card + Optional Replaceable Portraits */}
              {sc.id === 'hal' && (
                <>
                  {renderEventCard(haldiEvent, 2.4)}
                  {renderEventCouplePortraits(59.5, 71.0)}
                </>
              )}

              {/* Scene 11: Sangeet Dance flickering diyas & lantern lights */}
              {sc.id === 'sdance' && (
                <>
                  {[25, 112, 208, 300, 392, 488, 590, 688, 785, 885, 985, 1085, 1175, 1265, 1362].map((x, i) => (
                    <div
                      key={`d-${i}`}
                      className="jp-glow jp-flick"
                      style={{
                        left: `${(x - 46) / 13.76}%`,
                        top: `${(714 - 46) / 7.68}%`,
                        width: `${92 / 13.76}%`,
                        height: `${92 / 7.68}%`,
                        background: 'radial-gradient(circle, rgba(255,190,70,.9), transparent 68%)',
                        animationDelay: `${-(i * 0.37)}s`,
                      }}
                    />
                  ))}
                  {[[165, 190], [207, 118], [693, 135], [1220, 192], [1182, 108]].map(([x, y], i) => (
                    <div
                      key={`l-${i}`}
                      className="jp-glow jp-pulse"
                      style={{
                        left: `${(x - 70) / 13.76}%`,
                        top: `${(y - 70) / 7.68}%`,
                        width: `${140 / 13.76}%`,
                        height: `${140 / 7.68}%`,
                        background: 'radial-gradient(circle, rgba(255,215,120,.75), transparent 68%)',
                        animationDelay: `${-(i * 0.8)}s`,
                      }}
                    />
                  ))}
                </>
              )}

              {/* Scene 12: Sangeet Event Card + Optional Replaceable Portraits */}
              {sc.id === 'sang' && (
                <>
                  {renderEventCard(sangeetEvent, 2.4)}
                  {renderEventCouplePortraits(59.6, 70.8)}
                </>
              )}

              {/* Scene 13: Baraat Gate Sign */}
              {sc.id === 'bar' && (
                <div
                  className="jp-bx"
                  style={{
                    left: `${483 / 13.76}%`,
                    top: `${150 / 7.68}%`,
                    width: `${408 / 13.76}%`,
                    height: `${67 / 7.68}%`,
                    justifyContent: 'center',
                  }}
                >
                  <div className="jp-rv" data-at={1.4}>
                    <div className="jp-sgn">Barat</div>
                  </div>
                </div>
              )}

              {/* Scene 15: Floral Wreath Couple Portrait (Bride LEFT shorter, Groom RIGHT taller!) */}
              {sc.id === 'coup' && (
                <>
                  {customState.bridePhotoUrl && (
                    <RoyalPortraitFrame
                      src={customState.bridePhotoUrl}
                      alt={customState.firstName || 'Bride'}
                      posX={customState.bridePhotoPositionX}
                      posY={customState.bridePhotoPositionY}
                      scale={customState.bridePhotoScale}
                      style={{
                        left: '26.5%',
                        top: '31.5%',
                        width: '23.8%',
                        height: '62%',
                      }}
                    />
                  )}
                  {customState.groomPhotoUrl && (
                    <RoyalPortraitFrame
                      src={customState.groomPhotoUrl}
                      alt={customState.secondName || 'Groom'}
                      posX={customState.groomPhotoPositionX}
                      posY={customState.groomPhotoPositionY}
                      scale={customState.groomPhotoScale}
                      style={{
                        left: '51.2%',
                        top: '21.5%',
                        width: '24.6%',
                        height: '72%',
                      }}
                    />
                  )}
                </>
              )}

              {/* Scene 16: Wedding Ceremony Card */}
              {sc.id === 'cer' && (
                <div
                  className="jp-bx"
                  style={{ left: `${485 / 13.76}%`, top: `${112 / 7.68}%`, width: `${410 / 13.76}%`, height: `${545 / 7.68}%` }}
                >
                  <div style={{ margin: 'auto 0' }}>
                    <div className="jp-rv" data-at={2.6}>
                      <div className="jp-wc">{customState.headline || 'Wedding Ceremony'}</div>
                    </div>
                    <div className="jp-rv" data-at={3.4}>
                      <div className="jp-wp">
                        Request the honor
                        <br />
                        of your presence
                        <br />
                        as they unite in the
                        <br />
                        sacred bond of marriage
                        <br />
                        and begin their journey
                        <br />
                        of love, trust, and
                        <br />
                        lifelong companionship.
                      </div>
                    </div>
                    <div className="jp-rv" data-at={6.2}>
                      <div className="jp-wl">Date:</div>
                    </div>
                    <div className="jp-rv" data-at={6.5}>
                      <div className="jp-wv">{customState.mainDate || '17 July 2026'}</div>
                    </div>
                    <div className="jp-rv" data-at={7.1}>
                      <div className="jp-wl">Muhurat:</div>
                    </div>
                    <div className="jp-rv" data-at={7.4}>
                      <div className="jp-wv">{customState.mainTime || '7:45 PM Onwards'}</div>
                    </div>
                    <div className="jp-rv" data-at={8.0}>
                      <div className="jp-wl">Venue:</div>
                    </div>
                    <div className="jp-rv" data-at={8.3}>
                      <div className="jp-wv">
                        {ceremonyVenueLines.map((line, i) => (
                          <React.Fragment key={i}>
                            {i > 0 && <br />}
                            {line}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                    <div className="jp-rv" data-at={8.5}>
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="jp-card-btn"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Get Directions
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* Scene 17: Sacred Fire Pheras Glow */}
              {sc.id === 'pher' && (
                <>
                  <div
                    className="jp-glow jp-flick"
                    style={{
                      left: `${(690 - 120) / 13.76}%`,
                      top: `${(520 - 120) / 7.68}%`,
                      width: `${240 / 13.76}%`,
                      height: `${240 / 7.68}%`,
                      background: 'radial-gradient(circle, rgba(255,140,40,.9), transparent 68%)',
                    }}
                  />
                  <div
                    className="jp-glow jp-pulse"
                    style={{
                      left: `${(690 - 230) / 13.76}%`,
                      top: `${(520 - 230) / 7.68}%`,
                      width: `${460 / 13.76}%`,
                      height: `${460 / 7.68}%`,
                      background: 'radial-gradient(circle, rgba(255,170,70,.45), transparent 68%)',
                    }}
                  />
                </>
              )}

              {/* Scene 18: Closing Gratitude & Host Families + RSVP */}
              {sc.id === 'clos' && (
                <div
                  className="jp-bx"
                  style={{ left: `${490 / 13.76}%`, top: `${106 / 7.68}%`, width: `${400 / 13.76}%`, height: `${556 / 7.68}%` }}
                >
                  <div style={{ margin: 'auto 0' }}>
                    <div className="jp-rv" data-at={0.8}>
                      <EmblemSvg />
                    </div>
                    <div className="jp-rv" data-at={1.6}>
                      <div className="jp-fin" style={{ marginTop: 'calc(var(--u) * 8px)' }}>
                        {closingLines.map((line, i) => (
                          <React.Fragment key={i}>
                            {i > 0 && <br />}
                            {line}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                    <div className="jp-rv" data-at={4.0}>
                      <OrnSvg />
                    </div>
                    <div className="jp-rv" data-at={4.3}>
                      <div className="jp-fin">
                        <b>{customState.closingHeading || 'With Love & Gratitude'}</b>
                      </div>
                    </div>
                    <div className="jp-rv" data-at={4.8}>
                      <OrnSvg />
                    </div>
                    <div className="jp-rv" data-at={5.1}>
                      <div className="jp-fam">
                        {hostLines.map((line, i) => (
                          <React.Fragment key={i}>
                            {i > 0 && <br />}
                            {line}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                    {customState.rsvp && (
                      <div className="jp-rv" data-at={5.4}>
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="jp-card-btn jp-card-btn--solid"
                          onClick={(e) => e.stopPropagation()}
                        >
                          RSVP • {customState.rsvp}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Screen-space overlays for Varmala & Pheras */}
            {sc.id === 'var' && (
              <div className="jp-fxo">
                <div className="jp-title" data-at={1.0}>
                  Varmala
                </div>
              </div>
            )}
            {sc.id === 'pher' && (
              <div className="jp-fxo">
                <div
                  className="jp-pulse"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'radial-gradient(circle at 50% 62%, rgba(255,120,30,.28), transparent 62%)',
                    mixBlendMode: 'screen',
                  }}
                />
              </div>
            )}
          </div>
        ))}

        {/* 60fps Petals & Twinkling Stars Canvas */}
        <canvas ref={canvasRef} className="jp-petals" aria-hidden="true" />
        <div className="jp-vig" aria-hidden="true" />
        <div className="jp-sweep" aria-hidden="true" />
        <div ref={fadeRef} className="jp-fade" aria-hidden="true" />

        {/* Guest Tap-to-Begin Royal Palace Gate Overlay (unlocks Alfaaz music cleanly!) */}
        {!gateOpen && (
          <div className="jp-gate-overlay" onClick={handleOpenGate} role="button" tabIndex={0}>
            <div className="jp-gate-card">
              <EmblemSvg />
              <p className="jp-gate-eyebrow">{customState.eyebrow || 'SHREE GANESHAYA NAMAH'}</p>
              <div className="jp-gate-couple">
                <h1 className="jp-gate-name">{customState.firstName || 'Kunwari Shreya Kanwar'}</h1>
                {customState.secondName && (
                  <>
                    <span className="jp-gate-amp">{customState.joiner || '&'}</span>
                    <h1 className="jp-gate-name">{customState.secondName}</h1>
                  </>
                )}
              </div>
              <p className="jp-gate-sub">Royal Wedding Invitation</p>
              <span className="jp-gate-btn">▶ Open Royal Invitation</span>
            </div>
          </div>
        )}

        {/* Top Sound & Quick Chapter Controls */}
        <div className="jp-top-bar">
          {isStudio ? (
            <div className="jp-studio-pills" onClick={(e) => e.stopPropagation()}>
              {[
                { label: 'Invite', t: 29.8 },
                { label: 'Mehndi', t: 40.6 },
                { label: 'Haldi', t: 51.6 },
                { label: 'Sangeet', t: 61.6 },
                { label: 'Couple', t: 77.6 },
                { label: 'Wedding', t: 87.6 },
              ].map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => jumpToTime(c.t, false)}
                  className="jp-mini-pill"
                >
                  {c.label}
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}

          <button
            type="button"
            className="jp-sound-btn"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSound();
            }}
            aria-label={isMuted || !isPlaying ? 'Play Music' : 'Mute Music'}
            title={isMuted || !isPlaying ? 'Play Alfaaz Music' : 'Mute Music'}
          >
            {isMuted || !isPlaying ? '🔇' : '♫'}
          </button>
        </div>

        {/* Bottom Scrubber & Playback Bar (exact original controls, sleek & non-intrusive) */}
        {gateOpen && (
          <div
            className={`jp-ui ${uiVisible ? 'show' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="jp-ui-btn"
              title="Play / Pause (Space)"
              onClick={() => {
                setMoviePlaying((p) => {
                  const next = !p;
                  if (next && isMuted) onUserInteractAudio();
                  return next;
                });
                flashControls();
              }}
            >
              {moviePlaying ? '❚❚' : '▶'}
            </button>
            <button
              type="button"
              className="jp-ui-btn"
              title="Restart"
              onClick={() => {
                jumpToTime(0, true);
                onUserInteractAudio();
              }}
            >
              ↺
            </button>
            <input
              className="jp-bar"
              type="range"
              min={0}
              max={1000}
              value={sliderVal}
              onChange={(e) => {
                const v = Number(e.target.value);
                setSliderVal(v);
                timeRef.current = (v / 1000) * END_SEC;
                partsRef.current = [];
                setTimeLabel(`${fmtSec(timeRef.current)} / ${fmtSec(END_SEC)}`);
              }}
            />
            <span className="jp-tm">{timeLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
}

const JAIPUR_STORY_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;1,500;1,600&family=Great+Vibes&family=Kaushan+Script&family=Lora:ital,wght@0,500;0,700;1,500&family=Playfair+Display:ital,wght@0,700;0,800;1,700&display=swap');

@font-face {
  font-family: 'Great Vibes Local';
  src: url('/fonts/GreatVibes-Regular.ttf') format('truetype');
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

.jp-viewport {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0e0809;
  font-family: 'Lora', Georgia, 'Times New Roman', serif;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.jp-ambient-bg {
  position: absolute;
  inset: -40px;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.jp-ambient-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(32px) brightness(0.45) saturate(1.1);
  transform: scale(1.08);
}

.jp-ambient-veil {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 44%, rgba(255, 200, 118, 0.14) 0%, rgba(16, 8, 8, 0.78) 80%);
}

.jp-stage {
  position: relative;
  z-index: 2;
  overflow: hidden;
  background: #000;
  cursor: pointer;
  container-type: size;
  --u: 0.9375;
}

.jp-stage--phone {
  width: 100%;
  height: 100%;
}

.jp-stage--laptop {
  width: min(96vw, calc(94dvh * 1376 / 768));
  height: min(94dvh, calc(96vw * 768 / 1376));
  aspect-ratio: 1376 / 768;
  border-radius: 18px;
  box-shadow:
    0 28px 80px rgba(0, 0, 0, 0.68),
    0 0 0 1.5px rgba(236, 194, 112, 0.45);
}

.jp-scene {
  position: absolute;
  inset: 0;
  opacity: 0;
  display: none;
  overflow: hidden;
  will-change: opacity;
}

.jp-bgb {
  position: absolute;
  inset: -8%;
  background-size: cover;
  background-position: center;
  filter: blur(22px) brightness(0.72) saturate(1.1);
}

.jp-lay {
  position: absolute;
  left: 0;
  top: 0;
  width: calc(var(--u) * 1376px);
  height: calc(var(--u) * 768px);
  background-size: 100% 100%;
  transform-origin: 0 0;
  will-change: transform;
}

.jp-fxo {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.jp-petals {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 50;
}

.jp-vig {
  position: absolute;
  inset: 0;
  z-index: 51;
  pointer-events: none;
  background: radial-gradient(ellipse at 50% 45%, transparent 58%, rgba(40, 10, 0, 0.34) 100%);
}

.jp-sweep {
  position: absolute;
  inset: 0;
  z-index: 52;
  pointer-events: none;
  mix-blend-mode: soft-light;
  background: radial-gradient(ellipse at 30% 20%, rgba(255, 226, 150, 0.55), transparent 60%);
  animation: jpBreathe 6s ease-in-out infinite alternate;
}

@keyframes jpBreathe {
  0% { opacity: 0.15; transform: translate(-6%, 0); }
  100% { opacity: 0.55; transform: translate(6%, 4%); }
}

.jp-fade {
  position: absolute;
  inset: 0;
  background: #000;
  opacity: 0;
  z-index: 60;
  pointer-events: none;
}

/* Layer-space typography matching source script.js pixel measurements */
.jp-bx {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.jp-rv {
  opacity: 0;
  transform: translateY(calc(var(--u) * 12px));
  filter: blur(calc(var(--u) * 4px));
  transition: opacity 0.9s ease, transform 0.9s ease, filter 0.9s ease;
}

.jp-rv.on {
  opacity: 1;
  transform: none;
  filter: none;
}

.jp-body {
  font-family: 'Cormorant Garamond', 'Cormorant Local', 'Lora', Georgia, serif;
  font-style: italic;
  font-weight: 600;
  font-size: calc(var(--u) * 32px);
  line-height: 1.16;
  color: #6f2038;
}

.jp-nm {
  font-family: 'Kaushan Script', 'Great Vibes Local', 'Great Vibes', Georgia, serif;
  font-size: calc(var(--u) * 36px);
  color: #7b2140;
  line-height: 1.12;
  margin: calc(var(--u) * 4px) 0;
}

.jp-par {
  font-family: 'Lora', 'Cormorant Local', Georgia, serif;
  font-size: calc(var(--u) * 18.5px);
  color: #7d6b5a;
  line-height: 1.3;
  margin: calc(var(--u) * 2px) 0;
}

.jp-amp {
  font-family: 'Lora', Georgia, serif;
  font-size: calc(var(--u) * 24px);
  color: #7b2140;
  margin: calc(var(--u) * 2px) 0;
}

.jp-orn {
  display: block;
  margin: calc(var(--u) * 7px) auto;
  width: calc(var(--u) * 130px);
  height: calc(var(--u) * 16px);
}

.jp-emb {
  display: block;
  margin: 0 auto;
  width: calc(var(--u) * 46px);
  height: calc(var(--u) * 46px);
}

.jp-wc {
  font-family: 'Playfair Display', 'Cormorant Local', Georgia, serif;
  font-weight: 800;
  font-size: calc(var(--u) * 29px);
  color: #5e2a25;
  margin-bottom: calc(var(--u) * 10px);
}

.jp-wp {
  font-family: 'Lora', Georgia, serif;
  font-size: calc(var(--u) * 21px);
  line-height: 1.36;
  color: #5b4637;
  margin-bottom: calc(var(--u) * 8px);
}

.jp-wl {
  font-family: 'Playfair Display', 'Cormorant Local', Georgia, serif;
  font-weight: 700;
  font-size: calc(var(--u) * 21px);
  color: #4d3a2d;
  margin-top: calc(var(--u) * 6px);
}

.jp-wv {
  font-family: 'Lora', Georgia, serif;
  font-size: calc(var(--u) * 20px);
  color: #5b4637;
  line-height: 1.28;
}

.jp-fin {
  font-family: 'Cormorant Garamond', 'Cormorant Local', Georgia, serif;
  font-style: italic;
  font-weight: 600;
  font-size: calc(var(--u) * 28px);
  line-height: 1.18;
  color: #7a5d5a;
}

.jp-fin b {
  display: block;
  font-style: normal;
  font-family: 'Playfair Display', 'Cormorant Local', serif;
  font-weight: 700;
  font-size: calc(var(--u) * 24px);
  color: #4c2530;
}

.jp-fam {
  font-family: 'Playfair Display', 'Cormorant Local', Georgia, serif;
  font-style: italic;
  font-weight: 700;
  font-size: calc(var(--u) * 21px);
  line-height: 1.28;
  color: #4c2530;
}

.jp-evh {
  font-family: 'Kaushan Script', 'Great Vibes Local', 'Great Vibes', Georgia, serif;
  font-weight: 400;
  font-size: calc(var(--u) * 62px);
  line-height: 1.1;
  color: #8c1130;
  text-shadow: calc(var(--u) * 2px) calc(var(--u) * 2px) 0 rgba(120, 20, 40, 0.22);
  margin-bottom: calc(var(--u) * 16px);
}

.jp-lb {
  font-family: 'Great Vibes Local', 'Great Vibes', 'Kaushan Script', Georgia, serif;
  font-size: calc(var(--u) * 44px);
  line-height: 1.1;
  color: #8c1130;
  margin-top: calc(var(--u) * 14px);
}

.jp-vl {
  font-family: 'Lora', Georgia, serif;
  font-size: calc(var(--u) * 23px);
  color: #2e2018;
  line-height: 1.3;
  font-weight: 500;
}

.jp-sgn {
  font-family: 'Kaushan Script', 'Great Vibes Local', Georgia, serif;
  font-size: calc(var(--u) * 46px);
  color: #5b2a1b;
  line-height: 1;
}

.jp-card-btn {
  margin-top: calc(var(--u) * 12px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: calc(var(--u) * 7px) calc(var(--u) * 20px);
  border-radius: 999px;
  border: 1.5px solid #8c1130;
  background: rgba(255, 246, 228, 0.85);
  color: #8c1130;
  font-family: 'Lora', Georgia, serif;
  font-size: calc(var(--u) * 15px);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-decoration: none;
}

.jp-card-btn--solid {
  background: #8c1130;
  color: #fff6e4;
}

/* Replaceable Royal Gold-Rimmed Bride & Groom Portrait Frames */
.jp-portrait-frame {
  position: absolute;
  z-index: 6;
  padding: calc(var(--u) * 6px);
  border-radius: 50% 50% 42% 42% / 44% 44% 56% 56%;
  background: linear-gradient(135deg, #f9e29c 0%, #c89132 45%, #fff0c0 72%, #9a641b 100%);
  box-shadow:
    0 calc(var(--u) * 10px) calc(var(--u) * 26px) rgba(48, 12, 20, 0.42),
    0 0 0 calc(var(--u) * 2px) rgba(140, 17, 48, 0.65);
  pointer-events: none;
}

.jp-portrait-frame--medallion {
  padding: calc(var(--u) * 4px);
  border-radius: 50% 50% 38% 38% / 42% 42% 58% 58%;
}

.jp-portrait-inner {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  overflow: hidden;
  background: #f5e6cf;
  border: calc(var(--u) * 2px) solid #fff6e0;
}

.jp-portrait-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.jp-glow {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
  mix-blend-mode: screen;
}

@keyframes jpPulse {
  0%, 100% { opacity: 0.35; transform: scale(0.92); }
  50% { opacity: 0.95; transform: scale(1.06); }
}

@keyframes jpFlick {
  0%, 100% { opacity: 0.55; transform: scale(0.9); }
  30% { opacity: 1; transform: scale(1.08); }
  60% { opacity: 0.7; transform: scale(0.97); }
}

.jp-pulse { animation: jpPulse 3.2s ease-in-out infinite; }
.jp-flick { animation: jpFlick 1.1s ease-in-out infinite; }
.jp-stage.paused *, .jp-stage.paused { animation-play-state: paused !important; }

/* Screen-space Varmala title */
.jp-title {
  position: absolute;
  left: 50%;
  top: 6.2%;
  padding: min(1.6cqw, 1.1cqh) min(8cqw, 5.2cqh);
  border-radius: 999px;
  background: linear-gradient(#fff6e4, #f6e3be);
  border: 2px solid #e5c78d;
  font-family: 'Kaushan Script', 'Great Vibes Local', 'Great Vibes', Georgia, serif;
  font-size: min(8.2cqw, 5.4cqh);
  color: #8c1130;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
  white-space: nowrap;
  opacity: 0;
  transform: translateX(-50%) translateY(14px);
  transition: opacity 0.9s, transform 0.9s;
}

.jp-title.on {
  opacity: 1;
  transform: translateX(-50%);
}

/* Guest Tap-to-Begin Palace Gate Overlay */
.jp-gate-overlay {
  position: absolute;
  inset: 0;
  z-index: 68;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: radial-gradient(circle at 50% 45%, rgba(44, 14, 20, 0.28) 0%, rgba(20, 7, 10, 0.56) 100%);
}

.jp-gate-card {
  width: min(88%, 350px);
  padding: 24px 22px;
  border-radius: 22px;
  text-align: center;
  background: linear-gradient(180deg, rgba(255, 248, 232, 0.94) 0%, rgba(247, 232, 202, 0.93) 100%);
  border: 1.5px solid rgba(212, 165, 76, 0.88);
  box-shadow: 0 22px 55px rgba(0, 0, 0, 0.5), inset 0 0 0 4px rgba(140, 17, 48, 0.14);
  backdrop-filter: blur(8px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.jp-stage--laptop .jp-gate-card {
  width: min(56%, 500px);
  padding: clamp(20px, 3.6cqh, 30px) clamp(28px, 3.6cqw, 44px);
  gap: 6px;
}

.jp-gate-eyebrow {
  font-size: clamp(9.5px, 1.5cqh, 11.5px);
  font-weight: 700;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: #9a6620;
  margin-top: 2px;
}

.jp-gate-couple {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  margin: 4px 0;
}

.jp-gate-name {
  margin: 0;
  font-family: 'Great Vibes Local', 'Great Vibes', 'Kaushan Script', Georgia, serif;
  font-size: clamp(25px, min(7.2cqw, 5.2cqh), 38px);
  font-weight: 400;
  line-height: 1.12;
  color: #8c1130;
}

.jp-gate-amp {
  font-family: 'Cormorant Garamond', 'Cormorant Local', Georgia, serif;
  font-style: italic;
  font-size: clamp(16px, min(4.2cqw, 2.8cqh), 22px);
  line-height: 1;
  color: #b47a2c;
}

.jp-gate-sub {
  font-family: 'Cormorant Garamond', 'Cormorant Local', Georgia, serif;
  font-style: italic;
  font-size: clamp(14px, 2.1cqh, 17px);
  color: #6b4c3b;
  margin-bottom: 8px;
}

.jp-gate-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 26px;
  border-radius: 999px;
  background: linear-gradient(135deg, #9b183a 0%, #6f1029 100%);
  color: #fff6e0;
  font-family: 'Lora', Georgia, serif;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  border: 1px solid #f0cb78;
  box-shadow: 0 8px 22px rgba(111, 16, 41, 0.4);
  animation: jpGatePulse 2.4s ease-in-out infinite;
}

@keyframes jpGatePulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.04); }
}

/* Top bar: Studio chapter quick-jump + sound button */
.jp-top-bar {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  z-index: 72;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
}

.jp-studio-pills {
  pointer-events: auto;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  max-width: 82%;
}

.jp-mini-pill {
  border: 1px solid rgba(255, 218, 134, 0.55);
  background: rgba(34, 12, 16, 0.72);
  color: #fff3d2;
  padding: 4px 9px;
  border-radius: 999px;
  font: 600 10px/1.2 system-ui, sans-serif;
  letter-spacing: 0.04em;
  cursor: pointer;
  backdrop-filter: blur(6px);
}

.jp-mini-pill:hover {
  background: rgba(140, 17, 48, 0.9);
}

.jp-sound-btn {
  pointer-events: auto;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: 1px solid rgba(255, 216, 132, 0.6);
  background: rgba(34, 12, 16, 0.62);
  color: #fff3d2;
  display: grid;
  place-items: center;
  font-size: 14px;
  cursor: pointer;
  backdrop-filter: blur(8px);
  flex-shrink: 0;
}

/* Bottom playback bar */
.jp-ui {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 70;
  padding: 10px 14px 14px;
  display: flex;
  gap: 10px;
  align-items: center;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.64));
  opacity: 0;
  transition: opacity 0.3s;
}

.jp-stage:hover .jp-ui,
.jp-ui.show {
  opacity: 1;
}

.jp-ui-btn {
  border: 0;
  cursor: pointer;
  color: #fff;
  font: 600 13px/1 system-ui, sans-serif;
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
}

.jp-ui-btn:hover {
  background: rgba(255, 255, 255, 0.34);
}

.jp-bar {
  flex: 1;
  -webkit-appearance: none;
  appearance: none;
  height: 4px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.32);
  outline: 0;
}

.jp-bar::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #ffd36b;
}

.jp-bar::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border: 0;
  border-radius: 50%;
  background: #ffd36b;
}

.jp-tm {
  color: #fff;
  font: 500 11px system-ui, sans-serif;
  min-width: 64px;
  text-align: right;
}
`;
