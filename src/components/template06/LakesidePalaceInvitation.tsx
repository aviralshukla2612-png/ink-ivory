'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCardStrings } from '@/lib/i18n/card-languages';
import { reportStudioActiveSection, suppressStudioReverseSync } from '@/lib/studio/studioSync';

const ZIP_BASE = '/lakeside-palace-assets/zip';
const WEBP_BASE = '/lakeside-palace-assets/webp';

export const LAKESIDE_ASSETS = {
  gateSilk: `${ZIP_BASE}/gate.webp`,
  gateBow: `${ZIP_BASE}/bow.webp`,
  coverV: `${ZIP_BASE}/v.webp`,
  sceneA: `${ZIP_BASE}/a.webp`,
  sceneB: `${ZIP_BASE}/b.webp`,
  sceneC: `${ZIP_BASE}/c.webp`,
  sceneD: `${ZIP_BASE}/d.webp`,
  sceneE: `${ZIP_BASE}/e.webp`,
  sceneF: `${ZIP_BASE}/f.webp`,
  sceneG: `${ZIP_BASE}/g.webp`,
  sceneH: `${ZIP_BASE}/h.webp`,
  sceneI: `${ZIP_BASE}/i.webp`,
  oval: `${ZIP_BASE}/oval.jpg`,
  toran: `${ZIP_BASE}/toran.webp`,
  paperTexture: `${ZIP_BASE}/paper.jpg`,
  groomDefault: `${WEBP_BASE}/characters/groom-ivory-sherwani.webp`,
  brideDefault: `${WEBP_BASE}/characters/bride-blush-lehenga.webp`,
};

const MONTH_INDEX: Record<string, number> = {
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
  if (dateStr) {
    const clean = String(dateStr)
      .replace(/^(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s*/i, '')
      .replace(/\d+\s*[–-]\s*(?=\d+)/g, '')
      .trim();
    const m = clean.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (m && MONTH_INDEX[m[2].toLowerCase()] !== undefined) {
      const month = MONTH_INDEX[m[2].toLowerCase()];
      const day = parseInt(m[1], 10);
      const year = parseInt(m[3], 10);
      let hours = 8;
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
  if (fallbackIso) {
    const iso = new Date(fallbackIso);
    if (!Number.isNaN(iso.getTime())) return iso;
  }
  return new Date('2027-02-13T08:30:00+05:30');
}

function getEventSceneKey(iconOrName: string | undefined, idx: number): { scene: string; late?: boolean } {
  const k = String(iconOrName || '').toLowerCase();
  if (k.includes('haldi')) return { scene: LAKESIDE_ASSETS.sceneD };
  if (k.includes('mehendi') || k.includes('mehndi') || k.includes('henna')) return { scene: LAKESIDE_ASSETS.sceneE };
  if (k.includes('sangeet') || k.includes('dance') || k.includes('cocktail') || k.includes('music')) return { scene: LAKESIDE_ASSETS.sceneF };
  if (k.includes('wedding') || k.includes('phera') || k.includes('muhurtham') || k.includes('shaadi')) return { scene: LAKESIDE_ASSETS.sceneG, late: true };
  if (k.includes('reception') || k.includes('dinner') || k.includes('gala')) return { scene: LAKESIDE_ASSETS.sceneH };
  const fallbackOrder = [
    LAKESIDE_ASSETS.sceneD,
    LAKESIDE_ASSETS.sceneE,
    LAKESIDE_ASSETS.sceneF,
    LAKESIDE_ASSETS.sceneG,
    LAKESIDE_ASSETS.sceneH,
  ];
  return { scene: fallbackOrder[idx % fallbackOrder.length], late: idx === 3 };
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

const PETALS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 13) % 94) + 3,
  size: 8 + (i % 5) * 1.6,
  dur: 6 + (i % 4) * 1.5,
  delay: -(i * 0.7),
  drift: (i % 2 === 0 ? 1 : -1) * (20 + (i % 5) * 14),
  color: ['#e5497f', '#f06292', '#f59e0b', '#fbd34b', '#f7b6c8'][i % 5],
}));

const BURST_PETALS = Array.from({ length: 32 }, (_, i) => ({
  id: i,
  left: ((i * 29 + 7) % 96) + 2,
  size: 8 + (i % 5) * 1.8,
  dur: 2.8 + (i % 4) * 0.65,
  delay: (i % 7) * 0.1,
  drift: (i % 2 === 0 ? 1 : -1) * (18 + (i % 6) * 12),
  color: ['#e5497f', '#f06292', '#f59e0b', '#fbd34b', '#f7b6c8'][i % 5],
}));

const OVAL_WREATH = Array.from({ length: 30 }, (_, i) => {
  const a = (i / 30) * Math.PI * 2;
  const x = 150 + 125 * Math.cos(a);
  const y = 185 + 160 * Math.sin(a);
  const deg = a * 57.2958 + 90;
  const fill = i % 3 === 2 ? '#b3245f' : i % 2 ? '#f59e0b' : '#e8780e';
  return { i, x, y, deg, fill };
});

const SCOPED_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&display=swap');

