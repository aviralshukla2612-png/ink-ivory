'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ExternalLink, Heart, MapPin, MessageCircle, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { reportStudioActiveSection, suppressStudioReverseSync } from '@/lib/studio/studioSync';

export interface SheeshMahalEventItem {
  name: string;
  icon?: string;
  date: string;
  time: string;
  venue: string;
  photo?: string | null;
}

export interface SheeshMahalCustomState {
  firstName: string;
  secondName: string;
  joiner: string;
  names: string;
  cardLanguage: string;
  eyebrow: string;
  headline: string;
  sacredInvocation?: string;
  requestLine: string;
  brideParents: string;
  groomParents: string;
  host: string;
  eldersBlessing?: string;
  littleOnes?: string;
  mainDate: string;
  mainTime: string;
  mainVenue: string;
  mainCity: string;
  mapUrl: string;
  eventsHeading: string;
  message: string;
  storyTitle1?: string;
  storyDesc1?: string;
  storyTitle2?: string;
  storyDesc2?: string;
  storyTitle3?: string;
  storyDesc3?: string;
  galleryImg1?: string;
  galleryCaption1?: string;
  galleryImg2?: string;
  galleryCaption2?: string;
  galleryImg3?: string;
  galleryCaption3?: string;
  galleryImg4?: string;
  galleryCaption4?: string;
  venuePhoto?: string;
  travelLine1?: string;
  travelLine2?: string;
  stayTitle?: string;
  stayInfo?: string;
  dressPhoto?: string;
  dressIntro?: string;
  dress1Title?: string;
  dress1Note?: string;
  dress2Title?: string;
  dress2Note?: string;
  dress3Title?: string;
  dress3Note?: string;
  songTitle?: string;
  songSubtitle?: string;
  songCoverPhoto?: string;
  closingHeading: string;
  closingNote: string;
  rsvp: string;
  weddingDate: string;
  events: SheeshMahalEventItem[];
  audioSource: string;
  audioStart: number;
  audioEnd: number;
}

interface SheeshMahalInvitationProps {
  customState: SheeshMahalCustomState;
  viewMode: 'phone' | 'laptop';
  isStudio?: boolean;
  skipOpening?: boolean;
  isMuted: boolean;
  isPlaying: boolean;
  audioProgress?: number;
  onToggleSound: () => void;
  onRestartAudio?: () => void;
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
  openingFirst: '/sheesh-mahal-assets/opening-first.webp?v=4',
  // Use the clean original-tone flameless asset (zero synthetic orange/yellow cast); all spatial lighting balance is deterministic in the Canvas compositor
  openingLast: '/sheesh-mahal-assets/opening-last-live.webp?v=2',
  dividerGold: '/sheesh-mahal-assets/divider-jewel.webp?v=2',
  paper: '/sheesh-mahal-assets/paper-starry.webp?v=3',
  fnMehendi: '/sheesh-mahal-assets/fn-mehendi.webp',
  fnSangeet: '/sheesh-mahal-assets/fn-sangeet.webp',
  fnWedding: '/sheesh-mahal-assets/fn-wedding.webp',
  venuePavilion: '/sheesh-mahal-assets/venue-pavilion.webp?v=2',
  dressLineup: '/sheesh-mahal-assets/dress-lineup.webp?v=1',
  couple1: '/sheesh-mahal-assets/couple-1.webp?v=1',
  couple2: '/sheesh-mahal-assets/couple-2.webp?v=1',
  couple3: '/sheesh-mahal-assets/couple-3.webp?v=1',
  couple4: '/sheesh-mahal-assets/couple-4.webp?v=1',
};

// Exact measured pixel centroids on pixel-registered v4/v5 opening-first.webp & opening-last.webp (1080x1920)
const WICK_NX = 0.5112;
const WICK_NY = 0.7855;

interface LightZoneNode {
  id: string;
  nx: number;
  ny: number;
  rx: number; // horizontal reveal radius in normalized image-width units
  ry: number; // vertical reveal radius in normalized image-height units
  startMs: number;
  durMs: number;
  flashScale: number;
  isNiche?: boolean;
}

/**
 * Slow, majestic sequential bottom-to-top illumination choreography (~6.5s total):
 *  Beat 1 (0.00s–1.45s): ONLY the center goblet brass diya ignites slowly + warms marble sill & floor, then holds a breath
 *  Beat 2 (1.45s–4.15s): 7 stacked pairs of pillar diyas ignite one-by-one climbing bottom -> top (~380ms per rung!)
 *  Beat 3 (4.05s–5.05s): Carved floral spandrels, scalloped cusps & frieze warm gently into rose-bronze candlelight
 *  Beat 4 (4.65s–5.95s): 12 vaulted top-dome diyas ripple slowly outward across the golden mirror ceiling
 */
const LIGHT_CASCADE_NODES: LightZoneNode[] = [
  // Beat 1: Dead-Center Diya Flame + Lower White Marble Sill + Glossy Dark Floor Reflection (unhurried!)
  { id: 'diya', nx: 0.511, ny: 0.785, rx: 0.30, ry: 0.13, startMs: 0, durMs: 900, flashScale: 1.45 },
  { id: 'sill', nx: 0.50, ny: 0.895, rx: 0.52, ry: 0.14, startMs: 260, durMs: 1050, flashScale: 0.35 },

  // Beat 2: 7 Vertical Pairs of Pillar Diyas (+ 2 outer pedestal sconces) climbing Bottom -> Top slowly (~380ms per rung!)
  { id: 'L1', nx: 0.1115, ny: 0.7170, rx: 0.18, ry: 0.088, startMs: 1450, durMs: 620, flashScale: 1.0, isNiche: true },
  { id: 'R1', nx: 0.9284, ny: 0.7124, rx: 0.18, ry: 0.088, startMs: 1580, durMs: 620, flashScale: 1.0, isNiche: true },

  { id: 'L2o', nx: 0.0601, ny: 0.6528, rx: 0.14, ry: 0.075, startMs: 1790, durMs: 600, flashScale: 0.85, isNiche: true },
  { id: 'L2', nx: 0.1147, ny: 0.6482, rx: 0.18, ry: 0.088, startMs: 1830, durMs: 620, flashScale: 1.0, isNiche: true },
  { id: 'R2', nx: 0.9259, ny: 0.6466, rx: 0.18, ry: 0.088, startMs: 1960, durMs: 620, flashScale: 1.0, isNiche: true },
  { id: 'R2o', nx: 0.9847, ny: 0.6521, rx: 0.14, ry: 0.075, startMs: 2000, durMs: 600, flashScale: 0.85, isNiche: true },

  { id: 'L3', nx: 0.1244, ny: 0.5854, rx: 0.18, ry: 0.088, startMs: 2210, durMs: 620, flashScale: 1.0, isNiche: true },
  { id: 'R3', nx: 0.9238, ny: 0.5860, rx: 0.18, ry: 0.088, startMs: 2340, durMs: 620, flashScale: 1.0, isNiche: true },

  { id: 'L4', nx: 0.1242, ny: 0.4971, rx: 0.18, ry: 0.092, startMs: 2590, durMs: 640, flashScale: 1.04, isNiche: true },
  { id: 'R4', nx: 0.9199, ny: 0.4974, rx: 0.18, ry: 0.092, startMs: 2720, durMs: 640, flashScale: 1.04, isNiche: true },

  { id: 'L5', nx: 0.1213, ny: 0.4401, rx: 0.18, ry: 0.092, startMs: 2970, durMs: 640, flashScale: 1.04, isNiche: true },
  { id: 'R5', nx: 0.9209, ny: 0.4410, rx: 0.18, ry: 0.092, startMs: 3100, durMs: 640, flashScale: 1.04, isNiche: true },

  { id: 'L6', nx: 0.1253, ny: 0.3376, rx: 0.19, ry: 0.096, startMs: 3350, durMs: 660, flashScale: 1.06, isNiche: true },
  { id: 'R6', nx: 0.9221, ny: 0.3368, rx: 0.19, ry: 0.096, startMs: 3480, durMs: 660, flashScale: 1.06, isNiche: true },

  { id: 'L7', nx: 0.1238, ny: 0.2587, rx: 0.20, ry: 0.10, startMs: 3730, durMs: 680, flashScale: 1.1, isNiche: true },
  { id: 'R7', nx: 0.9190, ny: 0.2594, rx: 0.20, ry: 0.10, startMs: 3860, durMs: 680, flashScale: 1.1, isNiche: true },

  // Beat 3: Carved Floral Spandrels, Scalloped Arch Crown & Horizontal Frieze Band
  { id: 'spandrelL', nx: 0.28, ny: 0.26, rx: 0.26, ry: 0.15, startMs: 4050, durMs: 820, flashScale: 0.8 },
  { id: 'spandrelR', nx: 0.72, ny: 0.26, rx: 0.26, ry: 0.15, startMs: 4160, durMs: 820, flashScale: 0.8 },
  { id: 'crown', nx: 0.50, ny: 0.21, rx: 0.44, ry: 0.13, startMs: 4320, durMs: 820, flashScale: 0.9 },

  // Beat 4: Ring of Golden Mirror Lights rippling slowly outward across the Curved Vaulted Top Dome
  { id: 'domeC', nx: 0.52, ny: 0.058, rx: 0.34, ry: 0.18, startMs: 4650, durMs: 860, flashScale: 1.15 },
  { id: 'domeL', nx: 0.20, ny: 0.032, rx: 0.38, ry: 0.18, startMs: 4920, durMs: 880, flashScale: 1.0 },
  { id: 'domeR', nx: 0.82, ny: 0.032, rx: 0.38, ry: 0.18, startMs: 4980, durMs: 880, flashScale: 1.0 },
];

interface MiniDiyaSpec {
  nx: number;
  baseNy: number;
  heightRatio: number; // flame height relative to drawH
  widthRatio: number; // flame width relative to drawW
  startMs: number;
  seed: number;
}

// All 16 Pillar/Pedestal Mini-Diyas + 11 Curved Vaulted Dome Mini-Diyas — pixel-verified on opening-last.webp!
const ALL_MINI_DIYAS: MiniDiyaSpec[] = [
  // 16 Pillar & Pedestal Mini-Diyas climbing bottom -> top slowly (~380ms per rung!)
  { nx: 0.1115, baseNy: 0.7234, heightRatio: 0.020, widthRatio: 0.0072, startMs: 1450, seed: 1.1 },
  { nx: 0.9284, baseNy: 0.7177, heightRatio: 0.020, widthRatio: 0.0072, startMs: 1580, seed: 2.4 },
  { nx: 0.0601, baseNy: 0.6568, heightRatio: 0.017, widthRatio: 0.0064, startMs: 1790, seed: 3.1 },
  { nx: 0.1147, baseNy: 0.6557, heightRatio: 0.020, widthRatio: 0.0072, startMs: 1830, seed: 3.7 },
  { nx: 0.9259, baseNy: 0.6516, heightRatio: 0.020, widthRatio: 0.0072, startMs: 1960, seed: 4.9 },
  { nx: 0.9847, baseNy: 0.6563, heightRatio: 0.017, widthRatio: 0.0064, startMs: 2000, seed: 5.5 },
  { nx: 0.1244, baseNy: 0.5911, heightRatio: 0.020, widthRatio: 0.0072, startMs: 2210, seed: 6.2 },
  { nx: 0.9238, baseNy: 0.5911, heightRatio: 0.020, widthRatio: 0.0072, startMs: 2340, seed: 7.5 },
  { nx: 0.1242, baseNy: 0.5005, heightRatio: 0.019, widthRatio: 0.0070, startMs: 2590, seed: 8.8 },
  { nx: 0.9199, baseNy: 0.4995, heightRatio: 0.019, widthRatio: 0.0070, startMs: 2720, seed: 10.1 },
  { nx: 0.1213, baseNy: 0.4443, heightRatio: 0.020, widthRatio: 0.0072, startMs: 2970, seed: 11.4 },
  { nx: 0.9209, baseNy: 0.4437, heightRatio: 0.020, widthRatio: 0.0072, startMs: 3100, seed: 12.7 },
  { nx: 0.1253, baseNy: 0.3411, heightRatio: 0.019, widthRatio: 0.0070, startMs: 3350, seed: 14.0 },
  { nx: 0.9221, baseNy: 0.3401, heightRatio: 0.019, widthRatio: 0.0070, startMs: 3480, seed: 15.3 },
  { nx: 0.1238, baseNy: 0.2604, heightRatio: 0.019, widthRatio: 0.0070, startMs: 3730, seed: 16.6 },
  { nx: 0.9190, baseNy: 0.2620, heightRatio: 0.019, widthRatio: 0.0070, startMs: 3860, seed: 17.9 },

  // 11 Vaulted Top-Dome Mini-Diyas sitting EXACTLY along the curved dome ledge (rippling outward from center)
  { nx: 0.5200, baseNy: 0.0651, heightRatio: 0.026, widthRatio: 0.0082, startMs: 4650, seed: 19.2 },
  { nx: 0.4342, baseNy: 0.0599, heightRatio: 0.026, widthRatio: 0.0082, startMs: 4770, seed: 20.5 },
  { nx: 0.6037, baseNy: 0.0594, heightRatio: 0.026, widthRatio: 0.0082, startMs: 4820, seed: 21.8 },
  { nx: 0.3457, baseNy: 0.0573, heightRatio: 0.024, widthRatio: 0.0078, startMs: 4930, seed: 23.1 },
  { nx: 0.6835, baseNy: 0.0573, heightRatio: 0.024, widthRatio: 0.0078, startMs: 4980, seed: 24.4 },
  { nx: 0.2688, baseNy: 0.0448, heightRatio: 0.023, widthRatio: 0.0076, startMs: 5090, seed: 25.7 },
  { nx: 0.7629, baseNy: 0.0443, heightRatio: 0.023, widthRatio: 0.0076, startMs: 5140, seed: 27.0 },
  { nx: 0.1878, baseNy: 0.0344, heightRatio: 0.023, widthRatio: 0.0076, startMs: 5250, seed: 28.3 },
  { nx: 0.8592, baseNy: 0.0313, heightRatio: 0.023, widthRatio: 0.0076, startMs: 5300, seed: 29.6 },
  { nx: 0.1197, baseNy: 0.0172, heightRatio: 0.022, widthRatio: 0.0074, startMs: 5410, seed: 30.9 },
  { nx: 0.9294, baseNy: 0.0130, heightRatio: 0.022, widthRatio: 0.0074, startMs: 5460, seed: 32.2 },
];

/**
 * Lightweight 60fps photorealistic swaying miniature diya flame (used for all 12 dome + 14 pillar diyas).
 * No heavy per-flame ctx.filter blur so all 26 flames dance silkily at 60fps on mobile phones too!
 */
function drawMiniDiyaFlame(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  drawW: number,
  drawH: number,
  spec: MiniDiyaSpec,
  tSec: number,
  grow: number
) {
  if (grow <= 0.01) return;
  const s = spec.seed;
  const draft =
    Math.sin(tSec * (2.6 + (s % 1.4)) + s) * 0.55 +
    Math.sin(tSec * (5.9 + (s % 1.8)) + s * 1.7) * 0.3 +
    Math.sin(tSec * 11.4 + s * 2.3) * 0.15;
  const stretch =
    1 +
    Math.sin(tSec * (3.7 + (s % 1.5)) + s * 0.9) * 0.11 +
    Math.cos(tSec * 8.9 + s * 1.4) * 0.06;

  const h = drawH * spec.heightRatio * grow * stretch;
  const w = drawW * spec.widthRatio * (0.5 + 0.5 * grow) * (1.04 - (stretch - 1) * 0.4);
  const tipSway = draft * w * 1.85;
  const midSway = draft * w * 0.65;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // Controlled antique-gold candlelight halo (restrained on dome ceiling & pillars to avoid excessive yellow/gold glare)
  const isDome = spec.baseNy < 0.12;
  const haloR = isDome ? Math.max(w * 2.0, h * 0.62) : Math.max(w * 2.25, h * 0.68);
  const peakAlpha = (isDome ? 0.18 : 0.21) * Math.min(1, grow);
  const midAlpha = (isDome ? 0.07 : 0.085) * Math.min(1, grow);
  const halo = ctx.createRadialGradient(
    baseX + tipSway * 0.25,
    baseY - h * 0.44,
    0,
    baseX + tipSway * 0.25,
    baseY - h * 0.44,
    haloR
  );
  halo.addColorStop(0, `rgba(255, 244, 214, ${peakAlpha})`);
  halo.addColorStop(0.45, `rgba(228, 184, 108, ${midAlpha})`);
  halo.addColorStop(1, 'rgba(195, 140, 68, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(baseX + tipSway * 0.25, baseY - h * 0.44, haloR, 0, Math.PI * 2);
  ctx.fill();

  // Outer natural antique-gold swaying teardrop flame (zero oversaturated orange cast)
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.bezierCurveTo(baseX + w * 1.06, baseY - h * 0.16, baseX + w * 0.9 + midSway, baseY - h * 0.58, baseX + tipSway, baseY - h);
  ctx.bezierCurveTo(baseX - w * 0.9 + midSway, baseY - h * 0.58, baseX - w * 1.06, baseY - h * 0.16, baseX, baseY);
  ctx.closePath();
  const fg = ctx.createLinearGradient(baseX, baseY, baseX + tipSway, baseY - h);
  fg.addColorStop(0, 'rgba(255, 240, 196, 0.80)');
  fg.addColorStop(0.38, 'rgba(244, 206, 128, 0.90)');
  fg.addColorStop(0.82, 'rgba(212, 148, 68, 0.52)');
  fg.addColorStop(1, 'rgba(192, 118, 48, 0)');
  ctx.fillStyle = fg;
  ctx.fill();

  // Inner luminous pearlescent-ivory dancing core
  const iw = w * 0.62;
  const ih = h * 0.78;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY - 0.5);
  ctx.bezierCurveTo(baseX + iw, baseY - ih * 0.18, baseX + iw * 0.82 + midSway * 0.75, baseY - ih * 0.6, baseX + tipSway * 0.78, baseY - ih);
  ctx.bezierCurveTo(baseX - iw * 0.82 + midSway * 0.75, baseY - ih * 0.6, baseX - iw, baseY - ih * 0.18, baseX, baseY - 0.5);
  ctx.closePath();
  const cg = ctx.createLinearGradient(baseX, baseY, baseX + tipSway * 0.78, baseY - ih);
  cg.addColorStop(0, 'rgba(255, 253, 242, 0.94)');
  cg.addColorStop(0.5, 'rgba(255, 255, 252, 1)');
  cg.addColorStop(1, 'rgba(255, 244, 202, 0)');
  ctx.fillStyle = cg;
  ctx.fill();

  ctx.restore();
}

