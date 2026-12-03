'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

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

const SCENE_ASSETS = {
  gate: '/template-02-mobile/gate_silk.png',
  bow: '/template-02-mobile/gate_bow.png',
  cover: '/template-02-mobile/cover_card.png',
  s03: '/template-02-mobile/s03_blessing.png',
  s04: '/template-02-mobile/s04_names.png',
  s05: '/template-02-mobile/s05_terrace.png',
  s06: '/template-02-mobile/s06_haldi.png',
  s07: '/template-02-mobile/s07_mehendi.png',
  s08: '/template-02-mobile/s08_sangeet.png',
  s09: '/template-02-mobile/s09_wedding.png',
  s10: '/template-02-mobile/s10_reception.png',
  s11: '/template-02-mobile/s11_closing.png',
  oval: '/template-02-mobile/mehendi_oval.jpg',
  toran: '/template-02-mobile/toran.png',
  paper: '/template-02-mobile/paper_texture.jpg',
};

const EVENT_SCENE_BY_ICON = {
  haldi: SCENE_ASSETS.s06,
  mehendi: SCENE_ASSETS.s07,
  sangeet: SCENE_ASSETS.s08,
  wedding: SCENE_ASSETS.s09,
  reception: SCENE_ASSETS.s10,
};

const EVENT_SCENE_CYCLE = [
  SCENE_ASSETS.s06,
  SCENE_ASSETS.s07,
  SCENE_ASSETS.s08,
  SCENE_ASSETS.s09,
  SCENE_ASSETS.s10,
];

const PETAL_COLORS = ['#e5497f', '#f06292', '#f59e0b', '#fbd34b', '#f7b6c8'];