.ym6-root {
  --pk: #b3245f;
  --or: #e8962e;
  --gd: #c9a24b;
  --cr: #fbf6ec;
  --pl: #3a1f2b;
  --tl: #3fa7a3;
  --sans: 'Baloo 2', system-ui, sans-serif;
  --serif: 'Cormorant Garamond', Georgia, serif;
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  background: radial-gradient(circle at 50% 40%, #4a2a3a, #1d0f18);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--sans);
  color: var(--pl);
  overflow: hidden;
  user-select: none;
}

.ym6-root button {
  font: inherit;
  color: inherit;
  border: 0;
  background: none;
  cursor: pointer;
}

.ym6-app {
  position: relative;
  height: min(100dvh, calc(100vw * 16 / 9));
  aspect-ratio: 9 / 16;
  overflow: hidden;
  container-type: size;
  background: #f4c9cf;
  box-shadow: 0 20px 80px rgba(0, 0, 0, 0.53);
  user-select: none;
}

.ym6-root.ym6-phone .ym6-app {
  width: 100%;
  height: 100%;
  aspect-ratio: auto;
  box-shadow: none;
}

@media (max-width: 700px) {
  .ym6-root .ym6-app {
    width: 100%;
    height: 100%;
    aspect-ratio: auto;
    box-shadow: none;
  }
}

.ym6-scr {
  position: absolute;
  inset: 0;
}

/* Falling petals */
.ym6-petal {
  position: absolute;
  top: -24px;
  border-radius: 50% 0 50% 0;
  pointer-events: none;
  animation: ym6Fall var(--d) linear infinite;
  z-index: 30;
}

.ym6-petal.burst {
  animation-iteration-count: 1;
  animation-fill-mode: forwards;
}

@keyframes ym6Fall {
  to {
    transform: translate(var(--x), 115vh) rotate(540deg);
  }
}

@keyframes ym6Rise {
  from {
    opacity: 0;
    filter: blur(8px);
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    filter: none;
    transform: none;
  }
}

@keyframes ym6Sway {
  50% {
    transform: translateX(-50%) rotate(-4deg);
  }
}

@keyframes ym6Pulse {
  50% {
    opacity: 0.4;
  }
}

@keyframes ym6Kb {
  from {
    transform: scale(1);
  }
  to {
    transform: scale(1.07);
  }
}

@keyframes ym6Eq {
  to {
    height: 100%;
  }
}

/* Gate — exact you-are-mine-code.zip */
.ym6-gate {
  z-index: 5;
  background-size: cover;
  background-position: center;
  transition: transform 1.5s cubic-bezier(0.7, 0, 0.2, 1) 0.45s;
}

.ym6-gate.open {
  transform: translateY(-104%);
  pointer-events: none;
}

.ym6-bow {
  position: absolute;
  left: 50%;
  top: 27%;
  width: 42cqw;
  transform: translateX(-50%);
  cursor: pointer;
  filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.33));
  animation: ym6Sway 3s ease-in-out infinite;
  transition: transform 0.6s, opacity 0.6s;
}

.ym6-gate.open .ym6-bow {
  transform: translateX(-50%) scale(1.5) rotate(12deg);
  opacity: 0;
  animation: none;
}

.ym6-gtxt {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  text-align: center;
  color: var(--pl);
  text-shadow: 0 1px 8px rgba(255, 255, 255, 0.6);
  transition: opacity 0.5s;
}

.ym6-gate.open .ym6-gtxt {
  opacity: 0;
}

.ym6-mono {
  width: 15cqw;
  height: 15cqw;
  margin: 0 auto 2cqw;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.4);
  border: 1px solid rgba(58, 31, 43, 0.53);
  display: grid;
  place-items: center;
  font: 600 5cqw var(--serif);
  letter-spacing: 0.1em;
  backdrop-filter: blur(3px);
}

.ym6-nm {
  font: 600 3.4cqw var(--sans);
  letter-spacing: 0.3em;
}

.ym6-cd {
  display: flex;
  justify-content: center;
  gap: 5cqw;
  margin: 4cqw 0 3cqw;
}

.ym6-cd div {
  font: 600 7cqw/1 var(--serif);
  min-width: 12cqw;
}

.ym6-cd small {
  display: block;
  font: 500 2.2cqw var(--sans);
  letter-spacing: 0.15em;
  margin-top: 1cqw;
}

.ym6-hint {
  font: 500 3.6cqw var(--sans);
  letter-spacing: 0.08em;
  animation: ym6Pulse 2s infinite;
}

.ym6-gl {
  display: flex;
  justify-content: center;
  gap: 5cqw;
  margin-top: 4cqw;
  font: 500 2.8cqw var(--sans);
  opacity: 0.85;
}

.ym6-gl button {
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* Cover — exact you-are-mine-code.zip */
.ym6-cover {
  z-index: 1;
}

.ym6-cvbg img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.ym6-ring {
  position: absolute;
  inset: 3.5cqw;
  border: 1.5px solid var(--gd);
  border-radius: 6cqw;
  pointer-events: none;
  box-shadow: inset 0 0 0 4px rgba(201, 162, 75, 0.27);
  z-index: 2;
}

.ym6-pill {
  display: inline-block;
  margin: 3cqw 0 2cqw;
  padding: 2cqw 6cqw;
  border: 1px solid var(--gd);
  border-radius: 5cqw;
  background: rgba(251, 246, 236, 0.72);
  font: 600 3.4cqw var(--sans);
  letter-spacing: 0.14em;
}

.ym6-cont {
  position: absolute;
  right: 7cqw;
  bottom: 6cqw;
  padding: 2.4cqw 5cqw;
  border-radius: 5cqw;
  background: rgba(58, 31, 43, 0.7);
  color: #fff;
  font: 600 3cqw var(--sans);
  letter-spacing: 0.14em;
  z-index: 4;
}

.ym6-cover-snd {
  position: absolute;
  left: 7cqw;
  bottom: 6cqw;
  width: 9cqw;
  height: 9cqw;
  border-radius: 50%;
  background: rgba(58, 31, 43, 0.6);
  color: #fff;
  display: grid;
  place-items: center;
  backdrop-filter: blur(4px);
  z-index: 4;
}

/* Story — exact you-are-mine-code.zip */
.ym6-story {
  background: #222;
  z-index: 6;
}

.ym6-bg {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 1s;
}

.ym6-bg.on {
  opacity: 1;
}

.ym6-bg img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  animation: ym6Kb 14s ease-out forwards;
}

.ym6-txt {
  position: absolute;
  left: 0;
  right: 0;
  text-align: center;
  padding: 0 8cqw;
  z-index: 3;
}

.ym6-txt.top { top: 15%; }
.ym6-txt.mid { top: 24%; }
.ym6-txt.bot { bottom: 8.8%; }

.ym6-txt.bot::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: -12cqw;
  bottom: -12cqw;
  background: linear-gradient(rgba(251, 232, 220, 0), rgba(251, 232, 220, 0.93) 28%);
  z-index: -1;
  pointer-events: none;
}

