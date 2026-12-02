'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

const DEFAULT_IMAGES = {
  cover: '/template-03-mobile/cover.jpg',
  ghat: '/template-03-mobile/ghat.jpg',
  board: '/template-03-mobile/board.png',
};

// Measured groove seams on /template-03-mobile/cover.jpg (768x1376):
// [0..top lip, 6 palm-leaf strips, dark-red lacquered base 87.21..100]
const DEFAULT_IMG_CUTS = [0, 4.72, 18.75, 32.49, 46.22, 60.03, 73.55, 87.21];
const EQUAL_IMG_CUTS = [0, 14.16, 28.33, 42.5, 56.66, 70.83, 85];
const STRIP_DX = [118, -122, 124, -116, 120, -126, 115];
const DEFAULT_CARD_AR = 1.39415;
const PETAL_COLS = ['#e0a93b', '#e8a9c0', '#8c2346', '#f4d97a'];

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

const MONTH_INDEX = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2,
  april: 3, apr: 3, may: 4, june: 5, jun: 5, july: 6, jul: 6,
  august: 7, aug: 7, september: 8, sep: 8, sept: 8, october: 9, oct: 9,
  november: 10, nov: 10, december: 11, dec: 11,
};

function parseDateSafe(dateStr, timeStr, fallbackIso) {
  if (dateStr) {
    const clean = String(dateStr).replace(/^(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s*/i, '').trim();
    const m = clean.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (m && MONTH_INDEX[m[2].toLowerCase()] !== undefined) {
      const month = MONTH_INDEX[m[2].toLowerCase()];
      const day = parseInt(m[1], 10);
      const year = parseInt(m[3], 10);
      let hours = 6;
      let mins = 15;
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
  return new Date('2027-02-14T06:15:00+05:30');
}

function formatDaysTag(dateStr, fallbackIso) {
  const dt = parseDateSafe(dateStr, '', fallbackIso);
  const diffDays = Math.ceil((dt.getTime() - Date.now()) / 86400000);
  if (!Number.isFinite(diffDays)) return 'With Joy';
  if (diffDays > 1) return `In ${diffDays} days`;
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === 0) return 'Today';
  return 'Auspicious Day';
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

function bezierPoint(p, t) {
  const u = 1 - t;
  const evalAxis = (a, b, c, d) =>
    u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  return [
    evalAxis(p[0][0], p[1][0], p[2][0], p[3][0]),
    evalAxis(p[0][1], p[1][1], p[2][1], p[3][1]),
  ];
}

const VINES = [
  [[22, -10], [44, 90], [8, 190], [30, 310]],
  [[62, -10], [74, 50], [52, 110], [64, 175]],
  [[338, -10], [318, 100], [352, 200], [330, 330]],
  [[298, -10], [308, 40], [288, 90], [300, 135]],
  [[14, 650], [36, 560], [6, 470], [26, 380]],
  [[346, 650], [324, 570], [354, 490], [334, 410]],
  [[92, 650], [102, 610], [88, 580], [98, 545]],
];

function buildVinesMarkup() {
  let out = '<svg class="kms-v" viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';
  VINES.forEach((p, vi) => {
    const d0 = vi * 0.14;
    out += `<path class="kms-vn" pathLength="1" style="animation-delay:${d0.toFixed(2)}s" d="M${p[0]} C${p[1]} ${p[2]} ${p[3]}" fill="none" stroke="#4f7d3c" stroke-width="1.7" stroke-linecap="round"/>`;
    for (let k = 1; k <= 8; k++) {
      const t = k / 9;
      const [x, y] = bezierPoint(p, t);
      const [x2, y2] = bezierPoint(p, Math.min(1, t + 0.02));
      const ang = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI;
      const side = k % 2 ? 1 : -1;
      const dl = d0 + t * 1.85;
      out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(ang + side * 70).toFixed(1)})"><ellipse class="kms-pop" style="animation-delay:${dl.toFixed(2)}s" cx="${(side * 6).toFixed(1)}" cy="0" rx="4.6" ry="8.5" fill="#5f9347"/></g>`;
      if (k === 3 || k === 6) {
        const pink = (vi + k) % 2;
        const flowerBody = pink
          ? `${repeat(5, (i) => `<ellipse cy="-5" rx="3.4" ry="5.2" fill="#e58aa6" transform="rotate(${i * 72})"/>`)}<circle r="2.2" fill="#f2d35a"/>`
          : `${repeat(10, (i) => `<ellipse cy="-5.4" rx="1.8" ry="4.6" fill="#e0a82a" transform="rotate(${i * 36})"/>`)}<circle r="2.6" fill="#7a4a1a"/>`;
        out += `<g transform="translate(${(x + side * 14).toFixed(1)} ${y.toFixed(1)})"><g class="kms-pop" style="animation-delay:${(dl + 0.12).toFixed(2)}s">${flowerBody}</g></g>`;
      }
    }
  });
  [
    [52, 92, '#d94a3a'],
    [300, 262, '#e08a3a'],
  ].forEach(([x, y, col], i) => {
    out += `<g transform="translate(${x} ${y})"><g class="kms-pop" style="animation-delay:${(1.3 + i * 0.3).toFixed(2)}s"><g class="kms-bf" style="animation-delay:-${(i * 0.2).toFixed(2)}s"><ellipse cx="-5" cy="-3" rx="5" ry="7" fill="${col}"/><ellipse cx="5" cy="-3" rx="5" ry="7" fill="${col}"/><ellipse cx="-4" cy="5" rx="3.4" ry="4.4" fill="${col}" opacity=".85"/><ellipse cx="4" cy="5" rx="3.4" ry="4.4" fill="${col}" opacity=".85"/></g><rect x="-.6" y="-6" width="1.2" height="13" fill="#3a2410"/></g></g>`;
  });
  return `${out}</svg>`;
}

const VINES_MARKUP = buildVinesMarkup();

const DETAILS_GARLAND_SVG = `<svg viewBox="0 0 360 80" style="position:absolute;top:0;left:0;width:100%;pointer-events:none" aria-hidden="true">${repeat(16, (i) => {
  const x = i * 24;
  const y = 8 + 12 * Math.abs(Math.sin(i / 2.4));
  const bell = i % 4 === 2
    ? '<path d="M0 11v8" stroke="#b8923c"/><path d="M-3 19h6l-1 7h-4z" fill="#d9a441"/>'
    : '';
  return `<g transform="translate(${x} ${y.toFixed(1)})"><circle r="11" fill="${i % 2 ? '#fff' : '#f0a623'}" stroke="${i % 2 ? '#e8e0cc' : 'none'}"/><circle r="5" fill="${i % 2 ? '#f2d35a' : '#c9751a'}"/>${bell}</g>`;
})}</svg>`;

function cutBoardFromSource(src, cb) {
  const im = new Image();
  im.onload = () => {
    const k = Math.min(1, 1100 / im.width);
    const w = Math.round(im.width * k);
    const h = Math.round(im.height * k);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    if (!x) return;
    x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h);
    const a = d.data;
    const r0 = a[0];
    const g0 = a[1];
    const b0 = a[2];
    let x0 = w;
    let y0 = h;
    let x1 = 0;
    let y1 = 0;
    for (let i = 0; i < a.length; i += 4) {
      const dist = Math.hypot(a[i] - r0, a[i + 1] - g0, a[i + 2] - b0);
      const al = dist < 45 ? 0 : dist > 85 ? 255 : Math.round(((dist - 45) / 40) * 255);
      a[i + 3] = al;
      if (al > 40) {
        const p = i / 4;
        const px = p % w;
        const py = (p / w) | 0;
        if (px < x0) x0 = px;
        if (px > x1) x1 = px;
        if (py < y0) y0 = py;
        if (py > y1) y1 = py;
      }
    }
    if (x1 <= x0 || y1 <= y0) {
      cb(src, DEFAULT_CARD_AR);
      return;
    }
    x.putImageData(d, 0, 0);
    const cw = x1 - x0 + 1;
    const ch = y1 - y0 + 1;
    const o = document.createElement('canvas');
    o.width = cw;
    o.height = ch;
    const ox = o.getContext('2d');
    if (ox) ox.drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
    cb(o.toDataURL('image/png'), cw / ch);
  };
  im.src = src;
}

