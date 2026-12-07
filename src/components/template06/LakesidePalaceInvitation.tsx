'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCardStrings } from '@/lib/i18n/card-languages';
import { reportStudioActiveSection, suppressStudioReverseSync } from '@/lib/studio/studioSync';

const WEBP_BASE = '/lakeside-palace-assets/webp';

export const LAKESIDE_ASSETS = {
  terraceBg: `${WEBP_BASE}/bg/terrace-bg.webp`,
  garlandPinkWhite: `${WEBP_BASE}/garlands/garland-pink-white.webp`,
  garlandMarigold: `${WEBP_BASE}/garlands/garland-marigold.webp`,
  garlandPeachDrapes: `${WEBP_BASE}/garlands/garland-peach-drapes.webp`,
  cornerRosesLeft: `${WEBP_BASE}/corners/corner-roses-left.webp`,
  cornerRosesRight: `${WEBP_BASE}/corners/corner-roses-right.webp`,
  cornerHaldiLeft: `${WEBP_BASE}/corners/corner-haldi-left.webp`,
  cornerHaldiRight: `${WEBP_BASE}/corners/corner-haldi-right.webp`,
  cornerMehendiLeft: `${WEBP_BASE}/corners/corner-mehendi-left.webp`,
  cornerMehendiRight: `${WEBP_BASE}/corners/corner-mehendi-right.webp`,
  easelCard: `${WEBP_BASE}/props/easel-card.webp`,
  waxSeal: `${WEBP_BASE}/props/wax-seal.webp`,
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
};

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

interface EventTheme {
  garland: string;
  cornerL: string;
  cornerR: string;
  brideArt: string;
  groomArt: string;
  brideHeightPct: number;
  subLabel?: string;
  shayari: [string, string];
  allowCustomCouple?: boolean;
}

function getEventTheme(iconOrName: string | undefined, idx: number): EventTheme {
  const k = String(iconOrName || '').toLowerCase();
  if (k.includes('sangeet') || k.includes('tilak') || k.includes('dance') || k.includes('cocktail') || k.includes('music')) {
    return {
      garland: LAKESIDE_ASSETS.garlandPeachDrapes,
      cornerL: LAKESIDE_ASSETS.cornerRosesLeft,
      cornerR: LAKESIDE_ASSETS.cornerRosesRight,
      brideArt: LAKESIDE_ASSETS.sangeetBride,
      groomArt: LAKESIDE_ASSETS.sangeetGroom,
      brideHeightPct: 90,
      subLabel: 'SANGEET & CELEBRATION',
      shayari: ['Naach, gaana, masti ki raat,', 'Dhol baje, jhoome har saath!'],
    };
  }
  if (k.includes('mehendi') || k.includes('mehndi') || k.includes('henna')) {
    return {
      garland: LAKESIDE_ASSETS.garlandPinkWhite,
      cornerL: LAKESIDE_ASSETS.cornerMehendiLeft,
      cornerR: LAKESIDE_ASSETS.cornerMehendiRight,
      brideArt: LAKESIDE_ASSETS.mehendiBride,
      groomArt: LAKESIDE_ASSETS.mehendiGroom,
      brideHeightPct: 90,
      shayari: ['Haathon mein rachi mehendi,', 'Rang laaye pyaar ki kahani.'],
    };
  }
  if (k.includes('bhaat') || k.includes('mayra')) {
    return {
      garland: LAKESIDE_ASSETS.garlandPeachDrapes,
      cornerL: LAKESIDE_ASSETS.cornerRosesLeft,
      cornerR: LAKESIDE_ASSETS.cornerRosesRight,
      brideArt: LAKESIDE_ASSETS.brideDefault,
      groomArt: LAKESIDE_ASSETS.groomDefault,
      brideHeightPct: 90,
      shayari: ['Mama ke aangan se aaye,', 'Saugaat, dua aur pyaar.'],
      allowCustomCouple: true,
    };
  }
  if (k.includes('haldi')) {
    return {
      garland: LAKESIDE_ASSETS.garlandMarigold,
      cornerL: LAKESIDE_ASSETS.cornerHaldiLeft,
      cornerR: LAKESIDE_ASSETS.cornerHaldiRight,
      brideArt: LAKESIDE_ASSETS.haldiBride,
      groomArt: LAKESIDE_ASSETS.haldiGroom,
      brideHeightPct: 82,
      shayari: ['Peela rang, hansi ki bauchhar,', 'Haldi se nikhre dulha-dulhan.'],
    };
  }
  if (k.includes('wedding') || k.includes('phera') || k.includes('muhurtham') || k.includes('shaadi') || k.includes('varmala')) {
    return {
      garland: LAKESIDE_ASSETS.garlandPeachDrapes,
      cornerL: LAKESIDE_ASSETS.cornerRosesLeft,
      cornerR: LAKESIDE_ASSETS.cornerRosesRight,
      brideArt: LAKESIDE_ASSETS.brideDefault,
      groomArt: LAKESIDE_ASSETS.groomDefault,
      brideHeightPct: 90,
      subLabel: 'VARMALA & PHERE',
      shayari: ['Saat vachan, saat phere,', 'Do dil bane ek sansaar.'],
      allowCustomCouple: true,
    };
  }
  if (k.includes('reception') || k.includes('dinner') || k.includes('gala')) {
    return {
      garland: LAKESIDE_ASSETS.garlandPinkWhite,
      cornerL: LAKESIDE_ASSETS.cornerRosesLeft,
      cornerR: LAKESIDE_ASSETS.cornerRosesRight,
      brideArt: LAKESIDE_ASSETS.receptionBride,
      groomArt: LAKESIDE_ASSETS.receptionGroom,
      brideHeightPct: 90,
      shayari: ['Taaron bhari shaam sajee hai,', 'Aao, milkar jashn manayein.'],
    };
  }
  const order = ['haldi', 'mehendi', 'sangeet', 'wedding', 'reception'];
  return getEventTheme(order[idx % order.length], idx);
}

function splitVenueAndCity(venue?: string, fallbackCity?: string): { place: string; city: string } {
  const raw = String(venue || '').trim();
  if (!raw) return { place: 'Palace Gardens', city: fallbackCity || 'Udaipur' };
  const idx = raw.lastIndexOf(',');
  if (idx > 0 && idx < raw.length - 1) {
    return {
      place: raw.slice(0, idx).trim(),
      city: raw.slice(idx + 1).trim(),
    };
  }
  return { place: raw, city: fallbackCity || '' };
}

function formatTimeOnwards(timeStr?: string): string {
  const t = String(timeStr || '').trim();
  if (!t) return '';
  if (/onwards/i.test(t)) return t;
  return `${t} onwards`;
}

// 16 falling petals matching flipbook-invitation.html
const PETALS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: ((i * 23 + 9) % 94) + 3,
  size: 1.8 + (i % 4) * 0.55,
  dur: 7 + (i % 7) * 1.1,
  delay: -((i * 1.35) % 12),
  color: ['#f4b6c2', '#fbd9a8', '#ffffff'][i % 3],
}));

