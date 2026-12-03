'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { reportStudioActiveSection, suppressStudioReverseSync } from '@/lib/studio/studioSync';

const DEFAULT_IMAGES = {
  cover: '/template-04-mobile/cover.jpg',
  garden: '/template-04-mobile/garden.jpg',
};

const LEAF_COLS = ['#e0a93b', '#e8a9c0', '#8c2346', '#7fa07a'];
const LEAF_PATH = 'M0 0Q-13 -16 0 -42Q13 -16 0 0Z';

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
      let hours = 18;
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
  return new Date('2027-03-13T18:30:00+05:30');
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

function buildFlowerSvg(kind, idx) {
  if (kind === 0) {
    // Layered Royal Lotus / Rose Blossom
    const outer = repeat(8, (k) =>
      `<ellipse cy="-11" rx="5.2" ry="11.5" fill="${idx % 2 ? '#b82956' : '#d65a82'}" stroke="#fff5eb" stroke-width=".6" transform="rotate(${k * 45})"/>`
    );
    const inner = repeat(6, (k) =>
      `<ellipse cy="-6.5" rx="3.4" ry="7" fill="${idx % 2 ? '#e88aa8' : '#8c2346'}" transform="rotate(${k * 60 + 18})"/>`
    );
    return `${outer}${inner}<circle r="4.2" fill="#f3c558"/><circle r="1.8" fill="#8c2346"/>`;
  }
  if (kind === 1) {
    // Rich Marigold Rosette
    const petalsA = repeat(10, (k) =>
      `<ellipse cy="-11.5" rx="3.6" ry="11" fill="#e69c24" stroke="#fff2c8" stroke-width=".45" transform="rotate(${k * 36})"/>`
    );
    const petalsB = repeat(8, (k) =>
      `<ellipse cy="-7.5" rx="3" ry="7.2" fill="#f5c956" transform="rotate(${k * 45 + 18})"/>`
    );
    return `${petalsA}${petalsB}<circle r="3.6" fill="#9c2944"/><circle r="1.6" fill="#ffeaa7"/>`;
  }
  // White Jasmine / Mogra Star Blossom
  const jas = repeat(6, (k) =>
    `<ellipse cy="-10" rx="4.2" ry="10.2" fill="#fffdf6" stroke="#dfcda2" stroke-width=".7" transform="rotate(${k * 60})"/>`
  );
  return `${jas}<circle r="3.8" fill="#ebc054"/><circle r="1.5" fill="#9c6a16"/>`;
}

function buildCornerFloralCluster(x, y, flipX = false, flipY = false) {
  const sx = flipX ? -1 : 1;
  const sy = flipY ? -1 : 1;
  const leaves = [
    [-12, 26, -32], [8, 12, 22], [28, 20, 48], [18, 44, 65], [44, 8, 15],
  ].map(([lx, ly, rot]) =>
    `<ellipse cx="${lx}" cy="${ly}" rx="12" ry="4.5" fill="#63874f" opacity=".88" transform="rotate(${rot} ${lx} ${ly})"/>`
  ).join('');
  return `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">
    ${leaves}
    <g transform="translate(22 24) scale(.95)">${buildFlowerSvg(0, 0)}</g>
    <g transform="translate(46 16) scale(.68)">${buildFlowerSvg(2, 1)}</g>
    <g transform="translate(14 52) scale(.72)">${buildFlowerSvg(1, 2)}</g>
    <g transform="translate(36 44) scale(.55)">${buildFlowerSvg(2, 3)}</g>
  </g>`;
}

function buildIntroMandalaSvg() {
  const cx = 180;
  const cy = 278;
  const r = 158;

  // Lush botanical foliage fanned outward around the mandala circle
  const foliage = repeat(24, (i) => {
    const angle = i * (360 / 24);
    const tilt = i % 2 ? -24 : 24;
    const leafCol = i % 3 === 0 ? '#5c7f49' : i % 3 === 1 ? '#799962' : '#8aa86f';
    return `<g transform="rotate(${angle} ${cx} ${cy}) translate(${cx} ${cy - r}) rotate(${tilt})">
      <g class="ums-lf" style="animation-delay:${(0.06 + i * 0.025).toFixed(2)}s">
        <path d="M0 4Q-10 -13 0 -30Q10 -13 0 4Z" fill="${leafCol}" opacity=".9"/>
      </g>
    </g>`;
  });

  // 12 sculpted radial blossoms (Lotus, Marigold, Jasmine) blooming around the circle
  const blossoms = repeat(12, (i) => {
    const angle = i * 30;
    const scale = i % 2 === 0 ? 1.08 : 0.92;
    return `<g transform="rotate(${angle} ${cx} ${cy}) translate(${cx} ${cy - r - 12}) scale(${scale})">
      <g class="ums-fl" style="animation-delay:${(0.12 + i * 0.055).toFixed(2)}s">
        ${buildFlowerSvg(i % 3, i)}
      </g>
    </g>`;
  });

  // Delicate outer gold pearl beads
  const dots = repeat(36, (i) => {
    const rad = (i * 10 * Math.PI) / 180;
    return `<circle class="ums-dt" style="animation-delay:${(0.2 + i * 0.015).toFixed(2)}s" cx="${(cx + 196 * Math.sin(rad)).toFixed(1)}" cy="${(cy - 196 * Math.cos(rad)).toFixed(1)}" r="${i % 3 === 0 ? '2.8' : '1.9'}" fill="#8c6d2c"/>`;
  });

  return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="umsGl"><stop offset="0" stop-color="#fffdf4" stop-opacity=".95"/><stop offset=".68" stop-color="#f6e7bb" stop-opacity=".42"/><stop offset="1" stop-color="#f3dd93" stop-opacity="0"/></radialGradient>
    </defs>
    ${buildCornerFloralCluster(10, 12, false, false)}
    ${buildCornerFloralCluster(10, 628, false, true)}
    ${buildCornerFloralCluster(350, 628, true, true)}
    <g class="ums-sp2" fill="none" stroke="#c8b074" stroke-width="1.25" opacity=".75">
      <rect x="${cx - 146}" y="${cy - 146}" width="292" height="292" transform="rotate(45 ${cx} ${cy})"/>
      <rect x="${cx - 166}" y="${cy - 166}" width="332" height="332" transform="rotate(15 ${cx} ${cy})"/>
    </g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#umsGl)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#c8ad68" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="${r - 9}" fill="none" stroke="#d9c388" stroke-width=".9" stroke-dasharray="3 5"/>
    <g class="ums-sp">${foliage}${blossoms}${dots}</g>
  </svg>`;
}

function buildCornerSvg(cls) {
  const dots = [
    [11, 11], [24, 8], [8, 24], [20, 22], [33, 6], [6, 36],
  ].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#f1e9d3" stroke="#b79c62" stroke-width=".6"/>`).join('');
  return `<svg class="ums-cn ${cls}" viewBox="0 0 50 50" aria-hidden="true"><path d="M0 0H50Q45 3 40 3Q31 3 31 12Q31 19 24 19Q16 19 16 27Q16 33 10 35Q3 37 3 44Q3 48 0 50Z" fill="#dccfa9" stroke="#b79c62" stroke-width="1"/>${dots}</svg>`;
}