function computeCoverRect(imgW: number, imgH: number, cw: number, ch: number) {
  const scale = Math.max(cw / imgW, ch / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const drawX = (cw - drawW) * 0.5;
  const drawY = (ch - drawH) * 0.5;
  return { drawX, drawY, drawW, drawH };
}

/**
 * Deterministic spatial lighting balance for the lit Sheesh Mahal palace — anchored strictly
 * to normalized architectural coordinates (drawX, drawY, drawW, drawH) so exposure, colour temperature,
 * contrast, and shadows remain 100% consistent across every viewport size and preview environment
 * without modifying the original background assets:
 *  1. Preserves antique gold/bronze stonework & lifts midtone floral carving detail via soft-light (no shadow flattening).
 *  2. Controls excessive golden ceiling & outer decorative pillar highlights via subtle bronze multiply.
 *  3. Reinforces deep, rich black shadows inside the recessed central arch cavity.
 *  4. Eliminates marble platform overexposure with natural nocturnal candlelit falloff centered under the brass diya.
 */
function applyPalaceLightingBalance(
  ctx: CanvasRenderingContext2D,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number
) {
  ctx.save();

  // 1. Midtone carved architectural detail clarity (soft-light preserves pure black shadows while lifting carved relief)
  ctx.globalCompositeOperation = 'soft-light';
  const reliefG = ctx.createLinearGradient(0, drawY + drawH * 0.11, 0, drawY + drawH * 0.78);
  reliefG.addColorStop(0, 'rgba(218, 198, 166, 0)');
  reliefG.addColorStop(0.14, 'rgba(218, 198, 166, 0.14)');
  reliefG.addColorStop(0.45, 'rgba(214, 192, 158, 0.10)');
  reliefG.addColorStop(1, 'rgba(214, 192, 158, 0)');
  ctx.fillStyle = reliefG;
  ctx.fillRect(drawX, drawY + drawH * 0.11, drawW, drawH * 0.67);

  // 2. Reduce excessive golden ceiling glare (y = 0%..14.5%) into controlled antique bronze-gold
  ctx.globalCompositeOperation = 'multiply';
  const domeG = ctx.createLinearGradient(0, drawY, 0, drawY + drawH * 0.145);
  domeG.addColorStop(0, 'rgba(208, 196, 186, 1)');
  domeG.addColorStop(0.55, 'rgba(226, 214, 202, 1)');
  domeG.addColorStop(1, 'rgba(255, 255, 255, 1)');
  ctx.fillStyle = domeG;
  ctx.fillRect(drawX, drawY, drawW, drawH * 0.15);

  // 3. Control decorative left & right pillar intensity so mirror alcoves glow in antique gold rather than hot yellow
  const leftPillarG = ctx.createLinearGradient(drawX, 0, drawX + drawW * 0.19, 0);
  leftPillarG.addColorStop(0, 'rgba(218, 206, 194, 1)');
  leftPillarG.addColorStop(0.65, 'rgba(232, 222, 210, 1)');
  leftPillarG.addColorStop(1, 'rgba(255, 255, 255, 1)');
  ctx.fillStyle = leftPillarG;
  ctx.fillRect(drawX, drawY + drawH * 0.16, drawW * 0.19, drawH * 0.68);

  const rightPillarG = ctx.createLinearGradient(drawX + drawW, 0, drawX + drawW * 0.81, 0);
  rightPillarG.addColorStop(0, 'rgba(218, 206, 194, 1)');
  rightPillarG.addColorStop(0.65, 'rgba(232, 222, 210, 1)');
  rightPillarG.addColorStop(1, 'rgba(255, 255, 255, 1)');
  ctx.fillStyle = rightPillarG;
  ctx.fillRect(drawX + drawW * 0.81, drawY + drawH * 0.16, drawW * 0.19, drawH * 0.68);

  // 4. Maintain deep, rich velvety black shadows inside the recessed central Mughal arch cavity
  ctx.save();
  const archCx = drawX + drawW * 0.505;
  const archCy = drawY + drawH * 0.505;
  const archRx = drawW * 0.255;
  const archRy = drawH * 0.245;
  ctx.translate(archCx, archCy);
  ctx.scale(1, archRy / Math.max(1, archRx));
  const archG = ctx.createRadialGradient(0, 0, archRx * 0.15, 0, 0, archRx);
  archG.addColorStop(0, 'rgba(176, 178, 186, 1)');
  archG.addColorStop(0.68, 'rgba(210, 212, 220, 1)');
  archG.addColorStop(1, 'rgba(255, 255, 255, 1)');
  ctx.fillStyle = archG;
  ctx.beginPath();
  ctx.arc(0, 0, archRx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Reduce overexposure on the lower veined marble platform (y = 83%..93.5%) with natural nocturnal candlelit falloff
  //    Darker at the outer flanks, gently opening right under the brass diya goblet so veining stays rich and balanced
  const sillTop = drawY + drawH * 0.828;
  const sillH = drawH * 0.108;
  const sillVert = ctx.createLinearGradient(0, sillTop, 0, sillTop + sillH);
  sillVert.addColorStop(0, 'rgba(255, 255, 255, 1)');
  sillVert.addColorStop(0.18, 'rgba(182, 174, 168, 1)');
  sillVert.addColorStop(0.76, 'rgba(164, 158, 154, 1)');
  sillVert.addColorStop(1, 'rgba(216, 212, 210, 1)');
  ctx.fillStyle = sillVert;
  ctx.fillRect(drawX, sillTop, drawW, sillH);

  // Subtle side vignette across the marble sill flanks so the diya remains the quiet focal light source
  const sillSideL = ctx.createLinearGradient(drawX, 0, drawX + drawW * 0.38, 0);
  sillSideL.addColorStop(0, 'rgba(172, 164, 158, 1)');
  sillSideL.addColorStop(1, 'rgba(255, 255, 255, 1)');
  ctx.fillStyle = sillSideL;
  ctx.fillRect(drawX, sillTop + drawH * 0.012, drawW * 0.38, sillH);

  const sillSideR = ctx.createLinearGradient(drawX + drawW, 0, drawX + drawW * 0.62, 0);
  sillSideR.addColorStop(0, 'rgba(172, 164, 158, 1)');
  sillSideR.addColorStop(1, 'rgba(255, 255, 255, 1)');
  ctx.fillStyle = sillSideR;
  ctx.fillRect(drawX + drawW * 0.62, sillTop + drawH * 0.012, drawW * 0.38, sillH);

  ctx.restore();
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rad: number,
  alpha: number
) {
  if (alpha <= 0.015 || rad <= 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad * 2.4);
  g.addColorStop(0, `rgba(255, 253, 244, ${Math.min(1, alpha)})`);
  g.addColorStop(0.32, `rgba(255, 214, 126, ${alpha * 0.62})`);
  g.addColorStop(1, 'rgba(255, 200, 100, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rad * 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(255, 254, 246, ${Math.min(1, alpha)})`;
  ctx.beginPath();
  ctx.moveTo(0, -rad * 2.2);
  ctx.quadraticCurveTo(rad * 0.16, -rad * 0.16, rad * 2.2, 0);
  ctx.quadraticCurveTo(rad * 0.16, rad * 0.16, 0, rad * 2.2);
  ctx.quadraticCurveTo(-rad * 0.16, rad * 0.16, -rad * 2.2, 0);
  ctx.quadraticCurveTo(-rad * 0.16, -rad * 0.16, 0, -rad * 2.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a photorealistic, physically swaying, multi-layered living diya candle flame
 * anchored precisely on the brass bowl's center wick.
 */
function drawLivingDiyaFlame(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  drawW: number,
  drawH: number,
  tSec: number,
  grow: number,
  floorY: number
) {
  if (grow <= 0.01) return;

  // Natural multi-harmonic air-draft sway & stretch physics
  const draft =
    Math.sin(tSec * 2.15) * 0.54 +
    Math.sin(tSec * 4.85 + 1.1) * 0.29 +
    Math.sin(tSec * 9.4 + 2.3) * 0.17;
  const draftLag =
    Math.sin((tSec - 0.07) * 2.15) * 0.54 +
    Math.sin((tSec - 0.07) * 4.85 + 1.1) * 0.29 +
    Math.sin((tSec - 0.07) * 9.4 + 2.3) * 0.17;
  const stretch =
    1 +
    Math.sin(tSec * 3.2 + 0.4) * 0.075 +
    Math.sin(tSec * 7.6) * 0.045 +
    Math.cos(tSec * 13.1) * 0.025;

  const baseFlameH = drawH * 0.081 * grow * stretch;
  const baseFlameW = drawW * 0.0158 * Math.min(1.05, 0.48 + 0.52 * grow) * (1.03 - (stretch - 1) * 0.45);
  const tipSway = draft * baseFlameW * 1.35 + Math.sin(tSec * 14.2) * baseFlameW * 0.16;
  const midSway = draft * baseFlameW * 0.42;
  const innerTipSway = draftLag * baseFlameW * 1.05;
  const innerMidSway = draftLag * baseFlameW * 0.32;

  // Helper to trace an organic bending teardrop flame silhouette
  const traceTeardrop = (w: number, h: number, mSway: number, tSway: number, yOffset = 0) => {
    const by = baseY + yOffset;
    const tipX = baseX + tSway;
    const tipY = by - h;
    ctx.beginPath();
    ctx.moveTo(baseX, by);
    // Right belly rising smoothly up to flexible swaying tip
    ctx.bezierCurveTo(
      baseX + w * 1.04,
      by - h * 0.14,
      baseX + w * 0.88 + mSway,
      by - h * 0.56,
      tipX,
      tipY
    );
    // Left belly returning seamlessly to wick base
    ctx.bezierCurveTo(
      baseX - w * 0.88 + mSway,
      by - h * 0.56,
      baseX - w * 1.04,
      by - h * 0.14,
      baseX,
      by
    );
    ctx.closePath();
  };

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // Layer 1: Realistic soft warm-ivory candle aura tightly hugging the flame spire (keeps black arch cavity deep & pure)
  const auraCx = baseX + tipSway * 0.28;
  const auraCy = baseY - baseFlameH * 0.46;
  const auraR = Math.max(drawW * 0.062, baseFlameH * 0.88) * (0.95 + stretch * 0.05);
  const aura = ctx.createRadialGradient(auraCx, auraCy, 0, auraCx, auraCy, auraR);
  aura.addColorStop(0, `rgba(255, 242, 204, ${0.16 * Math.min(1, grow)})`);
  aura.addColorStop(0.42, `rgba(226, 178, 102, ${0.055 * Math.min(1, grow)})`);
  aura.addColorStop(1, 'rgba(180, 120, 50, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(auraCx, auraCy, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Layer 2: Delicate antique-gold outer mantle (natural candle warmth without orange colour cast)
  ctx.save();
  ctx.filter = 'blur(1.4px)';
  traceTeardrop(baseFlameW * 1.12, baseFlameH * 1.03, midSway * 1.04, tipSway * 1.03, 0.5);
  const outerGrad = ctx.createLinearGradient(baseX, baseY, baseX + tipSway, baseY - baseFlameH * 1.03);
  outerGrad.addColorStop(0, 'rgba(255, 234, 172, 0.44)');
  outerGrad.addColorStop(0.32, 'rgba(244, 202, 118, 0.72)');
  outerGrad.addColorStop(0.76, 'rgba(208, 138, 56, 0.42)');
  outerGrad.addColorStop(1, 'rgba(188, 102, 36, 0)');
  ctx.fillStyle = outerGrad;
  ctx.fill();
  ctx.restore();

  // Layer 3: Sleek luminous warm-ivory flame body (fluid phase-lagged sway)
  ctx.save();
  ctx.filter = 'blur(0.7px)';
  traceTeardrop(baseFlameW * 0.88, baseFlameH * 0.95, innerMidSway, innerTipSway, 0);
  const midGrad = ctx.createLinearGradient(baseX, baseY, baseX + innerTipSway, baseY - baseFlameH * 0.95);
  midGrad.addColorStop(0, 'rgba(255, 248, 224, 0.88)');
  midGrad.addColorStop(0.36, 'rgba(255, 253, 240, 0.98)');
  midGrad.addColorStop(0.78, 'rgba(255, 236, 184, 0.84)');
  midGrad.addColorStop(1, 'rgba(232, 182, 104, 0.08)');
  ctx.fillStyle = midGrad;
  ctx.fill();
  ctx.restore();

  // Layer 4: Crisp incandescent pearlescent-white inner spine
  ctx.save();
  ctx.filter = 'blur(0.4px)';
  traceTeardrop(baseFlameW * 0.62, baseFlameH * 0.80, innerMidSway * 0.86, innerTipSway * 0.84, -0.5);
  const coreGrad = ctx.createLinearGradient(baseX, baseY, baseX + innerTipSway * 0.84, baseY - baseFlameH * 0.80);
  coreGrad.addColorStop(0, 'rgba(255, 254, 246, 0.95)');
  coreGrad.addColorStop(0.4, 'rgba(255, 255, 254, 1)');
  coreGrad.addColorStop(0.84, 'rgba(255, 253, 238, 0.92)');
  coreGrad.addColorStop(1, 'rgba(255, 242, 196, 0)');
  ctx.fillStyle = coreGrad;
  ctx.fill();
  ctx.restore();

  // Layer 5: Subtle realistic blue-amber combustion crescent at wick base + dancing oil shimmer
  const wickGlow = ctx.createRadialGradient(baseX, baseY - 2, 0, baseX, baseY - 2, baseFlameW * 0.95);
  wickGlow.addColorStop(0, 'rgba(130, 175, 255, 0.22)');
  wickGlow.addColorStop(0.5, 'rgba(255, 234, 172, 0.28)');
  wickGlow.addColorStop(1, 'rgba(226, 180, 104, 0)');
  ctx.fillStyle = wickGlow;
  ctx.beginPath();
  ctx.arc(baseX, baseY - 2, baseFlameW * 0.95, 0, Math.PI * 2);
  ctx.fill();

  // Synchronized subtle reflection on the dark polished floor below the marble sill
  const reflX = baseX + tipSway * 0.85;
  const reflW = drawW * 0.075 * (0.92 + stretch * 0.08);
  const reflH = drawH * 0.048 * (0.92 + stretch * 0.08);
  ctx.save();
  ctx.translate(reflX, floorY);
  ctx.scale(1, reflH / Math.max(1, reflW));
  const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, reflW);
  rg.addColorStop(0, `rgba(255, 228, 168, ${0.13 * Math.min(1, grow) * stretch})`);
  rg.addColorStop(0.5, `rgba(218, 166, 92, ${0.045 * Math.min(1, grow)})`);
  rg.addColorStop(1, 'rgba(200, 140, 68, 0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(0, 0, reflW, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

type OpeningPhase = 'sealed' | 'igniting' | 'open';

interface GlintStar {
  id: number;
  left: number;
  top: number;
  size: number;
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

function resolveSafeImg(candidate: string | null | undefined, fallback: string): string {
  const s = String(candidate || '').trim();
  if (!s) return fallback;
  if (/^(https?:\/\/|\/|data:image\/|blob:)/i.test(s)) return s;
  return fallback;
}

function extractPhoneDigits(raw?: string): string {
  if (!raw) return '';
  const digits = raw.replace(/[^\d]/g, '');
  return digits.length >= 10 ? digits : '';
}

function parseDateParts(rawDate: string, isoFallback?: string) {
  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const clean = String(rawDate || '').trim();
  const upper = clean.toUpperCase();

  let weekday = WEEKDAYS.find((w) => upper.includes(w.toUpperCase()) || upper.includes(w.slice(0, 3).toUpperCase())) || '';
  let monthIdx = MONTHS.findIndex(
    (m) => upper.includes(m.toUpperCase()) || new RegExp(`\\b${m.slice(0, 3).toUpperCase()}\\b`).test(upper)
  );
  let month = monthIdx >= 0 ? MONTHS[monthIdx] : '';
  const yearMatch = clean.match(/\b(20\d{2}|19\d{2})\b/);
  let year = yearMatch ? yearMatch[1] : '';
  const withoutYear = year ? clean.replace(year, '') : clean;
  const dayMatch = withoutYear.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/i);
  let day = dayMatch ? dayMatch[1] : '';

  if ((!weekday || !month || !year || !day) && (isoFallback || (year && monthIdx >= 0 && day))) {
    const dt =
      year && monthIdx >= 0 && day
        ? new Date(Number(year), monthIdx, Number(day))
        : new Date(isoFallback || clean);
    if (!Number.isNaN(dt.getTime())) {
      if (!weekday) weekday = WEEKDAYS[dt.getDay()];
      if (!month) month = MONTHS[dt.getMonth()];
      if (!year) year = String(dt.getFullYear());
      if (!day) day = String(dt.getDate());
    }
  }

  const mm = String(Math.max(1, (monthIdx >= 0 ? monthIdx : 10) + 1)).padStart(2, '0');
  const dd = String(day || '21').padStart(2, '0');

  return {
    weekday: weekday || 'Saturday',
    day: day || '21',
    month: month || 'November',
    year: year || '2026',
    numericStamp: `${dd}.${mm}.${year || '2026'}`,
  };
}

function getCountdownTarget(isoDate?: string, fallbackDisplay?: string): Date {
  for (const c of [isoDate, fallbackDisplay]) {
    if (!c) continue;
    const parsed = new Date(c);
    if (!Number.isNaN(parsed.getTime()) && parsed.getTime() > Date.now() - 86400000) {
      return parsed;
    }
  }
  const future = new Date();
  future.setDate(future.getDate() + 92);
  future.setHours(19, 0, 0, 0);
  return future;
}

function downloadIcsEvent(title: string, dateText: string, timeText: string, location: string) {
  const parsed = new Date(`${dateText} ${timeText}`);
  const start = Number.isNaN(parsed.getTime()) ? new Date(Date.now() + 90 * 86400000) : parsed;
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');
  const safe = (s: string) => s.replace(/[,;\n]/g, ' ').trim();
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//YouAreMine//SheeshMahal//EN',
    'BEGIN:VEVENT',
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${safe(title)}`,
    `LOCATION:${safe(location)}`,
    `DESCRIPTION:${safe(`${title} — ${dateText} ${timeText}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function getCeremonyMeta(ev: SheeshMahalEventItem, index: number) {
  const k = `${ev.icon || ''} ${ev.name || ''}`.toLowerCase();
  if (k.includes('mehendi') || k.includes('mehndi') || k.includes('henna') || k.includes('haldi')) {
    return {
      img: ASSETS.fnMehendi,
      moodColor: '#8DB36A',
      hindi: k.includes('haldi') ? 'हल्दी' : 'मेहंदी',
      shortDate: ev.date,
    };
  }
  if (k.includes('sangeet') || k.includes('cocktail') || k.includes('music') || k.includes('dance')) {
    return {
      img: ASSETS.fnSangeet,
      moodColor: '#C58BD9',
      hindi: 'संगीत',
      shortDate: ev.date,
    };
  }
  if (k.includes('reception') || k.includes('banquet') || k.includes('dinner')) {
    return {
      img: ASSETS.fnSangeet,
      moodColor: '#D9B26A',
      hindi: 'रिसेप्शन',
      shortDate: ev.date,
    };
  }
  if (k.includes('wedding') || k.includes('phera') || k.includes('shaadi') || k.includes('ceremony')) {
    return {
      img: ASSETS.fnWedding,
      moodColor: '#E07A62',
      hindi: 'विवाह',
      shortDate: ev.date,
    };
  }
  const cycle = [
    { img: ASSETS.fnMehendi, moodColor: '#8DB36A', hindi: 'मेहंदी' },
    { img: ASSETS.fnSangeet, moodColor: '#C58BD9', hindi: 'संगीत' },
    { img: ASSETS.fnWedding, moodColor: '#E07A62', hindi: 'विवाह' },
  ];
  return { ...cycle[index % cycle.length], shortDate: ev.date };
}

/** Circular Reversed Bright-White Couple Crest (Bold Overlapping Monogram + Upright Arcs, SSR-Safe IDs) */
function CoupleMonogramCrest({
  initials,
  namesLine,
  stampLine,
  size = 98,
}: {
  initials: string;
  namesLine: string;
  stampLine: string;
  size?: number;
}) {
  const uid = useId();
  const ch1 = initials.charAt(0) || 'A';
  const ch2 = initials.charAt(1) || 'M';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      className="mx-auto block select-none"
      aria-hidden="true"
    >
      <defs>
        {/* Top arc: clockwise 9 o'clock -> 12 o'clock -> 3 o'clock (reads upright L->R) */}
        <path id={`${uid}_top`} d="M 21,70 A 49,49 0 0,1 119,70" />
        {/* Bottom arc: counter-clockwise 9 o'clock -> 6 o'clock -> 3 o'clock (reads upright L->R) */}
        <path id={`${uid}_bot`} d="M 15,70 A 55,55 0 0,0 125,70" />
      </defs>
      {/* Crisp bright white-silver outer ring + inner hairline matching Saath Studio's reversed crest */}
      <circle cx="70" cy="70" r="65" fill="none" stroke="rgba(243,234,219,0.88)" strokeWidth="1.35" />
      <circle cx="70" cy="70" r="60" fill="none" stroke="rgba(243,234,219,0.48)" strokeWidth="0.7" />
      <circle cx="70" cy="70" r="39" fill="none" stroke="rgba(243,234,219,0.34)" strokeWidth="0.65" />
      <text
        fill="#FBF7EE"
        fontSize="8.4"
        letterSpacing="2.3"
        fontFamily="'Cormorant Garamond', serif"
        fontWeight="600"
      >
        <textPath href={`#${uid}_top`} startOffset="50%" textAnchor="middle">
          {namesLine.toUpperCase()}
        </textPath>
      </text>
      <text
        fill="rgba(243,234,219,0.9)"
        fontSize="7.4"
        letterSpacing="2.1"
        fontFamily="'Cormorant Garamond', serif"
        fontWeight="600"
      >
        <textPath href={`#${uid}_bot`} startOffset="50%" textAnchor="middle">
          {stampLine.toUpperCase()}
        </textPath>
      </text>
      {/* Bold sculptural overlapping serif initials like TV */}
      <text
        x="59"
        y="80"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="41"
        fontFamily="'Cormorant Garamond', serif"
        fontWeight="500"
      >
        {ch1}
      </text>
      <text
        x="80"
        y="86"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="41"
        fontFamily="'Cormorant Garamond', serif"
        fontWeight="500"
      >
        {ch2}
      </text>
    </svg>
  );
}

/** 4-Lobe Cusped Mughal Arch Photo Card matching Saath Studio's "Us, so far" Gallery */
function ArchedCouplePhotoCard({ src, caption }: { src: string; caption: string }) {
  const uid = useId();
  return (
    <figure className="shrink-0 snap-center flex flex-col items-center" style={{ width: '66%' }}>
      <div className="relative w-full aspect-[3/4.15] drop-shadow-[0_14px_30px_rgba(0,0,0,0.55)]">
        <svg viewBox="0 0 300 415" className="w-full h-full block" aria-hidden="true">
          <defs>
            <clipPath id={`${uid}_archClip`}>
              <path d="M 9 406 L 9 112 Q 11 72 44 64 Q 60 32 104 34 Q 130 14 150 9 Q 170 14 196 34 Q 240 32 256 64 Q 289 72 291 112 L 291 406 Z" />
            </clipPath>
          </defs>
          {/* Outer 7px Metallic Slate 4-Lobe Cusped Arch Silhouette */}
          <path
            d="M 2 413 L 2 108 Q 5 64 40 56 Q 58 24 102 26 Q 128 6 150 1 Q 172 6 198 26 Q 242 24 260 56 Q 295 64 298 108 L 298 413 Z"
            fill="#434149"
          />
          <image
            href={src}
            x="9"
            y="9"
            width="282"
            height="397"
            preserveAspectRatio="xMidYMin slice"
            clipPath={`url(#${uid}_archClip)`}
          />
          {/* Subtle inner champagne gold hairline highlight */}
          <path
            d="M 9 406 L 9 112 Q 11 72 44 64 Q 60 32 104 34 Q 130 14 150 9 Q 170 14 196 34 Q 240 32 256 64 Q 289 72 291 112 L 291 406 Z"
            fill="none"
            stroke="rgba(226, 188, 114, 0.35)"
            strokeWidth="1"
          />
        </svg>
      </div>
      <figcaption className="ks-serif italic mt-3 text-[16px] text-center" style={{ color: '#F3EADB' }}>
        {caption}
      </figcaption>
    </figure>
  );
}

/** Interactive Metallic Gold Foil Scratch-Off Date Card */
function ScratchDateCard({
  value,
  label,
  revealed,
  onReveal,
}: {
  value: string;
  label: string;
  revealed: boolean;
  onReveal: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const strokesRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 180;
    const h = 216;
    canvas.width = w;
    canvas.height = h;

    // Silky champagne-platinum gold foil gradient matching Saath Studio's scratch cards
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#BC9A58');
    grad.addColorStop(0.24, '#DFCA93');
    grad.addColorStop(0.46, '#F6EBD0');
    grad.addColorStop(0.66, '#D6BA7B');
    grad.addColorStop(0.86, '#EFE0B9');
    grad.addColorStop(1, '#B89552');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Fine metallic diamond-glitter dust (silky sparkle without harsh scanlines)
    for (let i = 0; i < 680; i++) {
      const rx = ((i * 79 + (i % 7) * 13) % (w - 4)) + 2;
      const ry = ((i * 137 + (i % 11) * 9) % (h - 4)) + 2;
      const bright = i % 3 === 0;
      ctx.fillStyle = bright
        ? `rgba(255, 252, 240, ${0.18 + (i % 5) * 0.09})`
        : `rgba(118, 88, 36, ${0.08 + (i % 4) * 0.04})`;
      const sz = i % 11 === 0 ? 1.8 : 1.1;
      ctx.fillRect(rx, ry, sz, sz);
    }

    // Rounded inset 1px soft champagne hairline border
    ctx.strokeStyle = 'rgba(255, 250, 232, 0.55)';
    ctx.lineWidth = 1.25;
    const inset = 6.5;
    const r = 9;
    ctx.beginPath();
    ctx.moveTo(inset + r, inset);
    ctx.lineTo(w - inset - r, inset);
    ctx.quadraticCurveTo(w - inset, inset, w - inset, inset + r);
    ctx.lineTo(w - inset, h - inset - r);
    ctx.quadraticCurveTo(w - inset, h - inset, w - inset - r, h - inset);
    ctx.lineTo(inset + r, h - inset);
    ctx.quadraticCurveTo(inset, h - inset, inset, h - inset - r);
    ctx.lineTo(inset, inset + r);
    ctx.quadraticCurveTo(inset, inset, inset + r, inset);
    ctx.closePath();
    ctx.stroke();

    // Crisp 4-point diamond star centered on foil
    const cx = w / 2;
    const cy = h / 2;
    const sr = 12;
    ctx.fillStyle = 'rgba(255, 252, 242, 0.94)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - sr);
    ctx.quadraticCurveTo(cx + 2.2, cy - 2.2, cx + sr, cy);
    ctx.quadraticCurveTo(cx + 2.2, cy + 2.2, cx, cy + sr);
    ctx.quadraticCurveTo(cx - 2.2, cy + 2.2, cx - sr, cy);
    ctx.quadraticCurveTo(cx - 2.2, cy - 2.2, cx, cy - sr);
    ctx.closePath();
    ctx.fill();
  }, [revealed]);

  const checkCleared = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    const total = data.length / 4;
    for (let i = 3; i < data.length; i += 16) {
      if (data[i] < 128) transparent++;
    }
    const pct = transparent / (total / 4);
    if (pct >= 0.42) {
      onReveal();
    }
  };

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(22, canvas.width * 0.16), 0, Math.PI * 2);
    ctx.fill();

    strokesRef.current += 1;
    if (strokesRef.current % 6 === 0) {
      checkCleared();
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div
        role="button"
        tabIndex={0}
        aria-label={`Scratch or press Enter to reveal ${label}: ${value}`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onReveal();
          }
        }}
        onDoubleClick={onReveal}
        className="relative w-full aspect-[5/6] rounded-xl overflow-hidden flex items-center justify-center select-none touch-none"
        style={{
          backgroundColor: '#1E1A28',
          border: '1px solid rgba(226, 188, 114, 0.36)',
          boxShadow: 'inset 0 0 24px rgba(0, 0, 0, 0.45), 0 10px 26px rgba(0, 0, 0, 0.35)',
        }}
      >
        {/* Revealed Cream Serif Value underneath */}
        <span
          className="px-2 text-center leading-tight transition-all duration-500"
          style={{
            color: '#F3EADB',
            fontFamily: "'Cormorant Garamond', serif",
            fontVariantNumeric: 'lining-nums',
            fontWeight: 500,
            fontSize: value.length > 4 ? 'clamp(1.15rem, 4.4vw, 1.45rem)' : 'clamp(1.85rem, 8vw, 2.35rem)',
            opacity: revealed ? 1 : 0.92,
            transform: revealed ? 'scale(1)' : 'scale(0.95)',
          }}
        >
          {value}
        </span>

        {/* Metallic Gold Scratch Canvas */}
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (revealed) return;
            drawingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current || revealed) return;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            if (!drawingRef.current || revealed) return;
            drawingRef.current = false;
            checkCleared();
          }}
          onPointerCancel={() => {
            drawingRef.current = false;
          }}
          className="absolute inset-0 w-full h-full cursor-pointer transition-opacity duration-700"
          style={{
            opacity: revealed ? 0 : 1,
            pointerEvents: revealed ? 'none' : 'auto',
          }}
        />
      </div>
      <span
        className="mt-2.5 text-[11px] uppercase tracking-[0.28em]"
        style={{
          color: '#D4CBBF',
          fontFamily: "'Cormorant Garamond', serif",
          fontWeight: 500,
          paddingInlineStart: '0.28em',
        }}
      >
        {label}
      </span>
    </div>
  );
}