// 3 fluttering SVG butterflies matching flipbook-invitation.html
const BUTTERFLIES = [
  { id: 0, color: '#8a4fb8', dur: '10s', delay: '-1s', anim: 'ym6FlitA' },
  { id: 1, color: '#d0527a', dur: '13s', delay: '-5s', anim: 'ym6FlitB' },
  { id: 2, color: '#e8b23a', dur: '15s', delay: '-9s', anim: 'ym6FlitC' },
];

function MughalArchSvg() {
  return (
    <svg viewBox="0 0 100 120" preserveAspectRatio="none" className="ym6-arch-svg" aria-hidden="true">
      <path
        d="M3 119V42C3 31 17 29 23 21S42 13 50 2c8 11 21 7 27 19s20 10 20 21v77z"
        fill="#fffbe8"
        stroke="#c9a24b"
        strokeWidth="1.6"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M6 116V43C6 33 19 31 25 23S43 16 50 6c7 10 19 8 25 17s19 10 19 20v73z"
        fill="none"
        stroke="#e3c985"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

const SCOPED_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Kalam:wght@700&family=Pinyon+Script&display=swap');

.ym6-root {
  --mar: #7a2a3f;
  --gold: #c9a24b;
  --cream: #fffbe8;
  --ink: #5a2a35;
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  background: #17120f;
  display: grid;
  place-items: center;
  font-family: 'Cormorant Garamond', Georgia, serif;
  color: var(--ink);
  overflow: hidden;
  user-select: none;
}

.ym6-root.ym6-laptop-mode::before {
  content: '';
  position: absolute;
  inset: -24px;
  background: url('/lakeside-palace-assets/webp/bg/terrace-bg.webp') center / cover no-repeat;
  filter: blur(22px) brightness(0.32) saturate(0.95);
  pointer-events: none;
  z-index: 0;
}

:where(.ym6-root) button {
  font: inherit;
  color: inherit;
  border: 0;
  background: none;
  cursor: pointer;
}

.ym6-phone {
  --u: 1cqw;
  position: relative;
  z-index: 1;
  height: min(100dvh, calc(100vw * 1.822));
  aspect-ratio: 506 / 922;
  container-type: size;
  overflow: hidden;
  background: #f3e6c9;
  border-radius: 26px;
  box-shadow: 0 0 0 3px rgba(201, 162, 75, 0.35), 0 24px 70px rgba(0, 0, 0, 0.72);
  user-select: none;
  touch-action: pan-y;
}

.ym6-root.ym6-laptop-mode .ym6-phone {
  --u: min(1cqw, 0.72cqh);
  height: min(96dvh, 920px);
  width: min(90vw, clamp(540px, 88dvh, 720px));
  aspect-ratio: auto;
  border-radius: 22px;
}

.ym6-root.ym6-laptop-mode .ym6-bg {
  object-position: center 72%;
}

.ym6-root.ym6-laptop-mode .ym6-gar {
  height: auto;
}

.ym6-root.ym6-laptop-mode .ym6-gar img {
  height: auto;
  object-fit: contain;
}

.ym6-root.ym6-laptop-mode .ym6-cv-sh {
  top: 21.5%;
}

.ym6-root.ym6-laptop-mode .ym6-cv-n {
  top: 26%;
}

.ym6-root.ym6-laptop-mode .ym6-arch {
  left: 11%;
  right: 11%;
  top: 10%;
  height: 50%;
  padding: calc(14 * var(--u)) 8% 3%;
}

.ym6-root.ym6-laptop-mode .ym6-arch.tall {
  height: 63%;
  padding: calc(13 * var(--u)) 8% 4%;
}

.ym6-root.ym6-laptop-mode .ym6-cor {
  width: 42%;
}

.ym6-root.ym6-laptop-mode .ym6-ppl {
  left: 3%;
  width: 64%;
  height: 36cqh;
}

.ym6-root.ym6-laptop-mode .ym6-ppl.ctr {
  left: 0;
  width: 100%;
  height: 46cqh;
}

.ym6-root.ym6-laptop-mode .ym6-easel {
  right: 2.5%;
  bottom: 3.5%;
  width: 25%;
  height: 24%;
}

.ym6-root.ym6-phone-mode .ym6-phone {
  --u: 1cqw;
  width: 100%;
  height: 100%;
  aspect-ratio: auto;
  border-radius: 0;
  box-shadow: none;
}

@media (max-width: 680px) {
  .ym6-root .ym6-phone {
    --u: 1cqw;
    width: 100vw !important;
    height: 100dvh !important;
    aspect-ratio: auto;
    border-radius: 0;
    box-shadow: none;
  }
}

/* 3D Flipbook Stage */
.ym6-stage {
  position: absolute;
  inset: 0;
  perspective: 1800px;
}

.ym6-page {
  position: absolute;
  inset: 0;
  background: #f3e6c9;
  overflow: hidden;
  transform-origin: left center;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  transition: transform 1.1s cubic-bezier(0.65, 0, 0.25, 1);
  will-change: transform;
}

.ym6-page::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(0, 0, 0, 0.38), transparent 70%);
  opacity: 0;
  pointer-events: none;
  z-index: 45;
  transition: opacity 0.6s ease;
}

.ym6-page.past {
  transform: rotateY(-115deg);
  visibility: hidden;
  pointer-events: none;
  transition: transform 1.1s cubic-bezier(0.65, 0, 0.25, 1), visibility 0s 1.1s;
}

.ym6-page.past::after {
  opacity: 1;
}

/* Shared Lakeside Terrace Background */
.ym6-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center bottom;
  pointer-events: none;
  z-index: 0;
}

/* Top Swaying Garland */
.ym6-gar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 23%;
  pointer-events: none;
  z-index: 4;
  transform: translateY(-100%);
  opacity: 0;
}

.ym6-page.on .ym6-gar {
  animation: ym6Drop 1.2s cubic-bezier(0.2, 0.8, 0.2, 1) 0.2s both;
}

.ym6-gar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  display: block;
  transform-origin: 50% 0;
  animation: ym6GarSway 5s ease-in-out infinite alternate;
}

/* Bottom Floral Corners */
.ym6-cor {
  position: absolute;
  bottom: 0;
  width: 56%;
  aspect-ratio: 3 / 2;
  pointer-events: none;
  z-index: 2;
  opacity: 0;
  transform: scale(0.25);
}

.ym6-cor.l {
  left: 0;
  transform-origin: 0 100%;
}

.ym6-cor.r {
  right: 0;
  transform-origin: 100% 100%;
}

.ym6-cor img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: bottom;
  display: block;
}

.ym6-cor.l img { object-position: left bottom; }
.ym6-cor.r img { object-position: right bottom; }

.ym6-page.on .ym6-cor.l {
  animation: ym6Grow 1.2s cubic-bezier(0.2, 0.9, 0.3, 1.08) 0.65s both;
}

.ym6-page.on .ym6-cor.r {
  animation: ym6Grow 1.2s cubic-bezier(0.2, 0.9, 0.3, 1.08) 0.75s both;
}

/* Mughal / Ogee Arch Card */
.ym6-arch {
  position: absolute;
  left: 9%;
  right: 9%;
  top: 11%;
  height: 49%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 18% 8% 3%;
  text-align: center;
  z-index: 5;
  opacity: 0;
  transform: translateY(6%) scale(0.92);
}