function parseDateSafe(dateStr, timeStr, fallbackIso) {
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
    if (m && MONTH_INDEX[m[2].toLowerCase()] !== undefined) {
      const month = MONTH_INDEX[m[2].toLowerCase()];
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

function formatDateHeading(dateObj, fallbackStr) {
  if (fallbackStr && String(fallbackStr).trim()) return String(fallbackStr).trim();
  return `${WEEKDAYS[dateObj.getDay()]}, ${dateObj.getDate()} ${MONTHS[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
}

function formatShortDate(dateObj, fallbackStr) {
  if (dateObj && !Number.isNaN(dateObj.getTime())) {
    return `${dateObj.getDate()} ${MONTHS[dateObj.getMonth()].slice(0, 3)}`;
  }
  return String(fallbackStr || '').split(',').slice(-1)[0]?.trim() || 'TBD';
}

function formatPlace(venue, city) {
  const v = String(venue || '').trim();
  const c = String(city || '').trim();
  if (!v) return c;
  if (!c) return v;
  if (v.toLowerCase().includes(c.toLowerCase())) return v;
  const cityHead = c.split(',')[0].trim().toLowerCase();
  if (cityHead && v.toLowerCase().includes(cityHead)) return v;
  return `${v}, ${c}`;
}

function daysUntil(dateObj) {
  if (!dateObj || Number.isNaN(dateObj.getTime())) return 0;
  return Math.max(0, Math.ceil((dateObj.getTime() - Date.now()) / 864e5));
}

function makeMonogram(a, b, joiner) {
  const ia = String(a || 'A').trim().charAt(0).toUpperCase() || 'A';
  const ib = String(b || 'S').trim().charAt(0).toUpperCase() || 'S';
  const j = String(joiner || '&').trim() || '&';
  return `${ia} ${j} ${ib}`;
}

const SCOPED_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&display=swap');

html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  overflow: hidden !important;
  scrollbar-width: none !important;
  -ms-overflow-style: none !important;
}
html::-webkit-scrollbar, body::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}

#ugs-root {
  --ugs-pk: #b3245f;
  --ugs-or: #e8962e;
  --ugs-gd: #c9a24b;
  --ugs-cr: #fbf6ec;
  --ugs-pl: #3a1f2b;
  --ugs-tl: #3fa7a3;
  --ugs-sans: 'Baloo 2', system-ui, -apple-system, sans-serif;
  --ugs-serif: 'Cormorant Garamond', Georgia, serif;
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  background: radial-gradient(circle at 50% 40%, #4a2a3a, #1d0f18);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-family: var(--ugs-sans);
  color: var(--ugs-pl);
}

#ugs-root button {
  font: inherit;
  color: inherit;
  border: 0;
  background: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

#ugs-stage {
  position: relative;
  width: 100%;
  max-width: 480px;
  height: 100%;
  margin: 0 auto;
  overflow: hidden;
  container-type: size;
  background: #f4c9cf;
  box-shadow: 0 20px 80px rgba(0, 0, 0, 0.55);
  user-select: none;
  isolation: isolate;
}

.ugs-scr {
  position: absolute;
  inset: 0;
}

.ugs-hid {
  display: none !important;
}

@keyframes ugsRise {
  from { opacity: 0; filter: blur(6px); transform: translateY(12px); }
  to { opacity: 1; filter: none; transform: none; }
}

@keyframes ugsFall {
  from { transform: translate(0, 0) rotate(0deg); opacity: 0.9; }
  to { transform: translate(var(--x), 115cqh) rotate(540deg); opacity: 0.85; }
}

@keyframes ugsBurst {
  0% { transform: translate(0, 0) rotate(0deg) scale(0.8); opacity: 1; }
  85% { opacity: 0.95; }
  100% { transform: translate(var(--x), 112cqh) rotate(620deg) scale(1.05); opacity: 0; }
}

@keyframes ugsSway {
  0%, 100% { transform: translateX(-50%) rotate(0deg); }
  50% { transform: translateX(-50%) rotate(-4deg); }
}

@keyframes ugsPulse {
  0%, 100% { opacity: 0.95; }
  50% { opacity: 0.48; }
}

@keyframes ugsKb {
  from { transform: scale(1); }
  to { transform: scale(1.06); }
}

@keyframes ugsEq {
  from { height: 28%; }
  to { height: 100%; }
}

.ugs-petal {
  position: absolute;
  top: -24px;
  border-radius: 50% 0 50% 0;
  pointer-events: none;
  z-index: 30;
  animation: ugsFall var(--d) linear infinite;
}
.ugs-petal.burst {
  animation: ugsBurst var(--d) cubic-bezier(.22,.7,.4,1) forwards;
}

/* ==================== GATE ==================== */
#ugs-gate {
  z-index: 12;
  background-color: #d85a5e;
  background-size: cover;
  background-position: center;
  transition: transform 1.45s cubic-bezier(.7, 0, .2, 1) .35s, opacity .4s ease 1.4s;
  cursor: pointer;
}
#ugs-gate.open {
  transform: translateY(-104%);
  pointer-events: none;
}

.ugs-bow-btn {
  position: absolute;
  left: 50%;
  top: 21%;
  width: 44cqw;
  max-width: 195px;
  transform: translateX(-50%);
  cursor: pointer;
  z-index: 4;
  filter: drop-shadow(0 8px 14px rgba(32, 10, 18, 0.38));
  animation: ugsSway 3s ease-in-out infinite;
  transition: transform .6s ease, opacity .55s ease;
}
.ugs-bow-btn img {
  width: 100%;
  height: auto;
  display: block;
  pointer-events: none;
}
#ugs-gate.open .ugs-bow-btn {
  transform: translateX(-50%) scale(1.48) rotate(12deg);
  opacity: 0;
  animation: none;
}
.ugs-root-studio .ugs-bow-btn {
  top: 19%;
  width: 39cqw;
}

.ugs-gtxt {
  position: absolute;
  left: 6cqw;
  right: 6cqw;
  top: 46%;
  text-align: center;
  color: var(--ugs-pl);
  text-shadow: 0 1px 10px rgba(255, 248, 238, 0.92), 0 0 18px rgba(255, 244, 224, 0.85);
  z-index: 4;
  transition: opacity .45s ease;
}
.ugs-root-studio .ugs-gtxt {
  top: 44.5%;
}
#ugs-gate.open .ugs-gtxt {
  opacity: 0;
}

.ugs-gtxt::before {
  content: "";
  position: absolute;
  inset: -4cqw -2cqw -3cqw;
  border-radius: 6cqw;
  background: radial-gradient(ellipse at center, rgba(255, 248, 236, 0.72) 0%, rgba(255, 244, 224, 0.42) 55%, rgba(255, 244, 224, 0) 80%);
  z-index: -1;
  pointer-events: none;
}

.ugs-mono {
  width: 15cqw;
  height: 15cqw;
  margin: 0 auto 2cqw;
  border-radius: 50%;
  background: rgba(255, 250, 242, 0.78);
  border: 1.5px solid rgba(179, 36, 95, 0.45);
  display: grid;
  place-items: center;
  font: 600 4.4cqw var(--ugs-serif);
  letter-spacing: 0.06em;
  color: var(--ugs-pl);
  backdrop-filter: blur(4px);
}
.ugs-gnm {
  font: 700 3.7cqw/1.2 var(--ugs-sans);
  letter-spacing: 0.28em;
  color: var(--ugs-pl);
  text-transform: uppercase;
}
.ugs-cd {
  display: flex;
  justify-content: center;
  gap: 4.5cqw;
  margin: 3.5cqw 0 2.5cqw;
}
.ugs-cd div {
  font: 700 7.2cqw/1 var(--ugs-serif);
  min-width: 12cqw;
  color: var(--ugs-pl);
}
.ugs-cd small {
  display: block;
  font: 600 2.2cqw/1.2 var(--ugs-sans);
  letter-spacing: 0.14em;
  margin-top: 1cqw;
  color: #6b2944;
}
.ugs-hint {
  font: 600 3.6cqw/1.3 var(--ugs-sans);
  letter-spacing: 0.06em;
  color: var(--ugs-pk);
  animation: ugsPulse 2s ease-in-out infinite;
}
.ugs-glinks {
  display: flex;
  justify-content: center;
  gap: 5cqw;
  margin-top: 3.5cqw;
  font: 600 3cqw var(--ugs-sans);
  color: var(--ugs-pl);
}
.ugs-glinks button {
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* ==================== COVER ==================== */
#ugs-cover {
  z-index: 4;
  background: #f4c9cf;
}
.ugs-cover-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center bottom;
  display: block;
}
.ugs-cover-ring {
  position: absolute;
  inset: 3cqw;
  border: 1.5px solid var(--ugs-gd);
  border-radius: 6cqw;
  pointer-events: none;
  box-shadow: inset 0 0 0 4px rgba(201, 162, 75, 0.25);
  z-index: 2;
}
.ugs-cover-txt {
  position: absolute;
  left: 7cqw;
  right: 7cqw;
  top: 25%;
  text-align: center;
  z-index: 3;
}
.ugs-root-studio .ugs-cover-txt {
  top: 24%;
}
.ugs-cover-txt > * {
  opacity: 0;
  animation: none;
}
.ugs-cover-txt.go > * {
  animation: ugsRise 0.85s ease forwards;
}
.ugs-cover-txt.go > :nth-child(2) { animation-delay: .18s; }
.ugs-cover-txt.go > :nth-child(3) { animation-delay: .36s; }
.ugs-cover-txt.go > :nth-child(4) { animation-delay: .54s; }
.ugs-cover-txt.go > :nth-child(5) { animation-delay: .72s; }

.ugs-cover-eyebrow {
  font: 600 3.1cqw/1.3 var(--ugs-sans);
  color: var(--ugs-pk);
  display: block;
  letter-spacing: 0.14em;
}
.ugs-cover-h1 {
  font: 700 13.5cqw/0.96 var(--ugs-sans);
  margin: 1.8cqw 0 1.4cqw;
  color: var(--ugs-pl);
  word-break: break-word;
}
.ugs-cover-h1.long {
  font-size: 10.6cqw;
}
.ugs-cover-h1 i {
  display: block;
  font: italic 600 5.8cqw/1.15 var(--ugs-serif);
  color: var(--ugs-pk);
}
.ugs-cover-sub {
  font: 500 3.5cqw/1.35 var(--ugs-sans);
  color: #5a3a46;
}
.ugs-pill {
  display: inline-block;
  margin: 2.2cqw 0 1.6cqw;
  padding: 1.6cqw 5cqw;
  border: 1px solid var(--ugs-gd);
  border-radius: 5cqw;
  background: rgba(251, 246, 236, 0.84);
  font: 600 3.2cqw/1.2 var(--ugs-sans);
  letter-spacing: 0.12em;
  color: var(--ugs-pl);
}
.ugs-cover-venue {
  font: 500 3.4cqw/1.3 var(--ugs-sans);
  color: #5a3a46;
}

.ugs-cont-btn {
  position: absolute;
  left: 50%;
  bottom: 4.6%;
  transform: translateX(-50%);
  padding: 2.1cqw 5.5cqw;
  border-radius: 5cqw;
  border: 1px solid rgba(201, 162, 75, 0.5) !important;
  background: rgba(58, 31, 43, 0.92) !important;
  backdrop-filter: blur(4px);
  color: #fff !important;
  font: 600 3cqw/1 var(--ugs-sans);
  letter-spacing: 0.16em;
  z-index: 4;
  box-shadow: 0 4px 16px rgba(30, 12, 20, 0.35);
}

/* ==================== STORY ==================== */
#ugs-story {
  z-index: 6;
  background: #22131c;
}
.ugs-bg-layer {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.9s ease;
}
.ugs-bg-layer.on {
  opacity: 1;
}
.ugs-bg-layer img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  animation: ugsKb 14s ease-out forwards;
}

#ugs-bars {
  position: absolute;
  top: 2.5cqw;
  left: 3cqw;
  right: 3cqw;
  display: flex;
  gap: 0.9cqw;
  z-index: 20;
}
.ugs-root-studio #ugs-bars {
  top: 28px;
}
#ugs-bars .ugs-b {
  flex: 1;
  height: 3.5px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.45);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
  overflow: hidden;
  cursor: pointer;
}
#ugs-bars .ugs-b i {
  display: block;
  height: 100%;
  width: 0;
  background: linear-gradient(90deg, #f3d280, var(--ugs-gd));
}
#ugs-bars .ugs-b.done i {
  width: 100%;
}

#ugs-ic {
  position: absolute;
  top: 5.8cqw;
  right: 3cqw;
  display: flex;
  gap: 2.2cqw;
  z-index: 20;
}
.ugs-root-studio #ugs-ic {
  top: 38px;
}
#ugs-ic button {
  width: 9.2cqw;
  height: 9.2cqw;
  border-radius: 50%;
  background: rgba(58, 31, 43, 0.68);
  color: #fff;
  display: grid;
  place-items: center;
  backdrop-filter: blur(4px);
  font-size: 3.4cqw;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.24);
}
.ugs-eq {
  display: flex;
  gap: 2px;
  align-items: flex-end;
  height: 3.8cqw;
}
.ugs-eq i {
  width: 1cqw;
  background: #fff;
  height: 32%;
  border-radius: 1px;
}
.ugs-mu-on .ugs-eq i {
  animation: ugsEq 0.75s ease-in-out infinite alternate;
}
.ugs-mu-on .ugs-eq i:nth-child(2) { animation-delay: .18s; }
.ugs-mu-on .ugs-eq i:nth-child(3) { animation-delay: .36s; }

.ugs-txt {
  position: absolute;
  left: 0;
  right: 0;
  text-align: center;
  padding: 0 7cqw;
  z-index: 12;
  pointer-events: none;
}
.ugs-txt > * {
  display: block;
  animation: ugsRise 0.8s ease both;
}
.ugs-txt > :nth-child(2) { animation-delay: .18s; }
.ugs-txt > :nth-child(3) { animation-delay: .34s; }
.ugs-txt > :nth-child(4) { animation-delay: .50s; }
.ugs-txt > :nth-child(5) { animation-delay: .66s; }
.ugs-txt > :nth-child(6) { animation-delay: .82s; }

.ugs-zone-top { top: 13.5%; }
.ugs-root-studio .ugs-zone-top { top: 14.5%; }
.ugs-zone-mid { top: 37%; }
.ugs-zone-bot {
  bottom: 13.5cqw;
}
.ugs-zone-bot::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: -10cqw;
  bottom: -16cqw;
  background: linear-gradient(rgba(251, 232, 220, 0), rgba(251, 232, 220, 0.94) 30%);
  z-index: -1;
  pointer-events: none;
}

.ugs-txt small {
  font: 700 3cqw/1.5 var(--ugs-sans);
  letter-spacing: 0.18em;
  color: var(--ugs-pk);
  text-transform: uppercase;
}
.ugs-txt h1 {
  font: 700 13.5cqw/0.95 var(--ugs-sans);
  margin: 1.8cqw 0;
  color: var(--ugs-pl);
  word-break: break-word;
}
.ugs-txt.xl h1 {
  font-size: 17.5cqw;
}
.ugs-txt.xl h1.long {
  font-size: 13.5cqw;
}
.ugs-txt h1 i {
  display: block;
  font: italic 600 5.8cqw/1.15 var(--ugs-serif);
  color: var(--ugs-pk);
}
.ugs-txt h2 {
  font: 700 11cqw/1.05 var(--ugs-sans);
  color: var(--ugs-pl);
}
.ugs-txt b {
  font: 700 4.8cqw/1.35 var(--ugs-sans);
  color: var(--ugs-pl);
}
.ugs-txt p {
  font: 500 4.3cqw/1.45 var(--ugs-sans);
  color: var(--ugs-pl);
}
.ugs-txt p em {
  font: italic 600 4.3cqw var(--ugs-serif);
}

.ugs-zone-bot small {
  display: inline-block;
  margin-bottom: 1.2cqw;
  padding: 0.7cqw 3.2cqw;
  border-radius: 4cqw;
  background: #fffaf2;
  border: 1px solid var(--ugs-gd);
  color: #9c1c52;
  font-size: 2.9cqw;
  font-weight: 700;
  line-height: 1.4;
  box-shadow: 0 2px 8px rgba(58, 31, 43, 0.14);
}
.ugs-zone-bot h2 {
  font-size: 8.6cqw;
  line-height: 1;
}
.ugs-zone-bot b {
  font-size: 4cqw;
  line-height: 1.3;
  margin-top: 0.8cqw;
}
.ugs-zone-bot p {
  font-size: 3.5cqw;
  line-height: 1.35;
}
.ugs-dots {
  width: 10cqw;
  margin: 1.6cqw auto;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--ugs-gd), transparent);
  position: relative;
}
.ugs-dots::after {
  content: "";
  position: absolute;
  left: 50%;
  top: -1cqw;
  width: 2cqw;
  height: 2cqw;
  background: var(--ugs-gd);
  transform: translateX(-50%) rotate(45deg);
}
.ugs-zone-bot .ugs-dots {
  margin: 1cqw auto;
}

.ugs-ev-photo-pill {
  display: inline-block;
  width: 18cqw;
  height: 18cqw;
  margin: 0 auto 1.4cqw;
  border-radius: 50% 50% 10px 10px;
  border: 2px solid var(--ugs-gd);
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(58, 31, 43, 0.22);
}
.ugs-ev-photo-pill img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.ugs-dir {
  position: absolute;
  left: 50%;
  bottom: 3.2cqw;
  transform: translateX(-50%);
  z-index: 15;
  display: inline-flex;
  align-items: center;
  gap: 2cqw;
  padding: 1.9cqw 4.6cqw;
  border-radius: 6cqw;
  background: rgba(58, 31, 43, 0.84) !important;
  backdrop-filter: blur(4px);
  font: 600 3.1cqw var(--ugs-sans);
  color: #fff !important;
  white-space: nowrap;
  text-decoration: none;
  box-shadow: 0 4px 14px rgba(24, 10, 16, 0.35);
}

.ugs-gold-btn {
  display: inline-block !important;
  pointer-events: auto;
  margin: 4.5cqw auto 0;
  padding: 2.8cqw 6.8cqw !important;
  border-radius: 6cqw !important;
  background: var(--ugs-gd) !important;
  font: 700 4cqw/1.2 var(--ugs-sans) !important;
  color: var(--ugs-pl) !important;
  box-shadow: 0 6px 18px rgba(201, 162, 75, 0.55);
}

/* Desktop side nav arrows when full window opens mobile view */
#ugs-root .ugs-nav {
  display: none;
  position: fixed;
  top: 50%;
  transform: translateY(-50%);
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(58, 31, 43, 0.86);
  color: #fff;
  font-size: 20px;
  z-index: 40;
  place-items: center;
}
#ugs-pv { left: calc(50% - min(100dvh * 9 / 32, 240px) - 58px); }
#ugs-nx { right: calc(50% - min(100dvh * 9 / 32, 240px) - 58px); }
@media (min-width: 700px) {
  #ugs-root .ugs-nav.show { display: grid; }
}

/* ==================== INVITE SHEET ==================== */
#ugs-inv {
  position: absolute;
  inset: 0;
  z-index: 25;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
  background-color: #fbf6ec;
  background-size: cover;
  background-position: center;
  padding: 0 4cqw 7cqw;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.65s ease;
}
#ugs-inv::-webkit-scrollbar { display: none; }
#ugs-inv.on {
  opacity: 1;
  pointer-events: auto;
}
.ugs-toran {
  width: calc(100% + 8cqw);
  margin: 0 -4cqw;
  height: auto;
  display: block;
  pointer-events: none;
}
.ugs-root-studio #ugs-inv .ugs-toran {
  margin-top: 14px;
}

.ugs-inv-wrap {
  max-width: 100%;
  margin: 4cqw auto 0;
  display: flex;
  flex-direction: column;
  gap: 5cqw;
  align-items: center;
  position: relative;
  z-index: 2;
}
.ugs-oval-svg {
  width: 52cqw;
  max-width: 220px;
  height: auto;
  display: block;
  filter: drop-shadow(0 10px 16px rgba(58, 31, 43, 0.22));
  animation: ugsRise 1s ease .15s both;
}
.ugs-inv-card {
  width: 100%;
  padding: 11cqw 5.5cqw 7cqw;
  text-align: center;
  background: rgba(255, 250, 245, 0.96);
  border: 1px solid var(--ugs-gd);
  border-radius: 50% 50% 20px 20px / 96px 96px 20px 20px;
  position: relative;
  outline: 1px solid var(--ugs-gd);
  outline-offset: -8px;
  box-shadow: 0 12px 34px rgba(58, 31, 43, 0.14);
  animation: ugsRise 1s ease .3s both;
}
.ugs-inv-card small {
  font: 600 2.7cqw/1.4 var(--ugs-sans);
  letter-spacing: 0.24em;
  color: #6b3b4d;
  text-transform: uppercase;
  display: block;
}
.ugs-inv-card h3 {
  font: 600 13cqw/1.06 var(--ugs-serif);
  margin: 2.5cqw 0 2cqw;
  color: var(--ugs-pl);
  font-variant-numeric: lining-nums;
  word-break: break-word;
}
.ugs-inv-card h3.long {
  font-size: 10.2cqw;
}
.ugs-inv-card h3 i {
  display: block;
  font-size: 0.52em;
  line-height: 1.1;
  margin: 1.2cqw 0;
  color: var(--ugs-pk);
}
.ugs-inv-msg {
  font: 500 3.7cqw/1.55 var(--ugs-sans);
  color: #5a3a46;
}
.ugs-inv-parents {
  margin-top: 2cqw;
  font: 500 3.1cqw/1.45 var(--ugs-sans);
  color: #7c4b5d;
}
.ugs-inv-dt {
  margin: 3.5cqw 0;
  padding: 2cqw;
  border-block: 1px solid var(--ugs-gd);
  font: 600 4.6cqw/1.2 var(--ugs-serif);
  color: var(--ugs-pl);
  font-variant-numeric: lining-nums;
}
.ugs-inv-venue {
  font: 600 3.6cqw/1.4 var(--ugs-sans);
  color: #5a3a46;
}
.ugs-evl {
  margin: 4cqw 0 1cqw;
  text-align: left;
  display: grid;
  gap: 2.2cqw;
}
.ugs-ev-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 3cqw;
  padding: 2.2cqw 3.2cqw;
  border-radius: 10px;
  background: #f6e9d6;
  font: 500 3.1cqw/1.35 var(--ugs-sans);
  color: var(--ugs-pl);
  text-decoration: none;
}
.ugs-ev-row b {
  font-family: var(--ugs-serif);
  font-size: 4.8cqw;
  font-variant-numeric: lining-nums;
  color: var(--ugs-pl);
  flex-shrink: 0;
}
.ugs-ev-row span {
  text-align: right;
  line-height: 1.3;
  color: #5a3a46;
}
.ugs-replay-btn {
  display: block;
  margin: 5cqw auto 2cqw;
  text-decoration: underline !important;
  text-underline-offset: 4px;
  font: 600 3.3cqw var(--ugs-sans) !important;
  color: #6b3b4d !important;
}

@media (prefers-reduced-motion: reduce) {
  #ugs-root * {
    animation-duration: .01s !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01s !important;
  }
  .ugs-petal { display: none; }
}
`;

export default function UdaipurGouacheMobileCard({
  customState,
  isStudio = false,
  isMuted = true,
  onToggleSound,
  onInteraction,
  focusRequest,
  navRequest,
}) {
  const [screen, setScreen] = useState('gate'); // 'gate' | 'cover' | 'story' | 'inv'
  const [gateOpen, setGateOpen] = useState(false);
  const [gateHidden, setGateHidden] = useState(false);
  const [coverTextGo, setCoverTextGo] = useState(false);
  const [step, setStep] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [paused, setPaused] = useState(false);
  const [burstPetals, setBurstPetals] = useState([]);

  const pointerHoldRef = useRef(null);
  const heldRef = useRef(false);
  const elapsedRef = useRef(0);
  const lastRafRef = useRef(0);
  const invScrollRef = useRef(null);

  const firstName = customState?.firstName || 'Arjun';
  const secondName = customState?.secondName || 'Sia';
  const joiner = customState?.nameJoiner !== undefined ? customState.nameJoiner : customState?.joiner || '&';
  const weddingDateObj = useMemo(
    () => parseDateSafe(customState?.date, customState?.time, customState?.weddingDate),
    [customState?.date, customState?.time, customState?.weddingDate]
  );

  const mainDateLabel = useMemo(
    () => formatDateHeading(weddingDateObj, customState?.date),
    [weddingDateObj, customState?.date]
  );
  const mainPlace = useMemo(
    () => formatPlace(customState?.venue || 'Rambagh Palace, Jaipur', customState?.city || ''),
    [customState?.venue, customState?.city]
  );

  const eventsList = useMemo(() => {
    const raw = Array.isArray(customState?.events) && customState.events.length > 0
      ? customState.events
      : [
          { name: 'Haldi', icon: 'haldi', date: 'Friday, 12 February 2027', time: '10:00 AM', venue: 'Family home, Jaipur' },
          { name: 'Mehendi', icon: 'mehendi', date: 'Friday, 12 February 2027', time: '4:00 PM', venue: 'The courtyard, Jaipur' },
          { name: 'Sangeet', icon: 'sangeet', date: 'Friday, 12 February 2027', time: '8:00 PM', venue: 'Rooftop lawns, Jaipur' },
          { name: 'Wedding', icon: 'wedding', date: 'Saturday, 13 February 2027', time: '7:30 PM', venue: 'Rambagh Palace, Jaipur' },
          { name: 'Reception', icon: 'reception', date: 'Sunday, 14 February 2027', time: '8:00 PM', venue: 'Rambagh Palace, Jaipur' },
        ];
    return raw.map((ev, idx) => {
      const iconKey = String(ev.icon || '').toLowerCase();
      const dObj = parseDateSafe(ev.date || customState?.date, ev.time, null);
      const sceneBg =
        EVENT_SCENE_BY_ICON[iconKey] || EVENT_SCENE_CYCLE[idx % EVENT_SCENE_CYCLE.length];
      return {
        idx,
        n: ev.name || 'Ceremony',
        date: ev.date || customState?.date || 'Saturday, 13 February 2027',
        time: ev.time || '10:00 AM',
        venue: ev.venue || customState?.venue || 'Rambagh Palace, Jaipur',
        photo: ev.photo || null,
        dateObj: dObj,
        shortDate: formatShortDate(dObj, ev.date),
        days: daysUntil(dObj),
        sceneBg,
      };
    });
  }, [customState?.events, customState?.date, customState?.venue]);

  const storySteps = useMemo(() => {
    const familyHost = customState?.host || customState?.family || 'The Joshi and Vyas families';
    const groomParents = customState?.groomParents || 'Smt. Madhuri & Shri Prakash Joshi';
    const brideParents = customState?.brideParents || 'Smt. Hema & Shri Kiran Vyas';
    const messageText =
      customState?.message ||
      'Together with their families, invite you to celebrate their wedding and shower your gracious blessings.';

    const introSteps = [
      {
        id: 'blessing',
        bg: SCENE_ASSETS.s03,
        imgPos: 'center bottom',
        zone: 'top',
        type: 'blessing',
      },
      {
        id: 'names',
        bg: SCENE_ASSETS.s04,
        imgPos: 'center top',
        zone: 'mid',
        type: 'names',
      },
      {
        id: 'families',
        bg: SCENE_ASSETS.s05,
        imgPos: 'center bottom',
        zone: 'top',
        type: 'families',
        familyHost,
      },
      {
        id: 'parents',
        bg: SCENE_ASSETS.s05,
        imgPos: 'center bottom',
        zone: 'top',
        type: 'parents',
        groomParents,
        brideParents,
      },
      {
        id: 'note',
        bg: SCENE_ASSETS.s05,
        imgPos: 'center bottom',
        zone: 'top',
        type: 'note',
        messageText,
      },
      {
        id: 'save-date',
        bg: SCENE_ASSETS.s05,
        imgPos: 'center bottom',
        zone: 'top',
        type: 'save-date',
      },
    ];

    const eventSteps = eventsList.map((ev) => ({
      id: `event-${ev.idx}`,
      bg: ev.sceneBg,
      imgPos: 'center bottom',
      zone: 'bot',
      type: 'event',
      ev,
    }));

    const closingStep = {
      id: 'closing',
      bg: SCENE_ASSETS.s11,
      imgPos: 'center bottom',
      zone: 'top',
      type: 'closing',
    };

    return [...introSteps, ...eventSteps, closingStep];
  }, [
    customState?.host,
    customState?.family,
    customState?.groomParents,
    customState?.brideParents,
    customState?.message,
    eventsList,
  ]);

  // Countdown tick
  const [countdown, setCountdown] = useState({ d: '00', h: '00', m: '00', s: '00' });
  useEffect(() => {
    const updateCd = () => {
      let rem = Math.max(0, weddingDateObj.getTime() - Date.now());
      const d = Math.floor(rem / 864e5);
      rem -= d * 864e5;
      const h = Math.floor(rem / 36e5);
      rem -= h * 36e5;
      const m = Math.floor(rem / 6e4);
      rem -= m * 6e4;
      const s = Math.floor(rem / 1e3);
      setCountdown({
        d: String(d).padStart(2, '0'),
        h: String(h).padStart(2, '0'),
        m: String(m).padStart(2, '0'),
        s: String(s).padStart(2, '0'),
      });
    };
    updateCd();
    const id = setInterval(updateCd, 1000);
    return () => clearInterval(id);
  }, [weddingDateObj]);

  // Steady ambient petals on story & invite
  const ambientPetals = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${((i * 19 + 7) % 94) + 2}%`,
        size: 7 + ((i * 5) % 8),
        color: PETAL_COLORS[i % PETAL_COLORS.length],
        dur: `${6 + ((i * 3) % 6)}s`,
        dx: `${(((i * 37) % 140) - 70)}px`,
        delay: `-${((i * 2.1) % 9).toFixed(1)}s`,
      })),
    []
  );

  // Floral wreath around mehendi oval
  const wreathPetals = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * Math.PI * 2;
        return {
          i,
          x: 150 + 125 * Math.cos(a),
          y: 185 + 160 * Math.sin(a),
          rot: a * 57.2958 + 90,
          col: i % 3 === 2 ? '#b3245f' : i % 2 ? '#f59e0b' : '#e8780e',
        };
      }),
    []
  );

  const openGateAction = useCallback(() => {
    if (gateOpen) return;
    if (onInteraction) onInteraction();
    setGateOpen(true);
    setScreen('cover');
    const burst = Array.from({ length: 30 }, (_, i) => ({
      id: Date.now() + i,
      left: `${Math.random() * 96 + 2}%`,
      size: 7 + Math.random() * 8,
      color: PETAL_COLORS[i % PETAL_COLORS.length],
      dur: `${(2.4 + Math.random() * 1.8).toFixed(2)}s`,
      dx: `${((Math.random() - 0.5) * 140).toFixed(0)}px`,
      delay: `${(Math.random() * 0.65).toFixed(2)}s`,
    }));
    setBurstPetals(burst);
    setTimeout(() => setCoverTextGo(true), 1200);
    setTimeout(() => setGateHidden(true), 1850);
    setTimeout(() => setBurstPetals([]), 4500);
  }, [gateOpen, onInteraction]);

  const showInvite = useCallback(() => {
    setGateOpen(true);
    setGateHidden(true);
    setScreen('inv');
    if (invScrollRef.current) invScrollRef.current.scrollTop = 0;
  }, []);

  const goStoryStep = useCallback(
    (targetIdx) => {
      if (targetIdx < 0) targetIdx = 0;
      if (targetIdx >= storySteps.length) {
        showInvite();
        return;
      }
      setGateOpen(true);
      setGateHidden(true);
      setScreen('story');
      setStep(targetIdx);
      elapsedRef.current = 0;
      setProgressPct(0);
    },
    [storySteps.length, showInvite]
  );

  const replayInvitation = useCallback(() => {
    setPaused(false);
    setGateOpen(false);
    setGateHidden(false);
    setCoverTextGo(false);
    setStep(0);
    elapsedRef.current = 0;
    setProgressPct(0);
    setScreen('gate');
  }, []);

  // Story auto-advance RAF timer
  useEffect(() => {
    if (screen !== 'story' || paused) return undefined;
    lastRafRef.current = performance.now();
    let rafId = 0;
    const tickStory = (now) => {
      const dt = now - lastRafRef.current;
      lastRafRef.current = now;
      elapsedRef.current += dt;
      const cur = storySteps[step];
      const dur = cur?.type === 'event' ? 6500 : 5500;
      const pct = Math.min(100, (elapsedRef.current / dur) * 100);
      setProgressPct(pct);
      if (elapsedRef.current >= dur) {
        if (step + 1 >= storySteps.length) {
          showInvite();
          return;
        }
        elapsedRef.current = 0;
        setProgressPct(0);
        setStep((s) => s + 1);
      }
      rafId = requestAnimationFrame(tickStory);
    };
    rafId = requestAnimationFrame(tickStory);
    return () => cancelAnimationFrame(rafId);
  }, [screen, paused, step, storySteps, showInvite]);

  // Studio section focus handling
  useEffect(() => {
    if (!focusRequest || !focusRequest.section) return;
    const sec = focusRequest.section;
    setPaused(false);
    if (sec === 'details') {
      showInvite();
      return;
    }
    if (sec === 'family') {
      goStoryStep(3);
      return;
    }
    if (sec === 'event') {
      let idx = typeof focusRequest.eventIndex === 'number' ? focusRequest.eventIndex : -1;
      if (idx < 0 && focusRequest.eventName) {
        const q = String(focusRequest.eventName).toLowerCase();
        idx = eventsList.findIndex((ev) => String(ev.n || '').toLowerCase().includes(q));
      }
      goStoryStep(6 + Math.max(0, idx));
      return;
    }
    if (sec === 'photo') {
      showInvite();
      return;
    }
    // hero / names / date / venue -> reveal Cover immediately so changes read clearly
    setGateOpen(true);
    setGateHidden(true);
    setCoverTextGo(true);
    setScreen('cover');
  }, [focusRequest, eventsList, goStoryStep, showInvite]);

  // Modal prev / next slide arrow requests
  useEffect(() => {
    if (!navRequest || !navRequest.dir) return;
    if (navRequest.dir === 'next') {
      if (!gateOpen) {
        openGateAction();
      } else if (screen === 'cover') {
        goStoryStep(0);
      } else if (screen === 'story') {
        goStoryStep(step + 1);
      }
    } else if (navRequest.dir === 'prev') {
      if (screen === 'inv') {
        goStoryStep(storySteps.length - 1);
      } else if (screen === 'story') {
        if (step > 0) goStoryStep(step - 1);
        else {
          setGateOpen(true);
          setGateHidden(true);
          setCoverTextGo(true);
          setScreen('cover');
        }
      }
    }
  }, [navRequest, gateOpen, screen, step, storySteps.length, openGateAction, goStoryStep]);

  const currentStep = storySteps[step] || storySteps[0];
  const isLongCouple = Math.max(firstName.length, secondName.length) > 10;

  return (
    <div id="ugs-root" className={isStudio ? 'ugs-root-studio' : ''}>
      <style dangerouslySetInnerHTML={{ __html: SCOPED_CSS }} />

      <div id="ugs-stage">
        {/* Burst petals from opening Gate */}
        {burstPetals.map((p) => (
          <i
            key={p.id}
            className="ugs-petal burst"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              background: p.color,
              '--d': p.dur,
              '--x': p.dx,
              animationDelay: p.delay,
            }}
          />
        ))}

        {/* ==================== COVER ==================== */}
        <section
          id="ugs-cover"
          className={`ugs-scr ${screen === 'story' || screen === 'inv' ? 'ugs-hid' : ''}`}
        >
          <img
            src={SCENE_ASSETS.cover}
            alt="Udaipur royal wedding cover"
            className="ugs-cover-img"
          />
          <div className="ugs-cover-ring" />
          <div className={`ugs-cover-txt ${coverTextGo || (gateOpen && screen === 'cover') ? 'go' : ''}`}>
            <span className="ugs-cover-eyebrow">With the blessings of Lord Ganesha</span>
            <h1 className={`ugs-cover-h1 ${isLongCouple ? 'long' : ''}`}>
              {firstName}
              <i>{joiner}</i>
              {secondName}
            </h1>
            <p className="ugs-cover-sub">invite you to celebrate their wedding</p>
            <span className="ugs-pill">{mainDateLabel.toUpperCase()}</span>
            <p className="ugs-cover-venue">{mainPlace}</p>
          </div>
          <button
            type="button"
            className="ugs-cont-btn"
            onClick={() => {
              if (onInteraction) onInteraction();
              goStoryStep(0);
            }}
          >
            CONTINUE
          </button>
          <button
            type="button"
            aria-label="Toggle wedding soundtrack"
            className={!isMuted ? 'ugs-mu-on' : ''}
            onClick={(e) => {
              e.stopPropagation();
              if (onToggleSound) onToggleSound();
            }}
            style={{
              position: 'absolute',
              top: isStudio ? '38px' : '5cqw',
              right: '3.5cqw',
              width: '9.2cqw',
              height: '9.2cqw',
              borderRadius: '50%',
              background: 'rgba(58, 31, 43, 0.62)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              backdropFilter: 'blur(4px)',
              zIndex: 6,
            }}
          >
            <span className="ugs-eq">
              <i />
              <i />
              <i />
            </span>
          </button>
        </section>

        {/* ==================== GATE CURTAIN ==================== */}
        {!gateHidden && (
          <section
            id="ugs-gate"
            className={`ugs-scr ${gateOpen ? 'open' : ''}`}
            style={{ backgroundImage: `url(${SCENE_ASSETS.gate})` }}
            onClick={openGateAction}
          >
            <button
              type="button"
              className="ugs-bow-btn"
              aria-label="Open the invitation"
              onClick={(e) => {
                e.stopPropagation();
                openGateAction();
              }}
            >
              <img src={SCENE_ASSETS.bow} alt="Open the invitation" />
            </button>

            <div className="ugs-gtxt">
              <div className="ugs-mono">{makeMonogram(firstName, secondName, joiner)}</div>
              <div className="ugs-gnm">
                {firstName.toUpperCase()} {joiner} {secondName.toUpperCase()}
              </div>
              <div className="ugs-cd">
                <div>{countdown.d}<small>DAYS</small></div>
                <div>{countdown.h}<small>HOURS</small></div>
                <div>{countdown.m}<small>MINUTES</small></div>
                <div>{countdown.s}<small>SECONDS</small></div>
              </div>
              <div className="ugs-hint">Tap the bow to open the invitation</div>
              <div className="ugs-glinks">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onInteraction) onInteraction();
                    showInvite();
                  }}
                >
                  Reply to the invitation
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onInteraction) onInteraction();
                    showInvite();
                  }}
                >
                  See the details
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ==================== STORY DECK ==================== */}
        <section
          id="ugs-story"
          className={`ugs-scr ${screen === 'story' ? '' : 'ugs-hid'}`}
          onPointerDown={(e) => {
            if (e.target.closest('button, a')) return;
            pointerHoldRef.current = setTimeout(() => {
              heldRef.current = true;
              setPaused(true);
            }, 220);
          }}
          onPointerUp={(e) => {
            if (e.target.closest('button, a')) return;
            clearTimeout(pointerHoldRef.current);
            if (heldRef.current) {
              heldRef.current = false;
              setPaused(false);
              return;
            }
            const rect = e.currentTarget.getBoundingClientRect();
            const isLeft = e.clientX - rect.left < rect.width * 0.3;
            goStoryStep(isLeft ? step - 1 : step + 1);
          }}
        >
          {/* Scene backgrounds cross-faded cleanly */}
          {Object.values(SCENE_ASSETS)
            .filter((src) => src.includes('/s0') || src.includes('/s1'))
            .map((bgUrl) => (
              <div key={bgUrl} className={`ugs-bg-layer ${currentStep.bg === bgUrl ? 'on' : ''}`}>
                <img
                  src={bgUrl}
                  alt=""
                  style={{ objectPosition: currentStep.imgPos || 'center' }}
                />
              </div>
            ))}

          {/* Ambient Petals */}
          {ambientPetals.map((p) => (
            <i
              key={`st-${p.id}`}
              className="ugs-petal"
              style={{
                left: p.left,
                width: p.size,
                height: p.size,
                background: p.color,
                '--d': p.dur,
                '--x': p.dx,
                animationDelay: p.delay,
              }}
            />
          ))}

          {/* Top Progress Bars */}
          <div id="ugs-bars">
            {storySteps.map((st, idx) => (
              <div
                key={st.id}
                className={`ugs-b ${idx < step ? 'done' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  goStoryStep(idx);
                }}
              >
                <i
                  style={{
                    width: idx < step ? '100%' : idx === step ? `${progressPct}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          {/* Top-right Sound / Pause / Close */}
          <div id="ugs-ic">
            <button
              type="button"
              className={!isMuted ? 'ugs-mu-on' : ''}
              aria-label="Toggle wedding soundtrack"
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleSound) onToggleSound();
              }}
            >
              <span className="ugs-eq">
                <i />
                <i />
                <i />
              </span>
            </button>
            <button
              type="button"
              aria-label={paused ? 'Resume story' : 'Pause story'}
              onClick={(e) => {
                e.stopPropagation();
                setPaused((p) => !p);
              }}
            >
              {paused ? '▶' : '❚❚'}
            </button>
            <button
              type="button"
              aria-label="See full invitation"
              onClick={(e) => {
                e.stopPropagation();
                showInvite();
              }}
            >
              ✕
            </button>
          </div>

          {/* Story Step Typography Overlay */}
          <div
            key={currentStep.id}
            className={`ugs-txt ugs-zone-${currentStep.zone} ${currentStep.type === 'names' ? 'xl' : ''}`}
          >
            {currentStep.type === 'blessing' && (
              <>
                <small>With the blessings of Lord Ganesha</small>
                <h1>
                  {firstName}
                  <i>{joiner}</i>
                  {secondName}
                </h1>
              </>
            )}

            {currentStep.type === 'names' && (
              <h1 className={isLongCouple ? 'long' : ''}>
                {firstName}
                <i>{joiner}</i>
                {secondName}
              </h1>
            )}

            {currentStep.type === 'families' && (
              <>
                <p style={{ color: '#8a6a78' }}>Together with their families</p>
                <small>Hosted with warmth by</small>
                <p>{currentStep.familyHost}</p>
              </>
            )}

            {currentStep.type === 'parents' && (
              <>
                <small>{firstName}</small>
                <p>{currentStep.groomParents}</p>
                <small style={{ marginTop: '2.5cqw' }}>{secondName}</small>
                <p>{currentStep.brideParents}</p>
              </>
            )}

            {currentStep.type === 'note' && (
              <>
                <small>With love and gratitude</small>
                <p style={{ marginTop: '1cqw' }}>
                  <em>{currentStep.messageText}</em>
                </p>
              </>
            )}

            {currentStep.type === 'save-date' && (
              <>
                <p>invite you to celebrate their wedding</p>
                <small style={{ marginTop: '1.5cqw' }}>Save the date</small>
                <div className="ugs-dots" />
                <b>{mainDateLabel}</b>
                <p style={{ fontSize: '3.6cqw', marginTop: '0.8cqw' }}>{mainPlace}</p>
              </>
            )}

            {currentStep.type === 'event' && currentStep.ev && (
              <>
                {currentStep.ev.photo && (
                  <div className="ugs-ev-photo-pill">
                    <img src={currentStep.ev.photo} alt={currentStep.ev.n} />
                  </div>
                )}
                <small>In {currentStep.ev.days} days</small>
                <h2>{currentStep.ev.n}</h2>
                <div>
                  <b>{currentStep.ev.date}</b>
                  <p>{currentStep.ev.time}</p>
                  <div className="ugs-dots" />
                  <p>{currentStep.ev.venue}</p>
                </div>
              </>
            )}

            {currentStep.type === 'closing' && (
              <>
                <h2 style={{ fontSize: '9.2cqw', lineHeight: 1.08 }}>
                  Your presence,<br />our blessing
                </h2>
                <p style={{ color: 'var(--ugs-pk)', fontWeight: 600, marginTop: '2cqw' }}>
                  With folded hands and open hearts,<br />we await you
                </p>
                <button
                  type="button"
                  className="ugs-gold-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    showInvite();
                  }}
                >
                  See the details ⌄
                </button>
              </>
            )}
          </div>

          {currentStep.type === 'event' && currentStep.ev && (
            <a
              className="ugs-dir"
              href={`https://www.google.com/maps/search/${encodeURIComponent(currentStep.ev.venue)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
                <path d="M3 11l18-8-8 18-2-8z" />
              </svg>
              <span>Directions</span>
            </a>
          )}
        </section>

        {/* ==================== FULL INVITE DETAILS SHEET ==================== */}
        <section
          id="ugs-inv"
          ref={invScrollRef}
          className={screen === 'inv' ? 'on' : ''}
          style={{ backgroundImage: `url(${SCENE_ASSETS.paper})` }}
        >
          <img
            src={SCENE_ASSETS.toran}
            alt="Marigold and rose festive toran"
            className="ugs-toran"
          />

          <div className="ugs-inv-wrap">
            <svg className="ugs-oval-svg" viewBox="0 0 300 370" aria-hidden="true">
              <defs>
                <clipPath id="ugs-oval-clip">
                  <ellipse cx="150" cy="185" rx="120" ry="155" />
                </clipPath>
              </defs>
              <ellipse cx="150" cy="185" rx="125" ry="160" fill="#fffaf0" stroke="#c9a24b" strokeWidth="3" />
              <g clipPath="url(#ugs-oval-clip)">
                <image
                  href={SCENE_ASSETS.oval}
                  x="30"
                  y="30"
                  width="240"
                  height="310"
                  preserveAspectRatio="xMidYMid slice"
                />
              </g>
              {wreathPetals.map((w) => (
                <g key={w.i}>
                  <ellipse
                    cx={w.x + 4}
                    cy={w.y + 3}
                    rx="9"
                    ry="4"
                    fill="#3d8b4f"
                    transform={`rotate(${w.rot} ${w.x} ${w.y})`}
                  />
                  <circle cx={w.x} cy={w.y} r="9" fill={w.col} />
                </g>
              ))}
            </svg>

            <div className="ugs-inv-card">
              <small>{customState?.eyebrow || 'WITH JOY, WE INVITE YOU TO CELEBRATE'}</small>
              <h3 className={isLongCouple ? 'long' : ''}>
                {firstName}
                <i>{joiner}</i>
                {secondName}
              </h3>
              <p className="ugs-inv-msg">
                {customState?.message || 'Together with their families, invite you to celebrate their wedding.'}
              </p>
              <p className="ugs-inv-parents">
                {(customState?.groomParents || 'Smt. Madhuri & Shri Prakash Joshi')}
                {' • '}
                {(customState?.brideParents || 'Smt. Hema & Shri Kiran Vyas')}
              </p>
              <div className="ugs-inv-dt">{mainDateLabel}</div>
              <p className="ugs-inv-venue">{mainPlace}</p>

              <div className="ugs-evl">
                {eventsList.map((ev) => (
                  <a
                    key={ev.idx}
                    className="ugs-ev-row"
                    href={`https://www.google.com/maps/search/${encodeURIComponent(ev.venue)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <b>{ev.n}</b>
                    <span>
                      {ev.shortDate}, {ev.time}
                      <br />
                      {String(ev.venue || '').split(',')[0]}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <button type="button" className="ugs-replay-btn" onClick={replayInvitation}>
            Replay the invitation
          </button>
        </section>

        {screen === 'inv' && (
          <button
            type="button"
            aria-label="Toggle wedding soundtrack"
            className={!isMuted ? 'ugs-mu-on' : ''}
            onClick={(e) => {
              e.stopPropagation();
              if (onToggleSound) onToggleSound();
            }}
            style={{
              position: 'absolute',
              top: isStudio ? '38px' : '5cqw',
              right: '3.5cqw',
              width: '9.2cqw',
              height: '9.2cqw',
              borderRadius: '50%',
              background: 'rgba(58, 31, 43, 0.72)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              backdropFilter: 'blur(4px)',
              zIndex: 32,
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.25)',
            }}
          >
            <span className="ugs-eq">
              <i />
              <i />
              <i />
            </span>
          </button>
        )}
      </div>

      {/* Desktop side nav arrows when viewing mobile card on wide screen */}
      <button
        type="button"
        id="ugs-pv"
        className={`ugs-nav ${screen === 'story' ? 'show' : ''}`}
        aria-label="Previous story slide"
        onClick={() => goStoryStep(step - 1)}
      >
        ‹
      </button>
      <button
        type="button"
        id="ugs-nx"
        className={`ugs-nav ${screen === 'story' ? 'show' : ''}`}
        aria-label="Next story slide"
        onClick={() => goStoryStep(step + 1)}
      >
        ›
      </button>
    </div>
  );
}