.ym6-txt.bot small {
  display: inline-block;
  margin-bottom: 1.5cqw;
  padding: 0.8cqw 3.2cqw;
  border-radius: 4cqw;
  background: #fffaf2;
  border: 1px solid #c9a24b;
  color: #9c1c52;
  font-size: 3cqw;
  font-weight: 700;
  line-height: 1.5;
  box-shadow: 0 2px 8px rgba(58, 31, 43, 0.13);
}

.ym6-txt.bot h2 { font-size: 9cqw; line-height: 1; }
.ym6-txt.bot b { font-size: 4.2cqw; line-height: 1.3; }
.ym6-txt.bot p { font-size: 3.7cqw; line-height: 1.4; }
.ym6-txt.bot .ym6-dots { margin: 1cqw auto; }

.ym6-txt > * {
  display: block;
  animation: ym6Rise 0.9s both;
}

.ym6-txt > :nth-child(2) { animation-delay: 0.25s; }
.ym6-txt > :nth-child(3) { animation-delay: 0.5s; }
.ym6-txt > :nth-child(4) { animation-delay: 0.75s; }
.ym6-txt > :nth-child(5) { animation-delay: 1s; }
.ym6-txt > :nth-child(6) { animation-delay: 1.2s; }

.ym6-txt small {
  font: 600 3.1cqw/1.7 var(--sans);
  letter-spacing: 0.2em;
  color: var(--pk);
  text-transform: uppercase;
}

.ym6-txt h1 {
  font: 700 14cqw/0.95 var(--sans);
  margin: 2cqw 0;
}

.ym6-txt h1 i {
  display: block;
  font: italic 600 6cqw/1.2 var(--serif);
  color: var(--pk);
}

.ym6-txt.xl h1 {
  font-size: 18cqw;
}

.ym6-txt h2 {
  font: 700 13cqw/1.05 var(--sans);
}

.ym6-txt b {
  font: 700 5.2cqw/1.4 var(--sans);
}

.ym6-txt p {
  font: 500 4.6cqw/1.55 var(--sans);
}

.ym6-txt p em {
  font: italic 600 4.4cqw var(--serif);
}

.ym6-dots {
  width: 10cqw;
  margin: 2cqw auto;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--gd), transparent);
  position: relative;
}

.ym6-dots::after {
  content: '';
  position: absolute;
  left: 50%;
  top: -1.2cqw;
  width: 2cqw;
  height: 2cqw;
  background: var(--gd);
  transform: translateX(-50%) rotate(45deg);
}

.ym6-late > * {
  animation-delay: 1.8s !important;
}

.ym6-dir {
  position: absolute;
  left: 50%;
  bottom: 3.5cqw;
  transform: translateX(-50%);
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 2cqw;
  padding: 2cqw 4.5cqw;
  border-radius: 6cqw;
  background: rgba(58, 31, 43, 0.8);
  backdrop-filter: blur(4px);
  font: 600 3.2cqw var(--sans);
  color: #fff;
  white-space: nowrap;
}

.ym6-dir u {
  text-decoration: none;
}

.ym6-gold {
  margin-top: 5cqw;
  padding: 3cqw 7cqw;
  border-radius: 6cqw;
  background: var(--gd);
  font: 600 4.4cqw var(--sans);
  color: var(--pl);
  box-shadow: 0 6px 18px rgba(201, 162, 75, 0.53);
  display: inline-block !important;
}

.ym6-bars {
  position: absolute;
  top: 2cqw;
  left: 3cqw;
  right: 3cqw;
  display: flex;
  gap: 0.8cqw;
  z-index: 6;
}

.ym6-bars .b {
  flex: 1;
  height: 3px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.44);
  overflow: hidden;
}

.ym6-bars i {
  display: block;
  height: 100%;
  width: 0;
  background: var(--gd);
}

.ym6-ic {
  position: absolute;
  top: 6cqw;
  right: 3cqw;
  display: flex;
  gap: 2.5cqw;
  z-index: 6;
}

.ym6-ic button {
  width: 9cqw;
  height: 9cqw;
  border-radius: 50%;
  background: rgba(58, 31, 43, 0.53);
  color: #fff;
  display: grid;
  place-items: center;
  backdrop-filter: blur(4px);
  font-size: 3.4cqw;
}

.ym6-eq {
  display: flex;
  gap: 2px;
  align-items: flex-end;
  height: 4cqw;
}

.ym6-eq i {
  width: 1.1cqw;
  background: #fff;
  height: 30%;
  display: block;
}

.ym6-eq.mon i {
  animation: ym6Eq 0.8s ease-in-out infinite alternate;
}

.ym6-eq.mon i:nth-child(2) { animation-delay: 0.2s; }
.ym6-eq.mon i:nth-child(3) { animation-delay: 0.4s; }

/* Desktop Prev/Next Arrows ONLY — exact you-are-mine-code.zip */
.ym6-nav {
  position: fixed;
  top: 50%;
  transform: translateY(-50%);
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(58, 31, 43, 0.8);
  color: #fff;
  font-size: 20px;
  z-index: 9;
  display: grid;
  place-items: center;
}

.ym6-pv {
  left: calc(50% - min(100dvh * 9 / 32, 50vw) - 64px);
}

.ym6-nx {
  right: calc(50% - min(100dvh * 9 / 32, 50vw) - 64px);
}

@media (max-width: 700px) {
  .ym6-nav {
    display: none !important;
  }
}

/* Replaceable Groom & Bride Arched Portrait Frame */
.ym6-portrait-arch {
  position: relative;
  border-radius: 50% 50% 16% 16% / 36% 36% 12% 12%;
  border: 2px solid var(--gd);
  box-shadow: 0 10px 24px rgba(58, 31, 43, 0.22), inset 0 0 0 2px rgba(255, 250, 240, 0.78);
  background: #fbf3e6;
  overflow: hidden;
}