.ym6-arch.tall {
  height: 62%;
  padding: 17% 8% 4%;
}

.ym6-page.on .ym6-arch {
  animation: ym6Pop 0.9s cubic-bezier(0.2, 0.85, 0.3, 1) 0.55s both;
}

.ym6-arch-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  filter: drop-shadow(0 1cqw 2cqw rgba(0, 0, 0, 0.2));
  pointer-events: none;
}

/* Exact Flipbook Typography (scales cleanly via --u on both phone and larger laptop card) */
.ym6-t {
  font: 600 calc(5.6 * var(--u))/1.15 'Cinzel', Georgia, serif;
  color: var(--mar);
  letter-spacing: 0.05em;
  margin-bottom: calc(1.6 * var(--u));
  text-transform: uppercase;
}

.ym6-d {
  font: 600 calc(4.2 * var(--u))/1.28 'Cormorant Garamond', Georgia, serif;
  color: var(--ink);
  margin-bottom: calc(1.6 * var(--u));
}

.ym6-s {
  font: 600 calc(2.3 * var(--u))/1 'Cinzel', Georgia, serif;
  letter-spacing: 0.24em;
  color: #a07a2c;
  margin-top: calc(2 * var(--u));
  margin-bottom: calc(0.8 * var(--u));
  text-transform: uppercase;
}

.ym6-m {
  font: 600 calc(4.2 * var(--u))/1.2 'Cormorant Garamond', Georgia, serif;
  color: var(--ink);
}

.ym6-v {
  font: 600 calc(4.5 * var(--u))/1.25 'Cormorant Garamond', Georgia, serif;
  color: var(--ink);
  margin-top: calc(1.8 * var(--u));
}

.ym6-a {
  font: italic 500 calc(3.4 * var(--u))/1.25 'Cormorant Garamond', Georgia, serif;
  color: var(--ink);
  margin-bottom: calc(1.6 * var(--u));
}

.ym6-n {
  font: italic 400 calc(9.6 * var(--u))/1.02 'Pinyon Script', 'Great Vibes', Georgia, serif;
  color: var(--mar);
}

.ym6-n2 {
  font: italic 400 calc(8.5 * var(--u))/1.06 'Pinyon Script', 'Great Vibes', Georgia, serif;
  color: var(--mar);
  margin-bottom: calc(2 * var(--u));
}

.ym6-n3 {
  font: italic 400 calc(7.8 * var(--u))/1.1 'Pinyon Script', 'Great Vibes', Georgia, serif;
  color: var(--mar);
  margin-top: calc(1.8 * var(--u));
}

.ym6-x {
  font: italic 500 calc(3.3 * var(--u))/1.32 'Cormorant Garamond', Georgia, serif;
  color: var(--ink);
  margin: calc(0.7 * var(--u)) 0;
}

.ym6-g {
  font: 600 calc(3.2 * var(--u))/1.25 'Cinzel', Georgia, serif;
  color: var(--mar);
  letter-spacing: 0.1em;
  margin-bottom: calc(1.2 * var(--u));
}

.ym6-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font: 600 calc(2.3 * var(--u))/1 'Cinzel', Georgia, serif;
  letter-spacing: 0.1em;
  color: #fff;
  background: linear-gradient(#d9b86a, #a57d34);
  padding: calc(1.6 * var(--u)) calc(4.2 * var(--u));
  border-radius: calc(2 * var(--u));
  margin-top: calc(1.4 * var(--u));
  box-shadow: 0 0.8cqw 1.6cqw rgba(0, 0, 0, 0.25);
  transition: transform 0.18s ease, filter 0.18s ease;
}

.ym6-btn:active {
  transform: scale(0.96);
}

/* Text reveal inside arch */
.ym6-arch > .ym6-rv {
  opacity: 0;
  transform: translateY(4px);
}

.ym6-page.on .ym6-arch > .ym6-rv {
  animation: ym6TextIn 0.65s ease both;
}

.ym6-page.on .ym6-arch > .ym6-rv:nth-of-type(1) { animation-delay: 0.9s; }
.ym6-page.on .ym6-arch > .ym6-rv:nth-of-type(2) { animation-delay: 1.1s; }
.ym6-page.on .ym6-arch > .ym6-rv:nth-of-type(3) { animation-delay: 1.28s; }
.ym6-page.on .ym6-arch > .ym6-rv:nth-of-type(4) { animation-delay: 1.44s; }
.ym6-page.on .ym6-arch > .ym6-rv:nth-of-type(5) { animation-delay: 1.6s; }
.ym6-page.on .ym6-arch > .ym6-rv:nth-of-type(6) { animation-delay: 1.76s; }
.ym6-page.on .ym6-arch > .ym6-rv:nth-of-type(7) { animation-delay: 1.92s; }
.ym6-page.on .ym6-arch > .ym6-rv:nth-of-type(8) { animation-delay: 2.08s; }

/* Cover Page (Page 0) */
.ym6-cv-sh {
  position: absolute;
  left: 0;
  right: 0;
  top: 19%;
  text-align: center;
  font: 500 calc(3 * var(--u))/1.2 'Cinzel', Georgia, serif;
  letter-spacing: 0.2em;
  color: var(--mar);
  z-index: 5;
}

.ym6-cv-n {
  position: absolute;
  left: 4%;
  right: 4%;
  top: 23.5%;
  text-align: center;
  font: italic 400 calc(12.6 * var(--u))/1.05 'Pinyon Script', 'Great Vibes', Georgia, serif;
  color: var(--mar);
  z-index: 5;
  text-shadow: 0 1px 10px rgba(255, 251, 232, 0.85);
}

.ym6-page.on .ym6-cv-n {
  animation: ym6Write 1.7s cubic-bezier(0.25, 0.8, 0.35, 1) 0.4s both;
}

.ym6-seal-btn {
  position: absolute;
  left: 50%;
  top: 56%;
  width: calc(28 * var(--u));
  height: calc(28 * var(--u));
  transform: translate(-50%, -50%);
  z-index: 6;
  padding: 0;
  transition: transform 0.55s ease, opacity 0.55s ease;
}

.ym6-seal-btn img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  filter: drop-shadow(0 1.4cqw 2.4cqw rgba(48, 12, 22, 0.45));
  animation: ym6SealPulse 2.1s ease-in-out infinite;
}

.ym6-seal-btn.crack {
  transform: translate(-50%, -50%) scale(1.6) rotate(12deg);
  opacity: 0;
  pointer-events: none;
}

.ym6-cv-tap {
  position: absolute;
  left: 0;
  right: 0;
  top: 68.5%;
  text-align: center;
  font: 500 calc(2.6 * var(--u))/1.2 'Cinzel', Georgia, serif;
  letter-spacing: 0.25em;
  color: var(--mar);
  z-index: 5;
  pointer-events: none;
}

.ym6-cv-ht {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 5%;
  text-align: center;
  font: italic 600 calc(4.2 * var(--u))/1.2 'Cormorant Garamond', Georgia, serif;
  color: var(--mar);
  z-index: 5;
}