export default function SheeshMahalInvitation({
  customState,
  viewMode,
  isStudio = false,
  skipOpening = false,
  isMuted,
  isPlaying,
  audioProgress = 32,
  onToggleSound,
  onRestartAudio,
  onUserInteractAudio,
  focusRequest,
  navRequest,
}: SheeshMahalInvitationProps) {
  const [phase, setPhase] = useState<OpeningPhase>(() => (skipOpening ? 'open' : 'sealed'));
  const [lang, setLang] = useState<'en' | 'hi'>(() =>
    customState.cardLanguage === 'hi' ? 'hi' : 'en'
  );

  // Sync live Studio cardLanguage changes immediately
  useEffect(() => {
    setLang(customState.cardLanguage === 'hi' ? 'hi' : 'en');
  }, [customState.cardLanguage]);
  const [showWords, setShowWords] = useState<boolean>(skipOpening);
  const [glints, setGlints] = useState<GlintStar[]>([]);
  const [scratched, setScratched] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [showEmbeddedMap, setShowEmbeddedMap] = useState(false);
  const [controlsTucked, setControlsTucked] = useState(false);
  const [countdown, setCountdown] = useState({ days: 92, hours: 14, minutes: 32, seconds: 18 });

  // Per-function RSVP steppers state
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpCounts, setRsvpCounts] = useState<Record<number, number>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTopRef = useRef(0);
  const glintIdRef = useRef(1);
  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroBoxRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const phaseRef = useRef<OpeningPhase>(phase);
  const ignitionStartRef = useRef<number>(0);
  const wordsShownRef = useRef<boolean>(skipOpening);
  const heroInViewRef = useRef<boolean>(true);
  const darkImgRef = useRef<HTMLImageElement | null>(null);
  const litImgRef = useRef<HTMLImageElement | null>(null);
  const imgsReadyRef = useRef<{ dark: boolean; lit: boolean }>({ dark: false, lit: false });

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Initialize default guest counts = 1 per function
  useEffect(() => {
    setRsvpCounts((prev) => {
      const next = { ...prev };
      (customState.events || []).forEach((_, idx) => {
        if (next[idx] === undefined) next[idx] = 1;
      });
      return next;
    });
  }, [customState.events]);

  const dateParts = useMemo(
    () => parseDateParts(customState.mainDate, customState.weddingDate),
    [customState.mainDate, customState.weddingDate]
  );

  const initials = useMemo(() => {
    const a = (customState.firstName || 'A').trim().charAt(0).toUpperCase();
    const b = (customState.secondName || 'M').trim().charAt(0).toUpperCase();
    return `${a}${b}`;
  }, [customState.firstName, customState.secondName]);

  const cityOnly = useMemo(() => {
    const c = (customState.mainCity || 'Udaipur').split(',')[0].trim();
    return c || 'Udaipur';
  }, [customState.mainCity]);

  const allScratched = scratched[0] && scratched[1] && scratched[2];

  // Live countdown timer
  useEffect(() => {
    const target = getCountdownTarget(customState.weddingDate, customState.mainDate).getTime();
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      setCountdown({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff / 3600000) % 24),
        minutes: Math.floor((diff / 60000) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [customState.weddingDate, customState.mainDate]);

  // Trigger the exact Sequential Light-Up Cascade:
  // Center Brass Diya -> Niche Pair 1 -> 2 -> 3 -> 4 -> 5 -> Spandrels -> Vaulted Dome -> Arch Names
  const igniteLamp = useCallback(() => {
    if (phaseRef.current !== 'sealed') return;
    onUserInteractAudio();
    ignitionStartRef.current = performance.now();
    wordsShownRef.current = false;
    setPhase('igniting');
    phaseRef.current = 'igniting';
  }, [onUserInteractAudio]);

  // Unified 60fps Pixel-Locked Canvas Compositor:
  // Draws opening-first.webp + sequential masked opening-last.webp + niche ignition flashes + living flame flicker
  useEffect(() => {
    const canvas = stageCanvasRef.current;
    const box = heroBoxRef.current;
    if (!canvas || !box) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Preload both pixel-registered keyframes (bind onload BEFORE src + handle instant cache hit!)
    const darkImg = new Image();
    const litImg = new Image();

    // Offscreen compositing buffers:
    //  - balancedLitCanvas: cached spatial lighting-balanced palace (identical in igniting & open states, zero per-frame overhead)
    //  - litLayerCanvas: sequential multi-niche feathered alpha mask buffer for the ignition cascade
    const balancedLitCanvas = document.createElement('canvas');
    const balancedLitCtx = balancedLitCanvas.getContext('2d');
    const litLayerCanvas = document.createElement('canvas');
    const litLayerCtx = litLayerCanvas.getContext('2d');

    let cw = 0;
    let ch = 0;
    let dpr = 1;
    let rafId = 0;
    let balancedDirty = true;

    const rebuildBalancedLit = () => {
      if (!balancedLitCtx || !imgsReadyRef.current.lit || cw <= 0 || ch <= 0) return;
      const lImg = litImgRef.current;
      if (!lImg) return;
      const { drawX, drawY, drawW, drawH } = computeCoverRect(
        lImg.naturalWidth || 1080,
        lImg.naturalHeight || 1920,
        cw,
        ch
      );
      balancedLitCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      balancedLitCtx.globalCompositeOperation = 'source-over';
      balancedLitCtx.clearRect(0, 0, cw, ch);
      balancedLitCtx.drawImage(lImg, drawX, drawY, drawW, drawH);
      applyPalaceLightingBalance(balancedLitCtx, drawX, drawY, drawW, drawH);
      balancedDirty = false;
    };

    darkImg.onload = () => {
      imgsReadyRef.current.dark = true;
    };
    litImg.onload = () => {
      imgsReadyRef.current.lit = true;
      balancedDirty = true;
      rebuildBalancedLit();
    };
    darkImg.src = ASSETS.openingFirst;
    litImg.src = ASSETS.openingLast;
    if (darkImg.complete && darkImg.naturalWidth > 0) imgsReadyRef.current.dark = true;
    if (litImg.complete && litImg.naturalWidth > 0) imgsReadyRef.current.lit = true;
    darkImgRef.current = darkImg;
    litImgRef.current = litImg;

    const resize = () => {
      const rect = box.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = Math.max(1, Math.floor(rect.width));
      ch = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      balancedLitCanvas.width = canvas.width;
      balancedLitCanvas.height = canvas.height;
      litLayerCanvas.width = canvas.width;
      litLayerCanvas.height = canvas.height;
      balancedDirty = true;
      rebuildBalancedLit();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    // Pause animation loop cleanly when hero is scrolled out of view
    const io = new IntersectionObserver(
      (entries) => {
        heroInViewRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(box);

    const renderFrame = (now: number) => {
      rafId = window.requestAnimationFrame(renderFrame);
      if (!heroInViewRef.current && phaseRef.current === 'open') return;
      if (!imgsReadyRef.current.dark || !imgsReadyRef.current.lit || !litLayerCtx || !balancedLitCtx) return;
      if (balancedDirty) rebuildBalancedLit();

      const dImg = darkImgRef.current!;
      const { drawX, drawY, drawW, drawH } = computeCoverRect(
        dImg.naturalWidth || 1080,
        dImg.naturalHeight || 1920,
        cw,
        ch
      );
      const tSec = now * 0.001;
      const curPhase = phaseRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      // 1. Base Layer: Cold Midnight-Slate Sheesh Mahal (deterministic multiply shading — consistent across all engines!)
      if (curPhase !== 'open') {
        ctx.save();
        ctx.drawImage(dImg, drawX, drawY, drawW, drawH);
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = curPhase === 'sealed' ? 'rgba(196, 198, 206, 1)' : 'rgba(208, 210, 216, 1)';
        ctx.fillRect(drawX, drawY, drawW, drawH);
        // Consistent controlled marble exposure even while unlit
        const darkSill = ctx.createLinearGradient(0, drawY + drawH * 0.83, 0, drawY + drawH * 0.935);
        darkSill.addColorStop(0, 'rgba(255, 255, 255, 1)');
        darkSill.addColorStop(0.2, 'rgba(182, 184, 190, 1)');
        darkSill.addColorStop(0.8, 'rgba(170, 174, 182, 1)');
        darkSill.addColorStop(1, 'rgba(218, 220, 224, 1)');
        ctx.fillStyle = darkSill;
        ctx.fillRect(drawX, drawY + drawH * 0.83, drawW, drawH * 0.105);
        ctx.restore();
      }

      const wickX = drawX + WICK_NX * drawW;
      const wickY = drawY + WICK_NY * drawH;

      // STATE 1: SEALED — Subtle breathing moonlight hint on unlit cotton wick
      if (curPhase === 'sealed') {
        const pulse = 0.55 + 0.45 * Math.sin(tSec * 2.4);
        const g = ctx.createRadialGradient(wickX, wickY, 0, wickX, wickY, drawW * 0.045);
        g.addColorStop(0, `rgba(255, 228, 160, ${0.42 * pulse})`);
        g.addColorStop(0.55, `rgba(226, 188, 114, ${0.14 * pulse})`);
        g.addColorStop(1, 'rgba(226, 188, 114, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(wickX, wickY, drawW * 0.045, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      // STATE 2: IGNITING — Exact Sequential Multi-Zone Cascade (Diya -> L1/R1 -> L2/R2 -> ... -> L5/R5 -> Spandrels -> Dome!)
      if (curPhase === 'igniting') {
        const elapsed = Math.max(0, now - ignitionStartRef.current);

        // Build feathered composite alpha mask on offscreen buffer
        litLayerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        litLayerCtx.globalCompositeOperation = 'source-over';
        litLayerCtx.clearRect(0, 0, cw, ch);

        // Paint each ignited zone's soft radial feather onto the mask
        for (let i = 0; i < LIGHT_CASCADE_NODES.length; i++) {
          const node = LIGHT_CASCADE_NODES[i];
          const local = (elapsed - node.startMs) / node.durMs;
          if (local <= 0) continue;
          const p = Math.min(1, local);
          const eased = 1 - Math.pow(1 - p, 2.5);
          const nx = drawX + node.nx * drawW;
          const ny = drawY + node.ny * drawH;
          const rx = node.rx * drawW * (0.25 + 0.85 * eased);
          const ry = node.ry * drawH * (0.25 + 0.85 * eased);

          litLayerCtx.save();
          litLayerCtx.translate(nx, ny);
          litLayerCtx.scale(1, ry / Math.max(1, rx));
          const mg = litLayerCtx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
          mg.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, eased * 1.15)})`);
          mg.addColorStop(0.58, `rgba(255, 255, 255, ${eased * 0.88})`);
          mg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          litLayerCtx.fillStyle = mg;
          litLayerCtx.beginPath();
          litLayerCtx.arc(0, 0, rx, 0, Math.PI * 2);
          litLayerCtx.fill();
          litLayerCtx.restore();
        }

        // After t=5500ms, smoothly bring any remaining border micro-gaps to 100% rose-bronze illumination
        if (elapsed > 5450) {
          const fullBlend = Math.min(1, (elapsed - 5450) / 850);
          litLayerCtx.fillStyle = `rgba(255, 255, 255, ${fullBlend})`;
          litLayerCtx.fillRect(0, 0, cw, ch);
        }

        // Clip lighting-balanced antique-gold palace cleanly into the sequential alpha mask (identical to STATE 3!)
        litLayerCtx.globalCompositeOperation = 'source-in';
        litLayerCtx.drawImage(balancedLitCanvas, 0, 0, cw, ch);

        // Composite the sequentially lit antique-gold regions onto the cold dark palace!
        ctx.drawImage(litLayerCanvas, 0, 0, cw, ch);

        // Additive ignition spark flares + mirror bursts right as each diya/niche catches fire!
        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        for (let i = 0; i < LIGHT_CASCADE_NODES.length; i++) {
          const node = LIGHT_CASCADE_NODES[i];
          const dt = elapsed - node.startMs;
          if (dt < 0 || dt > 780) continue;
          const nx = drawX + node.nx * drawW;
          const ny = drawY + node.ny * drawH;
          // Crisp antique-gold ignition flash peaking at ~140ms then settling cleanly
          const flash = Math.sin(Math.min(1, dt / 680) * Math.PI) * Math.exp(-dt / 460);
          const flareR = drawW * 0.072 * node.flashScale * (0.65 + (dt / 680) * 0.55);

          const fg = ctx.createRadialGradient(nx, ny, 0, nx, ny, flareR);
          fg.addColorStop(0, `rgba(255, 248, 224, ${Math.min(0.82, flash * 0.92)})`);
          fg.addColorStop(0.38, `rgba(234, 192, 114, ${flash * 0.48})`);
          fg.addColorStop(1, 'rgba(205, 152, 72, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(nx, ny, flareR, 0, Math.PI * 2);
          ctx.fill();

          // Sharp 4-point mirror star burst right when each niche lights!
          drawFourPointSparkle(ctx, nx, ny, 6.5 * node.flashScale * (0.7 + flash * 0.8), flash * 1.15);

          // Nearby mirror mosaic glints around the lit niche
          if (node.isNiche) {
            const sideDir = node.nx < 0.5 ? 1 : -1;
            drawFourPointSparkle(
              ctx,
              nx + sideDir * drawW * 0.055,
              ny - drawH * 0.025,
              4.2 * (0.5 + flash),
              flash * 0.9
            );
            drawFourPointSparkle(
              ctx,
              nx - sideDir * drawW * 0.035,
              ny + drawH * 0.028,
              3.4 * (0.5 + flash),
              flash * 0.85
            );
          }
        }

        // Living physically swaying flame growing slowly & organically upward right out of the center brass diya wick!
        const gRaw = Math.min(1, elapsed / 880);
        const grow =
          gRaw < 0.72
            ? (gRaw / 0.72) * 1.12
            : 1.12 - ((gRaw - 0.72) / 0.28) * 0.12;
        ctx.restore();
        drawLivingDiyaFlame(ctx, wickX, wickY, drawW, drawH, tSec, grow, drawY + 0.935 * drawH);

        // Ignite & dance all 14 pillar mini-diyas + 12 top dome mini-diyas at their unhurried sequential timestamps!
        for (let i = 0; i < ALL_MINI_DIYAS.length; i++) {
          const md = ALL_MINI_DIYAS[i];
          const dt = elapsed - md.startMs;
          if (dt <= 0) continue;
          const mr = Math.min(1, dt / 580);
          const mGrow = mr < 0.68 ? (mr / 0.68) * 1.14 : 1.14 - ((mr - 0.68) / 0.32) * 0.14;
          drawMiniDiyaFlame(ctx, drawX + md.nx * drawW, drawY + md.baseNy * drawH, drawW, drawH, md, tSec, mGrow);
        }

        // Trigger staggered gold-foil arch names as the golden dome ceiling blooms alive
        if (!wordsShownRef.current && elapsed >= 5150) {
          wordsShownRef.current = true;
          setShowWords(true);
        }

        // Complete transition to continuous living lit hero + unlock scrolling once cascade & names settle
        if (elapsed >= 6750) {
          setPhase('open');
          phaseRef.current = 'open';
        }
        return;
      }

      // STATE 3: OPEN — Balanced Antique-Gold & Bronze Sheesh Mahal + ALL 28 Live Dancing Diya Flames!
      ctx.drawImage(balancedLitCanvas, 0, 0, cw, ch);

      // Continuous living, swaying, breathing candle flame on the center brass diya!
      drawLivingDiyaFlame(ctx, wickX, wickY, drawW, drawH, tSec, 1, drawY + 0.935 * drawH);

      // Continuous living, independently swaying mini-flames on all 14 pillar diyas + all 12 vaulted dome diyas!
      for (let i = 0; i < ALL_MINI_DIYAS.length; i++) {
        const md = ALL_MINI_DIYAS[i];
        drawMiniDiyaFlame(ctx, drawX + md.nx * drawW, drawY + md.baseNy * drawH, drawW, drawH, md, tSec, 1);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  // Procedural living 4-point `.ks-glint` mirror stars in the 3 exact Sheesh Mahal zones once lit
  useEffect(() => {
    if (phase === 'sealed') return;
    let alive = true;
    let timerId = 0;

    const spawnOne = () => {
      if (!alive) return;
      const zone = Math.random();
      let left = 10;
      let top = 20;
      if (zone < 0.36) {
        // Left mirror pillar: 2%–20%, 12%–72%
        left = 3 + Math.random() * 16;
        top = 14 + Math.random() * 58;
      } else if (zone < 0.72) {
        // Right mirror pillar: 80%–98%, 12%–72%
        left = 81 + Math.random() * 16;
        top = 14 + Math.random() * 58;
      } else {
        // Vaulted mirror dome & top frieze: 12%–88%, 2%–20%
        left = 12 + Math.random() * 76;
        top = 2 + Math.random() * 18;
      }
      const id = glintIdRef.current++;
      const size = 11 + Math.random() * 12;
      setGlints((prev) => [...prev.slice(-10), { id, left, top, size }]);
      window.setTimeout(() => {
        setGlints((prev) => prev.filter((g) => g.id !== id));
      }, 1150);
    };

    const schedule = () => {
      if (!alive) return;
      spawnOne();
      if (Math.random() < 0.42) {
        window.setTimeout(spawnOne, 160);
      }
      timerId = window.setTimeout(schedule, 520 + Math.random() * 720);
    };

    timerId = window.setTimeout(schedule, 300);
    return () => {
      alive = false;
      window.clearTimeout(timerId);
    };
  }, [phase]);

  const replayOpening = useCallback(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setPhase('sealed');
    phaseRef.current = 'sealed';
    ignitionStartRef.current = 0;
    wordsShownRef.current = false;
    setShowWords(false);
    setGlints([]);
  }, []);

  // Studio section focus jump
  useEffect(() => {
    if (!focusRequest?.section) return;
    if (phaseRef.current === 'sealed') {
      wordsShownRef.current = true;
      setShowWords(true);
      setPhase('open');
      phaseRef.current = 'open';
    }
    const sec = focusRequest.section.toLowerCase();
    let key = 'hero';
    if (sec.includes('date') || sec.includes('save')) key = 'date';
    else if (sec.includes('invitation') || sec.includes('parent') || sec.includes('welcome')) key = 'invitation';
    else if (sec.includes('story')) key = 'story';
    else if (sec.includes('gallery') || sec.includes('couple') || sec === 'photos' || sec === 'photo') key = 'photos';
    else if (sec.includes('event') || sec.includes('ceremony') || sec.includes('celebration')) key = 'celebrations';
    else if (sec.includes('countdown')) key = 'countdown';
    else if (sec.includes('travel') || sec.includes('stay')) key = 'travel';
    else if (sec.includes('venue') || sec.includes('location') || sec.includes('map')) key = 'venue';
    else if (sec.includes('dress')) key = 'dress';
    else if (sec.includes('family')) key = 'family';
    else if (sec.includes('song') || sec.includes('music') || sec.includes('audio')) key = 'song';
    else if (sec.includes('rsvp')) key = 'rsvp';
    else if (sec.includes('closing')) key = 'closing';

    const el = sectionRefs.current[key];
    if (el) {
      suppressStudioReverseSync(900);
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusRequest]);

  // Prev / Next navigation controls from LiveDemoModal
  useEffect(() => {
    if (!navRequest) return;
    if (phaseRef.current === 'sealed' && navRequest.dir === 'next') {
      igniteLamp();
      return;
    }
    const order = ['hero', 'date', 'invitation', 'story', 'photos', 'celebrations', 'countdown', 'venue', 'travel', 'dress', 'family', 'song', 'rsvp', 'closing'];
    const root = scrollRef.current;
    if (!root) return;
    const currentTop = root.scrollTop + 90;
    let activeIdx = 0;
    order.forEach((k, idx) => {
      const node = sectionRefs.current[k];
      if (node && node.offsetTop <= currentTop) activeIdx = idx;
    });
    const nextIdx =
      navRequest.dir === 'next'
        ? Math.min(order.length - 1, activeIdx + 1)
        : Math.max(0, activeIdx - 1);
    sectionRefs.current[order[nextIdx]]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [navRequest, igniteLamp]);

  // Scroll listener: auto-tuck floating controls + report active section to Studio
  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const onScroll = () => {
      const y = root.scrollTop;
      const nearBottom = root.scrollHeight - (y + root.clientHeight) < 160;
      if (y > 320 && y > lastScrollTopRef.current + 6 && !nearBottom) {
        setControlsTucked(true);
      } else if (y < lastScrollTopRef.current - 6 || y <= 320 || nearBottom) {
        setControlsTucked(false);
      }
      lastScrollTopRef.current = y;

      if (isStudio) {
        const mapping: Array<{ key: string; s: 'hero' | 'when_where' | 'family' | 'story' | 'gallery' | 'event' | 'words' | 'rsvp' }> = [
          { key: 'hero', s: 'hero' },
          { key: 'date', s: 'when_where' },
          { key: 'invitation', s: 'family' },
          { key: 'story', s: 'words' },
          { key: 'photos', s: 'gallery' },
          { key: 'celebrations', s: 'event' },
          { key: 'venue', s: 'when_where' },
          { key: 'travel', s: 'words' },
          { key: 'dress', s: 'words' },
          { key: 'family', s: 'family' },
          { key: 'song', s: 'rsvp' },
          { key: 'rsvp', s: 'rsvp' },
          { key: 'closing', s: 'words' },
        ];
        let active: 'hero' | 'when_where' | 'family' | 'story' | 'gallery' | 'event' | 'words' | 'rsvp' = 'hero';
        for (const m of mapping) {
          const el = sectionRefs.current[m.key];
          if (el && el.offsetTop <= y + 140) active = m.s;
        }
        reportStudioActiveSection(true, { section: active });
      }
    };
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => root.removeEventListener('scroll', onScroll);
  }, [isStudio]);

  const buildWhatsAppRsvpText = () => {
    const guest = rsvpName.trim() || 'Guest';
    const couple = `${customState.firstName} & ${customState.secondName}`;
    const lines = (customState.events || []).map((ev, idx) => {
      const count = rsvpCounts[idx] ?? 1;
      return `• ${ev.name}: ${count > 0 ? `${count} guest${count === 1 ? '' : 's'}` : 'Unable to attend'}`;
    });
    return `Warmest wishes to ${couple}!\n\nRSVP from: ${guest}\n${lines.join('\n')}`;
  };

  const launchWhatsAppRsvp = () => {
    const phone = extractPhoneDigits(customState.rsvp);
    const text = buildWhatsAppRsvpText();
    const url = phone
      ? `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setConfirmOpen(false);
  };

  const isHi = lang === 'hi';
  const showDesktopFrame = viewMode === 'laptop';
  const safeMapHref = isSafeHttpUrl(customState.mapUrl) ? customState.mapUrl.trim() : '';
  const mapQuery = encodeURIComponent(`${customState.mainVenue || 'City Palace'}, ${customState.mainCity || 'Udaipur'}`);
  const sectionHeadingClass = isHi ? 'ks-deva ks-foil' : 'ks-script ks-foil';
  const sectionHeadingStyle: React.CSSProperties = isHi
    ? { fontSize: 'clamp(26px, 7.6vw, 32px)', lineHeight: 1.45, paddingTop: '6px' }
    : { fontSize: 'clamp(38px, 10.6vw, 46px)', lineHeight: 1.15 };

  // Strip "Daughter of " / "Son of " prefixes cleanly for display in formal card & family groups
  const cleanParentName = (raw?: string) =>
    String(raw || '')
      .replace(/^(Daughter|Son)\s+of\s*/i, '')
      .trim();

  const copy = {
    tapHint: isHi ? 'दीया जलाने के लिए छुएँ' : 'Tap to light the lamp',
    welcomeOf: isHi ? 'शुभ विवाह में आपका स्वागत है' : 'Welcome to the wedding of',
    scrollDown: isHi ? 'नीचे स्क्रॉल करें' : 'Scroll down',
    theDate: isHi ? 'शुभ तिथि' : 'The Date',
    scratchPrompt: isHi ? 'तिथि देखने के लिए खुरचें' : 'Scratch to reveal the date',
    day: isHi ? 'दिन' : 'DAY',
    month: isHi ? 'माह' : 'MONTH',
    year: isHi ? 'वर्ष' : 'YEAR',
    addToCal: isHi ? 'कैलेंडर में जोड़ें' : 'Add to calendar',
    invLede: isHi
      ? 'बड़ों के आशीर्वाद से, आप सादर आमंत्रित हैं शुभ विवाह में'
      : 'With the blessings of our elders, you are invited to the wedding of',
    daughterOf: isHi ? 'सुपुत्री' : 'DAUGHTER OF',
    sonOf: isHi ? 'सुपुत्र' : 'SON OF',
    withWord: isHi ? 'संग' : 'with',
    ourStory: isHi ? 'हमारी कहानी' : 'Our story',
    usSoFar: isHi ? 'हमारी झलकियाँ' : 'Us, so far',
    swipeHint: isHi ? 'और देखने के लिए स्वाइप करें' : 'Swipe to see more',
    celebrations: isHi ? 'शुभ कार्यक्रम' : 'The celebrations',
    countdownTitle: isHi ? 'उत्सव की उलटी गिनती' : 'The celebration begins',
    location: isHi ? 'विवाह स्थल' : 'Location',
    showMap: isHi ? 'मानचित्र देखें' : 'Show the map',
    openMaps: isHi ? 'गूगल मैप्स में खोलें' : 'OPEN IN GOOGLE MAPS',
    gettingThere: isHi ? 'कैसे पहुँचें' : 'Getting there',
    whereToStay: isHi ? 'ठहरने की व्यवस्था' : 'WHERE TO STAY',
    dressCode: isHi ? 'परिधान संकेत' : 'Dress code',
    ourFamilies: isHi ? 'हमारा परिवार' : 'Our families',
    ourSong: isHi ? 'हमारा गीत' : 'Our song',
    rsvpTitle: isHi ? 'क्या आप पधारेंगे?' : 'Will you join us?',
    yourName: isHi ? 'आपका नाम' : 'YOUR NAME',
    sendWa: isHi ? 'व्हाट्सएप पर भेजें' : 'SEND ON WHATSAPP',
  };

  return (
    <div
      className="fixed inset-0 w-screen h-dvh overflow-hidden"
      style={{
        backgroundColor: '#0B0910',
        color: '#F3EADB',
        fontFamily: "'Cormorant Garamond', Georgia, serif",
        fontVariantNumeric: 'lining-nums',
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Corinthia:wght@400;700&family=Tiro+Devanagari+Hindi:ital@0;1&display=swap');
        .ks-script {
          font-family: 'Corinthia', 'Allura', 'Great Vibes', cursive;
          font-weight: 400;
        }
        .ks-serif {
          font-family: 'Cormorant Garamond', Georgia, serif;
          font-variant-numeric: lining-nums !important;
        }
        .ks-deva {
          font-family: 'Tiro Devanagari Hindi', serif;
        }
        .ks-foil {
          background: linear-gradient(
            100deg,
            #e9cc8a 0%,
            #fff4d6 30%,
            #e2bd70 55%,
            #fff1c9 75%,
            #d8b062 100%
          );
          background-size: 210% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          padding: 0.22em 0.24em 0.32em;
          margin: -0.22em -0.12em -0.32em;
          display: inline-block;
        }
        .ks-foil-btn {
          background: linear-gradient(
            102deg,
            #7e5f27 0%,
            #a8823c 28%,
            #8d6b2d 55%,
            #b28c44 78%,
            #735521 100%
          );
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.42), 0 10px 28px rgba(0, 0, 0, 0.42);
        }
        @keyframes ksHintBob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        @keyframes ksScrollBob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(4px); }
        }
        @keyframes ksWipe {
          0% {
            opacity: 0;
            filter: blur(6px);
            clip-path: inset(-30% 100% -40% -10%);
            transform: translateY(6px);
          }
          100% {
            opacity: 1;
            filter: blur(0);
            clip-path: inset(-30% -10% -40% -10%);
            transform: translateY(0);
          }
        }
        @keyframes ksShine {
          0% { background-position: 100% 0; }
          100% { background-position: 0% 0; }
        }
        @keyframes ksGlint {
          0% { transform: translate(-50%, -50%) scale(0.2) rotate(0deg); opacity: 0; }
          45% { transform: translate(-50%, -50%) scale(1) rotate(22deg); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(0.4) rotate(40deg); opacity: 0; }
        }
        @keyframes ksFlameLive {
          0%, 100% { transform: translate(-50%, -50%) scaleY(1) scaleX(1) rotate(-1.5deg); opacity: 0.92; }
          33% { transform: translate(-50%, -50%) scaleY(1.13) scaleX(0.92) rotate(2deg); opacity: 1; }
          66% { transform: translate(-50%, -50%) scaleY(0.94) scaleX(1.06) rotate(-1deg); opacity: 0.88; }
        }
        @keyframes ksCandleBreathe {
          0%, 100% { opacity: 0.82; transform: scale(0.98); }
          50% { opacity: 1; transform: scale(1.04); }
        }
        .ks-glint-star {
          position: absolute;
          pointer-events: none;
          mix-blend-mode: screen;
          animation: ksGlint 1100ms ease-in-out forwards;
        }
        .ks-glint-star::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          background: radial-gradient(circle, #fffdf4 0%, rgba(226, 188, 114, 0.72) 32%, transparent 72%);
        }
        .ks-glint-star::after {
          content: '';
          position: absolute;
          inset: -35%;
          background: conic-gradient(
            from -6deg,
            rgba(255, 252, 238, 0.95) 0deg 12deg, transparent 14deg 84deg,
            rgba(255, 252, 238, 0.95) 86deg 98deg, transparent 100deg 174deg,
            rgba(255, 252, 238, 0.95) 176deg 188deg, transparent 190deg 264deg,
            rgba(255, 252, 238, 0.95) 266deg 278deg, transparent 280deg 360deg
          );
          -webkit-mask-image: radial-gradient(circle, #000 0%, #000 18%, transparent 66%);
          mask-image: radial-gradient(circle, #000 0%, #000 18%, transparent 66%);
        }
        .ks-scroll::-webkit-scrollbar { width: 4px; }
        .ks-scroll::-webkit-scrollbar-track { background: #0B0910; }
        .ks-scroll::-webkit-scrollbar-thumb { background: rgba(226, 188, 114, 0.3); border-radius: 9999px; }
      `}</style>

      {/* Full-bleed dark obsidian radial backdrop outside the centered 9:16 column (restrained bronze tint so desktop matches phone exposure) */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(90% 75% at 50% 40%, color-mix(in srgb, #0B0910 92%, #9E8254 8%), #0B0910 78%)',
        }}
      />

      {/* Sleek circular top-right Replay icon in dark margin (never covers the vaulted golden dome!) */}
      {phase === 'open' && (
        <button
          type="button"
          onClick={replayOpening}
          title={isHi ? 'फिर से जलाएँ' : 'Close it again / Replay Lamp'}
          aria-label="Replay Light the Lamp animation"
          className="hidden sm:flex fixed top-4 right-4 z-50 w-9 h-9 items-center justify-center rounded-full transition-all duration-300 hover:scale-105 cursor-pointer"
          style={{
            backgroundColor: 'rgba(11, 9, 16, 0.78)',
            border: '1px solid rgba(226, 188, 114, 0.42)',
            color: '#E9CC8A',
            backdropFilter: 'blur(8px)',
            opacity: controlsTucked ? 0 : 1,
            pointerEvents: controlsTucked ? 'none' : 'auto',
          }}
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      )}

      {/* Floating Bottom-Right Auto-Tucking Controls: Language Pill (हिं / EN) + 52px Gold Play/Pause Circle */}
      {phase === 'open' && (
        <div
          className="fixed z-50 flex flex-col items-end gap-2.5 transition-all duration-300"
          style={{
            right: showDesktopFrame
              ? 'max(14px, calc((100vw - min(100vw, 460px)) / 2 + 14px))'
              : '14px',
            bottom: 'max(16px, env(safe-area-inset-bottom, 16px))',
            opacity: controlsTucked ? 0 : 1,
            transform: controlsTucked ? 'translateY(12px)' : 'translateY(0)',
            pointerEvents: controlsTucked ? 'none' : 'auto',
          }}
        >
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
            aria-label="Toggle language between English and Hindi"
            className="h-8 min-w-[44px] px-3 rounded-full text-xs tracking-wider transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'rgba(20, 17, 28, 0.78)',
              border: '1px solid rgba(226, 188, 114, 0.45)',
              color: '#F3EADB',
              backdropFilter: 'blur(6px)',
              fontFamily: lang === 'en' ? "'Tiro Devanagari Hindi', serif" : "'Cormorant Garamond', serif",
              fontWeight: 600,
            }}
          >
            {lang === 'en' ? 'हिं' : 'EN'}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={isMuted || !isPlaying ? 'Play music' : 'Pause music'}
            className="w-[52px] h-[52px] rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            style={{
              background:
                'linear-gradient(135deg, #e7c882 0%, #fff1c7 35%, #c99d4b 72%, #9f752b 100%)',
              color: '#17110A',
              boxShadow:
                '0 10px 28px rgba(0, 0, 0, 0.52), inset 0 1px 1px rgba(255, 255, 255, 0.65)',
            }}
          >
            {isMuted || !isPlaying ? (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            ) : (
              <Pause className="w-5 h-5 fill-current" />
            )}
          </button>
        </div>
      )}

      {/* Main Scroll Viewport (Locked while sealed, smoothly unlocked after lighting the lamp) */}
      <div
        ref={scrollRef}
        className={`ks-scroll relative z-10 h-full w-full ${
          phase === 'sealed' ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden'
        }`}
        style={{ scrollBehavior: 'smooth' }}
      >
        <div
          className="relative mx-auto w-full min-h-full"
          style={{
            maxWidth: 'min(100vw, 460px)',
            backgroundColor: '#14111C',
            backgroundImage: `url("${ASSETS.paper}")`,
            backgroundSize: '512px auto',
            backgroundPosition: 'center top',
            boxShadow: showDesktopFrame
              ? '0 0 0 1px rgba(226, 188, 114, 0.32), 0 30px 80px rgba(0, 0, 0, 0.65)'
              : undefined,
          }}
        >
          {/* =================================================================
              SECTION 0: SEAMLESS OPENING GATE -> LIVING CANDLELIT HERO ARCH
             ================================================================= */}
          <section
            ref={(el) => {
              sectionRefs.current.hero = el;
            }}
            className="relative w-full h-dvh overflow-hidden select-none flex items-center justify-center"
            style={{ backgroundColor: '#0B0910' }}
          >
            <div
              ref={heroBoxRef}
              className="relative h-full overflow-hidden"
              style={{
                width: 'min(100%, calc(100dvh * 9 / 16))',
                containerType: 'inline-size',
              }}
            >
              {/* Instant SSR Fallback Poster underneath Canvas (prevents any black flash before canvas draws frame 1) */}
              <img
                src={phase === 'open' ? ASSETS.openingLast : ASSETS.openingFirst}
                alt="Sheesh Mahal Mirror Palace"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />

              {/* 60fps Pixel-Locked Sequential Compositor Canvas:
                  Center Diya -> L1/R1 -> L2/R2 -> L3/R3 -> L4/R4 -> L5/R5 -> Spandrels -> Blazing Gold Dome */}
              <canvas
                ref={stageCanvasRef}
                className="pointer-events-none absolute inset-0 w-full h-full z-10"
              />

              {/* Mobile-only compact circular Relight icon anchored inside Hero */}
              {phase === 'open' && (
                <button
                  type="button"
                  onClick={replayOpening}
                  title={isHi ? 'फिर से जलाएँ' : 'Close it again'}
                  aria-label="Replay Light the Lamp animation"
                  className="sm:hidden absolute top-3 right-3 z-40 w-8 h-8 flex items-center justify-center rounded-full cursor-pointer"
                  style={{
                    backgroundColor: 'rgba(11, 9, 16, 0.68)',
                    border: '1px solid rgba(226, 188, 114, 0.42)',
                    color: '#E9CC8A',
                    backdropFilter: 'blur(6px)',
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Living Procedural 4-Point `.ks-glint` Mirror Stars across Left Pillar, Right Pillar & Dome */}
              <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
                {glints.map((g) => (
                  <span
                    key={g.id}
                    className="ks-glint-star"
                    style={{
                      left: `${g.left}%`,
                      top: `${g.top}%`,
                      width: `${g.size}px`,
                      height: `${g.size}px`,
                    }}
                  />
                ))}
              </div>

              {/* Bottom Hero Gradient seamlessly melting into #14111C Starry Velvet Paper (purely proportional across all viewports!) */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 z-20 transition-opacity duration-700"
                style={{
                  height: '11.5%',
                  opacity: phase === 'open' ? 1 : 0,
                  background: 'linear-gradient(to bottom, transparent 0%, rgba(20,17,28,0.82) 66%, #14111C 100%)',
                }}
              />

              {/* TOP FRIEZE GREETING (Before Tap — Fades out cleanly in 400ms upon tapping!) */}
              <div
                className="pointer-events-none absolute inset-x-0 z-30 text-center px-6 transition-opacity duration-400"
                style={{
                  top: 'max(6.8svh, 36px)',
                  opacity: phase === 'sealed' ? 1 : 0,
                }}
              >
                <div
                  className="inline-block relative px-5 py-2"
                  style={{
                    background:
                      'radial-gradient(closest-side, rgba(11, 9, 16, 0.56) 0%, rgba(11, 9, 16, 0.28) 64%, transparent 100%)',
                  }}
                >
                  <p
                    className="ks-script leading-[1.08]"
                    style={{
                      fontSize: 'clamp(34px, 9.6vw, 44px)',
                      color: '#F2D89C',
                      textShadow: '0 0 18px rgba(0,0,0,0.68), 0 1px 3px rgba(0,0,0,0.6)',
                    }}
                  >
                    {customState.eyebrow || "You're invited"}
                  </p>
                  <p
                    className="ks-serif uppercase mt-1.5"
                    style={{
                      fontSize: '13px',
                      lineHeight: 1.4,
                      fontWeight: 600,
                      letterSpacing: '0.22em',
                      paddingInlineStart: '0.22em',
                      color: '#FDFAF3',
                      textShadow: '0 0 14px rgba(0,0,0,0.75), 0 1px 3px rgba(0,0,0,0.65)',
                    }}
                  >
                    {customState.headline || `TO A WEDDING IN ${cityOnly.toUpperCase()}`}
                  </p>
                </div>
              </div>

              {/* BOTTOM TAP PROMPT (Before Tap — Whisper-quiet italic serif bobbing 3px, NO boxy button!) */}
              <div
                className="pointer-events-none absolute inset-x-0 z-30 text-center px-6 transition-opacity duration-400"
                style={{
                  bottom: 'max(28px, 5svh)',
                  opacity: phase === 'sealed' ? 1 : 0,
                }}
              >
                <p
                  className="ks-serif italic inline-block px-5 py-1.5"
                  style={{
                    fontSize: '18px',
                    fontWeight: 500,
                    lineHeight: 1.3,
                    color: '#FDFAF3',
                    textShadow: '0 0 18px rgba(0,0,0,0.75), 0 1px 3px rgba(0,0,0,0.65)',
                    background:
                      'radial-gradient(closest-side, rgba(11, 9, 16, 0.55) 0%, transparent 100%)',
                    animation: 'ksHintBob 2.8s ease-in-out infinite',
                  }}
                >
                  {copy.tapHint}
                </p>
              </div>

              {/* INVISIBLE TAP TARGET COVERING ARCH & BRASS DIYA (Single Tap Lights the Palace!) */}
              {phase === 'sealed' && (
                <button
                  type="button"
                  onClick={igniteLamp}
                  aria-label="Tap to light the lamp and open the invitation"
                  className="absolute inset-0 z-40 w-full h-full cursor-pointer bg-transparent focus:outline-none"
                />
              )}

              {/* STAGGERED GOLD-FOIL ARCH WORDS (Centered inside the spacious obsidian arch well above the lower brass diya!) */}
              {showWords && (
                <div
                  className="absolute z-30 flex flex-col items-center justify-center text-center pointer-events-none"
                  style={{
                    left: '21%',
                    top: '38.5%',
                    width: '58%',
                    height: '27%',
                  }}
                >
                  {/* Soft Obsidian Contrast Veil behind hero names */}
                  <div
                    className="absolute -inset-5 rounded-full pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(closest-side, rgba(11, 9, 16, 0.72) 0%, rgba(11, 9, 16, 0.45) 56%, transparent 100%)',
                    }}
                  />

                  <div className="relative z-10 flex flex-col items-center justify-center w-full">
                    <p
                      className={isHi ? 'ks-deva' : 'ks-serif'}
                      style={{
                        fontSize: 'clamp(11px, 3.3cqw, 13.5px)',
                        fontWeight: 500,
                        color: '#FBF3E2',
                        textShadow: '0 1px 10px rgba(0,0,0,0.8)',
                        animation:
                          phase === 'igniting'
                            ? 'ksWipe 900ms cubic-bezier(0.23, 1, 0.32, 1) 0ms both'
                            : undefined,
                      }}
                    >
                      {copy.welcomeOf}
                    </p>

                    <h1
                      className="ks-script ks-foil leading-[0.98]"
                      style={{
                        fontSize: 'clamp(30px, 11.2cqw, 44px)',
                        filter: 'drop-shadow(0 0 12px rgba(0,0,0,0.62))',
                        animation:
                          phase === 'igniting'
                            ? 'ksWipe 1100ms cubic-bezier(0.23, 1, 0.32, 1) 220ms both, ksShine 2400ms ease-in-out 420ms both'
                            : undefined,
                      }}
                    >
                      {customState.firstName || 'Aarav'}
                    </h1>

                    <span
                      className="ks-serif italic -my-1"
                      style={{
                        fontSize: 'clamp(14px, 4.4cqw, 19px)',
                        color: '#E9CC8A',
                        textShadow: '0 1px 10px rgba(0,0,0,0.8)',
                        animation:
                          phase === 'igniting'
                            ? 'ksWipe 900ms cubic-bezier(0.23, 1, 0.32, 1) 560ms both'
                            : undefined,
                      }}
                    >
                      {customState.joiner || '&'}
                    </span>

                    <h1
                      className="ks-script ks-foil leading-[0.98]"
                      style={{
                        fontSize: 'clamp(30px, 11.2cqw, 44px)',
                        filter: 'drop-shadow(0 0 12px rgba(0,0,0,0.62))',
                        animation:
                          phase === 'igniting'
                            ? 'ksWipe 1100ms cubic-bezier(0.23, 1, 0.32, 1) 700ms both, ksShine 2400ms ease-in-out 900ms both'
                            : undefined,
                      }}
                    >
                      {customState.secondName || 'Meera'}
                    </h1>

                    <img
                      src={ASSETS.dividerGold}
                      alt=""
                      className="w-[50%] max-w-[116px] h-auto my-1.5 object-contain"
                      style={{
                        filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.65))',
                        animation:
                          phase === 'igniting'
                            ? 'ksWipe 900ms cubic-bezier(0.23, 1, 0.32, 1) 1050ms both'
                            : undefined,
                      }}
                    />

                    <p
                      className="ks-serif uppercase"
                      style={{
                        fontSize: 'clamp(10px, 2.7cqw, 12px)',
                        fontWeight: 600,
                        letterSpacing: '0.24em',
                        paddingInlineStart: '0.24em',
                        color: '#FBF3E2',
                        textShadow: '0 1px 10px rgba(0,0,0,0.85)',
                        animation:
                          phase === 'igniting'
                            ? 'ksWipe 900ms cubic-bezier(0.23, 1, 0.32, 1) 1200ms both'
                            : undefined,
                      }}
                    >
                      {cityOnly.toUpperCase()}
                    </p>
                  </div>
                </div>
              )}

              {/* SCROLL DOWN CUE OVERLAID CLEANLY ON DARK FLOOR BELOW MARBLE SILL */}
              {phase === 'open' && (
                <button
                  type="button"
                  onClick={() => sectionRefs.current.date?.scrollIntoView({ behavior: 'smooth' })}
                  className="absolute inset-x-0 bottom-2 z-30 mx-auto flex flex-col items-center cursor-pointer focus:outline-none"
                >
                  <span
                    className="ks-script ks-foil"
                    style={{ fontSize: '23px', lineHeight: 1 }}
                  >
                    {copy.scrollDown}
                  </span>
                  <svg
                    width="18"
                    height="10"
                    viewBox="0 0 22 12"
                    fill="none"
                    className="mt-0.5"
                    style={{ animation: 'ksScrollBob 2.4s ease-in-out infinite' }}
                  >
                    <path
                      d="M2 2L11 10L20 2"
                      stroke="#E2BC72"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}
            </div>
          </section>

          {/* =================================================================
              KEEPSAKE INVITATION SECTIONS ON #14111C STARRY VELVET PAPER
             ================================================================= */}
          {phase !== 'sealed' && (
            <div>
              {/* -----------------------------------------------------------
                  SECTION 1: THE DATE — INTERACTIVE GOLD SCRATCH-OFF CARDS
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.date = el;
                }}
                className="px-6 pt-16 pb-2 text-center"
              >
                <h2 className={sectionHeadingClass} style={sectionHeadingStyle}>
                  {copy.theDate}
                </h2>
                <img
                  src={ASSETS.dividerGold}
                  alt=""
                  className="w-[156px] h-auto mx-auto mt-2 mb-4 object-contain"
                  style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                />

                <p className="ks-serif italic mb-6" style={{ fontSize: '18px', fontWeight: 500, color: '#F3EADB' }}>
                  <span style={{ color: '#E2BC72' }}>✦</span> {copy.scratchPrompt}{' '}
                  <span style={{ color: '#E2BC72' }}>✦</span>
                </p>

                <div className="grid grid-cols-3 gap-3.5 max-w-[384px] mx-auto">
                  <ScratchDateCard
                    value={dateParts.day}
                    label={copy.day}
                    revealed={scratched[0]}
                    onReveal={() => setScratched((p) => [true, p[1], p[2]])}
                  />
                  <ScratchDateCard
                    value={dateParts.month}
                    label={copy.month}
                    revealed={scratched[1]}
                    onReveal={() => setScratched((p) => [p[0], true, p[2]])}
                  />
                  <ScratchDateCard
                    value={dateParts.year}
                    label={copy.year}
                    revealed={scratched[2]}
                    onReveal={() => setScratched((p) => [p[0], p[1], true])}
                  />
                </div>

                {/* Smooth Grid-Row Expand once all 3 gold foil cards are scratched */}
                <div
                  className="grid transition-all duration-700 ease-out"
                  style={{ gridTemplateRows: allScratched ? '1fr' : '0fr' }}
                >
                  <div className="overflow-hidden">
                    <div className="pt-6 pb-2">
                      <p className="ks-serif text-lg" style={{ color: '#F3EADB', fontWeight: 500 }}>
                        {dateParts.weekday}, {customState.mainTime || 'at 7:00 pm'}
                      </p>
                      <p className="ks-serif italic text-base mt-0.5" style={{ color: '#D4CBBF' }}>
                        {customState.mainVenue}, {cityOnly}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          downloadIcsEvent(
                            `${customState.firstName} & ${customState.secondName} Wedding`,
                            customState.mainDate,
                            customState.mainTime,
                            `${customState.mainVenue}, ${customState.mainCity}`
                          )
                        }
                        className="mt-3 ks-serif italic text-[17px] underline underline-offset-4 cursor-pointer"
                        style={{ color: '#E2BC72' }}
                      >
                        {copy.addToCal}
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* -----------------------------------------------------------
                  SECTION 2: FORMAL TALL POINTED OGEE 8-LOBE CUSPED ARCH CARD
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.invitation = el;
                }}
                className="px-5 pt-14 pb-2 text-center"
              >
                <div className="relative max-w-[392px] mx-auto">
                  {/* Tall Majestic Pointed 8-Lobe Ogee Mughal Arch Crown matching Saath Studio's silhouette */}
                  <svg
                    viewBox="0 0 380 228"
                    preserveAspectRatio="none"
                    className="w-full h-auto block overflow-visible"
                    aria-hidden="true"
                  >
                    {/* Hollow Outlined Gold Almond/Lotus-Bud Finial at Sharp Ogee Peak */}
                    <path
                      d="M190 4 C194.2 10.5 194.2 17.2 190 22 C185.8 17.2 185.8 10.5 190 4 Z"
                      fill="none"
                      stroke="#E2BC72"
                      strokeWidth="1.25"
                    />
                    {/* Outer 6px Metallic Slate-Silver Tall Pointed 8-Lobe Ogee Arch (Endpoints at x=6 & x=374) */}
                    <path
                      d="M 6 228 L 6 216 Q 10 184 36 176 Q 46 144 78 136 Q 90 104 122 96 Q 136 68 164 62 Q 178 36 190 22 Q 202 36 216 62 Q 244 68 258 96 Q 290 104 302 136 Q 334 144 344 176 Q 370 184 374 216 L 374 228"
                      fill="none"
                      stroke="#434149"
                      strokeWidth="6"
                      strokeLinejoin="round"
                    />
                    {/* Inner 1.15px Parallel Champagne Gold Hairline Ogee Arch (Endpoints locked at x=15 & x=365) */}
                    <path
                      d="M 15 228 L 15 218 Q 19 190 43 182 Q 53 152 84 144 Q 96 113 127 105 Q 140 78 167 72 Q 180 47 190 34 Q 200 47 213 72 Q 240 78 253 105 Q 284 113 296 144 Q 327 152 337 182 Q 361 190 365 218 L 365 228"
                      fill="none"
                      stroke="rgba(226, 188, 114, 0.85)"
                      strokeWidth="1.15"
                      strokeLinejoin="round"
                    />
                  </svg>

                  {/* Sub-Pixel-Locked Outer Slate Pillars & Inner Gold Hairline (flow-root prevents margin collapse!) */}
                  <div className="relative -mt-px pb-12 flow-root">
                    {/* Outer 6px Slate Left/Right/Bottom Frame starting strictly below SVG arch endpoints */}
                    <div
                      className="pointer-events-none absolute top-0 bottom-0"
                      style={{
                        left: '0.79%',
                        right: '0.79%',
                        borderLeft: '6px solid #434149',
                        borderRight: '6px solid #434149',
                        borderBottom: '6px solid #434149',
                      }}
                    />
                    {/* Inner 1px Gold Hairline Left/Right/Bottom Frame joining SVG endpoints cleanly */}
                    <div
                      className="pointer-events-none absolute top-0"
                      style={{
                        left: '3.95%',
                        right: '3.95%',
                        bottom: '12px',
                        borderLeft: '1px solid rgba(226, 188, 114, 0.85)',
                        borderRight: '1px solid rgba(226, 188, 114, 0.85)',
                        borderBottom: '1px solid rgba(226, 188, 114, 0.85)',
                      }}
                    />

                    {/* Pull content cleanly upward into the tall ogee arch cavity WITHOUT collapsing parent top margin! */}
                    <div className="relative z-10 px-8 pb-4" style={{ marginTop: '-104px' }}>
                      <CoupleMonogramCrest
                        initials={initials}
                        namesLine={`${customState.firstName} & ${customState.secondName}`}
                        stampLine={`${dateParts.numericStamp} · ${cityOnly}`}
                        size={104}
                      />

                      {(customState.sacredInvocation === undefined ? '॥ श्री गणेशाय नमः ॥' : customState.sacredInvocation) && (
                        <p className="ks-deva mt-3" style={{ fontSize: '16px', color: '#E2BC72' }}>
                          {customState.sacredInvocation === undefined ? '॥ श्री गणेशाय नमः ॥' : customState.sacredInvocation}
                        </p>
                      )}

                      <img
                        src={ASSETS.dividerGold}
                        alt=""
                        className="w-[116px] h-auto mx-auto my-3 object-contain"
                        style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.45))' }}
                      />

                      <p
                        className={isHi ? 'ks-deva max-w-[260px] mx-auto leading-relaxed whitespace-pre-line' : 'ks-serif italic max-w-[260px] mx-auto leading-snug whitespace-pre-line'}
                        style={{ fontSize: isHi ? '15.5px' : '18.5px', color: '#F3EADB' }}
                      >
                        {!isHi && customState.requestLine?.trim() ? customState.requestLine : copy.invLede}
                      </p>

                      {/* First Partner (Aarav — Groom) */}
                      <div className="mt-5">
                        <p
                          className="ks-script ks-foil leading-none"
                          style={{ fontSize: 'clamp(48px, 14vw, 60px)' }}
                        >
                          {customState.firstName || 'Aarav'}
                        </p>
                        {customState.groomParents && (
                          <div className="mt-1">
                            <p
                              className="ks-serif uppercase"
                              style={{ fontSize: '11px', letterSpacing: '0.18em', color: '#D4CBBF' }}
                            >
                              {copy.sonOf}
                            </p>
                            <p
                              className="ks-serif uppercase mt-0.5 leading-snug whitespace-pre-line"
                              style={{ fontSize: '13px', letterSpacing: '0.08em', color: '#F3EADB', fontWeight: 500 }}
                            >
                              {cleanParentName(customState.groomParents)}
                            </p>
                          </div>
                        )}
                      </div>

                      <p className={isHi ? 'ks-deva my-2.5' : 'ks-script my-2'} style={{ fontSize: isHi ? '19px' : '30px', color: '#E2BC72', lineHeight: 1 }}>
                        {copy.withWord}
                      </p>

                      {/* Second Partner (Meera — Bride) */}
                      <div>
                        <p
                          className="ks-script ks-foil leading-none"
                          style={{ fontSize: 'clamp(48px, 14vw, 60px)' }}
                        >
                          {customState.secondName || 'Meera'}
                        </p>
                        {customState.brideParents && (
                          <div className="mt-1">
                            <p
                              className="ks-serif uppercase"
                              style={{ fontSize: '11px', letterSpacing: '0.18em', color: '#D4CBBF' }}
                            >
                              {copy.daughterOf}
                            </p>
                            <p
                              className="ks-serif uppercase mt-0.5 leading-snug whitespace-pre-line"
                              style={{ fontSize: '13px', letterSpacing: '0.08em', color: '#F3EADB', fontWeight: 500 }}
                            >
                              {cleanParentName(customState.brideParents)}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="mt-7 pt-5 border-t border-[#E2BC72]/25">
                        <p className="ks-serif" style={{ fontSize: '17px', fontWeight: 500, color: '#F3EADB' }}>
                          {customState.mainDate}
                        </p>
                        <p className="ks-serif italic mt-0.5" style={{ fontSize: '16px', color: '#D4CBBF' }}>
                          {customState.mainVenue}, {customState.mainCity}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* -----------------------------------------------------------
                  SECTION 3: OUR STORY (Vertical Gold Line + Diamond Nodes)
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.story = el;
                }}
                className="px-6 pt-14 pb-2 text-center"
              >
                <h2 className={sectionHeadingClass} style={sectionHeadingStyle}>
                  {copy.ourStory}
                </h2>
                <img
                  src={ASSETS.dividerGold}
                  alt=""
                  className="w-[156px] h-auto mx-auto mt-2 mb-4 object-contain"
                  style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                />

                <p
                  className="ks-serif mx-auto max-w-[26ch] leading-[1.52]"
                  style={{ fontSize: '19.5px', color: '#F3EADB' }}
                >
                  {customState.message ||
                    'Beneath a thousand shimmering mirrors by the lake, two paths met quietly and became one forever.'}
                </p>

                <ol className="relative max-w-[330px] mx-auto mt-9 pl-7 text-left space-y-7 border-l border-[#E2BC72]/42">
                  {[
                    {
                      when: customState.storyTitle1?.trim() || (isHi ? 'पहली मुलाकात' : 'First Spark'),
                      text:
                        customState.storyDesc1?.trim() ||
                        (isHi
                          ? 'एक शाम, एक मुस्कान और वहीं से शुरू हुई हमारी कहानी।'
                          : 'An unhurried evening conversation that quietly turned into forever.'),
                    },
                    {
                      when: customState.storyTitle2?.trim() || (isHi ? 'वादा' : 'The Promise'),
                      text:
                        customState.storyDesc2?.trim() ||
                        (isHi
                          ? 'तारों की छांव में हाथ थाम कर संग चलने का वादा।'
                          : 'Under quiet stars, a question asked and a lifetime answered.'),
                    },
                    {
                      when: customState.storyTitle3?.trim() || `${dateParts.month} ${dateParts.year}`,
                      text:
                        customState.storyDesc3?.trim() ||
                        (isHi
                          ? `${cityOnly} के शीश महल में परिवार और अपनों के साथ शुभ विवाह।`
                          : `Gathering our families and dearest friends in ${cityOnly} to begin our next chapter.`),
                    },
                  ].map((item, idx) => (
                    <li key={`${idx}-${item.when}`} className="relative">
                      <span
                        className="absolute -left-[33px] top-2.5 w-[9px] h-[9px] rotate-45"
                        style={{ backgroundColor: '#14111C', border: '1px solid #E2BC72' }}
                      />
                      <p className="ks-script leading-none" style={{ fontSize: '28px', color: '#E2BC72' }}>
                        {item.when}
                      </p>
                      <p className="ks-serif mt-1.5 leading-snug" style={{ fontSize: '17.5px', color: '#F3EADB' }}>
                        {item.text}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>

              {/* -----------------------------------------------------------
                  SECTION 3B: US, SO FAR — SWIPEABLE MUGHAL-ARCHED PHOTO GALLERY
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.photos = el;
                }}
                className="pt-14 pb-2 text-center"
              >
                <div className="px-6">
                  <h2 className={sectionHeadingClass} style={sectionHeadingStyle}>
                    {copy.usSoFar}
                  </h2>
                  <img
                    src={ASSETS.dividerGold}
                    alt=""
                    className="w-[156px] h-auto mx-auto mt-2 mb-6 object-contain"
                    style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                  />
                </div>

                <div
                  className="no-scrollbar flex gap-3.5 overflow-x-auto px-6 pb-2 snap-x snap-mandatory"
                  style={{ WebkitOverflowScrolling: 'touch' }}
                >
                  {[
                    {
                      src: resolveSafeImg(customState.galleryImg1, ASSETS.couple1),
                      caption: customState.galleryCaption1?.trim() || (isHi ? 'हमारी पहली तस्वीर' : 'Our first portrait together'),
                    },
                    {
                      src: resolveSafeImg(customState.galleryImg2, ASSETS.couple2),
                      caption: customState.galleryCaption2?.trim() || (isHi ? 'बाग़ की सुनहरी दोपहर' : 'In the garden at home'),
                    },
                    {
                      src: resolveSafeImg(customState.galleryImg3, ASSETS.couple3),
                      caption: customState.galleryCaption3?.trim() || (isHi ? 'झील किनारे शाम' : 'By the lake at twilight'),
                    },
                    {
                      src: resolveSafeImg(customState.galleryImg4, ASSETS.couple4),
                      caption: customState.galleryCaption4?.trim() || (isHi ? 'महल के दीपों के नीचे' : 'Under the palace lights'),
                    },
                  ].map((photo, idx) => (
                    <ArchedCouplePhotoCard key={`${idx}-${photo.src}`} src={photo.src} caption={photo.caption} />
                  ))}
                </div>

                <p className="ks-serif italic mt-2 text-[15px]" style={{ color: '#D4CBBF' }}>
                  {copy.swipeHint}
                </p>
              </section>

              {/* -----------------------------------------------------------
                  SECTION 4: THE CELEBRATIONS — ALTERNATING CENTER-SPINE TIMELINE
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.celebrations = el;
                }}
                className="px-5 pt-14 pb-2 text-center"
              >
                <h2 className={sectionHeadingClass} style={sectionHeadingStyle}>
                  {!isHi && customState.eventsHeading?.trim() ? customState.eventsHeading : copy.celebrations}
                </h2>
                <img
                  src={ASSETS.dividerGold}
                  alt=""
                  className="w-[156px] h-auto mx-auto mt-2 mb-8 object-contain"
                  style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                />

                <div className="relative max-w-[404px] mx-auto">
                  {/* Central Vertical Gold Spine fading cleanly at top & bottom */}
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px"
                    style={{
                      background:
                        'linear-gradient(to bottom, transparent, rgba(226,188,114,0.72) 10%, rgba(226,188,114,0.72) 90%, transparent)',
                    }}
                  />

                  <div className="space-y-10">
                    {(customState.events || []).map((ev, idx) => {
                      const meta = getCeremonyMeta(ev, idx);
                      const hasCustomPhoto = Boolean(ev.photo && String(ev.photo).trim() && ev.photo !== meta.img);
                      const resolvedEvImg = resolveSafeImg(ev.photo, meta.img);
                      const imageOnLeft = idx % 2 === 0;
                      const artBlock = (
                        <div className="flex justify-center">
                          {hasCustomPhoto ? (
                            <div
                              className="w-full max-w-[162px] aspect-[3/4] rounded-t-full rounded-b-lg overflow-hidden shadow-[0_12px_28px_rgba(0,0,0,0.55)]"
                              style={{ border: '1.5px solid rgba(226, 188, 114, 0.55)' }}
                            >
                              <img
                                src={resolvedEvImg}
                                alt={ev.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <img
                              src={resolvedEvImg}
                              alt={ev.name}
                              className="w-full max-w-[168px] aspect-[3/4] object-contain"
                              style={{ mixBlendMode: 'lighten' }}
                            />
                          )}
                        </div>
                      );
                      const textBlock = (
                        <div className={imageOnLeft ? 'text-left' : 'text-right'}>
                          <p
                            className="ks-serif uppercase"
                            style={{
                              fontSize: '11.5px',
                              letterSpacing: '0.2em',
                              color: '#D4CBBF',
                              fontWeight: 500,
                            }}
                          >
                            {ev.date}
                          </p>
                          <p
                            className="ks-script mt-0.5 leading-none"
                            style={{ fontSize: '33px', color: meta.moodColor }}
                          >
                            {ev.time}
                          </p>
                          <h3
                            className="ks-serif mt-1 leading-tight"
                            style={{ fontSize: '21px', fontWeight: 600, color: '#F3EADB' }}
                          >
                            {ev.name}
                          </h3>
                          <p className="ks-deva text-[14px]" style={{ color: '#E2BC72' }}>
                            {meta.hindi}
                          </p>
                          <p
                            className="ks-serif italic mt-1 leading-snug"
                            style={{ fontSize: '15.5px', color: '#D4CBBF' }}
                          >
                            {ev.venue}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              downloadIcsEvent(
                                `${customState.firstName} & ${customState.secondName} — ${ev.name}`,
                                ev.date,
                                ev.time,
                                ev.venue
                              )
                            }
                            className="mt-2 ks-serif italic text-[15px] underline underline-offset-4 cursor-pointer"
                            style={{ color: '#E2BC72' }}
                          >
                            {copy.addToCal}
                          </button>
                        </div>
                      );

                      return (
                        <div
                          key={`${ev.name}-${idx}`}
                          className="relative grid grid-cols-2 items-center gap-8"
                        >
                          {/* Centered Hollow Gold Diamond Node on Spine */}
                          <span
                            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[9px] h-[9px] rotate-45 z-10"
                            style={{ backgroundColor: '#14111C', border: '1px solid #E2BC72' }}
                          />
                          {imageOnLeft ? (
                            <>
                              {artBlock}
                              {textBlock}
                            </>
                          ) : (
                            <>
                              {textBlock}
                              {artBlock}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* -----------------------------------------------------------
                  SECTION 5: FRAMELESS GOLD-FOIL COUNTDOWN
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.countdown = el;
                }}
                className="px-6 pt-16 pb-2 text-center"
              >
                <h2 className={sectionHeadingClass} style={sectionHeadingStyle}>
                  {copy.countdownTitle}
                </h2>
                <img
                  src={ASSETS.dividerGold}
                  alt=""
                  className="w-[156px] h-auto mx-auto mt-2 mb-6 object-contain"
                  style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                />

                <div className="flex items-start justify-center gap-2 sm:gap-3.5 max-w-[360px] mx-auto">
                  {[
                    { v: countdown.days, l: isHi ? 'दिन' : 'Days' },
                    { v: countdown.hours, l: isHi ? 'घंटे' : 'Hours' },
                    { v: countdown.minutes, l: isHi ? 'मिनट' : 'Minutes' },
                    { v: countdown.seconds, l: isHi ? 'सेकंड' : 'Seconds' },
                  ].map((unit, idx) => (
                    <React.Fragment key={unit.l}>
                      <div className="min-w-[58px] text-center">
                        <span
                          className="ks-serif ks-foil block"
                          style={{
                            fontSize: 'clamp(34px, 10vw, 46px)',
                            fontWeight: 500,
                            lineHeight: 1.05,
                            fontVariantNumeric: 'tabular-nums lining-nums',
                          }}
                        >
                          {String(unit.v).padStart(2, '0')}
                        </span>
                        <span
                          className="ks-serif block mt-1"
                          style={{ fontSize: '14px', fontWeight: 500, color: '#D4CBBF' }}
                        >
                          {unit.l}
                        </span>
                      </div>
                      {idx < 3 && (
                        <span
                          className="ks-serif self-start"
                          style={{
                            fontSize: 'clamp(28px, 8.5vw, 38px)',
                            lineHeight: 1.02,
                            color: 'rgba(226, 188, 114, 0.55)',
                          }}
                        >
                          :
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <p className="ks-serif italic mt-5" style={{ fontSize: '17px', color: '#D4CBBF' }}>
                  {isHi
                    ? `${customState.mainDate} को उत्सव आरंभ`
                    : `until the celebrations, on ${customState.mainDate}`}
                </p>
              </section>

              {/* -----------------------------------------------------------
                  SECTION 6: LOCATION + FULL-BLEED VENUE ART + LAZY SEPIA MAP
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.venue = el;
                }}
                className="px-6 pt-16 pb-2 text-center"
              >
                <h2 className={sectionHeadingClass} style={sectionHeadingStyle}>
                  {copy.location}
                </h2>
                <img
                  src={ASSETS.dividerGold}
                  alt=""
                  className="w-[156px] h-auto mx-auto mt-2 mb-4 object-contain"
                  style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                />

                <p
                  className="ks-serif uppercase"
                  style={{ fontSize: '26px', letterSpacing: '0.16em', color: '#F3EADB' }}
                >
                  {cityOnly.toUpperCase()}
                </p>
                <p className="ks-serif mt-1" style={{ fontSize: '20px', fontWeight: 500, color: '#F3EADB' }}>
                  {customState.mainVenue}
                </p>
                <p className="ks-serif mt-0.5" style={{ fontSize: '17px', color: '#D4CBBF' }}>
                  {customState.mainCity}
                </p>

                {/* Full-Bleed Lakeside Sheesh Mahal Pavilion Artwork (100% replaceable in Studio!) */}
                <div className="-mx-6 mt-5 relative overflow-hidden">
                  <img
                    src={resolveSafeImg(customState.venuePhoto, ASSETS.venuePavilion)}
                    alt={customState.mainVenue}
                    className="w-full aspect-[16/9] object-cover block"
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-10"
                    style={{ background: 'linear-gradient(to bottom, #14111C, transparent)' }}
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-10"
                    style={{ background: 'linear-gradient(to top, #14111C, transparent)' }}
                  />
                </div>

                {/* Lazy-Loaded Muted Slate-Charcoal Map Card */}
                <div
                  className="relative max-w-[360px] mx-auto mt-6 aspect-[4/3.1] rounded-2xl overflow-hidden"
                  style={{
                    backgroundColor: '#262330',
                    border: '1px solid rgba(226, 188, 114, 0.32)',
                  }}
                >
                  {showEmbeddedMap ? (
                    <iframe
                      title="Wedding Venue Map"
                      src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                      className="w-full h-full border-0"
                      style={{ filter: 'sepia(0.18) saturate(0.85) invert(0.92) hue-rotate(180deg)' }}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  ) : (
                    <div className="relative w-full h-full flex flex-col items-center justify-center">
                      {/* Stylized Vector Road Grid */}
                      <svg
                        viewBox="0 0 360 270"
                        className="absolute inset-0 w-full h-full opacity-40"
                        aria-hidden="true"
                      >
                        <path d="M-10 60 Q 120 80 220 40 T 370 90" stroke="#E2BC72" strokeWidth="1.2" fill="none" />
                        <path d="M40 -10 Q 90 130 190 150 T 340 280" stroke="#8E93A3" strokeWidth="1" fill="none" />
                        <path d="M-10 190 Q 150 150 260 220 T 380 180" stroke="#E2BC72" strokeWidth="0.9" fill="none" />
                        <path d="M260 -10 Q 230 110 140 280" stroke="#8E93A3" strokeWidth="0.8" fill="none" />
                      </svg>
                      <div className="relative z-10 flex flex-col items-center gap-3">
                        <span
                          className="w-10 h-10 rounded-full flex items-center justify-center"
                          style={{
                            backgroundColor: 'rgba(226, 188, 114, 0.16)',
                            border: '1px solid rgba(226, 188, 114, 0.65)',
                            color: '#E2BC72',
                          }}
                        >
                          <MapPin className="w-5 h-5" />
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowEmbeddedMap(true)}
                          className="ks-serif italic rounded-full px-5 py-2 text-[17px] transition-transform hover:scale-105 cursor-pointer"
                          style={{
                            backgroundColor: 'rgba(20, 17, 28, 0.9)',
                            border: '1px solid rgba(226, 188, 114, 0.45)',
                            color: '#E2BC72',
                          }}
                        >
                          {copy.showMap}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {safeMapHref && (
                  <a
                    href={safeMapHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ks-foil-btn ks-serif mt-5 inline-flex items-center justify-center gap-2 min-h-[50px] px-8 rounded-full uppercase text-[14.5px] tracking-[0.14em] transition-transform hover:scale-[1.02]"
                    style={{ color: '#FFFDF6', fontWeight: 600 }}
                  >
                    <span>{copy.openMaps}</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-90" />
                  </a>
                )}
              </section>

              {/* -----------------------------------------------------------
                  SECTION 6B: GETTING THERE & WHERE TO STAY
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.travel = el;
                }}
                className="px-6 pt-14 pb-2 text-center"
              >
                <h2 className={sectionHeadingClass} style={sectionHeadingStyle}>
                  {copy.gettingThere}
                </h2>
                <img
                  src={ASSETS.dividerGold}
                  alt=""
                  className="w-[156px] h-auto mx-auto mt-2 mb-5 object-contain"
                  style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                />

                <ul className="space-y-2.5 max-w-[330px] mx-auto ks-serif" style={{ fontSize: '17.5px', color: '#F3EADB' }}>
                  <li>
                    {customState.travelLine1?.trim() ||
                      (isHi
                        ? `${cityOnly} एयरपोर्ट से विवाह स्थल लगभग 40 मिनट की दूरी पर है।`
                        : `${cityOnly} airport is 40 minutes away by car.`)}
                  </li>
                  <li>
                    {customState.travelLine2?.trim() ||
                      (isHi
                        ? `${cityOnly} सिटी रेलवे स्टेशन 20 मिनट की दूरी पर है।`
                        : `${cityOnly} City railway station is 20 minutes away.`)}
                  </li>
                </ul>

                <p
                  className="ks-serif uppercase mt-8"
                  style={{ fontSize: '14px', letterSpacing: '0.18em', color: '#D4CBBF', fontWeight: 500 }}
                >
                  {copy.whereToStay}
                </p>
                <p className="ks-serif mt-2" style={{ fontSize: '18.5px', fontWeight: 600, color: '#F3EADB' }}>
                  {customState.stayTitle?.trim() || `${customState.mainVenue}, ${isHi ? 'फैमिली विंग' : 'family wing'}`}
                </p>
                <p className="ks-serif mt-1" style={{ fontSize: '16.5px', color: '#D4CBBF' }}>
                  {customState.stayInfo?.trim() ||
                    (isHi
                      ? 'मेहमानों के लिए सभी समारोहों हेतु कमरे आरक्षित हैं।'
                      : 'Rooms are reserved for family & friends across all celebrations.')}
                </p>
              </section>

              {/* -----------------------------------------------------------
                  SECTION 7: DRESS CODE WITH 7-GUEST COUTURE LINEUP & 3-DOT SWATCHES
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.dress = el;
                }}
                className="px-6 pt-14 pb-2 text-center"
              >
                <h2 className={sectionHeadingClass} style={sectionHeadingStyle}>
                  {copy.dressCode}
                </h2>
                <img
                  src={ASSETS.dividerGold}
                  alt=""
                  className="w-[156px] h-auto mx-auto mt-2 mb-3 object-contain"
                  style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                />
                <p className="ks-serif italic max-w-[270px] mx-auto mb-5 leading-snug" style={{ fontSize: '17.5px', color: '#F3EADB' }}>
                  {customState.dressIntro?.trim() ||
                    (isHi
                      ? 'प्रत्येक उत्सव के लिए रंगों का एक छोटा सा सुझाव।'
                      : "A colour for each function, if you'd like a hint.")}
                </p>

                {/* True-Alpha 7-Guest Indian Wedding Evening Couture Lineup (100% replaceable in Studio!) */}
                <div className="-mx-4 mb-7 px-2">
                  <img
                    src={resolveSafeImg(customState.dressPhoto, ASSETS.dressLineup)}
                    alt="Indian wedding evening couture dress code lineup"
                    className={
                      customState.dressPhoto?.trim()
                        ? 'w-full max-h-[260px] mx-auto rounded-2xl object-cover border border-[#E2BC72]/35 drop-shadow-[0_12px_28px_rgba(0,0,0,0.55)]'
                        : 'w-full h-auto mx-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.55)]'
                    }
                  />
                </div>

                <div className="max-w-[380px] mx-auto divide-y divide-[#E2BC72]/30 border-y border-[#E2BC72]/30 text-left">
                  {[
                    {
                      name: customState.dress1Title?.trim() || 'Mehendi',
                      hi: 'मेहंदी',
                      note:
                        customState.dress1Note?.trim() ||
                        (isHi ? 'सॉफ्ट सेज, ब्लश और आइवरी' : 'Garden greens, blush rose & warm ivory'),
                      dots: ['#7DA060', '#D99EA8', '#F2E7D3'],
                    },
                    {
                      name: customState.dress2Title?.trim() || 'Sangeet',
                      hi: 'संगीत',
                      note:
                        customState.dress2Note?.trim() ||
                        (isHi ? 'गहरा बैंगनी, रूबी और सुनहरा' : 'Midnight jewel tones, ruby & mirror gold'),
                      dots: ['#4D3B78', '#8F2943', '#D9B26A'],
                    },
                    {
                      name: customState.dress3Title?.trim() || 'Wedding',
                      hi: 'विवाह',
                      note:
                        customState.dress3Note?.trim() ||
                        (isHi ? 'सिंदूरी लाल, गेंदा और हाथीदांत' : 'Royal sindoor crimson, marigold & ivory'),
                      dots: ['#A8282C', '#DF9933', '#F4EBDC'],
                    },
                  ].map((row, idx) => (
                    <div key={`${idx}-${row.name}`} className="py-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="ks-serif text-lg" style={{ color: '#F3EADB', fontWeight: 600 }}>
                          {row.name}{' '}
                          <span className="ks-deva text-sm font-normal ml-1" style={{ color: '#E2BC72' }}>
                            {row.hi}
                          </span>
                        </p>
                        <p className="ks-serif italic text-[15px]" style={{ color: '#D4CBBF' }}>
                          {row.note}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {row.dots.map((hex) => (
                          <span
                            key={hex}
                            className="w-[26px] h-[26px] rounded-full block"
                            style={{
                              backgroundColor: hex,
                              boxShadow: 'inset 0 0 0 2px rgba(255, 255, 255, 0.55), 0 4px 12px rgba(0,0,0,0.4)',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* -----------------------------------------------------------
                  SECTION 8: OUR FAMILIES
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.family = el;
                }}
                className="px-6 pt-14 pb-2 text-center"
              >
                <h2 className={sectionHeadingClass} style={sectionHeadingStyle}>
                  {copy.ourFamilies}
                </h2>
                <img
                  src={ASSETS.dividerGold}
                  alt=""
                  className="w-[156px] h-auto mx-auto mt-2 mb-6 object-contain"
                  style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                />

                <div className="space-y-6 max-w-[340px] mx-auto">
                  <div>
                    <p
                      className="ks-serif uppercase"
                      style={{ fontSize: '12.5px', letterSpacing: '0.2em', color: '#D4CBBF' }}
                    >
                      {isHi ? 'बड़ों के आशीर्वाद से' : 'WITH THE BLESSINGS OF'}
                    </p>
                    <p className="ks-serif mt-1.5 leading-relaxed" style={{ fontSize: '18px', fontWeight: 500, color: '#F3EADB' }}>
                      {customState.eldersBlessing?.trim() || customState.host || 'Our Beloved Elders & Families'}
                    </p>
                  </div>

                  {customState.brideParents && (
                    <div>
                      <p
                        className="ks-serif uppercase"
                        style={{ fontSize: '12.5px', letterSpacing: '0.2em', color: '#D4CBBF' }}
                      >
                        {isHi ? 'वधू पक्ष' : 'EAGER TO SEE YOU'}
                      </p>
                      <p className="ks-serif mt-1.5" style={{ fontSize: '18px', fontWeight: 500, color: '#F3EADB' }}>
                        {cleanParentName(customState.brideParents)}
                      </p>
                    </div>
                  )}

                  {customState.groomParents && (
                    <div>
                      <p
                        className="ks-serif uppercase"
                        style={{ fontSize: '12.5px', letterSpacing: '0.2em', color: '#D4CBBF' }}
                      >
                        {isHi ? 'वर पक्ष' : 'WAITING TO WELCOME YOU'}
                      </p>
                      <p className="ks-serif mt-1.5" style={{ fontSize: '18px', fontWeight: 500, color: '#F3EADB' }}>
                        {cleanParentName(customState.groomParents)}
                      </p>
                    </div>
                  )}

                  <div className="pt-1">
                    <p
                      className="ks-serif uppercase"
                      style={{ fontSize: '12px', letterSpacing: '0.2em', color: '#D4CBBF' }}
                    >
                      {isHi ? 'याद रखिएगा!' : "DON'T YOU DARE MISS IT"}
                    </p>
                    <p className="ks-serif italic mt-1" style={{ fontSize: '19px', color: '#D9B26A' }}>
                      {customState.littleOnes?.trim() ||
                        (isHi
                          ? 'सबका इंतज़ार रहेगा — शादी में ज़रूर आना!'
                          : 'The little ones say: you must come to the wedding!')}
                    </p>
                  </div>
                </div>
              </section>

              {/* -----------------------------------------------------------
                  SECTION 8B: OUR SONG — BRONZED-GOLD NOW-PLAYING CARD (100% DYNAMIC!)
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.song = el;
                }}
                className="px-6 pt-14 pb-2 text-center"
              >
                <h2 className={sectionHeadingClass} style={sectionHeadingStyle}>
                  {copy.ourSong}
                </h2>
                <img
                  src={ASSETS.dividerGold}
                  alt=""
                  className="w-[156px] h-auto mx-auto mt-2 mb-7 object-contain"
                  style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                />

                <div
                  className="mx-auto rounded-[18px] p-5 text-left"
                  style={{
                    width: 'min(100%, 300px)',
                    background:
                      'linear-gradient(170deg, color-mix(in srgb, #D9B26A 44%, #120a08), color-mix(in srgb, #D9B26A 22%, #0a0605))',
                    border: '1px solid rgba(226, 188, 114, 0.28)',
                    boxShadow: '0 20px 48px rgba(0, 0, 0, 0.55)',
                    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
                  }}
                >
                  <div className="w-full aspect-square rounded-[10px] overflow-hidden shadow-lg">
                    <img
                      src={resolveSafeImg(customState.songCoverPhoto || customState.galleryImg4, ASSETS.couple4)}
                      alt={customState.songTitle || `${customState.firstName} & ${customState.secondName}`}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[18px] font-bold text-white truncate">
                        {customState.songTitle?.trim() || 'Mangal Rang (Ramayana)'}
                      </p>
                      <p className="text-[13.5px] truncate" style={{ color: 'rgba(255,255,255,0.82)' }}>
                        {customState.songSubtitle?.trim() || `${customState.firstName} & ${customState.secondName}`}
                      </p>
                    </div>
                    <Heart className="w-5 h-5 shrink-0 fill-[#E8C984] text-[#E8C984]" />
                  </div>

                  {/* Live Scrubber Bar synced to playing soundtrack */}
                  <div className="mt-4 h-1 w-full rounded-full bg-white/20 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-white/90 transition-all duration-300"
                      style={{ width: `${Math.max(6, Math.min(100, audioProgress))}%` }}
                    />
                  </div>

                  {/* Playback Controls wired directly to invitation soundtrack */}
                  <div className="mt-4 flex items-center justify-center gap-7">
                    <button
                      type="button"
                      onClick={onRestartAudio || onToggleSound}
                      aria-label="Restart wedding song"
                      className="text-white/75 hover:text-white transition-colors cursor-pointer"
                    >
                      <SkipBack className="w-5 h-5 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={onToggleSound}
                      aria-label={isMuted || !isPlaying ? 'Play wedding song' : 'Pause wedding song'}
                      className="w-[54px] h-[54px] rounded-full bg-white text-[#14100C] flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                    >
                      {isMuted || !isPlaying ? (
                        <Play className="w-6 h-6 fill-current ml-0.5" />
                      ) : (
                        <Pause className="w-6 h-6 fill-current" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={onToggleSound}
                      aria-label="Play or pause wedding song"
                      className="text-white/75 hover:text-white transition-colors cursor-pointer"
                    >
                      <SkipForward className="w-5 h-5 fill-current" />
                    </button>
                  </div>
                </div>

                <p className="ks-serif italic mt-3.5 text-[15px]" style={{ color: '#D4CBBF' }}>
                  {isHi ? 'शाही संगीत सुनने के लिए प्ले दबाएँ' : 'Tap play to listen to our soundtrack'}
                </p>
              </section>

              {/* -----------------------------------------------------------
                  SECTION 9: PER-FUNCTION WHATSAPP RSVP WITH STEPPERS (− 1 +)
                 ----------------------------------------------------------- */}
              <section
                ref={(el) => {
                  sectionRefs.current.rsvp = el;
                }}
                className="px-6 pt-16 pb-4 text-center"
              >
                <h2 className={sectionHeadingClass} style={sectionHeadingStyle}>
                  {copy.rsvpTitle}
                </h2>
                <img
                  src={ASSETS.dividerGold}
                  alt=""
                  className="w-[156px] h-auto mx-auto mt-2 mb-3 object-contain"
                  style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                />
                <p className="ks-serif italic max-w-[320px] mx-auto mb-7" style={{ fontSize: '17px', color: '#D4CBBF' }}>
                  {isHi
                    ? 'कृपया बताएँ कि प्रत्येक कार्यक्रम में कितने मेहमान पधार रहे हैं।'
                    : 'Please let us know how many of you will join us for each function.'}
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setConfirmOpen(true);
                  }}
                  className="max-w-[380px] mx-auto text-left"
                >
                  <label
                    className="block ks-serif uppercase mb-2"
                    style={{ fontSize: '12.5px', letterSpacing: '0.18em', color: '#D4CBBF' }}
                  >
                    {copy.yourName}
                  </label>
                  <input
                    type="text"
                    required
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="e.g. Shreya Sharma"
                    className="w-full h-[50px] rounded-[10px] px-4 text-base outline-none ks-serif"
                    style={{
                      backgroundColor: '#2A2734',
                      border: '1px solid rgba(226, 188, 114, 0.34)',
                      color: '#F3EADB',
                    }}
                  />

                  <div className="mt-6 divide-y divide-[#E2BC72]/30 border-y border-[#E2BC72]/30">
                    {(customState.events || []).map((ev, idx) => {
                      const val = rsvpCounts[idx] ?? 1;
                      return (
                        <div key={`${ev.name}-${idx}`} className="py-4 flex items-center justify-between gap-3">
                          <div>
                            <p className="ks-serif text-lg leading-tight" style={{ color: '#F3EADB', fontWeight: 500 }}>
                              {ev.name}
                            </p>
                            <p className="ks-serif text-sm" style={{ color: '#D4CBBF' }}>
                              {ev.date}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <button
                              type="button"
                              aria-label={`Decrease guests for ${ev.name}`}
                              onClick={() =>
                                setRsvpCounts((p) => ({ ...p, [idx]: Math.max(0, (p[idx] ?? 1) - 1) }))
                              }
                              className="w-10 h-10 rounded-full flex items-center justify-center text-lg cursor-pointer transition-colors hover:bg-[#434149]"
                              style={{
                                backgroundColor: '#2D2A37',
                                border: '1px solid rgba(226, 188, 114, 0.38)',
                                color: '#F3EADB',
                              }}
                            >
                              −
                            </button>
                            <span
                              className="w-5 text-center ks-serif text-lg"
                              style={{ fontVariantNumeric: 'tabular-nums', color: '#F3EADB', fontWeight: 600 }}
                            >
                              {val}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase guests for ${ev.name}`}
                              onClick={() =>
                                setRsvpCounts((p) => ({ ...p, [idx]: Math.min(12, (p[idx] ?? 1) + 1) }))
                              }
                              className="w-10 h-10 rounded-full flex items-center justify-center text-lg cursor-pointer transition-colors hover:bg-[#434149]"
                              style={{
                                backgroundColor: '#2D2A37',
                                border: '1px solid rgba(226, 188, 114, 0.38)',
                                color: '#F3EADB',
                              }}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-7 text-center">
                    <button
                      type="submit"
                      className="ks-foil-btn ks-serif w-full inline-flex items-center justify-center gap-2.5 min-h-[50px] px-7 rounded-full uppercase text-[14.5px] tracking-[0.14em] transition-transform hover:scale-[1.01] cursor-pointer"
                      style={{ color: '#FFFDF6', fontWeight: 600 }}
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{copy.sendWa}</span>
                    </button>
                    <p className="ks-serif italic mt-3 text-[15px] leading-snug" style={{ color: '#D4CBBF' }}>
                      {isHi
                        ? 'यह आपका संदेश लिखकर व्हाट्सएप खोलेगा। आपके भेजे बिना कुछ नहीं भेजा जाएगा।'
                        : 'This opens WhatsApp with your reply written out. Nothing is sent until you press send.'}
                    </p>
                  </div>
                </form>
              </section>

              {/* -----------------------------------------------------------
                  SECTION 10: CLOSING SIGN-OFF (Clean Starry Velvet Royal Sign-off)
                 ----------------------------------------------------------- */}
              <footer
                ref={(el) => {
                  sectionRefs.current.closing = el;
                }}
                className="pt-14 pb-8 text-center"
              >
                <img
                  src={ASSETS.dividerGold}
                  alt=""
                  className="w-[156px] h-auto mx-auto mb-6 object-contain"
                  style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
                />

                <p className="ks-serif italic px-6 max-w-[290px] mx-auto leading-snug" style={{ fontSize: '19.5px', color: '#F3EADB' }}>
                  {customState.closingNote || `With love, ${customState.host || 'our families'}`}
                </p>

                <div className="mt-7">
                  <CoupleMonogramCrest
                    initials={initials}
                    namesLine={`${customState.firstName} & ${customState.secondName}`}
                    stampLine={`${dateParts.numericStamp} · ${cityOnly}`}
                    size={128}
                  />
                </div>

                <p className="mt-5">
                  <span className="ks-script ks-foil" style={{ fontSize: '42px', lineHeight: 1.05 }}>
                    {customState.firstName}
                  </span>{' '}
                  <span className="ks-serif italic mx-1" style={{ fontSize: '28px', color: '#E2BC72' }}>
                    {customState.joiner || '&'}
                  </span>{' '}
                  <span className="ks-script ks-foil" style={{ fontSize: '42px', lineHeight: 1.05 }}>
                    {customState.secondName}
                  </span>
                </p>
              </footer>
            </div>
          )}
        </div>
      </div>

      {/* RSVP Confirmation Preview Modal before launching WhatsApp */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(8, 6, 12, 0.82)', backdropFilter: 'blur(8px)' }}
          onClick={() => setConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-6 text-center"
            style={{
              backgroundColor: '#1B1726',
              border: '1px solid rgba(226, 188, 114, 0.42)',
              boxShadow: '0 24px 70px rgba(0,0,0,0.8)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="ks-script ks-foil text-4xl leading-none">
              {isHi ? 'संदेश की पुष्टि करें' : 'Ready to send'}
            </h3>
            <pre
              className="mt-4 p-4 rounded-xl text-left text-sm whitespace-pre-wrap ks-serif leading-relaxed"
              style={{
                backgroundColor: '#120F19',
                border: '1px solid rgba(226, 188, 114, 0.22)',
                color: '#F3EADB',
              }}
            >
              {buildWhatsAppRsvpText()}
            </pre>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="flex-1 h-11 rounded-full ks-serif uppercase text-xs tracking-[0.16em] cursor-pointer"
                style={{
                  border: '1px solid rgba(226, 188, 114, 0.36)',
                  color: '#D4CBBF',
                }}
              >
                {isHi ? 'संपादित करें' : 'Edit'}
              </button>
              <button
                type="button"
                onClick={launchWhatsAppRsvp}
                className="flex-1 h-11 rounded-full ks-foil-btn ks-serif uppercase text-xs tracking-[0.16em] cursor-pointer"
                style={{ color: '#FFFDF6', fontWeight: 600 }}
              >
                {isHi ? 'व्हाट्सएप खोलें' : 'Open WhatsApp'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