const SCOPED_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400;1,500&family=Jost:wght@400;500&family=Cinzel:wght@500;600&display=swap');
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
#kms-root {
  --kms-ink: #3a1f17;
  --kms-rose: #8c2346;
  --kms-gold: #c9a24a;
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  background: #15110e;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-family: "Jost", system-ui, sans-serif;
}
#kms-stage {
  position: relative;
  width: 100%;
  max-width: 480px;
  height: 100%;
  margin: 0 auto;
  overflow: hidden;
  background: #222;
  container-type: inline-size;
  user-select: none;
  color: var(--kms-ink);
  isolation: isolate;
}
.kms-layer { position: absolute; inset: 0; }
.kms-bg { position: absolute; inset: 0; background-size: cover; background-position: center; }
.kms-hid { opacity: 0; pointer-events: none; }

/* Cover: 6 stacked palm-leaf strips + bottom lacquer bar */
.kms-cover { z-index: 6; background: #1e130b; }
.kms-strip { position: absolute; inset: 0; overflow: hidden; will-change: transform; }
.kms-cover.open { pointer-events: none; }
.kms-cover.open .kms-strip {
  animation: kmsSlide 1.5s cubic-bezier(.62,0,.4,1) forwards;
  animation-delay: var(--dl);
}
.kms-cover.open .kms-strip.base {
  animation-name: kmsDrop;
}
@keyframes kmsSlide { to { transform: translateX(var(--dx)); } }
@keyframes kmsDrop { to { transform: translateY(105%); } }

.kms-cover .kms-ui { position: absolute; inset: 0; transition: opacity .6s; }
.kms-cover.open .kms-ui { opacity: 0; }
.kms-shade {
  position: absolute; inset: 0;
  background: linear-gradient(transparent 36%, rgba(24,12,6,.62) 58%, rgba(24,12,6,.82) 80%);
}
.kms-mono {
  position: absolute; left: 50%; top: 47%; transform: translateX(-50%);
  width: 15cqw; height: 15cqw; border-radius: 50%;
  border: 1px solid #d9b46a; background: rgba(120,26,26,.88);
  display: flex; align-items: center; justify-content: center;
  font: italic 400 5.4cqw "Playfair Display", serif;
  color: #f1d79a; box-shadow: 0 0 0 1.2cqw rgba(120,26,26,.35);
}
.kms-cvn {
  position: absolute; left: 6%; right: 6%; top: 60%;
  text-align: center; font: 500 2.75cqw "Cinzel", serif;
  letter-spacing: .28em; color: #f4e8cf; text-transform: uppercase;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.kms-cd {
  position: absolute; left: 0; right: 0; top: 66.8%;
  display: flex; gap: 2.2cqw; justify-content: center; color: #f4e8cf;
}
.kms-cd div { width: 14cqw; text-align: center; }
.kms-cd b { display: block; font: 400 6.2cqw/1 "Playfair Display", serif; }
.kms-cd i {
  display: block; font: 500 1.8cqw "Cinzel", serif;
  letter-spacing: .18em; text-transform: uppercase; font-style: normal;
  margin-top: .8cqw; opacity: .88;
}
.kms-btn {
  position: absolute; left: 50%; top: 79.5%; transform: translateX(-50%);
  border: 0; border-radius: 2cqw; padding: 2.6cqw 6.5cqw;
  font: 500 3.85cqw "Jost", sans-serif; color: #2c1d05;
  background: linear-gradient(#e6b85c, #d29c3b);
  box-shadow: 0 6px 18px rgba(0,0,0,.42); cursor: pointer;
  white-space: nowrap; display: flex; align-items: center; gap: 2cqw;
}
.kms-btn svg, .kms-links svg {
  width: 4.1cqw; height: 4.1cqw; fill: none; stroke: currentColor;
  stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round;
}
.kms-links {
  position: absolute; bottom: 3.2%; left: 0; right: 0;
  display: flex; justify-content: center; gap: 5cqw;
}
.kms-links button {
  background: none; border: 0; padding: 0;
  color: #f4e8cf; font: 400 3.05cqw "Jost", sans-serif;
  cursor: pointer; display: flex; align-items: center; gap: 1.4cqw;
}

/* Ghat backdrop + falling petals */
.kms-ghat.arrive { animation: kmsArrive 4s ease-out both; }
@keyframes kmsArrive { from { transform: scale(1.3); } to { transform: scale(1); } }
.kms-petals {
  position: absolute; inset: 0; z-index: 2; pointer-events: none;
  overflow: hidden; transition: opacity 1s;
}
.kms-pt {
  position: absolute; top: -5%; border-radius: 60% 40% 60% 40%;
  animation: kmsPetalFall linear infinite;
}
@keyframes kmsPetalFall {
  from { top: -5%; transform: translateX(0) rotate(0); }
  to { top: 105%; transform: translateX(var(--dx)) rotate(540deg); }
}

/* Intro: growing vines & fluttering butterflies */
.kms-intro {
  z-index: 5; background: linear-gradient(#eef2e0, #f6f2e2);
  transition: opacity .75s ease;
}
.kms-intro svg.kms-v { position: absolute; inset: 0; width: 100%; height: 100%; }
.kms-vn { stroke-dasharray: 1; stroke-dashoffset: 1; animation: kmsGrow 2.1s ease-out forwards; }
@keyframes kmsGrow { to { stroke-dashoffset: 0; } }
.kms-pop { transform-box: fill-box; transform-origin: center; animation: kmsPop .55s cubic-bezier(.2,.9,.3,1.3) both; }
@keyframes kmsPop { from { transform: scale(0); opacity: 0; } }
.kms-bf { transform-box: fill-box; transform-origin: center; animation: kmsFl .5s ease-in-out infinite alternate; }
@keyframes kmsFl { to { transform: scaleX(.35); } }

.kms-itx {
  position: absolute; left: 14%; right: 14%; top: 44%; transform: translateY(-50%);
  text-align: center; display: flex; flex-direction: column; align-items: center; gap: 1.6cqw;
}
.kms-ln { opacity: 0; filter: blur(6px); animation: kmsRise .75s ease forwards; }
@keyframes kmsRise { to { opacity: 1; filter: none; } }
.kms-bl { font: 400 3.7cqw/1.2 "Playfair Display", serif; color: var(--kms-rose); }
.kms-in { font: 400 11.4cqw/1.02 "Playfair Display", serif; color: #3a1c1c; }
.kms-am { font: italic 400 5cqw/1 "Playfair Display", serif; color: var(--kms-rose); }
.kms-tg { font: 400 3.1cqw/1.3 "Jost", sans-serif; color: #5b5a4c; }
.kms-pill {
  margin-top: 1.4cqw; font: 500 2.4cqw/1 "Jost", sans-serif;
  letter-spacing: .16em; text-transform: uppercase; color: #4b3a1e;
  border: 1px solid #cdb36c; border-radius: 99px;
  padding: 1.5cqw 3.4cqw; background: rgba(232,208,130,.4);
}
.kms-pl { font: 400 2.6cqw/1.35 "Jost", sans-serif; color: #5b5a4c; max-width: 82%; }
.kms-cont {
  position: absolute; right: 7%; bottom: 4.8%; z-index: 9;
  background: none; border: 0;
  font: 500 2.9cqw "Cinzel", serif; letter-spacing: .25em;
  color: #5d5a48; cursor: pointer;
}

/* Header + Floating Lacquer Board Stack */
.kms-hdr {
  position: absolute; left: 5%; right: 5%; top: 6.4%;
  text-align: center; font: 400 6.8cqw/1.1 "Playfair Display", serif;
  color: #3a1618; z-index: 3; transition: opacity 1s;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.kms-hdr.studio { top: 8.8%; font-size: 6.4cqw; }
.kms-hdr:before {
  content: ""; position: absolute; inset: -1cqw 12cqw;
  background: radial-gradient(ellipse, rgba(255,255,255,.76), transparent 70%);
  filter: blur(6px); z-index: -1;
}
.kms-hdr em, .kms-nm em {
  font-style: italic; color: var(--kms-rose); font-size: .6em; padding: 0 .08em;
}
.kms-host { position: absolute; inset: 0; z-index: 3; transition: opacity .9s; }
.kms-card {
  position: absolute; left: 3%; right: 3%; top: 14.2%;
  height: auto; aspect-ratio: var(--ar, 1.39415);
  background: var(--cd) center/100% 100% no-repeat;
  box-shadow: none; border-radius: 0;
}
.kms-card.studio { top: 16.4%; }
.kms-card.up { animation: kmsUp .9s cubic-bezier(.45,0,.2,1) both; }
@keyframes kmsUp {
  from { transform: translateY(58cqw); opacity: .7; }
  45% { opacity: 1; }
  to { transform: none; opacity: 1; }
}
.kms-card.gone { animation: kmsGone 1.15s cubic-bezier(.55,0,.25,1) forwards; }
@keyframes kmsGone { to { transform: translateY(-70cqw); opacity: 0; } }

.kms-cin {
  position: absolute;
  inset: 31% 12% 11.5%;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  text-align: center; gap: 1.05cqw;
}
.kms-cin > * { opacity: 0; filter: blur(5px); animation: kmsRise .65s ease forwards; }
.kms-cin > :nth-child(1) { animation-delay: .22s; }
.kms-cin > :nth-child(2) { animation-delay: .36s; }
.kms-cin > :nth-child(3) { animation-delay: .48s; }
.kms-cin > :nth-child(4) { animation-delay: .60s; }
.kms-cin > :nth-child(5) { animation-delay: .72s; }
.kms-cin > :nth-child(6) { animation-delay: .84s; }

.kms-sm {
  font: 500 2.2cqw "Jost", sans-serif;
  letter-spacing: .28em; text-transform: uppercase; color: #85704a;
}
.kms-h { font: 400 8.2cqw/1.05 "Playfair Display", serif; color: var(--kms-ink); }
.kms-t3 { font: 400 6.8cqw/1.1 "Playfair Display", serif; color: var(--kms-ink); }
.kms-rose { font: 400 4.8cqw/1.2 "Playfair Display", serif; color: var(--kms-rose); }
.kms-rs { font: 400 3.05cqw/1.3 "Jost", sans-serif; color: #9a4a58; }
.kms-d {
  font: 400 3.8cqw/1.2 "Playfair Display", serif; color: var(--kms-ink);
}
.kms-d small {
  font: 500 2.75cqw "Jost", sans-serif; letter-spacing: .06em;
  color: #6b5a44; margin-left: 1.3cqw; text-transform: uppercase;
}
.kms-p {
  font: 400 3.55cqw/1.25 "Playfair Display", serif; color: var(--kms-ink);
  max-width: 96%;
}
.kms-m {
  font: 400 3.2cqw/1.3 "Jost", sans-serif; color: #4a3a2a;
  max-width: 95%;
}
.kms-rule {
  width: 17cqw; height: 7px; position: relative; flex-shrink: 0;
  background:
    linear-gradient(90deg, transparent, #a8802c) 0 50%/42% 1px no-repeat,
    linear-gradient(270deg, transparent, #a8802c) 100% 50%/42% 1px no-repeat;
}
.kms-rule:after {
  content: ""; position: absolute; left: 50%; top: 50%;
  width: 5px; height: 5px; background: #6b4a14;
  transform: translate(-50%, -50%) rotate(45deg);
}
.kms-dots { display: flex; gap: 2cqw; align-items: center; }
.kms-dots b { width: 1cqw; height: 1cqw; background: #6b4a14; border-radius: 50%; }
.kms-dots b:nth-child(2) { width: 1.9cqw; height: 1.9cqw; border-radius: 0; transform: rotate(45deg); }

.kms-see-all {
  margin-top: .8cqw; border: 1px solid rgba(140,35,70,.35); border-radius: 999px;
  background: rgba(255,255,255,.55); padding: 1.3cqw 3.8cqw;
  font: 500 2.35cqw "Cinzel", serif; letter-spacing: .16em;
  color: var(--kms-rose); text-transform: uppercase; cursor: pointer;
}

.kms-chev {
  position: absolute; top: 30%; z-index: 8;
  width: 3.8cqw; height: 8cqw; border: 0;
  background: rgba(45,42,40,.6); color: #fff; font-size: 2.4cqw; cursor: pointer;
}
.kms-chev.l { left: 0; border-radius: 0 8cqw 8cqw 0; }
.kms-chev.r { right: 0; border-radius: 8cqw 0 0 8cqw; }

.kms-tools {
  position: absolute; top: 8px; right: 8px; z-index: 30;
  display: flex; gap: 5px;
}
.kms-tools.studio { top: 28px; right: 8px; }
.kms-tools button {
  width: 28px; height: 28px; border-radius: 50%; border: 0;
  background: rgba(22,16,12,.58); backdrop-filter: blur(4px);
  color: #fff; font-size: 12px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background .2s ease;
}
.kms-tools button:hover { background: rgba(22,16,12,.82); }

/* Details Screen */
.kms-details {
  z-index: 7; overflow-y: auto; background: #f8f1de;
  animation: kmsFadeIn .65s ease both;
  scrollbar-width: none; -ms-overflow-style: none;
}
.kms-details::-webkit-scrollbar { display: none; }
@keyframes kmsFadeIn { from { opacity: 0; } to { opacity: 1; } }
.kms-dwrap {
  padding: 28cqw 9cqw 14cqw; text-align: center;
  display: flex; flex-direction: column; align-items: center; gap: 3cqw;
}
.kms-nm { font: 400 10.6cqw/1.05 "Playfair Display", serif; color: var(--kms-ink); }
.kms-ev {
  width: 100%; padding: 4cqw 0; border-top: 1px solid #d9c593;
  display: flex; flex-direction: column; align-items: center; gap: 1cqw;
}
.kms-ev .kms-h { font-size: 7.4cqw; }
.kms-ev a {
  margin-top: 1cqw; font: 500 2.6cqw "Cinzel", serif;
  letter-spacing: .2em; color: var(--kms-rose);
  text-decoration: none; text-transform: uppercase;
}
.kms-rsvp-btn {
  margin-top: 2cqw; display: inline-flex; align-items: center; justify-content: center;
  gap: 2cqw; padding: 2.8cqw 7cqw; border-radius: 999px;
  background: linear-gradient(#8c2346, #6d1834); color: #f9eed4;
  text-decoration: none; font: 500 2.8cqw "Cinzel", serif;
  letter-spacing: .16em; text-transform: uppercase;
  box-shadow: 0 6px 18px rgba(140,35,70,.28);
}
.kms-back-btn {
  margin-top: 1.2cqw; background: none; border: 1px solid #c9b583;
  border-radius: 999px; padding: 1.8cqw 5cqw;
  font: 500 2.4cqw "Cinzel", serif; letter-spacing: .16em;
  color: #6b583a; text-transform: uppercase; cursor: pointer;
}
@media (prefers-reduced-motion: reduce) {
  #kms-stage * { animation-duration: .01s !important; }
}
`;

export default function KeralaMobileStoryCard({
  customState,
  isStudio = false,
  isMuted = true,
  onToggleSound = () => {},
  onInteraction = () => {},
  focusRequest = null,
}) {
  const [scene, setScene] = useState(isStudio ? 'cards' : 'cover');
  const [coverOpening, setCoverOpening] = useState(false);
  const [introVisible, setIntroVisible] = useState(false);
  const [introFading, setIntroFading] = useState(false);

  const [cardIdx, setCardIdx] = useState(0);
  const [leavingCardIdx, setLeavingCardIdx] = useState(null);
  const [enteringCardKey, setEnteringCardKey] = useState(0);
  const [busy, setBusy] = useState(false);

  const [coverSrc, setCoverSrc] = useState(DEFAULT_IMAGES.cover);
  const [ghatSrc, setGhatSrc] = useState(DEFAULT_IMAGES.ghat);
  const [boardSrc, setBoardSrc] = useState(DEFAULT_IMAGES.board);
  const [boardAr, setBoardAr] = useState(DEFAULT_CARD_AR);
  const [usingCustomCover, setUsingCustomCover] = useState(false);

  const introTimerRef = useRef(null);
  const cardTimerRef = useRef(null);
  const autoTimerRef = useRef(null);
  const touchStartRef = useRef(null);
  const detailsRef = useRef(null);

  const firstName = customState.bride || 'Karthik';
  const secondName = customState.groom || 'Meenakshi';
  const joiner = customState.joiner || '&';
  const monogram =
    customState.monogram ||
    `${firstName.trim().charAt(0).toUpperCase() || 'K'} ${secondName.trim().charAt(0).toUpperCase() || 'M'}`;

  const events = Array.isArray(customState.events) ? customState.events : [];
  const totalCards = events.length + 2;

  const targetDate = useMemo(
    () => parseDateSafe(customState.mainDate, customState.mainTime, events[events.length - 1]?.d),
    [customState.mainDate, customState.mainTime, events]
  );

  const [countdown, setCountdown] = useState({ d: '00', h: '00', m: '00', s: '00' });

  useEffect(() => {
    const tick = () => {
      let diff = Math.max(0, (targetDate.getTime() - Date.now()) / 1000);
      const vals = [86400, 3600, 60, 1].map((unit) => {
        const v = Math.floor(diff / unit);
        diff %= unit;
        return String(v).padStart(2, '0');
      });
      setCountdown({ d: vals[0], h: vals[1], m: vals[2], s: vals[3] });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  useEffect(() => {
    return () => {
      if (introTimerRef.current) clearTimeout(introTimerRef.current);
      if (cardTimerRef.current) clearTimeout(cardTimerRef.current);
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, []);

  // Studio section auto-focus (details, event cards, cover/music)
  useEffect(() => {
    if (!focusRequest || !focusRequest.section) return;
    const sec = focusRequest.section;
    if (introTimerRef.current) clearTimeout(introTimerRef.current);
    if (cardTimerRef.current) clearTimeout(cardTimerRef.current);
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    setBusy(false);
    setLeavingCardIdx(null);
    setCoverOpening(false);
    setIntroVisible(false);

    if (sec === 'details' || sec === 'family') {
      setScene('details');
      return;
    }
    if (sec === 'event') {
      let evIdx = typeof focusRequest.eventIndex === 'number' ? focusRequest.eventIndex : -1;
      if (evIdx < 0 && focusRequest.eventName) {
        const q = String(focusRequest.eventName).toLowerCase();
        evIdx = events.findIndex((ev) => String(ev.n || '').toLowerCase().includes(q));
      }
      if (evIdx < 0) evIdx = 0;
      setScene('cards');
      setCardIdx(Math.min(Math.max(1, evIdx + 1), totalCards - 1));
      return;
    }
    if (sec === 'music' || sec === 'hero') {
      setScene('cards');
      setCardIdx(0);
    }
  }, [focusRequest, events, totalCards]);

  const handleOpenInvitation = () => {
    if (coverOpening) return;
    onInteraction();
    setCoverOpening(true);
    setScene('intro');
    setIntroFading(false);
    setIntroVisible(false);
    introTimerRef.current = setTimeout(() => {
      setIntroVisible(true);
    }, isStudio ? 2000 : 3200);
  };

  const handleContinueFromIntro = () => {
    setIntroFading(true);
    setScene('cards');
    setCardIdx(0);
    setLeavingCardIdx(null);
    setEnteringCardKey((k) => k + 1);
    setBusy(false);
    setTimeout(() => {
      setIntroVisible(false);
      setIntroFading(false);
    }, 780);
  };

  const openDetails = () => {
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    if (introTimerRef.current) clearTimeout(introTimerRef.current);
    if (cardTimerRef.current) clearTimeout(cardTimerRef.current);
    onInteraction();
    setCoverOpening(false);
    setIntroVisible(false);
    setLeavingCardIdx(null);
    setBusy(false);
    setScene('details');
    if (detailsRef.current) detailsRef.current.scrollTop = 0;
  };

  const showCard = (nextIdx) => {
    if (busy || scene !== 'cards') return;
    if (nextIdx < 0) return;
    if (nextIdx >= totalCards) {
      openDetails();
      return;
    }
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    setBusy(true);
    setLeavingCardIdx(cardIdx);
    setCardIdx(nextIdx);
    setEnteringCardKey((k) => k + 1);
    cardTimerRef.current = setTimeout(() => {
      setLeavingCardIdx(null);
      setBusy(false);
    }, 1150);
  };

  // Auto-advance wooden board stack every 6s when idle outside Studio
  useEffect(() => {
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    if (scene !== 'cards' || busy || isStudio || totalCards <= 1) return;
    autoTimerRef.current = setTimeout(() => {
      showCard(cardIdx + 1);
    }, 6000);
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  });

  // LiveDemoModal header arrows & keyboard navigation
  useEffect(() => {
    const onMsg = (e) => {
      if (!e.data) return;
      if (e.data.action === 'nextSlide') {
        if (scene === 'cover') handleOpenInvitation();
        else if (scene === 'intro') handleContinueFromIntro();
        else if (scene === 'cards') showCard(cardIdx + 1);
      } else if (e.data.action === 'prevSlide') {
        if (scene === 'details') {
          setScene('cards');
          setLeavingCardIdx(null);
          setCardIdx(Math.max(0, totalCards - 1));
        } else if (scene === 'cards') {
          showCard(cardIdx - 1);
        }
      }
    };
    const onKey = (e) => {
      if (scene === 'cards') {
        if (e.key === 'ArrowRight') showCard(cardIdx + 1);
        else if (e.key === 'ArrowLeft') showCard(cardIdx - 1);
      }
    };
    window.addEventListener('message', onMsg);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('message', onMsg);
      document.removeEventListener('keydown', onKey);
    };
  });

  const handleBackgroundPick = (e) => {
    e.stopPropagation();
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const k = Math.min(1, 1080 / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = img.width * k;
          canvas.height = img.height * k;
          canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
          const url = canvas.toDataURL('image/jpeg', 0.88);
          if (scene === 'cover') {
            setCoverSrc(url);
            setUsingCustomCover(true);
          } else {
            setGhatSrc(url);
          }
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const handleBoardPick = (e) => {
    e.stopPropagation();
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        cutBoardFromSource(String(reader.result || ''), (cutUrl, ar) => {
          setBoardSrc(cutUrl);
          setBoardAr(ar);
        });
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const resetToCover = (e) => {
    e.stopPropagation();
    if (introTimerRef.current) clearTimeout(introTimerRef.current);
    if (cardTimerRef.current) clearTimeout(cardTimerRef.current);
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    setCoverOpening(false);
    setIntroVisible(false);
    setIntroFading(false);
    setLeavingCardIdx(null);
    setBusy(false);
    setScene('cover');
    setCardIdx(0);
  };

  const waClean = String(customState.whatsapp || '919444012345').replace(/[^\d]/g, '') || '919444012345';
  const waHref = `https://wa.me/${waClean}?text=${encodeURIComponent(
    `Warmest wishes to ${firstName} & ${secondName}! We look forward to celebrating with your family.`
  )}`;

  const renderCardInner = (idxToRender) => {
    if (idxToRender === 0) {
      return (
        <>
          <div className="kms-rose">With the blessings of our families</div>
          <i className="kms-rule" />
          <div className="kms-m">
            {customState.message ||
              'Together with our families, we joyfully invite you to bless our sacred temple wedding in Madurai.'}
          </div>
          {(customState.brideP || customState.groomP) && (
            <div className="kms-rs" style={{ marginTop: '.6cqw', fontSize: '2.75cqw' }}>
              {[customState.brideP, customState.groomP].filter(Boolean).join(' • ')}
            </div>
          )}
        </>
      );
    }

    if (idxToRender === totalCards - 1) {
      return (
        <>
          <div className="kms-t3">Your presence, our blessing</div>
          <i className="kms-rule" />
          <div className="kms-rs">
            {customState.family
              ? `With love, the ${customState.family}`
              : 'With folded hands and open hearts, we await you'}
          </div>
          <button
            type="button"
            className="kms-see-all"
            onClick={(e) => {
              e.stopPropagation();
              openDetails();
            }}
          >
            See All Ceremonies
          </button>
        </>
      );
    }

    const ev = events[idxToRender - 1] || {};
    const placeStr = formatPlace(ev.v || customState.mainVenue, ev.a || customState.mainCity);
    return (
      <>
        <div className="kms-sm">{formatDaysTag(ev.displayDate, ev.d)}</div>
        <div className="kms-h">{ev.n}</div>
        <i className="kms-rule" />
        <div className="kms-d">
          <span>{ev.displayDate || customState.mainDate}</span>
          {(ev.displayTime || customState.mainTime) && (
            <small>{ev.displayTime || customState.mainTime}</small>
          )}
        </div>
        <div className="kms-dots">
          <b />
          <b />
          <b />
        </div>
        <div className="kms-p">{placeStr}</div>
      </>
    );
  };

  const activeCuts = usingCustomCover ? EQUAL_IMG_CUTS : DEFAULT_IMG_CUTS;
  const stripCount = activeCuts.length - 1;
  const petalCount = scene === 'cards' ? 10 : 24;
  const petalSmall = scene === 'cards';
  const stageClass = isStudio ? 'studio' : '';

  return (
    <div id="kms-root">
      <style dangerouslySetInnerHTML={{ __html: SCOPED_CSS }} />
      <div
        id="kms-stage"
        style={{
          '--ar': String(boardAr),
          '--cd': `url('${boardSrc}')`,
        }}
        onTouchStart={(e) => {
          const t = e.changedTouches?.[0];
          if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (scene !== 'cards' || !touchStartRef.current) return;
          const t = e.changedTouches?.[0];
          if (!t) return;
          const dx = t.clientX - touchStartRef.current.x;
          const dy = t.clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          if (Math.abs(dx) > 40 || Math.abs(dy) > 45) {
            if (Math.abs(dx) >= Math.abs(dy)) showCard(dx < 0 ? cardIdx + 1 : cardIdx - 1);
            else showCard(dy < 0 ? cardIdx + 1 : cardIdx - 1);
          }
        }}
        onClick={(e) => {
          if (scene !== 'cards' || busy || e.target.closest('button,a')) return;
          const r = e.currentTarget.getBoundingClientRect();
          showCard(e.clientX - r.left < r.width / 3 ? cardIdx - 1 : cardIdx + 1);
        }}
      >
        {/* Kerala Backwater Sunset Ghat Layer */}
        <div className={`kms-layer kms-ghat ${scene !== 'cover' ? 'arrive' : ''}`}>
          <div className="kms-bg" style={{ backgroundImage: `url('${ghatSrc}')` }} />
        </div>

        {/* Falling Petals Layer */}
        {scene !== 'cover' && (
          <div className="kms-petals" aria-hidden="true">
            {Array.from({ length: petalCount }, (_, i) => {
              const s = petalSmall ? 3.5 + ((i * 1.7) % 3) : 5 + ((i * 2.1) % 5);
              return (
                <i
                  key={`${petalSmall ? 's' : 'l'}-${i}`}
                  className="kms-pt"
                  style={{
                    left: `${(i * 37) % 100}%`,
                    width: `${(s * 1.2).toFixed(1)}px`,
                    height: `${s.toFixed(1)}px`,
                    background: PETAL_COLS[i % PETAL_COLS.length],
                    animationDuration: `${6 + ((i * 1.9) % 6)}s`,
                    animationDelay: `-${(i * 1.3) % 9}s`,
                    '--dx': `${((i * 29) % 70) - 35}px`,
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Growing Vines & Butterflies Intro Layer */}
        {introVisible && (scene === 'intro' || introFading) && (
          <div
            className="kms-layer kms-intro"
            style={{
              opacity: introFading ? 0 : 1,
              pointerEvents: introFading ? 'none' : 'auto',
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleContinueFromIntro();
            }}
          >
            <div dangerouslySetInnerHTML={{ __html: VINES_MARKUP }} />
            <div className="kms-itx">
              <div className="kms-ln kms-bl" style={{ animationDelay: '0.2s' }}>
                With the blessings of our families
              </div>
              <div className="kms-ln kms-in" style={{ animationDelay: '0.45s' }}>
                {firstName}
              </div>
              <div className="kms-ln kms-am" style={{ animationDelay: '0.68s' }}>
                {joiner}
              </div>
              <div className="kms-ln kms-in" style={{ animationDelay: '0.9s' }}>
                {secondName}
              </div>
              <div className="kms-ln kms-tg" style={{ animationDelay: '1.15s' }}>
                invite you to celebrate their wedding
              </div>
              <div className="kms-ln kms-pill" style={{ animationDelay: '1.35s' }}>
                {customState.mainDate}
              </div>
              <div className="kms-ln kms-pl" style={{ animationDelay: '1.55s' }}>
                {formatPlace(customState.mainVenue, customState.mainCity)}
              </div>
            </div>
            <button
              type="button"
              className="kms-cont"
              onClick={(e) => {
                e.stopPropagation();
                handleContinueFromIntro();
              }}
            >
              CONTINUE
            </button>
          </div>
        )}

        {/* Couple Floating Sky Header */}
        <div className={`kms-hdr ${stageClass} ${scene === 'cards' ? '' : 'kms-hid'}`}>
          <span>{firstName}</span> <em>{joiner}</em> <span>{secondName}</span>
        </div>

        {/* Carved Red-Lacquer Wooden Board Card Stack */}
        <div className={`kms-host ${scene === 'cards' ? '' : 'kms-hid'}`}>
          {leavingCardIdx !== null && (
            <div
              key={`leaving-${leavingCardIdx}-${enteringCardKey}`}
              className={`kms-card ${stageClass} gone`}
            >
              <div className="kms-cin">{renderCardInner(leavingCardIdx)}</div>
            </div>
          )}
          <div
            key={`active-${cardIdx}-${enteringCardKey}-${firstName}-${secondName}`}
            className={`kms-card ${stageClass} ${enteringCardKey > 0 ? 'up' : ''}`}
          >
            <div className="kms-cin">{renderCardInner(cardIdx)}</div>
          </div>
        </div>

        <button
          type="button"
          className={`kms-chev l ${scene === 'cards' ? '' : 'kms-hid'}`}
          aria-label="Previous card"
          onClick={(e) => {
            e.stopPropagation();
            showCard(cardIdx - 1);
          }}
        >
          ◀
        </button>
        <button
          type="button"
          className={`kms-chev r ${scene === 'cards' ? '' : 'kms-hid'}`}
          aria-label="Next card"
          onClick={(e) => {
            e.stopPropagation();
            showCard(cardIdx + 1);
          }}
        >
          ▶
        </button>

        {/* Details & RSVP Sheet */}
        {scene === 'details' && (
          <div ref={detailsRef} className="kms-layer kms-details">
            <div dangerouslySetInnerHTML={{ __html: DETAILS_GARLAND_SVG }} />
            <div className="kms-dwrap">
              <div className="kms-sm">With joy, we invite you to celebrate</div>
              <div className="kms-nm">
                <span>{firstName}</span> <em>{joiner}</em> <span>{secondName}</span>
              </div>
              {(customState.brideP || customState.groomP) && (
                <div className="kms-rs" style={{ fontSize: '3.2cqw' }}>
                  {customState.brideP}
                  {customState.brideP && customState.groomP ? <br /> : null}
                  {customState.groomP}
                </div>
              )}
              <div className="kms-m">
                {customState.message ||
                  'Together with our families, we joyfully invite you to bless our sacred temple wedding in Madurai.'}
              </div>
              <i className="kms-rule" />
              {events.map((ev, idx) => {
                const placeStr = formatPlace(ev.v || customState.mainVenue, ev.a || customState.mainCity);
                return (
                  <div className="kms-ev" key={`${ev.n}-${idx}`}>
                    <div className="kms-sm">{formatDaysTag(ev.displayDate, ev.d)}</div>
                    <div className="kms-h">{ev.n}</div>
                    <div className="kms-d">
                      {ev.displayDate || customState.mainDate}
                      {(ev.displayTime || customState.mainTime) && (
                        <small>{ev.displayTime || customState.mainTime}</small>
                      )}
                    </div>
                    <div className="kms-p">{placeStr}</div>
                    <a
                      href={ev.map || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeStr)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Directions
                    </a>
                  </div>
                );
              })}
              {customState.family && (
                <div className="kms-rs" style={{ marginTop: '1cqw' }}>
                  With love, the {customState.family}
                </div>
              )}
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="kms-rsvp-btn"
              >
                RSVP on WhatsApp
              </a>
              <button
                type="button"
                className="kms-back-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setScene('cards');
                  setCardIdx(0);
                }}
              >
                Back to Cards
              </button>
            </div>
          </div>
        )}

        {/* Stacked Palm-Leaf Strips Cover */}
        {(scene === 'cover' || (scene === 'intro' && !introVisible)) && (
          <div className={`kms-layer kms-cover ${coverOpening ? 'open' : ''}`}>
            {Array.from({ length: stripCount }, (_, i) => (
              <div
                key={`strip-${i}`}
                className="kms-strip"
                style={{
                  clipPath: `inset(${activeCuts[i]}% 0 ${100 - activeCuts[i + 1]}% 0)`,
                  '--dx': `${STRIP_DX[i % STRIP_DX.length]}%`,
                  '--dl': `${(i * 0.28).toFixed(2)}s`,
                }}
              >
                <div className="kms-bg" style={{ backgroundImage: `url('${coverSrc}')` }} />
              </div>
            ))}
            <div
              className="kms-strip base"
              style={{
                clipPath: `inset(${activeCuts[stripCount]}% 0 0 0)`,
                '--dl': `${(stripCount * 0.28 + 0.1).toFixed(2)}s`,
              }}
            >
              <div className="kms-bg" style={{ backgroundImage: `url('${coverSrc}')` }} />
            </div>

            <div className="kms-ui">
              <div className="kms-shade" />
              <div className="kms-mono">{monogram}</div>
              <div className="kms-cvn">
                {firstName} {joiner} {secondName}
              </div>
              <div className="kms-cd">
                {[
                  ['Days', countdown.d],
                  ['Hours', countdown.h],
                  ['Minutes', countdown.m],
                  ['Seconds', countdown.s],
                ].map(([label, val]) => (
                  <div key={label}>
                    <b>{val}</b>
                    <i>{label}</i>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="kms-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenInvitation();
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17M3 21h18M15 6l4 1v14" />
                </svg>
                Open the invitation
              </button>
              <div className="kms-links">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openDetails();
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M3 7l9 6 9-6" />
                  </svg>
                  Reply to the invitation
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openDetails();
                  }}
                >
                  See the details
                  <svg viewBox="0 0 24 24" style={{ width: '3.2cqw', height: '3.2cqw' }} aria-hidden="true">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Top-Right Tools (Audio, Board/Background Swapper, Back to Cover) */}
        <div className={`kms-tools ${stageClass}`}>
          <button
            type="button"
            aria-label="Toggle sound"
            title={isMuted ? 'Unmute Music' : 'Mute Music'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSound();
            }}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
          {!isStudio && scene === 'cards' && (
            <button
              type="button"
              title="Change board picture"
              aria-label="Change wooden board image"
              onClick={handleBoardPick}
            >
              🪧
            </button>
          )}
          {!isStudio && (
            <button
              type="button"
              title="Change background picture"
              aria-label="Change background image"
              onClick={handleBackgroundPick}
            >
              🖼
            </button>
          )}
          {scene !== 'cover' && (
            <button
              type="button"
              title="Back to start"
              aria-label="Back to cover"
              onClick={resetToCover}
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