/* Couple Placement — ALWAYS Bride Left (shorter), Groom Right (taller) */
.ym6-ppl {
  position: absolute;
  left: 1%;
  bottom: 3%;
  width: 70%;
  height: min(32cqh, 66cqw);
  display: flex;
  align-items: flex-end;
  justify-content: flex-start;
  z-index: 4;
  opacity: 0;
  transform: translateX(-110%);
}

.ym6-ppl.ctr {
  left: 0;
  width: 100%;
  height: min(46cqh, 96cqw);
  justify-content: center;
  bottom: 3%;
}

.ym6-page.on .ym6-ppl {
  animation: ym6Walk 1.05s cubic-bezier(0.2, 0.9, 0.3, 1) 0.75s both;
}

.ym6-p {
  position: relative;
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  flex: 0 1 auto;
}

.ym6-p + .ym6-p {
  margin-left: -3cqw;
}

.ym6-ppl.ctr .ym6-p + .ym6-p {
  margin-left: 3cqw;
}

.ym6-p > .ym6-bob {
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  animation: ym6Bob 3s ease-in-out infinite alternate;
}

.ym6-p img.ym6-char {
  height: 100%;
  width: auto;
  max-width: 100%;
  object-fit: contain;
  object-position: bottom center;
  display: block;
  filter: drop-shadow(0 1cqw 1.8cqw rgba(58, 31, 43, 0.22));
}

/* Replaceable Custom Portrait Arch Frame (when user uploads real Bride/Groom photos) */
.ym6-custom-arch {
  position: relative;
  border-radius: 50% 50% 14% 14% / 36% 36% 10% 10%;
  border: 2px solid #c9a24b;
  box-shadow: 0 1.4cqw 2.8cqw rgba(58, 31, 43, 0.28), inset 0 0 0 2px rgba(255, 251, 232, 0.9);
  background: #fffbe8;
  overflow: hidden;
}

/* Wooden Easel with Kalam Shayari on Bottom Right */
.ym6-easel {
  position: absolute;
  right: 0.5%;
  bottom: 4%;
  width: 27%;
  height: 20%;
  z-index: 4;
  opacity: 0;
  transform: translateY(8%) scale(0.88);
  pointer-events: none;
}

.ym6-page.on .ym6-easel {
  animation: ym6Pop 0.9s cubic-bezier(0.2, 0.85, 0.3, 1) 1.05s both;
}

.ym6-easel img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  filter: drop-shadow(0 1cqw 1.5cqw rgba(0, 0, 0, 0.2));
}

.ym6-easel-card {
  position: absolute;
  left: 22%;
  top: 19%;
  width: 55%;
  height: 48%;
  transform: rotate(1.5deg);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 0 4%;
}

.ym6-cp {
  font: 700 calc(1.92 * var(--u))/1.22 'Kalam', 'Cormorant Garamond', Georgia, serif;
  color: var(--mar);
  display: block;
}

/* Thank You Sky Header (Page 9, no arch) */
.ym6-ty-sky {
  position: absolute;
  left: 8%;
  right: 8%;
  top: 19%;
  text-align: center;
  z-index: 5;
}

/* Navigation Controls */
.ym6-arrow {
  position: absolute;
  top: calc(3.2 * var(--u));
  width: calc(8.6 * var(--u));
  height: calc(8.6 * var(--u));
  border-radius: 50%;
  background: var(--mar);
  border: 1.5px solid #e9cfa0;
  color: #fff;
  font-size: calc(4.8 * var(--u));
  line-height: 1;
  display: grid;
  place-items: center;
  z-index: 60;
  box-shadow: 0 0.8cqw 2cqw rgba(0, 0, 0, 0.3);
  transition: opacity 0.35s ease, transform 0.2s ease;
}

.ym6-arrow:active { transform: scale(0.92); }
.ym6-arrow.prev { left: calc(3.2 * var(--u)); }
.ym6-arrow.next { right: calc(3.2 * var(--u)); }
.ym6-arrow.hid { opacity: 0; pointer-events: none; }

/* Music Toggle Button (matching maroon & gold ring) */
.ym6-mus {
  position: absolute;
  left: calc(3.2 * var(--u));
  bottom: calc(2.6 * var(--u));
  width: calc(7.2 * var(--u));
  height: calc(7.2 * var(--u));
  border-radius: 50%;
  background: rgba(122, 42, 63, 0.86);
  border: 1.5px solid #e9cfa0;
  color: #fff;
  display: grid;
  place-items: center;
  z-index: 60;
  box-shadow: 0 0.6cqw 1.6cqw rgba(0, 0, 0, 0.28);
}

.ym6-eq {
  display: flex;
  gap: calc(0.6 * var(--u));
  align-items: flex-end;
  height: calc(3.1 * var(--u));
}

.ym6-eq i {
  width: calc(0.85 * var(--u));
  background: #fff;
  height: 34%;
  border-radius: 1px;
  display: block;
}

.ym6-eq.mon i {
  animation: ym6Eq 0.75s ease-in-out infinite alternate;
}

.ym6-eq.mon i:nth-child(2) { animation-delay: 0.2s; }
.ym6-eq.mon i:nth-child(3) { animation-delay: 0.4s; }

/* Bottom Pagination Dots */
.ym6-dots {
  position: absolute;
  left: 50%;
  bottom: calc(2.8 * var(--u));
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: calc(1.4 * var(--u));
  z-index: 60;
  transition: opacity 0.35s ease;
}

.ym6-dots.hid { opacity: 0; pointer-events: none; }

.ym6-dot {
  width: calc(1.5 * var(--u));
  height: calc(1.5 * var(--u));
  border-radius: 999px;
  background: #b8a58a;
  padding: 0;
  transition: width 0.3s ease, background 0.3s ease;
}

.ym6-dot.act {
  width: calc(4.8 * var(--u));
  background: var(--mar);
}

/* Onboarding Hint Pill on Page 1 */
.ym6-hint {
  position: absolute;
  left: 50%;
  bottom: 11cqw;
  transform: translateX(-50%);
  background: rgba(122, 42, 63, 0.9);
  border: 1px solid #e9cfa0;
  color: #fff;
  font: 500 2.5cqw/1.2 'Cinzel', Georgia, serif;
  letter-spacing: 0.08em;
  padding: 1.4cqw 3.8cqw;
  border-radius: 999px;
  white-space: nowrap;
  z-index: 60;
  pointer-events: none;
  box-shadow: 0 1cqw 2cqw rgba(0, 0, 0, 0.25);
  animation: ym6FadeHint 6s ease forwards;
}