/* Full Invite Page — exact you-are-mine-code.zip */
.ym6-inv {
  position: fixed;
  inset: 0;
  z-index: 50;
  overflow: auto;
  background: radial-gradient(circle at 20% 10%, #fff, #fbf6ec 50%, #f3e6d0);
  padding: 0 4vw 8vh;
}

.ym6-tor {
  width: calc(100% + 8vw);
  margin: 0 -4vw;
  height: clamp(90px, 15vw, 200px);
  background-repeat: repeat-x;
  background-position: top center;
  background-size: auto 100%;
}

.ym6-wrap {
  max-width: 1000px;
  margin: 14px auto 0;
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  align-items: center;
  justify-content: center;
}

.ym6-oval-wrap {
  position: relative;
  z-index: 2;
  width: clamp(190px, 40vw, 300px);
  flex: none;
  filter: drop-shadow(0 12px 18px rgba(58, 31, 43, 0.2));
  animation: ym6Rise 1.2s 0.3s both;
}

.ym6-card {
  flex: 1 1 320px;
  max-width: 480px;
  padding: 52px 32px 34px;
  text-align: center;
  background: #fffaf5;
  border: 1px solid var(--gd);
  border-radius: 50% 50% 24px 24px / 120px 120px 24px 24px;
  position: relative;
  z-index: 2;
  outline: 1px solid var(--gd);
  outline-offset: -9px;
  box-shadow: 0 14px 40px rgba(58, 31, 43, 0.13);
  animation: ym6Rise 1.2s 0.6s both;
}

.ym6-card small {
  font: 500 12px var(--sans);
  letter-spacing: 0.28em;
  color: #6b3b4d;
  text-transform: uppercase;
}

.ym6-card h3 {
  font: 500 clamp(54px, 9vw, 84px)/0.95 var(--serif);
  margin: 14px 0 6px;
  font-variant-numeric: lining-nums;
}

.ym6-card h3 i {
  display: block;
  font-size: 0.5em;
  line-height: 1.1;
  margin: 4px 0;
  color: var(--pk);
}

.ym6-card p {
  font: 500 17px/1.7 var(--sans);
  color: #5a3a46;
}

.ym6-card .dt {
  margin: 16px 0;
  padding: 10px;
  border-block: 1px solid var(--gd);
  font: 600 clamp(18px, 2.9vw, 24px) var(--serif);
  font-variant-numeric: lining-nums;
}

.ym6-evl {
  margin: 18px 0;
  text-align: left;
  display: grid;
  gap: 10px;
}

.ym6-evl div {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 10px;
  background: #f6e9d6;
  font: 500 14px var(--sans);
}

.ym6-evl b {
  font-family: var(--serif);
  font-size: 20px;
  font-variant-numeric: lining-nums;
}

.ym6-evl span {
  text-align: right;
  line-height: 1.35;
}

.ym6-rp {
  display: block;
  margin: 26px auto 0;
  text-decoration: underline;
  font: 500 14px var(--sans);
  color: #6b3b4d;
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
  const [coverAnimated, setCoverAnimated] = useState(isStudio);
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

  // Live Countdown
  useEffect(() => {
    const updateCd = () => {
      const diff = Math.max(0, wedDate.getTime() - Date.now());
      setCountdown({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff % 86400000) / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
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

  // Exact 12-chapter story sequence from you-are-mine-code.zip
  const chapters = useMemo(() => {
    const list: Array<{
      id: string;
      kind: 'blessing' | 'names' | 'elders' | 'parents' | 'hosts' | 'save-date' | 'event' | 'closing';
      scene: string;
      position: 'top' | 'mid' | 'bot';
      durationMs: number;
      late?: boolean;
      eventIndex?: number;
      event?: LakesideEventItem;
    }> = [
      { id: 'blessing', kind: 'blessing', scene: LAKESIDE_ASSETS.sceneA, position: 'top', durationMs: 5500 },
      { id: 'names', kind: 'names', scene: LAKESIDE_ASSETS.sceneB, position: 'mid', durationMs: 5500 },
      { id: 'elders', kind: 'elders', scene: LAKESIDE_ASSETS.sceneC, position: 'top', durationMs: 5500 },
      { id: 'parents', kind: 'parents', scene: LAKESIDE_ASSETS.sceneC, position: 'top', durationMs: 6000 },
      { id: 'hosts', kind: 'hosts', scene: LAKESIDE_ASSETS.sceneC, position: 'top', durationMs: 5500 },
      { id: 'save-date', kind: 'save-date', scene: LAKESIDE_ASSETS.sceneC, position: 'top', durationMs: 5500 },
      ...(customState.events || []).map((ev, idx) => {
        const mapped = getEventSceneKey(ev.icon || ev.name, idx);
        return {
          id: `event-${idx}`,
          kind: 'event' as const,
          scene: mapped.scene,
          position: 'bot' as const,
          durationMs: 6500,
          late: mapped.late,
          eventIndex: idx,
          event: ev,
        };
      }),
      { id: 'closing', kind: 'closing', scene: LAKESIDE_ASSETS.sceneI, position: 'top', durationMs: 6500 },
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

  // Smooth Studio focus synchronization
  useEffect(() => {
    if (!focusRequest || !focusRequest.section) return;
    suppressStudioReverseSync(950);
    const sec = focusRequest.section;
    setGateOpening(false);
    setCoverAnimated(true);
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
      setStepIndex(1); // Slide 2 (b.webp): Couple spotlight with Groom & Bride portraits
      setPaused(true);
      return;
    }
    if (sec === 'family-elders') {
      setPhase('story');
      setStepIndex(2);
      setPaused(true);
      return;
    }
    if (sec === 'family') {
      setPhase('story');
      setStepIndex(3);
      setPaused(true);
      return;
    }
    if (sec === 'family-hosts') {
      setPhase('story');
      setStepIndex(4);
      setPaused(true);
      return;
    }
    if (sec === 'when_where' || sec === 'details') {
      setPhase('story');
      setStepIndex(5);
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

  // LiveDemoModal prev/next slide controls
  useEffect(() => {
    if (!navRequest) return;
    stepElapsedRef.current = 0;
    setProgressPct(0);
    if (navRequest.dir === 'next') {
      if (phase === 'gate') {
        setGateOpening(false);
        setCoverAnimated(true);
        setPhase('cover');
      } else if (phase === 'cover') {
        setStepIndex(0);
        setPaused(false);
        setPhase('story');
      } else if (phase === 'story') {
        if (safeStepIndex + 1 >= chapters.length) setPhase('invite');
        else setStepIndex(safeStepIndex + 1);
      }
    } else {
      if (phase === 'invite') {
        setStepIndex(Math.max(0, chapters.length - 1));
        setPaused(true);
        setPhase('story');
      } else if (phase === 'story') {
        if (safeStepIndex <= 0) setPhase('cover');
        else setStepIndex(safeStepIndex - 1);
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
    setTimeout(() => setCoverAnimated(true), 1450);
    setTimeout(() => {
      setPhase('cover');
      setGateOpening(false);
    }, 2150);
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
    setCoverAnimated(false);
    setPhase('gate');
  }, []);

  const handleStudioSelectSlot = (section: any, slotId?: string, eventIndex?: number) => {
    if (!isStudio) return;
    reportStudioActiveSection(true, { section, slotId, eventIndex });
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
      `Namaste! ${guestName || 'Warm wishes'} (${guestCount}) joyfully confirms presence for ${customState.firstName} ${customState.joiner || '&'} ${customState.secondName}'s Wedding Celebration on ${formattedWedDate} at ${customState.mainVenue}!`
    );
    setRsvpSent(true);
    if (phoneDigits.length >= 10) {
      window.open(`https://wa.me/${phoneDigits}?text=${msg}`, '_blank', 'noopener,noreferrer');
    }
  };

  const hasCustomGroom = Boolean(customState.groomPhotoUrl);
  const hasCustomBride = Boolean(customState.bridePhotoUrl);
  const hasAnyCustomPortrait = hasCustomGroom || hasCustomBride;

  return (
    <div className={`ym6-root ${viewMode === 'phone' ? 'ym6-phone' : 'ym6-laptop'}`}>
      <style dangerouslySetInnerHTML={{ __html: SCOPED_CSS }} />

      <div className="ym6-app">
        {/* Petal Burst on Gate Open */}
        {burstKey > 0 &&
          BURST_PETALS.map((p) => (
            <i
              key={`burst-${burstKey}-${p.id}`}
              className="ym6-petal burst"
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

        {/* ================== STAGE 1: COVER CARD (v.webp) ================== */}
        {(phase === 'cover' || phase === 'gate') && (
          <section className="ym6-scr ym6-cover">
            <div className="ym6-scr ym6-cvbg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LAKESIDE_ASSETS.coverV} alt="" />
            </div>
            <div className="ym6-ring" />

            <div
              className="ym6-txt"
              onClick={() => handleStudioSelectSlot('hero')}
              style={{
                top: hasAnyCustomPortrait ? '22%' : '28%',
                cursor: isStudio ? 'pointer' : 'default',
                opacity: coverAnimated ? 1 : 0,
                transition: 'opacity 0.6s ease',
              }}
            >
              <small>{customState.eyebrow || ui.ganeshBlessing}</small>
              <h1>
                {customState.firstName}
                <i>{customState.joiner || '&'}</i>
                {customState.secondName}
              </h1>
              <p>{customState.headline || ui.inviteCelebrate}</p>
              <span className="ym6-pill">{formattedWedDate.toUpperCase()}</span>
              <p style={{ fontSize: '3.6cqw', color: '#6b3b4d' }}>{customState.mainVenue}</p>

              {/* Show clean gold portrait medallions on Cover when user replaces Groom/Bride photos */}
              {hasAnyCustomPortrait && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '4cqw',
                    marginTop: '3.2cqw',
                  }}
                >
                  <div
                    onClick={(e) => {
                      if (!isStudio) return;
                      e.stopPropagation();
                      handleStudioSelectSlot('photo', 'groomPhotoUrl');
                    }}
                    className="ym6-portrait-arch"
                    style={{
                      width: '24cqw',
                      height: '28cqw',
                      cursor: isStudio ? 'pointer' : 'default',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={customState.groomPhotoUrl || LAKESIDE_ASSETS.groomDefault}
                      alt={customState.firstName}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: hasCustomGroom ? 'cover' : 'contain',
                        objectPosition: hasCustomGroom
                          ? `${customState.groomPhotoPositionX ?? 50}% ${customState.groomPhotoPositionY ?? 15}%`
                          : 'center bottom',
                        transform: hasCustomGroom ? `scale(${customState.groomPhotoScale ?? 1})` : undefined,
                      }}
                    />
                  </div>
                  <div
                    onClick={(e) => {
                      if (!isStudio) return;
                      e.stopPropagation();
                      handleStudioSelectSlot('photo', 'bridePhotoUrl');
                    }}
                    className="ym6-portrait-arch"
                    style={{
                      width: '24cqw',
                      height: '28cqw',
                      cursor: isStudio ? 'pointer' : 'default',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={customState.bridePhotoUrl || LAKESIDE_ASSETS.brideDefault}
                      alt={customState.secondName}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: hasCustomBride ? 'cover' : 'contain',
                        objectPosition: hasCustomBride
                          ? `${customState.bridePhotoPositionX ?? 50}% ${customState.bridePhotoPositionY ?? 15}%`
                          : 'center bottom',
                        transform: hasCustomBride ? `scale(${customState.bridePhotoScale ?? 1})` : undefined,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="ym6-cover-snd"
              aria-label="Toggle music"
              onClick={onToggleSound}
            >
              <span className={`ym6-eq ${!isMuted && isPlaying ? 'mon' : ''}`}>
                <i />
                <i />
                <i />
              </span>
            </button>

            <button type="button" className="ym6-cont" onClick={handleContinueToStory}>
              {ui.continueBtn.toUpperCase()}
            </button>
          </section>
        )}

        {/* ================== STAGE 0: SILK RIBBON GATE (Exact zip) ================== */}
        {(phase === 'gate' || gateOpening) && (
          <section
            onClick={handleOpenGate}
            className={`ym6-scr ym6-gate ${gateOpening ? 'open' : ''}`}
            style={{ backgroundImage: `url(${LAKESIDE_ASSETS.gateSilk})` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={LAKESIDE_ASSETS.gateBow}
              alt="Open the invitation"
              className="ym6-bow"
            />
            <div className="ym6-gtxt">
              <div className="ym6-mono">{initials}</div>
              <div className="ym6-nm">
                {`${customState.firstName} ${customState.joiner || '&'} ${customState.secondName}`.toUpperCase()}
              </div>
              <div className="ym6-cd">
                {[
                  [countdown.d, ui.days.toUpperCase()],
                  [countdown.h, ui.hours.toUpperCase()],
                  [countdown.m, ui.minutes.toUpperCase()],
                  [countdown.s, ui.seconds.toUpperCase()],
                ].map(([val, lbl]) => (
                  <div key={String(lbl)}>
                    {String(val).padStart(2, '0')}
                    <small>{lbl}</small>
                  </div>
                ))}
              </div>
              <div className="ym6-hint">{ui.tapBowOpen}</div>
              <div className="ym6-gl">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUserInteractAudio();
                    setRsvpModalOpen(true);
                  }}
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
                >
                  {ui.seeDetails}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ================== STAGE 2: 12-CHAPTER STORY DECK ================== */}
        {phase === 'story' && activeChapter && (
          <section
            className="ym6-scr ym6-story"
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
              if (e.clientX - rect.left < rect.width * 0.3) {
                goStep(safeStepIndex - 1);
              } else {
                goStep(safeStepIndex + 1);
              }
            }}
          >
            {/* Scene background with Ken Burns motion */}
            <div key={activeChapter.scene} className="ym6-bg on">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={activeChapter.scene} alt="" />
            </div>

            {/* Ambient falling petals */}
            {PETALS.map((p) => (
              <i
                key={`story-p-${p.id}`}
                className="ym6-petal"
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

            {/* Progress Bars */}
            <div className="ym6-bars">
              {chapters.map((ch, idx) => (
                <div key={ch.id} className="b">
                  <i
                    style={{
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

            {/* Top-Right Controls: Music / Pause / Close */}
            <div className="ym6-ic">
              <button
                type="button"
                aria-label="Music"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSound();
                }}
              >
                <span className={`ym6-eq ${!isMuted && isPlaying ? 'mon' : ''}`}>
                  <i />
                  <i />
                  <i />
                </span>
              </button>
              <button
                type="button"
                aria-label={paused ? 'Play' : 'Pause'}
                onClick={(e) => {
                  e.stopPropagation();
                  setPaused((p) => !p);
                }}
              >
                {paused ? '▶' : '❚❚'}
              </button>
              <button
                type="button"
                aria-label="Close"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhase('invite');
                }}
              >
                ✕
              </button>
            </div>

            {/* Story Slide Content */}
            <div
              key={activeChapter.id}
              className={`ym6-txt ${activeChapter.position} ${activeChapter.kind === 'names' ? 'xl' : ''}`}
            >
              {activeChapter.kind === 'blessing' && (
                <div onClick={() => handleStudioSelectSlot('hero')}>
                  <small>{customState.eyebrow || ui.ganeshBlessing}</small>
                  <h1>
                    {customState.firstName}
                    <i>{customState.joiner || '&'}</i>
                    {customState.secondName}
                  </h1>
                </div>
              )}

              {activeChapter.kind === 'names' && (
                <div>
                  <h1 onClick={() => handleStudioSelectSlot('names')}>
                    {customState.firstName}
                    <i>{customState.joiner || '&'}</i>
                    {customState.secondName}
                  </h1>

                  {/* Replaceable Groom & Bride Portraits — Watercolor Art by default or User Uploaded Photos */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'flex-end',
                      gap: '5cqw',
                      marginTop: '5cqw',
                    }}
                  >
                    <div
                      onClick={(e) => {
                        if (!isStudio) return;
                        e.stopPropagation();
                        handleStudioSelectSlot('photo', 'groomPhotoUrl');
                      }}
                      style={{
                        width: '34cqw',
                        height: '42cqw',
                        cursor: isStudio ? 'pointer' : 'default',
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'center',
                      }}
                    >
                      {hasCustomGroom ? (
                        <div className="ym6-portrait-arch" style={{ width: '100%', height: '100%' }}>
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
                          src={LAKESIDE_ASSETS.groomDefault}
                          alt={customState.firstName}
                          style={{
                            height: '100%',
                            width: 'auto',
                            maxWidth: '100%',
                            objectFit: 'contain',
                            filter: 'drop-shadow(0 6px 12px rgba(58,31,43,0.16))',
                          }}
                        />
                      )}
                    </div>

                    <div
                      onClick={(e) => {
                        if (!isStudio) return;
                        e.stopPropagation();
                        handleStudioSelectSlot('photo', 'bridePhotoUrl');
                      }}
                      style={{
                        width: '34cqw',
                        height: '42cqw',
                        cursor: isStudio ? 'pointer' : 'default',
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'center',
                      }}
                    >
                      {hasCustomBride ? (
                        <div className="ym6-portrait-arch" style={{ width: '100%', height: '100%' }}>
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
                          src={LAKESIDE_ASSETS.brideDefault}
                          alt={customState.secondName}
                          style={{
                            height: '100%',
                            width: 'auto',
                            maxWidth: '100%',
                            objectFit: 'contain',
                            filter: 'drop-shadow(0 6px 12px rgba(58,31,43,0.16))',
                          }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeChapter.kind === 'elders' && (
                <div onClick={() => handleStudioSelectSlot('family')}>
                  <p style={{ color: '#8a6a78' }}>{ui.togetherFamilies}</p>
                  <small>{ui.divineBlessings}</small>
                  <p>{customState.eldersBlessing}</p>
                </div>
              )}

              {activeChapter.kind === 'parents' && (
                <div onClick={() => handleStudioSelectSlot('family')}>
                  <small>{customState.firstName}</small>
                  <p style={{ marginBottom: '2.5cqw' }}>{customState.groomParents}</p>
                  <small>{customState.secondName}</small>
                  <p>{customState.brideParents}</p>
                </div>
              )}

              {activeChapter.kind === 'hosts' && (
                <div onClick={() => handleStudioSelectSlot('family')}>
                  {customState.lovingMemory ? (
                    <>
                      <small>In loving memory of</small>
                      <p style={{ marginBottom: '2cqw' }}>{customState.lovingMemory}</p>
                    </>
                  ) : null}
                  <small>{ui.hostedBy}</small>
                  <p style={{ marginBottom: '2cqw' }}>{customState.host}</p>
                  {customState.littleOnes ? (
                    <>
                      <small>From the little ones</small>
                      <p>
                        <em>{customState.littleOnes}</em>
                      </p>
                    </>
                  ) : null}
                </div>
              )}

              {activeChapter.kind === 'save-date' && (
                <div onClick={() => handleStudioSelectSlot('when_where')}>
                  <p>{customState.headline || ui.inviteCelebrate}</p>
                  <small>{ui.saveTheDate}</small>
                  <div className="ym6-dots" />
                  <b>{formattedWedDate}</b>
                </div>
              )}

              {activeChapter.kind === 'event' && activeChapter.event && (
                <div onClick={() => handleStudioSelectSlot('event', undefined, activeChapter.eventIndex)}>
                  <small>{ui.inDays(computeDaysTo(activeChapter.event.date, activeChapter.event.time))}</small>
                  <h2>{activeChapter.event.name}</h2>
                  <div className={activeChapter.late ? 'ym6-late' : ''} style={{ display: 'block' }}>
                    <b>{activeChapter.event.date || formattedWedDate}</b>
                    <p>{activeChapter.event.time}</p>
                    <div className="ym6-dots" />
                    <p>{activeChapter.event.venue || customState.mainVenue}</p>
                  </div>
                </div>
              )}

              {activeChapter.kind === 'closing' && (
                <div onClick={() => handleStudioSelectSlot('words')}>
                  <h2 style={{ fontSize: '10cqw' }}>{customState.closingHeading || ui.presenceBlessing}</h2>
                  <p style={{ color: 'var(--pk)', fontWeight: 600, marginTop: '2cqw' }}>
                    {customState.closingNote || ui.waitingWelcome}
                  </p>
                  <button
                    type="button"
                    className="ym6-gold"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPhase('invite');
                    }}
                  >
                    {ui.seeDetails} ⌄
                  </button>
                </div>
              )}
            </div>

            {/* Event Directions Pill */}
            {activeChapter.kind === 'event' && activeChapter.event && (
              <button
                type="button"
                className="ym6-dir"
                onClick={(e) => {
                  e.stopPropagation();
                  openDirections(activeChapter.event?.venue);
                }}
              >
                <span style={{ display: 'grid', placeItems: 'center', width: '4.2cqw', height: '4.2cqw' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
                    <path d="M3 11l18-8-8 18-2-8z" />
                  </svg>
                </span>
                <u>Directions</u>
              </button>
            )}
          </section>
        )}
      </div>

      {/* Desktop Left/Right Arrows ONLY in Story Mode — exact you-are-mine-code.zip */}
      {phase === 'story' && viewMode === 'laptop' && (
        <>
          <button
            type="button"
            className="ym6-nav ym6-pv"
            aria-label="Previous"
            onClick={() => goStep(safeStepIndex - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="ym6-nav ym6-nx"
            aria-label="Next"
            onClick={() => goStep(safeStepIndex + 1)}
          >
            ›
          </button>
        </>
      )}

      {/* ================== STAGE 3: FULL SCROLLABLE INVITE PAGE (#inv) ================== */}
      {phase === 'invite' && (
        <section
          className="ym6-inv"
          style={{ background: `#fbf6ec url(${LAKESIDE_ASSETS.paperTexture}) center / cover fixed` }}
        >
          {/* Repeating Marigold & Rose Bell Toran */}
          <div
            className="ym6-tor"
            style={{ backgroundImage: `url(${LAKESIDE_ASSETS.toran})` }}
          />

          <div className="ym6-wrap">
            {/* Floral Wreathed Oval Frame (exact zip SVG wreath + oval.jpg OR Custom Groom & Bride Photos) */}
            <div className="ym6-oval-wrap">
              {hasAnyCustomPortrait ? (
                <div style={{ position: 'relative', width: '100%', aspectRatio: '300 / 370' }}>
                  <div
                    style={{
                      position: 'absolute',
                      inset: '8.2% 10%',
                      borderRadius: '50%',
                      overflow: 'hidden',
                      display: 'flex',
                      background: '#fbf3e6',
                    }}
                  >
                    <div
                      onClick={() => handleStudioSelectSlot('photo', 'groomPhotoUrl')}
                      style={{ flex: 1, height: '100%', overflow: 'hidden', borderRight: '1.5px solid #c9a24b', cursor: isStudio ? 'pointer' : 'default' }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={customState.groomPhotoUrl || LAKESIDE_ASSETS.groomDefault}
                        alt={customState.firstName}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: hasCustomGroom ? 'cover' : 'contain',
                          objectPosition: hasCustomGroom
                            ? `${customState.groomPhotoPositionX ?? 50}% ${customState.groomPhotoPositionY ?? 15}%`
                            : 'center bottom',
                          transform: hasCustomGroom ? `scale(${customState.groomPhotoScale ?? 1})` : undefined,
                        }}
                      />
                    </div>
                    <div
                      onClick={() => handleStudioSelectSlot('photo', 'bridePhotoUrl')}
                      style={{ flex: 1, height: '100%', overflow: 'hidden', cursor: isStudio ? 'pointer' : 'default' }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={customState.bridePhotoUrl || LAKESIDE_ASSETS.brideDefault}
                        alt={customState.secondName}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: hasCustomBride ? 'cover' : 'contain',
                          objectPosition: hasCustomBride
                            ? `${customState.bridePhotoPositionX ?? 50}% ${customState.bridePhotoPositionY ?? 15}%`
                            : 'center bottom',
                          transform: hasCustomBride ? `scale(${customState.bridePhotoScale ?? 1})` : undefined,
                        }}
                      />
                    </div>
                  </div>
                  <svg
                    viewBox="0 0 300 370"
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
                  >
                    <ellipse cx="150" cy="185" rx="125" ry="160" fill="none" stroke="#c9a24b" strokeWidth="3" />
                    {OVAL_WREATH.map((fl) => (
                      <g key={fl.i}>
                        <ellipse
                          cx={fl.x + 4}
                          cy={fl.y + 3}
                          rx="9"
                          ry="4"
                          fill="#3d8b4f"
                          transform={`rotate(${fl.deg} ${fl.x} ${fl.y})`}
                        />
                        <circle cx={fl.x} cy={fl.y} r="9" fill={fl.fill} />
                      </g>
                    ))}
                  </svg>
                </div>
              ) : (
                <svg
                  viewBox="0 0 300 370"
                  style={{ width: '100%', height: 'auto', display: 'block', cursor: isStudio ? 'pointer' : 'default' }}
                  onClick={() => handleStudioSelectSlot('photo')}
                >
                  <defs>
                    <clipPath id="ym6-oc">
                      <ellipse cx="150" cy="185" rx="120" ry="155" />
                    </clipPath>
                  </defs>
                  <ellipse cx="150" cy="185" rx="125" ry="160" fill="#fffaf0" stroke="#c9a24b" strokeWidth="3" />
                  <g clipPath="url(#ym6-oc)">
                    <image
                      href={LAKESIDE_ASSETS.oval}
                      x="30"
                      y="30"
                      width="240"
                      height="310"
                      preserveAspectRatio="xMidYMid slice"
                    />
                  </g>
                  {OVAL_WREATH.map((fl) => (
                    <g key={fl.i}>
                      <ellipse
                        cx={fl.x + 4}
                        cy={fl.y + 3}
                        rx="9"
                        ry="4"
                        fill="#3d8b4f"
                        transform={`rotate(${fl.deg} ${fl.x} ${fl.y})`}
                      />
                      <circle cx={fl.x} cy={fl.y} r="9" fill={fl.fill} />
                    </g>
                  ))}
                </svg>
              )}
            </div>

            {/* Arched Cream Invitation Card — exact you-are-mine-code.zip */}
            <div className="ym6-card">
              <small>{customState.eyebrow || ui.withJoy}</small>
              <h3 onClick={() => handleStudioSelectSlot('names')}>
                {customState.firstName}
                <i>{customState.joiner || '&'}</i>
                {customState.secondName}
              </h3>
              <p onClick={() => handleStudioSelectSlot('words')}>{customState.message}</p>
              <div className="dt" onClick={() => handleStudioSelectSlot('when_where')}>
                {formattedWedDate}
              </div>
              <p>{customState.mainVenue}</p>

              <div className="ym6-evl">
                {(customState.events || []).map((ev, idx) => (
                  <div
                    key={`${ev.name}-${idx}`}
                    onClick={() => handleStudioSelectSlot('event', undefined, idx)}
                    style={{ cursor: isStudio ? 'pointer' : 'default' }}
                  >
                    <b>{ev.name}</b>
                    <span>
                      {ev.date}
                      {ev.time ? `, ${ev.time}` : ''}
                      <br />
                      {ev.venue}
                    </span>
                  </div>
                ))}
              </div>

              <div
                onClick={() => handleStudioSelectSlot('family')}
                style={{ marginTop: '12px', fontSize: '13.5px', color: '#5a3a46', lineHeight: 1.55 }}
              >
                {customState.groomParents ? <div>{customState.groomParents}</div> : null}
                {customState.brideParents ? <div>{customState.brideParents}</div> : null}
                {customState.host ? <div style={{ marginTop: '4px', color: '#9c1c52', fontWeight: 600 }}>{customState.host}</div> : null}
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '16px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setRsvpModalOpen(true)}
                  style={{
                    flex: '1 1 120px',
                    padding: '11px',
                    borderRadius: '12px',
                    background: 'var(--pk)',
                    color: '#fff',
                    font: '600 14.5px var(--sans)',
                  }}
                >
                  {ui.replyInvitation}
                </button>
                <button
                  type="button"
                  onClick={() => openDirections(customState.mainVenue)}
                  style={{
                    flex: '1 1 120px',
                    padding: '11px',
                    borderRadius: '12px',
                    background: '#fff',
                    color: 'var(--pk)',
                    border: '1px solid var(--pk)',
                    font: '600 14.5px var(--sans)',
                  }}
                >
                  Directions
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', alignItems: 'center', marginTop: '24px' }}>
            <button
              type="button"
              onClick={onToggleSound}
              style={{
                padding: '7px 16px',
                borderRadius: '20px',
                background: '#3a1f2b',
                color: '#fff',
                font: '500 13.5px var(--sans)',
              }}
            >
              {isMuted || !isPlaying ? '♪ Play Music' : '❚❚ Pause Music'}
            </button>
            <button type="button" className="ym6-rp" style={{ margin: 0 }} onClick={replayAll}>
              {ui.watchAgain || 'Replay the invitation'}
            </button>
          </div>
        </section>
      )}

      {/* RSVP Dialog */}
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
            <h4 style={{ font: '700 26px var(--serif)', color: 'var(--pl)', marginBottom: '6px' }}>
              {ui.replyInvitation}
            </h4>
            <p style={{ fontSize: '13.5px', color: '#6b4755', marginBottom: '16px' }}>
              Send your confirmation for {customState.firstName} {customState.joiner || '&'} {customState.secondName}&apos;s wedding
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
                    font: '500 14px var(--sans)',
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
                    font: '500 14px var(--sans)',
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
                      background: 'var(--pk)',
                      color: '#fff',
                      font: '600 14px var(--sans)',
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
                      font: '600 14px var(--sans)',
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