const SPRIG_SVG = `<svg class="ums-sprig" viewBox="0 0 100 34" aria-hidden="true"><g>${repeat(7, (i) => `<ellipse cx="${10 + i * 13}" cy="${22 - (i % 2) * 6}" rx="9" ry="3.6" fill="#5a8a3c" transform="rotate(${i % 2 ? -25 : 25} ${10 + i * 13} ${22 - (i % 2) * 6})"/>`)}${repeat(5, (i) => `<g transform="translate(${16 + i * 17} ${14 + (i % 2) * 6})">${repeat(5, (k) => `<ellipse cy="-4.6" rx="2.6" ry="5" fill="#fff" stroke="#e8e0cc" stroke-width=".4" transform="rotate(${k * 72})"/>`)}<circle r="1.7" fill="#f2c94c"/></g>`)}</g></svg>`;

const DETAILS_GARLAND_SVG = `<svg viewBox="0 0 360 70" style="position:absolute;top:0;left:0;width:100%;pointer-events:none" aria-hidden="true">${repeat(15, (i) => {
  const x = i * 25;
  const y = 8 + 13 * Math.abs(Math.sin(i / 2.2));
  return `<g transform="translate(${x} ${y.toFixed(1)})"><circle r="11" fill="${i % 2 ? '#c3205a' : '#f0a623'}"/><circle r="7" fill="none" stroke="#fff3" stroke-width="1.5"/><circle r="3" fill="${i % 2 ? '#ffd0dc' : '#fff0b0'}"/>${i % 3 === 1 ? '<path d="M0 11v8" stroke="#b8923c"/><path d="M-3 19h6l-1 7h-4z" fill="#d9a441"/>' : ''}</g>`;
})}</svg>`;

const SCOPED_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Jost:wght@400;500;600&family=Cinzel:wght@500;600&display=swap');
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
#ums-root {
  --ums-ink: #26302a;
  --ums-rose: #8c2346;
  --ums-gold: #b8923c;
  --ums-paper: #f1e9d3;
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
#ums-stage {
  position: relative;
  width: 100%;
  max-width: 480px;
  height: 100%;
  margin: 0 auto;
  overflow: hidden;
  background: #222;
  container-type: inline-size;
  user-select: none;
  color: var(--ums-ink);
  isolation: isolate;
}
.ums-layer { position: absolute; inset: 0; }
.ums-bg { position: absolute; inset: 0; background-size: cover; background-position: center; }
.ums-hid { opacity: 0; pointer-events: none; }