/* Bottom-Right Decorative Page Curl */
.ym6-curl {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 8.5cqw;
  height: 8.5cqw;
  background: linear-gradient(135deg, transparent 50%, #e8dcc0 50%, #fff 100%);
  box-shadow: -0.6cqw -0.6cqw 1.6cqw rgba(0, 0, 0, 0.14);
  z-index: 55;
  cursor: pointer;
  transition: opacity 0.35s ease;
}

.ym6-curl.hid { opacity: 0; pointer-events: none; }

/* Continuous Ambient FX (Petals + Butterflies) */
.ym6-fx {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 50;
  overflow: hidden;
}

.ym6-petal {
  position: absolute;
  top: -4%;
  border-radius: 60% 0 60% 0;
  opacity: 0.85;
  animation: ym6Fall var(--d) linear infinite;
}

.ym6-bfly {
  position: absolute;
  width: 4.4cqw;
  height: 3.4cqw;
  opacity: 0.92;
  will-change: transform;
}

.ym6-bfly svg {
  width: 100%;
  height: 100%;
  display: block;
  animation: ym6Flap 0.22s ease-in-out infinite alternate;
}

/* Keyframes */
@keyframes ym6Drop {
  from { transform: translateY(-100%); opacity: 0; }
  to { transform: none; opacity: 1; }
}

@keyframes ym6GarSway {
  from { transform: rotate(-0.5deg); }
  to { transform: rotate(0.5deg); }
}

@keyframes ym6Grow {
  from { transform: scale(0.25); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

@keyframes ym6Pop {
  from { transform: translateY(6%) scale(0.92); opacity: 0; }
  to { transform: none; opacity: 1; }
}

@keyframes ym6Walk {
  from { transform: translateX(-110%); opacity: 0; }
  to { transform: none; opacity: 1; }
}

@keyframes ym6Bob {
  from { transform: translateY(0); }
  to { transform: translateY(-0.7cqw); }
}

@keyframes ym6Write {
  from { clip-path: inset(0 100% 0 0); opacity: 0.2; }
  to { clip-path: inset(-10%); opacity: 1; }
}

@keyframes ym6TextIn {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: none; }
}

@keyframes ym6SealPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.07); }
}

@keyframes ym6Fall {
  0% { transform: translate(0, 0) rotate(0deg); opacity: 0; }
  10% { opacity: 0.85; }
  50% { transform: translate(7cqw, 55cqh) rotate(190deg); }
  90% { opacity: 0.85; }
  100% { transform: translate(-4cqw, 108cqh) rotate(380deg); opacity: 0; }
}

@keyframes ym6Flap {
  from { transform: scaleX(1); }
  to { transform: scaleX(0.25); }
}

@keyframes ym6FlitA {
  0% { transform: translate(12cqw, 30cqh) rotate(-8deg); }
  25% { transform: translate(45cqw, 24cqh) rotate(12deg); }
  55% { transform: translate(76cqw, 44cqh) rotate(-6deg); }
  80% { transform: translate(34cqw, 52cqh) rotate(10deg); }
  100% { transform: translate(12cqw, 30cqh) rotate(-8deg); }
}

@keyframes ym6FlitB {
  0% { transform: translate(78cqw, 48cqh) rotate(10deg); }
  30% { transform: translate(56cqw, 36cqh) rotate(-12deg); }
  65% { transform: translate(18cqw, 56cqh) rotate(8deg); }
  100% { transform: translate(78cqw, 48cqh) rotate(10deg); }
}

@keyframes ym6FlitC {
  0% { transform: translate(22cqw, 62cqh) rotate(6deg); }
  35% { transform: translate(68cqw, 50cqh) rotate(-10deg); }
  70% { transform: translate(52cqw, 22cqh) rotate(12deg); }
  100% { transform: translate(22cqw, 62cqh) rotate(6deg); }
}

@keyframes ym6Eq {
  to { height: 100%; }
}

@keyframes ym6FadeHint {
  0% { opacity: 0; transform: translate(-50%, 6px); }
  10% { opacity: 1; transform: translate(-50%, 0); }
  82% { opacity: 1; transform: translate(-50%, 0); }
  100% { opacity: 0; transform: translate(-50%, -4px); }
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

  // Build dynamic flipbook pages: Cover (0) + Blessing (1) + Events (2..N+1) + RSVP (N+2) + Thank You (N+3)
  const pages = useMemo(() => {
    const evs = customState.events && customState.events.length > 0 ? customState.events : [];
    const list: Array<{
      id: string;
      kind: 'cover' | 'bless' | 'event' | 'rsvp' | 'thanks';
      eventIndex?: number;
      event?: LakesideEventItem;
      theme?: EventTheme;
    }> = [
      { id: 'cover', kind: 'cover' },
      { id: 'bless', kind: 'bless' },
      ...evs.map((ev, idx) => ({
        id: `event-${idx}`,
        kind: 'event' as const,
        eventIndex: idx,
        event: ev,
        theme: getEventTheme(ev.icon || ev.name, idx),
      })),
      { id: 'rsvp', kind: 'rsvp' },
      { id: 'thanks', kind: 'thanks' },
    ];
    return list;
  }, [customState.events]);

  const [cur, setCur] = useState(0);
  const [sealCracked, setSealCracked] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestCount, setGuestCount] = useState('2 Guests');
  const [rsvpSent, setRsvpSent] = useState(false);

  const lockRef = useRef(false);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const safeCur = Math.min(cur, Math.max(0, pages.length - 1));

  const goPage = useCallback(
    (nextIdx: number, immediate = false) => {
      const clamped = Math.max(0, Math.min(pages.length - 1, nextIdx));
      if (clamped === safeCur) return;
      if (!immediate && lockRef.current) return;
      if (!immediate) {
        lockRef.current = true;
        setTimeout(() => {
          lockRef.current = false;
        }, 550);
      }
      if (clamped === 1 && safeCur === 0 && !isStudio) {
        setShowHint(true);
      }
      if (clamped > 0) setSealCracked(false);
      setCur(clamped);
    },
    [pages.length, safeCur, isStudio]
  );

  const handleTapSeal = useCallback(() => {
    if (sealCracked) return;
    onUserInteractAudio();
    setSealCracked(true);
    setTimeout(() => {
      setCur(1);
      if (!isStudio) setShowHint(true);
      setTimeout(() => setSealCracked(false), 700);
    }, 420);
  }, [sealCracked, onUserInteractAudio, isStudio]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (rsvpModalOpen) return;
      if (e.key === 'ArrowRight') {
        if (safeCur === 0) handleTapSeal();
        else goPage(safeCur + 1);
      } else if (e.key === 'ArrowLeft') {
        goPage(safeCur - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeCur, goPage, handleTapSeal, rsvpModalOpen]);

  // LiveDemoModal prev/next buttons
  useEffect(() => {
    if (!navRequest) return;
    if (navRequest.dir === 'next') {
      if (safeCur === 0) handleTapSeal();
      else goPage(safeCur + 1, true);
    } else {
      goPage(safeCur - 1, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navRequest]);

  // Studio section focus sync -> smoothly turn flipbook to exact matching page
  useEffect(() => {
    if (!focusRequest || !focusRequest.section) return;
    suppressStudioReverseSync(950);
    const sec = focusRequest.section;

    if (sec === 'hero' || sec === 'names') {
      setCur(0);
      return;
    }
    if (sec === 'family' || sec === 'family-elders' || sec === 'family-hosts' || sec === 'words') {
      setCur(1); // Blessing Mughal Arch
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
      // Jump straight to Wedding page (where Bride & Groom stand prominently!)
      const wedIdx = pages.findIndex(
        (p) => p.kind === 'event' && /wedding|phera|shaadi|varmala/i.test(String(p.event?.name || p.event?.icon || ''))
      );
      setCur(wedIdx >= 0 ? wedIdx : Math.min(2, pages.length - 1));
      return;
    }
    if (sec === 'when_where' || sec === 'details') {
      const wedIdx = pages.findIndex(
        (p) => p.kind === 'event' && /wedding|phera|shaadi|varmala/i.test(String(p.event?.name || p.event?.icon || ''))
      );
      setCur(wedIdx >= 0 ? wedIdx : Math.min(2, pages.length - 1));
      return;
    }
    if (sec === 'event' && typeof focusRequest.eventIndex === 'number') {
      const targetIdx = pages.findIndex((p) => p.kind === 'event' && p.eventIndex === focusRequest.eventIndex);
      if (targetIdx >= 0) {
        setCur(targetIdx);
        return;
      }
    }
    if (sec === 'rsvp') {
      const rsvpIdx = pages.findIndex((p) => p.kind === 'rsvp');
      if (rsvpIdx >= 0) setCur(rsvpIdx);
      return;
    }
    if (sec === 'closing') {
      const tyIdx = pages.findIndex((p) => p.kind === 'thanks');
      if (tyIdx >= 0) setCur(tyIdx);
    }
  }, [focusRequest, pages]);

  const handleStudioSelectSlot = (section: any, slotId?: string, eventIndex?: number) => {
    if (!isStudio) return;
    reportStudioActiveSection(true, { section, slotId, eventIndex });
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
      `Namaste! ${guestName || 'Warm wishes'} (${guestCount}) joyfully confirms presence for ${customState.firstName} ${customState.joiner || '&'} ${customState.secondName}'s Wedding Celebration at ${customState.mainVenue}!`
    );
    setRsvpSent(true);
    if (phoneDigits.length >= 10) {
      window.open(`https://wa.me/${phoneDigits}?text=${msg}`, '_blank', 'noopener,noreferrer');
    }
  };

  const hashtag = useMemo(() => {
    const a = String(customState.firstName || 'Raghav').replace(/\s+/g, '');
    const b = String(customState.secondName || 'Ananya').replace(/\s+/g, '');
    return `#${a}Weds${b}`;
  }, [customState.firstName, customState.secondName]);

  const familyTitle = useMemo(() => {
    if (customState.host && customState.host.trim()) return customState.host.trim();
    return `${customState.firstName} & ${customState.secondName}'s Families`;
  }, [customState.host, customState.firstName, customState.secondName]);

  // Render Bride (ALWAYS LEFT, shorter) and Groom (ALWAYS RIGHT, taller)
  const renderCouple = (
    brideArt: string,
    groomArt: string,
    brideHeightPct: number,
    allowCustom: boolean,
    centered = false
  ) => {
    const useCustomBride = allowCustom && Boolean(customState.bridePhotoUrl);
    const useCustomGroom = allowCustom && Boolean(customState.groomPhotoUrl);
    const anyCustom = useCustomBride || useCustomGroom;
    const baseFrameH = centered ? 38 : 28;
    const brideArchH = Math.round(baseFrameH * 0.9);
    const groomArchH = baseFrameH;

    return (
      <div
        className={`ym6-ppl ${centered ? 'ctr' : ''}`}
        style={
          anyCustom
            ? {
                gap: '3.2cqw',
                paddingLeft: centered ? 0 : '4cqw',
                bottom: centered ? '5%' : '5.5%',
              }
            : undefined
        }
      >
        {/* BRIDE — ALWAYS LEFT & SHORTER */}
        <div
          className="ym6-p"
          onClick={(e) => {
            if (!isStudio) return;
            e.stopPropagation();
            handleStudioSelectSlot('photo', 'bridePhotoUrl');
          }}
          style={{
            cursor: isStudio ? 'pointer' : 'default',
            width: useCustomBride ? `${Math.round(brideArchH * 0.88)}cqw` : undefined,
          }}
        >
          <div className="ym6-bob">
            {useCustomBride ? (
              <div
                className="ym6-custom-arch"
                style={{
                  width: `${Math.round(brideArchH * 0.88)}cqw`,
                  height: `${brideArchH}cqw`,
                  marginBottom: '1.5cqw',
                }}
              >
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
                src={brideArt}
                alt={customState.secondName}
                className="ym6-char"
                style={{ height: `${brideHeightPct}%` }}
              />
            )}
          </div>
        </div>

        {/* GROOM — ALWAYS RIGHT & TALLER */}
        <div
          className="ym6-p"
          onClick={(e) => {
            if (!isStudio) return;
            e.stopPropagation();
            handleStudioSelectSlot('photo', 'groomPhotoUrl');
          }}
          style={{
            cursor: isStudio ? 'pointer' : 'default',
            width: useCustomGroom ? `${Math.round(groomArchH * 0.88)}cqw` : undefined,
            marginLeft: anyCustom ? 0 : undefined,
          }}
        >
          <div className="ym6-bob" style={{ animationDelay: '0.4s' }}>
            {useCustomGroom ? (
              <div
                className="ym6-custom-arch"
                style={{
                  width: `${Math.round(groomArchH * 0.88)}cqw`,
                  height: `${groomArchH}cqw`,
                  marginBottom: '1.5cqw',
                }}
              >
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
              <img src={groomArt} alt={customState.firstName} className="ym6-char" style={{ height: '100%' }} />
            )}
          </div>
        </div>
      </div>
    );
  };

  const innerPagesCount = Math.max(0, pages.length - 1);

  return (
    <div className={`ym6-root ${viewMode === 'phone' ? 'ym6-phone-mode' : 'ym6-laptop-mode'}`}>
      <style dangerouslySetInnerHTML={{ __html: SCOPED_CSS }} />

      <div
        className={`ym6-phone ${safeCur > 0 ? 'opened' : ''}`}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          swipeStartRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          if (!swipeStartRef.current) return;
          const dx = e.clientX - swipeStartRef.current.x;
          const dy = e.clientY - swipeStartRef.current.y;
          swipeStartRef.current = null;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) {
              if (safeCur === 0) handleTapSeal();
              else goPage(safeCur + 1);
            } else if (safeCur > 0) {
              goPage(safeCur - 1);
            }
          }
        }}
      >
        {/* 3D Flipbook Stage */}
        <div className="ym6-stage">
          {pages.map((pg, idx) => {
            const isPast = idx < safeCur;
            const isOn = idx === safeCur;

            return (
              <section
                key={pg.id}
                className={`ym6-page ${isPast ? 'past' : ''} ${isOn ? 'on' : ''}`}
                style={{ zIndex: pages.length - idx }}
              >
                {/* Shared Lakeside Terrace Background */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={LAKESIDE_ASSETS.terraceBg} alt="" className="ym6-bg" />

                {/* ========== PAGE 0: COVER WITH WAX SEAL ========== */}
                {pg.kind === 'cover' && (
                  <>
                    <div className="ym6-gar">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAKESIDE_ASSETS.garlandPinkWhite} alt="" />
                    </div>

                    <div
                      className="ym6-cv-sh"
                      onClick={() => handleStudioSelectSlot('hero')}
                      style={{ cursor: isStudio ? 'pointer' : 'default' }}
                    >
                      ॥ शुभ विवाह ॥
                    </div>

                    <div
                      className="ym6-cv-n"
                      onClick={() => handleStudioSelectSlot('names')}
                      style={{ cursor: isStudio ? 'pointer' : 'default' }}
                    >
                      {customState.firstName} {customState.joiner || '&'} {customState.secondName}
                    </div>

                    <button
                      type="button"
                      className={`ym6-seal-btn ${sealCracked ? 'crack' : ''}`}
                      aria-label="Tap the seal to open the invitation"
                      onClick={handleTapSeal}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAKESIDE_ASSETS.waxSeal} alt="Open Invitation" />
                    </button>

                    <div className="ym6-cv-tap">TAP THE SEAL TO OPEN</div>
                    <div className="ym6-cv-ht">{hashtag}</div>
                  </>
                )}

                {/* ========== PAGE 1: BLESSING TALL MUGHAL ARCH ========== */}
                {pg.kind === 'bless' && (
                  <>
                    <div className="ym6-gar">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAKESIDE_ASSETS.garlandPinkWhite} alt="" />
                    </div>
                    <div className="ym6-cor l">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAKESIDE_ASSETS.cornerRosesLeft} alt="" />
                    </div>
                    <div className="ym6-cor r">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAKESIDE_ASSETS.cornerRosesRight} alt="" />
                    </div>

                    <div
                      className="ym6-arch tall"
                      onClick={() => handleStudioSelectSlot('family')}
                      style={{ cursor: isStudio ? 'pointer' : 'default' }}
                    >
                      <MughalArchSvg />
                      <div className="ym6-rv ym6-g">॥ श्री गणेशाय नमः ॥</div>
                      <div className="ym6-rv ym6-x" style={{ maxWidth: '92%' }}>
                        {customState.message ||
                          'With immense joy in our hearts, our families invite you to join us in celebrating the wedding of'}
                      </div>
                      <div className="ym6-rv ym6-n" style={{ marginTop: '1.5cqw' }}>
                        {customState.firstName}
                      </div>
                      {customState.groomParents ? (
                        <div className="ym6-rv ym6-x">{customState.groomParents}</div>
                      ) : null}
                      <div className="ym6-rv ym6-x" style={{ margin: '0.4cqw 0' }}>
                        {customState.joiner && customState.joiner !== '&' ? customState.joiner : 'with'}
                      </div>
                      <div className="ym6-rv ym6-n">{customState.secondName}</div>
                      {customState.brideParents ? (
                        <div className="ym6-rv ym6-x">{customState.brideParents}</div>
                      ) : null}
                      {customState.eldersBlessing ? (
                        <div
                          className="ym6-rv ym6-s"
                          style={{ marginTop: '2.2cqw', letterSpacing: '0.12em', fontSize: '2.1cqw', lineHeight: 1.4 }}
                        >
                          {customState.eldersBlessing}
                        </div>
                      ) : null}
                    </div>
                  </>
                )}

                {/* ========== PAGES 2..N+1: CEREMONY MUGHAL ARCH + BRIDE(L)/GROOM(R) + EASEL ========== */}
                {pg.kind === 'event' && pg.event && pg.theme && (() => {
                  const { place, city } = splitVenueAndCity(pg.event.venue || customState.mainVenue, customState.mainCity);
                  return (
                    <>
                      <div className="ym6-gar">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={pg.theme.garland} alt="" />
                      </div>
                      <div className="ym6-cor l">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={pg.theme.cornerL} alt="" />
                      </div>
                      <div className="ym6-cor r">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={pg.theme.cornerR} alt="" />
                      </div>

                      <div
                        className="ym6-arch"
                        onClick={() => handleStudioSelectSlot('event', undefined, pg.eventIndex)}
                        style={{ cursor: isStudio ? 'pointer' : 'default' }}
                      >
                        <MughalArchSvg />
                        <div className="ym6-rv ym6-t">{pg.event.name}</div>
                        <div className="ym6-rv ym6-d">{pg.event.date || customState.mainDate}</div>
                        {pg.theme.subLabel ? <div className="ym6-rv ym6-s">{pg.theme.subLabel}</div> : null}
                        {pg.event.time ? (
                          <div className="ym6-rv ym6-m">{formatTimeOnwards(pg.event.time)}</div>
                        ) : null}
                        <div className="ym6-rv ym6-v">{place}</div>
                        {city ? <div className="ym6-rv ym6-a">{city}</div> : null}
                        <button
                          type="button"
                          className="ym6-rv ym6-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDirections(pg.event?.venue);
                          }}
                        >
                          GET DIRECTIONS
                        </button>
                      </div>

                      {/* Bride (LEFT, shorter) + Groom (RIGHT, taller) */}
                      {renderCouple(
                        pg.theme.brideArt,
                        pg.theme.groomArt,
                        pg.theme.brideHeightPct,
                        Boolean(pg.theme.allowCustomCouple),
                        false
                      )}

                      {/* Wooden Easel on Bottom Right with Kalam Shayari */}
                      <div className="ym6-easel">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={LAKESIDE_ASSETS.easelCard} alt="" />
                        <div className="ym6-easel-card">
                          <span className="ym6-cp">{pg.theme.shayari[0]}</span>
                          <span className="ym6-cp">{pg.theme.shayari[1]}</span>
                        </div>
                      </div>
                    </>
                  );
                })()}

                {/* ========== RSVP / AWAITING YOUR PRESENCE TALL MUGHAL ARCH ========== */}
                {pg.kind === 'rsvp' && (
                  <>
                    <div className="ym6-gar">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAKESIDE_ASSETS.garlandPeachDrapes} alt="" />
                    </div>
                    <div className="ym6-cor l">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAKESIDE_ASSETS.cornerRosesLeft} alt="" />
                    </div>
                    <div className="ym6-cor r">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAKESIDE_ASSETS.cornerRosesRight} alt="" />
                    </div>

                    <div
                      className="ym6-arch tall"
                      onClick={() => handleStudioSelectSlot('rsvp')}
                      style={{ cursor: isStudio ? 'pointer' : 'default' }}
                    >
                      <MughalArchSvg />
                      <div className="ym6-rv ym6-n2">
                        Awaiting Your
                        <br />
                        Presence
                      </div>
                      <div className="ym6-rv ym6-g" style={{ marginTop: '1cqw' }}>
                        {familyTitle.toUpperCase()}
                      </div>
                      {customState.rsvp ? (
                        <div className="ym6-rv ym6-m" style={{ marginTop: '1cqw' }}>
                          Contact: {customState.rsvp}
                        </div>
                      ) : null}
                      {customState.littleOnes ? (
                        <div className="ym6-rv ym6-x" style={{ marginTop: '2.2cqw', maxWidth: '88%' }}>
                          {customState.littleOnes}
                        </div>
                      ) : null}
                      <button
                        type="button"
                        className="ym6-rv ym6-btn"
                        style={{ marginTop: '3.2cqw' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setRsvpModalOpen(true);
                        }}
                      >
                        {ui.replyInvitation ? ui.replyInvitation.toUpperCase() : 'RSVP NOW'}
                      </button>
                    </div>
                  </>
                )}

                {/* ========== FINAL PAGE: THANK YOU OPEN SKY + LARGE CENTERED NAMASTE COUPLE ========== */}
                {pg.kind === 'thanks' && (
                  <>
                    <div className="ym6-gar">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAKESIDE_ASSETS.garlandPinkWhite} alt="" />
                    </div>
                    <div className="ym6-cor l">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAKESIDE_ASSETS.cornerRosesLeft} alt="" />
                    </div>
                    <div className="ym6-cor r">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAKESIDE_ASSETS.cornerRosesRight} alt="" />
                    </div>

                    <div
                      className="ym6-ty-sky"
                      onClick={() => handleStudioSelectSlot('closing')}
                      style={{ cursor: isStudio ? 'pointer' : 'default' }}
                    >
                      <div className="ym6-g">॥ शुभमस्तु ॥</div>
                      <div className="ym6-t" style={{ marginBottom: '1cqw' }}>
                        {customState.closingHeading && !/presence.*blessing/i.test(customState.closingHeading)
                          ? customState.closingHeading
                          : 'THANK YOU'}
                      </div>
                      <div className="ym6-x">
                        {customState.closingNote || 'for blessing our new beginning'}
                      </div>
                      <div className="ym6-x">
                        With love, {customState.firstName} {customState.joiner || '&'} {customState.secondName}
                      </div>
                      <div className="ym6-n3">{hashtag}</div>
                    </div>

                    {/* Large Centered Namaste Couple: Bride Left (90%) + Groom Right (100%) */}
                    {renderCouple(
                      LAKESIDE_ASSETS.thankyouBride,
                      LAKESIDE_ASSETS.thankyouGroom,
                      90,
                      true,
                      true
                    )}
                  </>
                )}
              </section>
            );
          })}
        </div>

        {/* Continuous Ambient FX: 16 Falling Petals + 3 Fluttering Butterflies */}
        <div className="ym6-fx">
          {PETALS.map((p) => (
            <i
              key={`pt-${p.id}`}
              className="ym6-petal"
              style={
                {
                  left: `${p.left}%`,
                  width: `${p.size}cqw`,
                  height: `${p.size * 1.4}cqw`,
                  background: p.color,
                  '--d': `${p.dur}s`,
                  animationDelay: `${p.delay}s`,
                } as React.CSSProperties
              }
            />
          ))}
          {BUTTERFLIES.map((bf) => (
            <div
              key={`bf-${bf.id}`}
              className="ym6-bfly"
              style={{
                animation: `${bf.anim} ${bf.dur} ease-in-out ${bf.delay} infinite`,
              }}
            >
              <svg viewBox="0 0 36 28" aria-hidden="true">
                <path
                  d="M18 14C12 4 2 4 3 13c1 6 9 7 15 2zM18 14c6-10 16-10 15-1-1 6-9 7-15 2zM18 15c-4 3-10 9-5 11 4 2 6-5 5-11zM18 15c4 3 10 9 5 11-4 2-6-5-5-11z"
                  fill={bf.color}
                />
                <ellipse cx="18" cy="15" rx="1.2" ry="6" fill="#4a1e2e" />
              </svg>
            </div>
          ))}
        </div>

        {/* Flipbook Top Navigation Arrows (Burgundy Circles with Gold Border) */}
        <button
          type="button"
          className={`ym6-arrow prev ${safeCur <= 1 ? 'hid' : ''}`}
          aria-label="Previous page"
          onClick={() => goPage(safeCur - 1)}
        >
          ‹
        </button>
        <button
          type="button"
          className={`ym6-arrow next ${safeCur === 0 || safeCur >= pages.length - 1 ? 'hid' : ''}`}
          aria-label="Next page"
          onClick={() => goPage(safeCur + 1)}
        >
          ›
        </button>

        {/* Music Equalizer Toggle Button (Tum Prem Ho) */}
        <button
          type="button"
          className="ym6-mus"
          aria-label="Toggle music"
          onClick={onToggleSound}
        >
          <span className={`ym6-eq ${!isMuted && isPlaying ? 'mon' : ''}`}>
            <i />
            <i />
            <i />
          </span>
        </button>

        {/* Bottom Pagination Dots (Inner Pages 1..N) */}
        <div className={`ym6-dots ${safeCur === 0 ? 'hid' : ''}`}>
          {Array.from({ length: innerPagesCount }, (_, i) => {
            const pageIdx = i + 1;
            return (
              <button
                key={`dot-${pageIdx}`}
                type="button"
                aria-label={`Go to page ${pageIdx}`}
                className={`ym6-dot ${safeCur === pageIdx ? 'act' : ''}`}
                onClick={() => goPage(pageIdx)}
              />
            );
          })}
        </div>

        {/* 6s Onboarding Hint on Page 1 */}
        {showHint && safeCur === 1 && (
          <div className="ym6-hint">Swipe, or tap the arrow, to turn the page</div>
        )}

        {/* Bottom-Right Decorative Page Curl */}
        <div
          className={`ym6-curl ${safeCur === 0 || safeCur >= pages.length - 1 ? 'hid' : ''}`}
          onClick={() => goPage(safeCur + 1)}
          title="Next page"
        />

        {/* Quick WhatsApp RSVP Modal */}
        {rsvpModalOpen && (
          <div
            onClick={() => setRsvpModalOpen(false)}
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 80,
              background: 'rgba(23, 18, 15, 0.72)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '6cqw',
              backdropFilter: 'blur(5px)',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '340px',
                background: '#fffbe8',
                borderRadius: '18px',
                border: '1.5px solid #c9a24b',
                padding: '20px',
                textAlign: 'center',
                boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
              }}
            >
              <div style={{ font: '600 20px "Cinzel", serif', color: '#7a2a3f', marginBottom: '6px' }}>
                RSVP Confirmation
              </div>
              <p style={{ font: 'italic 500 15px "Cormorant Garamond", serif', color: '#5a2a35', marginBottom: '14px' }}>
                Confirm your presence for {customState.firstName} {customState.joiner || '&'} {customState.secondName}&apos;s wedding
              </p>
              {rsvpSent ? (
                <div style={{ padding: '12px', borderRadius: '10px', background: '#eef7f0', color: '#276738', fontSize: '14px', fontWeight: 600 }}>
                  Thank you! We joyfully look forward to celebrating with you.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Your Name & Family"
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #c9a24b',
                      background: '#fff',
                      font: '500 15px "Cormorant Garamond", serif',
                    }}
                  />
                  <input
                    type="text"
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value)}
                    placeholder="Number of Guests (e.g. 2 Guests)"
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #c9a24b',
                      background: '#fff',
                      font: '500 15px "Cormorant Garamond", serif',
                    }}
                  />
                  <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                    <button
                      type="button"
                      onClick={submitRsvpWhatsApp}
                      style={{
                        flex: 1,
                        padding: '10px',
                        borderRadius: '10px',
                        background: 'linear-gradient(#d9b86a, #a57d34)',
                        color: '#fff',
                        font: '600 12px "Cinzel", serif',
                        letterSpacing: '0.08em',
                      }}
                    >
                      CONFIRM
                    </button>
                    <button
                      type="button"
                      onClick={() => setRsvpModalOpen(false)}
                      style={{
                        padding: '10px 14px',
                        borderRadius: '10px',
                        background: '#fff',
                        color: '#7a2a3f',
                        border: '1px solid #c9a24b',
                        font: '600 12px "Cinzel", serif',
                      }}
                    >
                      CLOSE
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