/* Cover */
.ums-cover { z-index: 6; transform-origin: 50% 60%; background: #2a211c; }
.ums-cover.open { animation: umsDolly 3.2s cubic-bezier(.55,0,.35,1) forwards; pointer-events: none; }
@keyframes umsDolly {
  0% { transform: scale(1); opacity: 1; }
  55% { transform: scale(2.3); opacity: 1; }
  100% { transform: scale(3.6); opacity: 0; }
}
.ums-cover .ums-ui { transition: opacity .5s; }
.ums-cover.open .ums-ui { opacity: 0; }
.ums-shade {
  position: absolute; inset: 0;
  background: linear-gradient(transparent 56%, rgba(20,12,8,.55) 74%, rgba(20,12,8,.82));
}
.ums-cd {
  position: absolute; left: 0; right: 0; top: 68%;
  display: flex; gap: 1.5cqw; justify-content: center;
}
.ums-cd div {
  width: 15.2cqw; height: 15.2cqw; border-radius: 50%;
  border: 1px solid rgba(255,255,255,.32);
  background: rgba(25,18,12,.64); backdrop-filter: blur(4px);
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  color: #f4ead3;
}
.ums-cd b { font: 500 5.2cqw/1 "Playfair Display", serif; }
.ums-cd i {
  font: 500 1.7cqw "Cinzel", serif; letter-spacing: .14em;
  text-transform: uppercase; font-style: normal; margin-top: .7cqw;
}
.ums-btn {
  position: absolute; left: 50%; top: 79.5%; transform: translateX(-50%);
  border: 0; border-radius: 999px; padding: 2.7cqw 6.5cqw;
  font: 600 3.7cqw "Jost", sans-serif; color: #2c1d05;
  background: linear-gradient(#ebc36c, #d29c3b);
  box-shadow: 0 8px 20px rgba(0,0,0,.45); cursor: pointer;
  white-space: nowrap; display: flex; align-items: center; gap: 2cqw;
}
.ums-btn svg, .ums-links svg {
  width: 4cqw; height: 4cqw; fill: none; stroke: currentColor;
  stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;
}
.ums-links {
  position: absolute; bottom: 3.4%; left: 0; right: 0;
  display: flex; justify-content: center; gap: 5cqw;
}
.ums-links button {
  background: none; border: 0; padding: 0;
  color: #f4ead3; font: 400 3.1cqw "Jost", sans-serif;
  cursor: pointer; display: flex; align-items: center; gap: 1.4cqw; opacity: .94;
}

/* Garden & Petals */
.ums-garden.arrive { animation: umsArrive 3.6s ease-out both; }
@keyframes umsArrive { from { transform: scale(1.45); } to { transform: scale(1); } }
.ums-petals {
  position: absolute; inset: 0; z-index: 6; pointer-events: none;
  overflow: hidden; transition: opacity 1s;
}
.ums-pt {
  position: absolute; top: -5%; border-radius: 60% 40% 60% 40%;
  animation: umsPetalFall linear infinite;
}
@keyframes umsPetalFall {
  from { top: -5%; transform: translateX(0) rotate(0deg); }
  to { top: 105%; transform: translateX(var(--dx)) rotate(540deg); }
}
.ums-petals.white .ums-pt { background: #fff !important; opacity: .88; }

/* Intro Mandala Layer */
.ums-intro {
  z-index: 5;
  background: radial-gradient(circle at 50% 44%, #fdf8e7, #f1e6c5);
  transition: opacity 1.1s ease;
}
.ums-intro svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.ums-sp { transform-origin: 180px 278px; animation: umsSpin 90s linear infinite; }
.ums-sp2 { transform-origin: 180px 278px; animation: umsSpin 140s linear infinite reverse; }
@keyframes umsSpin { to { transform: rotate(360deg); } }
.ums-lf { transform-origin: 0 0; animation: umsBloomIn .7s cubic-bezier(.22,1,.36,1) both; }
.ums-fl { transform-origin: 0 0; animation: umsBloomIn .75s cubic-bezier(.22,1.15,.36,1) both; }
@keyframes umsBloomIn { from { transform: scale(0) rotate(-18deg); opacity: 0; } to { transform: scale(1) rotate(0deg); opacity: 1; } }
.ums-dt { animation: umsDtIn .7s ease both; }
@keyframes umsDtIn { from { opacity: 0; } to { opacity: .85; } }
.ums-itx {
  position: absolute; left: 15%; right: 15%; top: 43.5%; transform: translateY(-50%);
  text-align: center; display: flex; flex-direction: column; align-items: center; gap: 1.2cqw;
  z-index: 8;
}
.ums-ln { opacity: 0; transform: translateY(6px); animation: umsRise .8s ease forwards; }
@keyframes umsRise { to { opacity: 1; transform: none; } }
.ums-bl { font: 500 3.5cqw/1.2 "Playfair Display", serif; color: var(--ums-rose); }
.ums-in { font: 500 10.6cqw/1 "Playfair Display", serif; color: var(--ums-ink); }
.ums-am { font: italic 500 4.8cqw/1 "Playfair Display", serif; color: var(--ums-rose); }
.ums-tg { font: 400 3cqw/1.3 "Jost", sans-serif; color: #555a4c; }
.ums-pill {
  margin-top: 1cqw; font: 600 2.35cqw/1 "Jost", sans-serif;
  letter-spacing: .15em; text-transform: uppercase; color: #3b3a2c;
  border: 1px solid #c9b57a; border-radius: 99px;
  padding: 1.4cqw 3.4cqw; background: rgba(232,208,130,.38);
}
.ums-pl { font: 400 2.35cqw/1.35 "Jost", sans-serif; color: #555a4c; max-width: 74%; }
.ums-cont {
  position: absolute; left: 50%; bottom: 6%; transform: translateX(-50%); z-index: 9;
  border: 1px solid rgba(132,96,26,.45); border-radius: 999px;
  padding: 2.3cqw 7.4cqw;
  background: linear-gradient(180deg, #f6d98a, #d39c38);
  box-shadow: 0 7px 20px rgba(96,68,16,.28), inset 0 1px 0 rgba(255,255,255,.65);
  font: 600 2.85cqw "Cinzel", serif;
  letter-spacing: .22em; color: #2b1c04; cursor: pointer;
  white-space: nowrap;
}

/* Header & Rolling Scroll Botanical Card */
.ums-hdr {
  position: absolute; left: 0; right: 0; top: 6.4%;
  text-align: center; font: 400 7.6cqw/1.1 "Playfair Display", serif;
  color: var(--ums-ink); z-index: 3; transition: opacity .9s;
  padding: 0 11cqw;
}
.ums-hdr:before {
  content: ""; position: absolute; inset: -1cqw 14cqw;
  background: radial-gradient(ellipse, rgba(255,255,255,.85), transparent 72%);
  filter: blur(6px); z-index: -1;
}
.ums-hdr em, .ums-nm em {
  font-style: italic; color: var(--ums-rose); font-size: .6em; padding: 0 .08em;
}
.ums-card-wrap {
  position: absolute; left: 11.5%; right: 11.5%; top: 21%; height: 50%;
  z-index: 4; transition: opacity .6s;
}
.ums-sheet {
  position: relative; width: 100%; height: 100%; overflow: hidden;
  background: radial-gradient(circle at 50% 30%, #f7f1df, var(--ums-paper));
  box-shadow: 0 14px 36px rgba(55,36,8,.42);
  border: .5cqw solid #d9cba6;
  clip-path: inset(0% 0% 0% 0%);
  will-change: clip-path;
}
.ums-sheet:before {
  content: ""; position: absolute; inset: 1.6cqw;
  border: 1px solid #cdb67c; pointer-events: none; z-index: 2;
}
.ums-curl-glow {
  position: absolute; inset: 0; pointer-events: none; opacity: 0; z-index: 4;
  background: linear-gradient(180deg, rgba(65,42,10,.28) 0%, transparent 18%, transparent 82%, rgba(65,42,10,.28) 100%);
}
.ums-rod {
  position: absolute; left: -3.2cqw; right: -3.2cqw; height: 2.5cqw;
  border-radius: 999px;
  background: linear-gradient(180deg, #fae8ad 0%, #d49f3f 48%, #7d5312 100%);
  box-shadow: 0 4px 12px rgba(45,28,4,.45), inset 0 1px 0 rgba(255,255,255,.75);
  border: 1px solid #8c6419;
  z-index: 7; pointer-events: none;
  will-change: top, transform;
}
.ums-rod:before, .ums-rod:after {
  content: ""; position: absolute; top: 50%; transform: translateY(-50%);
  width: 3.1cqw; height: 3.5cqw; border-radius: 99px;
  background: radial-gradient(circle at 35% 30%, #fff0b8, #c7902e 65%, #6e480e);
  border: 1px solid #755011;
  box-shadow: 0 2px 6px rgba(0,0,0,.35);
}
.ums-rod:before { left: -1.3cqw; }
.ums-rod:after { right: -1.3cqw; }
.ums-rod.top { top: -1.2cqw; }
.ums-rod.bot { top: calc(100% - 1.3cqw); }

.ums-sprig-top {
  position: absolute; left: 50%; top: -5.2cqw; width: 25cqw; transform: translateX(-50%);
  z-index: 9; pointer-events: none;
}

/* Scroll Roll-Up (leaving forward) -> Scroll Unroll-Down (entering forward) */
.ums-card-wrap.roll-up .ums-sheet { animation: umsClipRollUp .56s cubic-bezier(.52,0,.74,.36) forwards; }
.ums-card-wrap.roll-up .ums-rod.bot { animation: umsRodBotUp .56s cubic-bezier(.52,0,.74,.36) forwards; }
.ums-card-wrap.roll-up .ums-curl-glow { opacity: 1; }

.ums-card-wrap.unroll-down .ums-sheet { animation: umsClipUnrollDown .72s cubic-bezier(.22,1,.36,1) forwards; }
.ums-card-wrap.unroll-down .ums-rod.bot { animation: umsRodBotDown .72s cubic-bezier(.22,1,.36,1) forwards; }
.ums-card-wrap.unroll-down .ums-curl-glow { animation: umsGlowFade .72s ease forwards; }

/* Reverse: Scroll Roll-Down (leaving backward) -> Scroll Unroll-Up (rolling back open!) */
.ums-card-wrap.roll-down .ums-sheet { animation: umsClipRollDown .56s cubic-bezier(.52,0,.74,.36) forwards; }
.ums-card-wrap.roll-down .ums-rod.top { animation: umsRodTopDown .56s cubic-bezier(.52,0,.74,.36) forwards; }
.ums-card-wrap.roll-down .ums-sprig-top { animation: umsSprigDown .56s cubic-bezier(.52,0,.74,.36) forwards; }
.ums-card-wrap.roll-down .ums-curl-glow { opacity: 1; }

.ums-card-wrap.unroll-up .ums-sheet { animation: umsClipUnrollUp .72s cubic-bezier(.22,1,.36,1) forwards; }
.ums-card-wrap.unroll-up .ums-rod.top { animation: umsRodTopUp .72s cubic-bezier(.22,1,.36,1) forwards; }
.ums-card-wrap.unroll-up .ums-sprig-top { animation: umsSprigUp .72s cubic-bezier(.22,1,.36,1) forwards; }
.ums-card-wrap.unroll-up .ums-curl-glow { animation: umsGlowFade .72s ease forwards; }

@keyframes umsClipRollUp { from { clip-path: inset(0% 0% 0% 0%); } to { clip-path: inset(0% 0% 97% 0%); } }
@keyframes umsClipUnrollDown { from { clip-path: inset(0% 0% 97% 0%); } to { clip-path: inset(0% 0% 0% 0%); } }
@keyframes umsRodBotUp { from { top: calc(100% - 1.3cqw); } to { top: .8cqw; } }
@keyframes umsRodBotDown { from { top: .8cqw; } to { top: calc(100% - 1.3cqw); } }

@keyframes umsClipRollDown { from { clip-path: inset(0% 0% 0% 0%); } to { clip-path: inset(97% 0% 0% 0%); } }
@keyframes umsClipUnrollUp { from { clip-path: inset(97% 0% 0% 0%); } to { clip-path: inset(0% 0% 0% 0%); } }
@keyframes umsRodTopDown { from { top: -1.2cqw; } to { top: calc(100% - 1.5cqw); } }
@keyframes umsRodTopUp { from { top: calc(100% - 1.5cqw); } to { top: -1.2cqw; } }
@keyframes umsSprigDown { from { top: -5.2cqw; } to { top: calc(100% - 5.5cqw); } }
@keyframes umsSprigUp { from { top: calc(100% - 5.5cqw); } to { top: -5.2cqw); } }
@keyframes umsGlowFade { from { opacity: 1; } to { opacity: 0; } }

.ums-cn { position: absolute; width: 13.5cqw; height: 13.5cqw; top: -.6cqw; left: -.6cqw; pointer-events: none; z-index: 3; }
.ums-cn.b { right: -.6cqw; left: auto; transform: scaleX(-1); }
.ums-cn.c { top: auto; bottom: -.6cqw; transform: scaleY(-1); }
.ums-cn.d { top: auto; left: auto; right: -.6cqw; bottom: -.6cqw; transform: scale(-1); }
.ums-sprig { width: 100%; height: auto; display: block; }

.ums-cin {
  position: absolute; inset: 6.5cqw 5cqw;
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; text-align: center; gap: 2.1cqw;
}
.ums-cin > * { opacity: 0; transform: translateY(6px); animation: umsRise .7s ease forwards; }
.ums-cin > :nth-child(1) { animation-delay: .12s; }
.ums-cin > :nth-child(2) { animation-delay: .22s; }
.ums-cin > :nth-child(3) { animation-delay: .32s; }
.ums-cin > :nth-child(4) { animation-delay: .42s; }
.ums-cin > :nth-child(5) { animation-delay: .52s; }
.ums-cin > :nth-child(6) { animation-delay: .62s; }
.ums-cin > :nth-child(7) { animation-delay: .72s; }

.ums-sm { font: 500 2.3cqw "Jost", sans-serif; letter-spacing: .28em; text-transform: uppercase; color: #8a7a4e; }
.ums-h { font: 400 9.4cqw/1.05 "Playfair Display", serif; color: var(--ums-ink); }
.ums-t3 { font: 400 8.2cqw/1.12 "Playfair Display", serif; color: var(--ums-ink); }
.ums-rose { font: 400 5.1cqw/1.22 "Playfair Display", serif; color: var(--ums-rose); }
.ums-rs { font: 400 3.4cqw/1.3 "Jost", sans-serif; color: #8c3d58; }
.ums-d { font: 400 4.2cqw/1.2 "Playfair Display", serif; color: var(--ums-ink); }
.ums-t { font: 400 3.2cqw "Playfair Display", serif; letter-spacing: .08em; color: #4a4f43; }
.ums-p { font: 400 3.9cqw/1.25 "Playfair Display", serif; color: var(--ums-ink); }
.ums-m { font: 400 3.6cqw/1.32 "Jost", sans-serif; color: #3f4439; }
.ums-rule {
  width: 17cqw; height: 7px; position: relative; display: block;
  background: linear-gradient(90deg,transparent,#b8923c) 0 50%/42% 1px no-repeat, linear-gradient(270deg,transparent,#b8923c) 100% 50%/42% 1px no-repeat;
}
.ums-rule:after {
  content: ""; position: absolute; left: 50%; top: 50%;
  width: 5px; height: 5px; background: #8a6a2a;
  transform: translate(-50%,-50%) rotate(45deg);
}
.ums-dots { display: flex; gap: 2cqw; align-items: center; }
.ums-dots b { width: 1.2cqw; height: 1.2cqw; background: #5a4a24; transform: rotate(45deg); }
.ums-dots b:nth-child(2) { width: 1.9cqw; height: 1.9cqw; }

.ums-chev {
  position: absolute; top: 48%; z-index: 8; width: 4.5cqw; height: 9cqw;
  border: 0; background: rgba(45,42,40,.68); color: #fff;
  font-size: 2.8cqw; cursor: pointer; display: grid; place-items: center;
}
.ums-chev.l { left: 0; border-radius: 0 8cqw 8cqw 0; }
.ums-chev.r { right: 0; border-radius: 8cqw 0 0 8cqw; }

/* Toolbar */
.ums-tools {
  position: absolute; top: 9px; right: 9px; z-index: 30;
  display: flex; gap: 5px;
}
.ums-tools button {
  width: 28px; height: 28px; border-radius: 50%;
  border: 1px solid rgba(255,255,255,.28);
  background: rgba(20,14,10,.62); backdrop-filter: blur(4px);
  color: #f6ecd2; font-size: 12px; cursor: pointer;
  display: grid; place-items: center; transition: transform .15s, background .15s;
}
.ums-tools button:hover { background: rgba(20,14,10,.88); transform: scale(1.06); }

/* Details View */
.ums-details {
  z-index: 7; overflow-y: auto; background: #f6f0dd;
  transition: opacity .7s ease;
  scrollbar-width: none; -ms-overflow-style: none;
}
.ums-details::-webkit-scrollbar { display: none; }
.ums-dwrap {
  padding: 25cqw 8.5cqw 14cqw; text-align: center;
  display: flex; flex-direction: column; align-items: center; gap: 2.8cqw;
}
.ums-nm { font: 400 11.2cqw/1.05 "Playfair Display", serif; color: var(--ums-ink); }
.ums-ev {
  width: 100%; padding: 4cqw 0; border-top: 1px solid #d9c593;
  display: flex; flex-direction: column; align-items: center; gap: 1cqw;
}
.ums-ev .ums-h { font-size: 7.4cqw; }
.ums-ev a {
  margin-top: 1cqw; font: 600 2.6cqw "Cinzel", serif; letter-spacing: .2em;
  color: var(--ums-rose); text-decoration: none; text-transform: uppercase;
}
.ums-rsvp-btn {
  margin-top: 2cqw; display: inline-flex; align-items: center; gap: 2cqw;
  padding: 2.8cqw 6.5cqw; border-radius: 999px;
  background: linear-gradient(#9b2b51, #761b3a); color: #fff;
  font: 600 3.4cqw "Jost", sans-serif; text-decoration: none;
  box-shadow: 0 6px 16px rgba(140,35,70,.3);
}
@media (prefers-reduced-motion: reduce) {
  #ums-root * { animation-duration: .01s !important; }
}
`;

export default function UdaipurMobileStoryCard({
  customState,
  isStudio = false,
  isMuted = true,
  onToggleSound = () => {},
  onInteraction = () => {},
  focusRequest = null,
}) {
  const [scene, setScene] = useState('cover');
  const [coverOpening, setCoverOpening] = useState(false);
  const [introVisible, setIntroVisible] = useState(false);
  const [introFading, setIntroFading] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [cardAnim, setCardAnim] = useState('');
  const [busy, setBusy] = useState(false);
  const [coverSrc, setCoverSrc] = useState(DEFAULT_IMAGES.cover);
  const [gardenSrc, setGardenSrc] = useState(DEFAULT_IMAGES.garden);
  const [countdown, setCountdown] = useState({ d: '00', h: '00', m: '00', s: '00' });

  const introTimerRef = useRef(null);
  const animTimerRef = useRef(null);
  const busyTimerRef = useRef(null);
  const autoRollTimerRef = useRef(null);
  const detailsRef = useRef(null);
  const touchStartX = useRef(null);
  const initialNamesSigRef = useRef(null);

  const bride = customState.bride || 'Tara';
  const groom = customState.groom || 'Kabir';
  const joiner = customState.joiner || '&';

  // In Customize Studio, reveal Card 0 as soon as names or invitation note are typed so live edits are visible right away
  useEffect(() => {
    const sig = `${bride}|${groom}|${joiner}|${customState.message || ''}`;
    if (initialNamesSigRef.current === null) {
      initialNamesSigRef.current = sig;
      return;
    }
    if (isStudio && scene === 'cover' && sig !== initialNamesSigRef.current) {
      setScene('cards');
      setCardIdx(0);
    }
  }, [bride, groom, joiner, customState.message, isStudio, scene]);
  const events = Array.isArray(customState.events) && customState.events.length > 0
    ? customState.events
    : [];
  const totalCards = events.length + 2;

  const petals = useMemo(() => (
    Array.from({ length: 20 }, (_, i) => ({
      id: i,
      left: `${((i * 19 + 5) % 94) + 3}%`,
      size: 6 + (i % 4) * 2.2,
      color: LEAF_COLS[i % 4],
      duration: `${6 + (i % 5) * 1.1}s`,
      delay: `-${(i % 7) * 1.1}s`,
      dx: `${(i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 8)}px`,
    }))
  ), []);

  const introSvgMarkup = useMemo(() => buildIntroMandalaSvg(), []);
  const cornersOnlyMarkup = useMemo(
    () => buildCornerSvg('a') + buildCornerSvg('b') + buildCornerSvg('c') + buildCornerSvg('d'),
    []
  );

  // Live countdown
  useEffect(() => {
    const updateTick = () => {
      const target = parseDateSafe(
        customState.mainDate,
        customState.mainTime,
        events[events.length - 1]?.d || '2027-03-13T18:30:00+05:30'
      );
      let rem = Math.max(0, target.getTime() - Date.now()) / 1000;
      const d = Math.floor(rem / 86400); rem %= 86400;
      const h = Math.floor(rem / 3600); rem %= 3600;
      const m = Math.floor(rem / 60); rem %= 60;
      const s = Math.floor(rem);
      setCountdown({
        d: String(d).padStart(2, '0'),
        h: String(h).padStart(2, '0'),
        m: String(m).padStart(2, '0'),
        s: String(s).padStart(2, '0'),
      });
    };
    updateTick();
    const id = setInterval(updateTick, 1000);
    return () => clearInterval(id);
  }, [customState.mainDate, customState.mainTime, events]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (introTimerRef.current) clearTimeout(introTimerRef.current);
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
      if (busyTimerRef.current) clearTimeout(busyTimerRef.current);
      if (autoRollTimerRef.current) clearTimeout(autoRollTimerRef.current);
    };
  }, []);

  const pendingUserSyncRef = useRef(false);

  useEffect(() => {
    if (!isStudio || !pendingUserSyncRef.current) return;
    pendingUserSyncRef.current = false;
    if (scene === 'cover') {
      reportStudioActiveSection(true, { section: 'names' });
    } else if (scene === 'intro') {
      reportStudioActiveSection(true, { section: 'words' });
    } else if (scene === 'details') {
      reportStudioActiveSection(true, { section: 'family' });
    } else if (scene === 'cards') {
      if (cardIdx === 0) {
        reportStudioActiveSection(true, { section: 'words' });
      } else if (cardIdx >= 1 && cardIdx <= events.length) {
        reportStudioActiveSection(true, { section: 'event', eventIndex: cardIdx - 1 });
      } else {
        reportStudioActiveSection(true, { section: 'family' });
      }
    }
  }, [isStudio, scene, cardIdx, events.length]);

  // Studio section focus support (when user edits events/family/details in right panel)
  useEffect(() => {
    if (!focusRequest) return;
    suppressStudioReverseSync(950);
    pendingUserSyncRef.current = false;
    const sec = focusRequest.section || 'hero';
    if (introTimerRef.current) clearTimeout(introTimerRef.current);
    if (autoRollTimerRef.current) clearTimeout(autoRollTimerRef.current);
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
  }, [focusRequest]);

  const handleOpenInvitation = () => {
    if (coverOpening) return;
    onInteraction();
    pendingUserSyncRef.current = true;
    setCoverOpening(true);
    setScene('intro');
    setIntroFading(false);
    setIntroVisible(false);
    introTimerRef.current = setTimeout(() => {
      setIntroVisible(true);
    }, isStudio ? 2400 : 4200);
  };

  const handleContinueFromIntro = () => {
    pendingUserSyncRef.current = true;
    setIntroFading(true);
    setTimeout(() => {
      setIntroVisible(false);
      setScene('cards');
      setCardIdx(0);
      setCardAnim('unroll-down');
      setBusy(true);
      busyTimerRef.current = setTimeout(() => {
        setCardAnim('');
        setBusy(false);
      }, 740);
    }, 650);
  };

  const goCardStep = (delta, fromUser = false) => {
    if (busy || scene !== 'cards' || totalCards <= 0) return;
    if (fromUser) pendingUserSyncRef.current = true;
    if (autoRollTimerRef.current) clearTimeout(autoRollTimerRef.current);
    const next = (cardIdx + delta + totalCards) % totalCards;
    const isForward = delta >= 0;
    setBusy(true);
    setCardAnim(isForward ? 'roll-up' : 'roll-down');
    animTimerRef.current = setTimeout(() => {
      setCardIdx(next);
      setCardAnim(isForward ? 'unroll-down' : 'unroll-up');
      busyTimerRef.current = setTimeout(() => {
        setCardAnim('');
        setBusy(false);
      }, 740);
    }, 560);
  };

  // Gentle auto roll-and-unroll carousel when idle in cards mode (loops cleanly across all cards)
  useEffect(() => {
    if (autoRollTimerRef.current) clearTimeout(autoRollTimerRef.current);
    if (scene !== 'cards' || busy || isStudio || totalCards <= 1) return;
    autoRollTimerRef.current = setTimeout(() => {
      goCardStep(1);
    }, 6400);
    return () => {
      if (autoRollTimerRef.current) clearTimeout(autoRollTimerRef.current);
    };
  });

  // Listen to LiveDemoModal header prev/next arrows & keyboard navigation
  useEffect(() => {
    const onMsg = (e) => {
      if (!e.data) return;
      if (e.data.action === 'nextSlide') {
        if (scene === 'cover') handleOpenInvitation();
        else if (scene === 'intro') handleContinueFromIntro();
        else if (scene === 'cards') goCardStep(1, true);
      } else if (e.data.action === 'prevSlide') {
        if (scene === 'details') {
          pendingUserSyncRef.current = true;
          setScene('cards');
          setCardIdx(Math.max(0, totalCards - 1));
        } else if (scene === 'cards') {
          goCardStep(-1, true);
        }
      }
    };
    const onKey = (e) => {
      if (scene === 'cards') {
        if (e.key === 'ArrowRight') goCardStep(1, true);
        else if (e.key === 'ArrowLeft') goCardStep(-1, true);
      }
    };
    window.addEventListener('message', onMsg);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('message', onMsg);
      document.removeEventListener('keydown', onKey);
    };
  });

  const handleImagePick = (e) => {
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
          const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
          if (scene === 'cover') setCoverSrc(dataUrl);
          else setGardenSrc(dataUrl);
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const resetToCover = (e) => {
    e.stopPropagation();
    if (introTimerRef.current) clearTimeout(introTimerRef.current);
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    if (busyTimerRef.current) clearTimeout(busyTimerRef.current);
    if (autoRollTimerRef.current) clearTimeout(autoRollTimerRef.current);
    setCoverOpening(false);
    setIntroVisible(false);
    setIntroFading(false);
    setScene('cover');
    setCardAnim('');
    setCardIdx(0);
    setBusy(false);
  };

  const formatPlace = (v, a) => {
    const venue = String(v || '').trim();
    const city = String(a || '').trim();
    if (!venue) return city;
    if (!city || venue.toLowerCase().includes(city.toLowerCase())) return venue;
    return `${venue}, ${city}`;
  };

  const waClean = String(customState.whatsapp || '919999999999').replace(/[^\d]/g, '') || '919999999999';
  const waHref = `https://wa.me/${waClean}?text=${encodeURIComponent(
    `Warmest wishes to ${bride} & ${groom}! We will be delighted to join your wedding celebrations.`
  )}`;

  const renderCardBody = () => {
    if (cardIdx === 0) {
      return (
        <>
          <div className="ums-rose">With the blessings of our families</div>
          <i className="ums-rule" />
          <div className="ums-m">
            {customState.message || 'Join us as we step into forever surrounded by the people who mean the most to us.'}
          </div>
          {(customState.brideP || customState.groomP) && (
            <div className="ums-rs" style={{ marginTop: '1cqw', fontSize: '2.9cqw' }}>
              {[customState.brideP, customState.groomP].filter(Boolean).join(' • ')}
            </div>
          )}
        </>
      );
    }
    if (cardIdx === totalCards - 1) {
      return (
        <>
          <div className="ums-t3">Your presence, our blessing</div>
          <i className="ums-rule" />
          <div className="ums-rs">
            {customState.family || 'With folded hands and open hearts, we await you'}
          </div>
          <button
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              pendingUserSyncRef.current = true;
              setScene('details');
            }}
            style={{
              marginTop: '2cqw',
              border: '1px solid #b8923c',
              borderRadius: '99px',
              background: '#fffaf0',
              color: '#8c2346',
              padding: '1.8cqw 4.8cqw',
              font: '600 2.8cqw "Cinzel", serif',
              letterSpacing: '.14em',
              cursor: 'pointer',
            }}
          >
            SEE ALL CEREMONIES
          </button>
        </>
      );
    }
    const ev = events[cardIdx - 1] || events[0];
    if (!ev) return null;
    const tag = formatDaysTag(ev.displayDate, ev.d);
    const placeLine = formatPlace(ev.v, ev.a);
    return (
      <>
        <div className="ums-sm">{tag}</div>
        <div className="ums-h">{ev.n}</div>
        <i className="ums-rule" />
        <div className="ums-d">{ev.displayDate || customState.mainDate}</div>
        <div className="ums-t">{ev.displayTime || customState.mainTime}</div>
        <div className="ums-dots"><b /><b /><b /></div>
        <div className="ums-p">{placeLine}</div>
      </>
    );
  };

  return (
    <div id="ums-root">
      <style dangerouslySetInnerHTML={{ __html: SCOPED_CSS }} />
      <div
        id="ums-stage"
        onTouchStart={(e) => { touchStartX.current = e.touches[0]?.clientX ?? null; }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || scene !== 'cards') return;
          const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(dx) > 40) goCardStep(dx < 0 ? 1 : -1, true);
        }}
        onClick={(e) => {
          if (scene !== 'cards' || e.target.closest('button, a')) return;
          const rect = e.currentTarget.getBoundingClientRect();
          goCardStep(e.clientX - rect.left < rect.width * 0.34 ? -1 : 1, true);
        }}
      >
        {/* Background Garden */}
        <div className={`ums-layer ums-garden ${scene !== 'cover' ? 'arrive' : ''}`}>
          <div className="ums-bg" style={{ backgroundImage: `url('${gardenSrc}')` }} />
        </div>

        {/* Floating Petals */}
        <div className={`ums-petals ${scene === 'cards' ? 'white' : ''} ${scene === 'cover' || scene === 'details' ? 'ums-hid' : ''}`}>
          {petals.map((pt) => (
            <i
              key={pt.id}
              className="ums-pt"
              style={{
                left: pt.left,
                width: `${pt.size * 1.2}px`,
                height: `${pt.size}px`,
                background: pt.color,
                animationDuration: pt.duration,
                animationDelay: pt.delay,
                '--dx': pt.dx,
              }}
            />
          ))}
        </div>

        {/* Mandala Blessing Intro */}
        {scene === 'intro' && introVisible && (
          <div
            className="ums-layer ums-intro"
            style={{ opacity: introFading ? 0 : 1 }}
            onClick={handleContinueFromIntro}
          >
            <div dangerouslySetInnerHTML={{ __html: introSvgMarkup }} />
            <div className="ums-itx">
              <div className="ums-ln ums-bl" style={{ animationDelay: '.1s' }}>
                With the blessings of Lord Ganesha
              </div>
              <div className="ums-ln ums-in" style={{ animationDelay: '.28s' }}>{bride}</div>
              <div className="ums-ln ums-am" style={{ animationDelay: '.45s' }}>{joiner}</div>
              <div className="ums-ln ums-in" style={{ animationDelay: '.6s' }}>{groom}</div>
              <i className="ums-rule ums-ln" style={{ animationDelay: '.78s' }} />
              <div className="ums-ln ums-tg" style={{ animationDelay: '.92s' }}>
                invite you to celebrate their wedding
              </div>
              <div className="ums-ln ums-pill" style={{ animationDelay: '1.08s' }}>
                <span>{customState.mainDate || 'Saturday, 13 March 2027'}</span>
              </div>
              <div className="ums-ln ums-pl" style={{ animationDelay: '1.22s' }}>
                {[customState.mainVenue, customState.mainCity].filter(Boolean).join(', ')}
              </div>
            </div>
            <button
              type="button"
              className="ums-cont"
              onClick={(e) => {
                e.stopPropagation();
                handleContinueFromIntro();
              }}
            >
              CONTINUE
            </button>
          </div>
        )}

        {/* Header & Interactive Rolling Scroll Card */}
        <div className={`ums-hdr ${scene === 'cards' ? '' : 'ums-hid'}`}>
          <span>{bride}</span> <em>{joiner}</em> <span>{groom}</span>
        </div>

        <div className={`ums-card-wrap ${cardAnim} ${scene === 'cards' ? '' : 'ums-hid'}`}>
          <div className="ums-sprig-top" dangerouslySetInnerHTML={{ __html: SPRIG_SVG }} />
          <div className="ums-rod top" />
          <div className="ums-rod bot" />
          <div className="ums-sheet">
            <div className="ums-curl-glow" />
            <div dangerouslySetInnerHTML={{ __html: cornersOnlyMarkup }} />
            <div className="ums-cin" key={`${cardIdx}-${bride}-${groom}`}>
              {renderCardBody()}
            </div>
          </div>
        </div>

        <button
          type="button"
          className={`ums-chev l ${scene === 'cards' ? '' : 'ums-hid'}`}
          aria-label="Previous card (roll back)"
          onClick={(e) => {
            e.stopPropagation();
            goCardStep(-1, true);
          }}
        >
          ◀
        </button>
        <button
          type="button"
          className={`ums-chev r ${scene === 'cards' ? '' : 'ums-hid'}`}
          aria-label="Next card (roll forward)"
          onClick={(e) => {
            e.stopPropagation();
            goCardStep(1, true);
          }}
        >
          ▶
        </button>

        {/* Details Overlay */}
        {scene === 'details' && (
          <div ref={detailsRef} className="ums-layer ums-details">
            <div dangerouslySetInnerHTML={{ __html: DETAILS_GARLAND_SVG }} />
            <div className="ums-dwrap">
              <div className="ums-sm">With joy, we invite you to celebrate</div>
              <div className="ums-nm">
                <span>{bride}</span> <em>{joiner}</em> <span>{groom}</span>
              </div>
              {(customState.brideP || customState.groomP) && (
                <div className="ums-rs" style={{ fontSize: '3.2cqw' }}>
                  {customState.brideP}
                  {customState.brideP && customState.groomP ? <br /> : null}
                  {customState.groomP}
                </div>
              )}
              <div className="ums-m">
                {customState.message || 'Join us as we step into forever surrounded by the people who mean the most to us.'}
              </div>
              <i className="ums-rule" />
              {events.map((ev, idx) => {
                const placeStr = formatPlace(ev.v, ev.a);
                return (
                  <div className="ums-ev" key={`${ev.n}-${idx}`}>
                    <div className="ums-sm">{formatDaysTag(ev.displayDate, ev.d)}</div>
                    <div className="ums-h">{ev.n}</div>
                    <div className="ums-d">{ev.displayDate || customState.mainDate}</div>
                    <div className="ums-t">{ev.displayTime || customState.mainTime}</div>
                    <div className="ums-p">{placeStr}</div>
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
                <div className="ums-rs" style={{ marginTop: '1cqw' }}>{customState.family}</div>
              )}
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="ums-rsvp-btn"
              >
                RSVP on WhatsApp
              </a>
            </div>
          </div>
        )}

        {/* Carved Sandstone Archway Cover */}
        {(scene === 'cover' || (scene === 'intro' && !introVisible)) && (
          <div className={`ums-layer ums-cover ${coverOpening ? 'open' : ''}`}>
            <div className="ums-bg" style={{ backgroundImage: `url('${coverSrc}')` }} />
            <div className="ums-shade" />
            <div className="ums-ui">
              <div className="ums-cd">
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
                className="ums-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenInvitation();
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17M3 21h18M12 12v.01M15 6l4 1v14" />
                </svg>
                Open the invitation
              </button>
              <div className="ums-links">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onInteraction();
                    pendingUserSyncRef.current = true;
                    setScene('details');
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
                    onInteraction();
                    pendingUserSyncRef.current = true;
                    setScene('details');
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

        {/* Top-Right Tools (Sound Toggle, Picture Swapper, Return to Cover) */}
        <div className="ums-tools">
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
          <button
            type="button"
            title="Change picture"
            aria-label="Change background image"
            onClick={handleImagePick}
          >
            🖼
          </button>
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
