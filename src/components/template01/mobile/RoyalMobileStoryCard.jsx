'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { reportStudioActiveSection, suppressStudioReverseSync } from '@/lib/studio/studioSync';

const SCENE_IMAGES = {
  cover: '/template-01-mobile/cover.jpg',
  names: '/template-01-mobile/names.jpg',
  court: '/template-01-mobile/court.jpg',
  haldi: '/template-01-mobile/haldi.jpg',
  mehendi: '/template-01-mobile/mehendi.jpg',
  sangeet: '/template-01-mobile/sangeet.jpg',
  mandap: '/template-01-mobile/mandap.jpg',
  lounge: '/template-01-mobile/lounge.jpg',
  close: '/template-01-mobile/close.jpg',
};

const REPEAT = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

const SVG_DEFS = `<defs>
  <linearGradient id="rmsGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe3a0"/><stop offset=".5" stop-color="#d9a441"/><stop offset="1" stop-color="#8f6218"/></linearGradient>
  <linearGradient id="rmsPil" x1="0" x2="1"><stop offset="0" stop-color="#3a0610"/><stop offset=".35" stop-color="#a02133"/><stop offset=".65" stop-color="#7a1424"/><stop offset="1" stop-color="#34050e"/></linearGradient>
  <pattern id="rmsPR" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#a21f33"/><path d="M6 1l5 5-5 5-5-5z" fill="none" stroke="#f0c867" stroke-width="1.2"/><circle cx="6" cy="6" r="1.4" fill="#f6ecd2"/></pattern>
  <pattern id="rmsPL" width="26" height="30" patternUnits="userSpaceOnUse"><rect width="26" height="30" fill="#8a1a2a"/><path d="M13 2L24 15L13 28L2 15Z" fill="none" stroke="#f0c867" stroke-width="1.6"/><circle cx="13" cy="15" r="3.4" fill="#2a7d7b"/><circle cx="13" cy="15" r="1.3" fill="#f6ecd2"/></pattern>
</defs>`;

const svgPillar = (x, y0, y1, w = 34) =>
  `<g><rect x="${x}" y="${y0}" width="${w}" height="${y1 - y0}" fill="url(#rmsPil)"/><g transform="translate(${x + 4} 0)"><rect y="${y0}" width="${w - 8}" height="${y1 - y0}" fill="url(#rmsPL)" opacity=".8"/></g><rect x="${x - 5}" y="${y1 - 24}" width="${w + 10}" height="24" rx="3" fill="url(#rmsGold)"/><rect x="${x - 3}" y="${y0}" width="${w + 6}" height="10" fill="url(#rmsGold)"/></g>`;

const FRAME_ART_HTML = `<svg class="rms-art" viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice">${SVG_DEFS}<radialGradient id="rmsFc" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fbf3d9"/><stop offset="1" stop-color="#ead9a8"/></radialGradient><rect width="360" height="640" fill="url(#rmsFc)"/>${svgPillar(0, 30, 592, 30)}${svgPillar(330, 30, 592, 30)}<rect x="30" width="12" height="640" fill="#000" opacity=".1"/><rect x="318" width="12" height="640" fill="#000" opacity=".1"/>
<rect width="360" height="34" fill="url(#rmsPil)"/><rect y="7" width="360" height="20" fill="url(#rmsPR)"/><rect y="30" width="360" height="4" fill="url(#rmsGold)"/><rect y="0" width="360" height="3" fill="url(#rmsGold)"/>
<rect y="584" width="360" height="30" fill="url(#rmsPil)"/><rect y="590" width="360" height="18" fill="url(#rmsPR)"/><rect y="584" width="360" height="4" fill="url(#rmsGold)"/><rect y="612" width="360" height="4" fill="url(#rmsGold)"/>
${REPEAT(12, (i) => `<g class="rms-bell" style="transform-origin:${15 + i * 30}px 616px;animation-delay:-${(i % 4) * 0.7}s"><path d="M${15 + i * 30} 616v6" stroke="#8f6218"/><path d="M${8 + i * 30} 640Q${6 + i * 30} 624 ${15 + i * 30} 622Q${24 + i * 30} 624 ${22 + i * 30} 640Z" fill="url(#rmsGold)"/></g>`)}</svg>`;

const FRAME_PETALS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${((i * 19 + 7) % 94) + 3}%`,
  size: 7 + (i % 4) * 2.5,
  color: ['#c4234f', '#e8861e', '#f0b429', '#e6577a'][i % 4],
  duration: `${5.2 + (i % 5) * 1.1}s`,
  delay: `-${(i % 7) * 1.15}s`,
  dx: `${((i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 9))}px`,
}));

const parseNamesPair = (namesStr = 'Aarav & Riya') => {
  const parts = String(namesStr)
    .split(/\s*(?:&|and|\+|♡|❤)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length >= 2) return [parts[0], parts[1]];
  return [parts[0] || 'Aarav', 'Riya'];
};

const parseWeddingTarget = (weddingData) => {
  const rawIso = weddingData?.couple?.weddingDateISO;
  if (rawIso) {
    const dt = new Date(rawIso);
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }
  const dateDisplay = weddingData?.couple?.dateDisplay;
  if (dateDisplay) {
    const cleaned = String(dateDisplay).replace(/^(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s*/i, '');
    const parsed = new Date(cleaned);
    if (!Number.isNaN(parsed.getTime())) return parsed.getTime();
  }
  return Date.now() + 74 * 86400000;
};

const SCOPED_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Cinzel:wght@500;600&family=Jost:wght@400;500&display=swap');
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
#rms-root {
  --rms-maroon: #7a1424;
  --rms-maroon2: #4d0b17;
  --rms-gold: #d9a441;
  --rms-cream: #f6ecd2;
  --rms-ink: #1d1b4a;
  --rms-rose: #8d1d52;
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  background: #17120f;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-family: "Jost", system-ui, sans-serif;
}
#rms-stage {
  position: relative;
  width: 100%;
  max-width: 480px;
  height: 100%;
  margin: 0 auto;
  overflow: hidden;
  background: var(--rms-cream);
  container-type: inline-size;
  user-select: none;
  isolation: isolate;
}
.rms-scene {
  position: absolute;
  inset: 0;
  animation: rmsSceneIn .9s ease both;
  isolation: isolate;
}
@keyframes rmsSceneIn { from { opacity: 0; } to { opacity: 1; } }
.rms-scene > .rms-art-wrap > svg.rms-art,
.rms-scene svg.rms-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.rms-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(14,8,6,.76) 0%, rgba(14,8,6,.56) 40%, rgba(14,8,6,.18) 58%, transparent 74%);
}
.rms-scrim.ev {
  background: linear-gradient(180deg, transparent 28%, rgba(14,8,5,.76) 46%, rgba(14,8,5,.86) 82%, rgba(12,7,4,.92) 100%);
}
.rms-scrim.cv {
  background: linear-gradient(transparent 34%, rgba(0,0,0,.84));
}
@keyframes rmsKb { to { transform: scale(1.09); } }
.rms-bgimg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  animation: rmsKb 16s ease-out forwards;
}
.rms-kbw {
  position: absolute;
  inset: 0;
  animation: rmsKb 16s ease-out forwards;
}
.rms-nokb { animation: none !important; }
.rms-jh {
  transform-origin: 50% 15%;
  animation: rmsJh 4.6s ease-in-out infinite !important;
  -webkit-mask-image: linear-gradient(to right, transparent 14%, #000 18%, #000 82%, transparent 86%), linear-gradient(to bottom, transparent 22%, #000 27%, #000 72%, transparent 78%);
  -webkit-mask-composite: source-in;
  mask-image: linear-gradient(to right, transparent 14%, #000 18%, #000 82%, transparent 86%), linear-gradient(to bottom, transparent 22%, #000 27%, #000 72%, transparent 78%);
  mask-composite: intersect;
}
@keyframes rmsJh { 0%, 100% { transform: rotate(-1.1deg); } 50% { transform: rotate(1.1deg); } }
.rms-jh2 {
  -webkit-mask-composite: source-in;
  mask-composite: intersect;
  animation: rmsJh2 3.6s ease-in-out infinite !important;
}
@keyframes rmsJh2 { 0%, 100% { transform: rotate(calc(var(--a) * -1)); } 50% { transform: rotate(var(--a)); } }

.rms-copy {
  position: absolute;
  left: 14%;
  right: 14%;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.6cqw;
  z-index: 5;
}
.rms-copy.ev {
  top: auto;
  bottom: 6%;
  left: 10%;
  right: 10%;
  gap: 1.35cqw;
}
.rms-line {
  opacity: 0;
  transform: translateY(7px);
  animation: rmsRise .65s ease forwards;
  outline: none;
  max-width: 100%;
  overflow-wrap: anywhere;
}
@keyframes rmsRise {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}
.rms-big {
  font: 600 14.2cqw/.98 "Cormorant Garamond", Georgia, serif;
  letter-spacing: .012em;
  color: #241330;
  text-shadow: 0 1px 0 rgba(255,255,255,.78), 0 4px 18px rgba(255,246,220,.92);
}
.rms-big em, .rms-amp {
  font-style: italic;
  font-weight: 500;
  color: #9e6e16;
}
.rms-big em { font-size: .62em; padding: 0 .1em; }
.rms-amp {
  font: italic 500 8.8cqw/1 "Cormorant Garamond", Georgia, serif;
  margin: -.8cqw 0;
}
.rms-mid {
  font: italic 500 5.6cqw/1.25 "Cormorant Garamond", Georgia, serif;
  color: #362542;
  letter-spacing: .01em;
  text-shadow: 0 1px 0 rgba(255,255,255,.7);
}
.rms-sm {
  font: 600 2.85cqw/1.38 "Cinzel", Georgia, serif;
  letter-spacing: .24em;
  text-transform: uppercase;
  color: #825c12;
  margin-top: 1cqw;
}
.rms-rose {
  font: italic 600 6.5cqw/1.18 "Cormorant Garamond", Georgia, serif;
  color: #7c143c;
  text-shadow: 0 1px 0 rgba(255,255,255,.7);
}
.rms-date {
  font: 600 5.6cqw/1.15 "Cormorant Garamond", Georgia, serif;
  letter-spacing: .02em;
  color: #241330;
  text-shadow: 0 1px 0 rgba(255,255,255,.75);
}
.rms-rule {
  width: 34cqw;
  height: 9px;
  position: relative;
  background: linear-gradient(90deg, transparent, #c9a24a) 0 50%/41% 1px no-repeat, linear-gradient(270deg, transparent, #c9a24a) 100% 50%/41% 1px no-repeat;
  margin: .3cqw 0;
}
.rms-rule:after {
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  width: 6px;
  height: 6px;
  background: #c9a24a;
  transform: translate(-50%, -50%) rotate(45deg);
}
.rms-night .rms-big {
  color: #fae3a3;
  text-shadow: 0 2px 14px rgba(0,0,0,.86), 0 1px 3px rgba(0,0,0,.95);
}
.rms-night .rms-date {
  color: #fff6dc;
  text-shadow: 0 2px 12px rgba(0,0,0,.86), 0 1px 3px rgba(0,0,0,.95);
}
.rms-night .rms-big em, .rms-night .rms-amp {
  color: #e9c46a;
  text-shadow: 0 2px 12px rgba(0,0,0,.85);
}
.rms-night .rms-mid {
  color: #fff6dc;
  text-shadow: 0 2px 12px rgba(0,0,0,.88), 0 1px 3px rgba(0,0,0,.95);
}
.rms-night .rms-sm {
  color: #f0cf7b;
  text-shadow: 0 1px 8px rgba(0,0,0,.9);
}
.rms-night .rms-rose {
  color: #ffe2b0;
  text-shadow: 0 2px 12px rgba(0,0,0,.86), 0 1px 3px rgba(0,0,0,.95);
}
.rms-copy [contenteditable=true] { outline: 1px dashed var(--rms-gold); cursor: text; }

.rms-bell { animation: rmsRing 3s ease-in-out infinite; }
@keyframes rmsRing { 50% { transform: rotate(9deg); } }

.rms-petal {
  position: absolute;
  top: -6%;
  border-radius: 80% 0 80% 0;
  animation: rmsFall linear infinite;
  z-index: 2;
  pointer-events: none;
}
@keyframes rmsFall { to { transform: translate(var(--dx), 120cqh) rotate(540deg); } }

#rms-bars {
  position: absolute;
  top: calc(env(safe-area-inset-top, 0px) + 10px);
  left: 10px;
  right: 10px;
  display: flex;
  gap: 3px;
  z-index: 20;
}
#rms-bars b {
  flex: 1;
  height: 3px;
  background: rgba(255,255,255,.38);
  border-radius: 2px;
  overflow: hidden;
  cursor: pointer;
}
#rms-bars b i { display: block; height: 100%; width: 0; background: #fff; }
#rms-bars b.done i { width: 100%; }
#rms-bars b.on i { animation: rmsFill var(--d) linear forwards; }
.rms-paused #rms-bars b.on i { animation-play-state: paused; }
@keyframes rmsFill { to { width: 100%; } }

.rms-btn {
  white-space: nowrap;
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  z-index: 15;
  border: 0;
  border-radius: 99px;
  font: 600 3.3cqw "Cinzel", Georgia, serif;
  letter-spacing: .16em;
  text-transform: uppercase;
  padding: 3.1cqw 8.5cqw;
  color: #3b2605;
  background: linear-gradient(180deg, #f8e0a0, #dcaa48 55%, #b88524);
  box-shadow: 0 8px 22px rgba(0,0,0,.42), inset 0 1px 0 rgba(255,255,255,.65), inset 0 0 0 1px rgba(120,80,10,.4);
  cursor: pointer;
}
.rms-btn.dir {
  position: static;
  transform: none;
  margin-top: 2.6cqw;
  padding: 2.2cqw 5.6cqw;
  font-size: 2.75cqw;
  letter-spacing: .16em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 1.6cqw;
  opacity: 0;
  animation: rmsRise .65s ease .95s forwards;
}
.rms-studio #rms-bars {
  top: 36px;
}
.rms-studio .rms-tools {
  top: 46px;
}
.rms-cd {
  display: flex;
  gap: 2.2cqw;
  justify-content: center;
  margin-top: 2.6cqw;
}
.rms-cd div {
  width: 18cqw;
  height: 16cqw;
  border: 1px solid rgba(255,255,255,.35);
  border-radius: 9cqw;
  background: rgba(0,0,0,.32);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff6dc;
}
.rms-cd b { font: 700 7.2cqw/1 "Cormorant Garamond", serif; }
.rms-cd i {
  font: 500 2.1cqw "Cinzel", serif;
  letter-spacing: .18em;
  text-transform: uppercase;
  font-style: normal;
  margin-top: 1cqw;
}
.rms-links {
  position: absolute;
  bottom: 4%;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  gap: 6cqw;
  text-shadow: 0 1px 6px #000;
  z-index: 15;
}
.rms-links button {
  background: none;
  border: 0;
  color: #f6ecd2;
  font: 400 3.4cqw "Jost", sans-serif;
  letter-spacing: .08em;
  cursor: pointer;
  opacity: .92;
}
.rms-tools {
  position: absolute;
  top: 22px;
  right: 10px;
  z-index: 22;
  display: flex;
  gap: 6px;
}
.rms-tools button {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 0;
  background: rgba(0,0,0,.48);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
}
.rms-pg-out, .rms-pg-in {
  transform-origin: 0 50%;
  backface-visibility: hidden;
  box-shadow: 14px 0 40px rgba(0,0,0,.35);
}
.rms-pg-out { animation: rmsPgOut .92s cubic-bezier(.55,.05,.3,1) forwards !important; pointer-events: none; z-index: 12; }
.rms-pg-in { animation: rmsPgIn .92s cubic-bezier(.3,.05,.45,1) forwards !important; z-index: 12; }
@keyframes rmsPgOut {
  0% { transform: perspective(1500px) rotateY(0); filter: brightness(1); }
  85% { opacity: 1; }
  100% { transform: perspective(1500px) rotateY(-110deg); filter: brightness(.6); opacity: 0; }
}
@keyframes rmsPgIn {
  0% { transform: perspective(1500px) rotateY(-110deg); filter: brightness(.6); opacity: 0; }
  15% { opacity: 1; }
  100% { transform: perspective(1500px) rotateY(0); filter: brightness(1); }
}
.rms-pgshade {
  position: absolute;
  inset: 0;
  z-index: 30;
  pointer-events: none;
  background: linear-gradient(90deg, rgba(0,0,0,.52), rgba(0,0,0,.15) 60%, transparent);
  animation: rmsShd .92s ease forwards;
}
@keyframes rmsShd { to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .rms-line { animation-duration: .01s !important; }
  .rms-petal, .rms-bell, .rms-jh, .rms-jh2, .rms-bgimg, .rms-kbw { animation: none !important; }
}
`;

/**
 * Royal Mobile Story Card (Template 01 Mobile-Only Experience)
 * Interactive cover (with swaying Royal Peacock Jhula & live countdown) +
 * 11 storybook wedding scenes with 3D page-flip transitions, falling petals,
 * dynamically synchronized couple/family/event data, and audio/navigation controls.
 */
export const RoyalMobileStoryCard = ({
  weddingData,
  isStudio = false,
  isMuted = true,
  onToggleSound,
  onInteraction,
  renderTick = 0,
}) => {
  // sceneIdx: -1 = Cover, 0..10 = Story Scenes
  const [sceneIdx, setSceneIdx] = useState(-1);
  const [prevScene, setPrevScene] = useState(null);
  const [transitionDir, setTransitionDir] = useState(1);
  const [flipKey, setFlipKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const [customOverrides, setCustomOverrides] = useState({});
  const [customImages, setCustomImages] = useState({});
  const [countdown, setCountdown] = useState({ d: '0', h: '00', m: '00', s: '00' });
  const fileInputRef = useRef(null);
  const timerRef = useRef(null);

  const [groom, bride] = useMemo(
    () => parseNamesPair(weddingData?.couple?.names || 'Aarav & Riya'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weddingData?.couple?.names, renderTick]
  );

  const targetTs = useMemo(
    () => parseWeddingTarget(weddingData),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weddingData?.couple?.weddingDateISO, weddingData?.couple?.dateDisplay, renderTick]
  );

  const daysUntil = Math.max(1, Math.round((targetTs - Date.now()) / 86400000));

  const scenes = useMemo(() => {
    const brideParents =
      weddingData?.families?.brideSide?.parents || 'Smt. Meera & Shri Rajesh Kapoor, New Delhi';
    const groomParents =
      weddingData?.families?.groomSide?.parents || 'Smt. Kavita & Shri Vikram Sharma, Mumbai';
    const familyHostLine =
      weddingData?.families?.host || 'All loved ones, elders & dear friends';
    const closingNote =
      weddingData?.couple?.personalMessage || 'With folded hands and open hearts, we await you';
    const rsvpLine = weddingData?.rsvpNumber ? `RSVP · ${weddingData.rsvpNumber}` : '';
    const venueName = weddingData?.venue?.name || 'The Heritage Palace & Gardens';
    const cityDisplay = weddingData?.couple?.cityDisplay || 'Jaipur, Rajasthan';
    const dateDisplay = weddingData?.couple?.dateDisplay || 'Friday, 18 December 2026';

    const cityShort = String(cityDisplay || '').split(',')[0].trim();
    const formatVenue = (rawV) => {
      const v = String(rawV || venueName || '').trim();
      if (!v) return cityDisplay;
      if (!cityShort) return v;
      return v.toLowerCase().includes(cityShort.toLowerCase()) ? v : `${v}, ${cityShort}`;
    };

    const rawEvents = Array.isArray(weddingData?.events) ? weddingData.events : [];
    const findEv = (key, fallback) => {
      const byExact = rawEvents.find(
        (e) =>
          String(e?.id || '').toLowerCase() === key ||
          String(e?.icon || '').toLowerCase() === key
      );
      if (byExact) return byExact;
      const byName = rawEvents.find((e) => String(e?.name || '').toLowerCase().includes(key));
      return byName || fallback;
    };

    const evConfigs = [
      { key: 'haldi', theme: 'haldi', img: SCENE_IMAGES.haldi, delta: -1, fb: { name: 'Haldi Ceremony', date: dateDisplay, time: '10:00 AM', venue: venueName } },
      { key: 'mehendi', theme: 'day', img: SCENE_IMAGES.mehendi, delta: -1, fb: { name: 'Mehendi', date: dateDisplay, time: '4:00 PM', venue: venueName } },
      { key: 'sangeet', theme: 'night', img: SCENE_IMAGES.sangeet, delta: -1, fb: { name: 'Sangeet Night', date: dateDisplay, time: '8:00 PM', venue: venueName } },
      { key: 'wedding', theme: 'mandap', img: SCENE_IMAGES.mandap, delta: 0, fb: { name: 'Wedding Ceremony', date: dateDisplay, time: '5:00 PM Onwards', venue: venueName } },
      { key: 'reception', theme: 'dusk', img: SCENE_IMAGES.lounge, delta: 1, fb: { name: 'Grand Reception', date: dateDisplay, time: '8:00 PM', venue: venueName } },
    ];

    const eventScenes = evConfigs.map(({ key, theme, img, delta, fb }) => {
      const ev = findEv(key, fb);
      const evTitle = String(ev.name || fb.name).trim();
      const titleSize = evTitle.length > 16 ? '9.2cqw' : evTitle.length > 10 ? '11cqw' : '13cqw';
      const venueFormatted = formatVenue(ev.venue || fb.venue);
      const dCount = Math.max(1, daysUntil + delta);
      return {
        type: 'event',
        theme,
        img,
        dur: 6500,
        lines: [
          { t: `In ${dCount} days`, c: 'sm' },
          { t: evTitle, c: 'big', s: titleSize },
          { t: '', c: 'rule' },
          { t: ev.date || fb.date, c: 'date', s: '5.2cqw' },
          { t: ev.time || fb.time, c: 'mid', s: '5cqw' },
          { t: venueFormatted, c: 'mid', s: '4.9cqw' },
        ],
        place: venueFormatted.toLowerCase().includes(cityShort.toLowerCase()) ? venueFormatted : `${venueFormatted}${cityDisplay ? `, ${cityDisplay}` : ''}`,
      };
    });

    const pairLen = groom.length + bride.length;
    const frameNameSize = pairLen > 18 ? '11.5cqw' : pairLen > 12 ? '13cqw' : '14.5cqw';
    const wallNameSize = pairLen > 16 ? '11.5cqw' : '13.8cqw';

    return [
      {
        type: 'frame',
        tx: 'dark',
        img: '',
        dur: 7000,
        y: '18%',
        lines: [
          { t: 'With the blessings of Lord Ganesha', c: 'rose', s: '6.2cqw' },
          { t: groom, c: 'big', s: frameNameSize },
          { t: '&', c: 'amp' },
          { t: bride, c: 'big', s: frameNameSize },
          { t: 'invite you to celebrate their wedding', c: 'mid', s: '5.4cqw' },
        ],
        btn: 'Continue',
      },
      {
        type: 'art',
        theme: 'day',
        img: SCENE_IMAGES.names,
        tx: 'dark',
        y: '30%',
        dur: 5000,
        lines: [
          { t: groom, c: 'big', s: wallNameSize },
          { t: '&', c: 'amp' },
          { t: bride, c: 'big', s: wallNameSize },
        ],
      },
      {
        type: 'art',
        theme: 'courtyard',
        img: SCENE_IMAGES.court,
        sway: [60, 90, 50, 70, 75, 52, 2.5],
        pos: '15% 30%',
        y: '11.5%',
        dur: 8000,
        lines: [
          { t: 'Together with their families', c: 'mid', s: '5.2cqw' },
          { t: 'With divine blessings', c: 'sm' },
          { t: groom, c: 'sm' },
          { t: groomParents, c: 'mid', s: '4.5cqw' },
          { t: bride, c: 'sm' },
          { t: brideParents, c: 'mid', s: '4.5cqw' },
        ],
      },
      {
        type: 'art',
        theme: 'courtyard',
        img: SCENE_IMAGES.court,
        sway: [60, 90, 50, 70, 75, 52, 2.5],
        pos: '55% 60%',
        y: '12%',
        dur: 6000,
        lines: [
          { t: 'Waiting to welcome you', c: 'sm' },
          { t: familyHostLine, c: 'mid', s: '5cqw' },
          { t: 'At the royal celebration venue', c: 'sm' },
          { t: formatVenue(venueName), c: 'mid', s: '5cqw' },
          ...(rsvpLine ? [{ t: rsvpLine, c: 'sm' }] : []),
        ],
      },
      {
        type: 'art',
        theme: 'courtyard',
        img: SCENE_IMAGES.court,
        sway: [60, 90, 50, 70, 75, 52, 2.5],
        pos: '90% 80%',
        y: '12%',
        dur: 5000,
        lines: [
          { t: `${groom} & ${bride}`, c: 'rose', s: pairLen > 16 ? '6.2cqw' : '7.2cqw' },
          { t: 'invite you to celebrate their wedding', c: 'mid', s: '5.1cqw' },
          { t: 'Save the date', c: 'sm' },
          { t: '', c: 'rule' },
          { t: dateDisplay, c: 'date', s: '5.7cqw' },
        ],
      },
      ...eventScenes,
      {
        type: 'art',
        theme: 'day',
        img: SCENE_IMAGES.close,
        tx: 'dark',
        y: '23%',
        xLeft: '22%',
        xRight: '13%',
        dur: 7500,
        end: true,
        lines: [
          { t: 'Your presence, our blessing', c: 'big', s: '8.6cqw' },
          { t: closingNote, c: 'rose', s: '5.1cqw' },
        ],
        btn: 'Watch again',
      },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weddingData, groom, bride, daysUntil, renderTick]);

  // Countdown tick on cover
  useEffect(() => {
    const updateTick = () => {
      let diff = Math.max(0, Math.floor((targetTs - Date.now()) / 1000));
      const d = Math.floor(diff / 86400);
      diff %= 86400;
      const h = String(Math.floor(diff / 3600)).padStart(2, '0');
      diff %= 3600;
      const m = String(Math.floor(diff / 60)).padStart(2, '0');
      const s = String(diff % 60).padStart(2, '0');
      setCountdown({ d: String(d), h, m, s });
    };
    updateTick();
    const id = setInterval(updateTick, 1000);
    return () => clearInterval(id);
  }, [targetTs]);

  const pendingUserSyncRef = useRef(false);

  const navigateToScene = (targetIdx, fromUser = false) => {
    clearTimeout(timerRef.current);
    setEditing(false);
    if (fromUser) pendingUserSyncRef.current = true;
    if (targetIdx >= scenes.length) {
      targetIdx = -1;
    }
    const nextDir = targetIdx < sceneIdx ? -1 : 1;
    setTransitionDir(nextDir);
    setPrevScene(sceneIdx);
    setSceneIdx(targetIdx);
    setFlipKey((k) => k + 1);
  };

  useEffect(() => {
    if (!isStudio || !pendingUserSyncRef.current) return;
    pendingUserSyncRef.current = false;
    if (sceneIdx <= 1) {
      reportStudioActiveSection(true, { section: 'names' });
    } else if (sceneIdx === 2) {
      reportStudioActiveSection(true, { section: 'family' });
    } else if (sceneIdx === 3 || sceneIdx === 4) {
      reportStudioActiveSection(true, { section: 'when_where' });
    } else {
      const sc = scenes[sceneIdx];
      if (sc?.type === 'event') {
        const evIdx = scenes.slice(0, sceneIdx).filter((s) => s.type === 'event').length;
        reportStudioActiveSection(true, { section: 'event', eventIndex: evIdx });
      } else {
        reportStudioActiveSection(true, { section: 'words' });
      }
    }
  }, [isStudio, sceneIdx, scenes]);

  // Auto-advance stories (except Cover -1 and Closing scene end: true, or while editing)
  useEffect(() => {
    clearTimeout(timerRef.current);
    if (sceneIdx < 0 || editing) return;
    const sc = scenes[sceneIdx];
    if (!sc || sc.end) return;
    timerRef.current = setTimeout(() => {
      navigateToScene(sceneIdx + 1);
    }, sc.dur || 6000);
    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneIdx, editing, scenes.length]);

  // Clear previous outgoing page after 3D flip completes
  useEffect(() => {
    if (prevScene === null) return;
    const t = setTimeout(() => setPrevScene(null), 940);
    return () => clearTimeout(t);
  }, [prevScene, flipKey]);

  // Keyboard & LiveDemoModal header arrow navigation (prevSlide / nextSlide)
  useEffect(() => {
    const handleKey = (e) => {
      if (editing || sceneIdx < 0) return;
      if (e.key === 'ArrowRight') navigateToScene(sceneIdx + 1, true);
      if (e.key === 'ArrowLeft') navigateToScene(sceneIdx <= 0 ? -1 : sceneIdx - 1, true);
    };
    const handleMsg = (e) => {
      if (!e.data) return;
      if (e.data.action === 'nextSlide') {
        if (sceneIdx < 0) {
          onInteraction?.();
          navigateToScene(0, true);
        } else {
          navigateToScene(sceneIdx + 1 >= scenes.length ? 0 : sceneIdx + 1, true);
        }
      } else if (e.data.action === 'prevSlide') {
        if (sceneIdx <= 0) navigateToScene(-1, true);
        else navigateToScene(sceneIdx - 1, true);
      } else if (e.data.type === 'INK_IVORY_FOCUS_SECTION') {
        suppressStudioReverseSync(950);
        pendingUserSyncRef.current = false;
        const p = e.data.payload;
        const sec = typeof p === 'string' ? p.toLowerCase() : String(p?.section || '').toLowerCase();
        const evName = typeof p === 'object' ? String(p?.eventName || '').toLowerCase() : '';
        const evIdx = typeof p === 'object' && typeof p?.eventIndex === 'number' ? p.eventIndex : -1;

        if (sec.includes('cover') || sec.includes('gate')) navigateToScene(-1);
        else if (sec.includes('name') || sec.includes('couple')) navigateToScene(1);
        else if (sec.includes('famil')) navigateToScene(2);
        else if (sec.includes('when') || sec.includes('where')) navigateToScene(4);
        else if (sec.includes('event') || evIdx >= 0 || evName) {
          if (evName.includes('haldi')) navigateToScene(5);
          else if (evName.includes('mehendi')) navigateToScene(6);
          else if (evName.includes('sangeet')) navigateToScene(7);
          else if (evName.includes('wedding') || evName.includes('shaadi')) navigateToScene(8);
          else if (evName.includes('reception')) navigateToScene(9);
          else if (evIdx >= 0) navigateToScene(Math.min(9, 5 + evIdx));
          else navigateToScene(5);
        } else if (sec.includes('word') || sec.includes('hero') || sec.includes('closing') || sec.includes('bless')) {
          navigateToScene(10);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('message', handleMsg);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('message', handleMsg);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneIdx, editing, scenes.length]);

  const handleUploadPicture = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1080 / img.width);
        const cv = document.createElement('canvas');
        cv.width = img.width * k;
        cv.height = img.height * k;
        cv.getContext('2d')?.drawImage(img, 0, 0, cv.width, cv.height);
        const dataUrl = cv.toDataURL('image/jpeg', 0.85);
        setCustomImages((prev) => ({ ...prev, [sceneIdx]: dataUrl }));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const renderSceneContent = (idx, isOutgoing = false) => {
    if (idx === -1) {
      const coverSrc = customImages[-1] || SCENE_IMAGES.cover;
      const customCoverSway = !customImages[-1];
      return (
        <div
          key={`cover-${isOutgoing ? 'out' : flipKey}`}
          className={`rms-scene rms-night ${isOutgoing ? (transitionDir > 0 ? 'rms-pg-out' : '') : transitionDir < 0 && prevScene !== null ? 'rms-pg-in' : ''
            }`}
        >
          {customCoverSway ? (
            <div className="rms-kbw">
              <div className="rms-bgimg rms-nokb" style={{ backgroundImage: `url('${coverSrc}')` }} />
              <div className="rms-bgimg rms-nokb rms-jh" style={{ backgroundImage: `url('${coverSrc}')` }} />
            </div>
          ) : (
            <div className="rms-bgimg" style={{ backgroundImage: `url('${coverSrc}')` }} />
          )}
          <div className="rms-scrim cv" />

          <div className="rms-copy" style={{ top: '44%', left: '8%', right: '8%' }}>
            <div
              className="rms-line rms-big"
              style={{
                fontSize:
                  groom.length + bride.length > 22
                    ? '8.8cqw'
                    : groom.length + bride.length > 14
                      ? '10cqw'
                      : '11.6cqw',
                whiteSpace: groom.length + bride.length > 22 ? 'normal' : 'nowrap',
              }}
            >
              {groom} <em>&amp;</em> {bride}
            </div>
            <div
              className="rms-line rms-date"
              style={{
                fontSize: '4.5cqw',
                animationDelay: '.35s',
                color: '#fff6dc',
              }}
            >
              {weddingData?.couple?.dateDisplay || 'Friday, 18 December 2026'}
            </div>
            <div className="rms-cd rms-line" style={{ animationDelay: '.6s' }}>
              <div><b>{countdown.d}</b><i>Days</i></div>
              <div><b>{countdown.h}</b><i>Hours</i></div>
              <div><b>{countdown.m}</b><i>Minutes</i></div>
              <div><b>{countdown.s}</b><i>Seconds</i></div>
            </div>
          </div>

          <button
            type="button"
            className="rms-btn"
            style={{ bottom: '10.5%' }}
            onClick={(e) => {
              e.stopPropagation();
              onInteraction?.();
              navigateToScene(0, true);
            }}
          >
            Open the invitation
          </button>

          <div className="rms-links">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onInteraction?.();
                navigateToScene(scenes.length - 1, true);
              }}
            >
              Reply to the invitation
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onInteraction?.();
                navigateToScene(scenes.findIndex((s) => s.type === 'event'), true);
              }}
            >
              See the details ⌄
            </button>
          </div>
        </div>
      );
    }

    const sc = scenes[idx];
    if (!sc) return null;
    const isNight = sc.type !== 'frame' && sc.tx !== 'dark';
    const imgUrl = customImages[idx] || sc.img;

    return (
      <div
        key={`scene-${idx}-${isOutgoing ? 'out' : flipKey}`}
        className={`rms-scene ${isNight ? 'rms-night' : ''} ${isOutgoing ? (transitionDir > 0 ? 'rms-pg-out' : '') : transitionDir > 0 && prevScene !== null ? '' : transitionDir < 0 && prevScene !== null ? 'rms-pg-in' : ''
          }`}
      >
        {sc.type === 'frame' ? (
          <>
            <div className="rms-art-wrap" dangerouslySetInnerHTML={{ __html: FRAME_ART_HTML }} />
            {FRAME_PETALS.map((p) => (
              <i
                key={p.id}
                className="rms-petal"
                style={{
                  left: p.left,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  background: p.color,
                  animationDuration: p.duration,
                  animationDelay: p.delay,
                  '--dx': p.dx,
                }}
              />
            ))}
          </>
        ) : sc.sway && !customImages[idx] ? (
          <>
            <div className="rms-kbw" style={{ transformOrigin: sc.pos || '50% 50%' }}>
              <div className="rms-bgimg rms-nokb" style={{ backgroundImage: `url('${imgUrl}')` }} />
              <div
                className="rms-bgimg rms-nokb rms-jh2"
                style={{
                  backgroundImage: `url('${imgUrl}')`,
                  '--a': `${sc.sway[6]}deg`,
                  transformOrigin: `${sc.sway[4]}% ${sc.sway[5]}%`,
                  WebkitMaskImage: `linear-gradient(to right, transparent ${sc.sway[0]}%, #000 ${sc.sway[0] + 3}%, #000 ${sc.sway[1] - 3}%, transparent ${sc.sway[1]}%), linear-gradient(to bottom, transparent ${sc.sway[2]}%, #000 ${sc.sway[2] + 3}%, #000 ${sc.sway[3] - 3}%, transparent ${sc.sway[3]}%)`,
                  maskImage: `linear-gradient(to right, transparent ${sc.sway[0]}%, #000 ${sc.sway[0] + 3}%, #000 ${sc.sway[1] - 3}%, transparent ${sc.sway[1]}%), linear-gradient(to bottom, transparent ${sc.sway[2]}%, #000 ${sc.sway[2] + 3}%, #000 ${sc.sway[3] - 3}%, transparent ${sc.sway[3]}%)`,
                }}
              />
            </div>
            {sc.tx !== 'dark' && <div className={`rms-scrim ${sc.type === 'event' ? 'ev' : ''}`} />}
          </>
        ) : (
          <>
            <div className="rms-bgimg" style={{ backgroundImage: `url('${imgUrl}')`, transformOrigin: sc.pos || '50% 50%' }} />
            {sc.tx !== 'dark' && <div className={`rms-scrim ${sc.type === 'event' ? 'ev' : ''}`} />}
          </>
        )}

        <div
          className={`rms-copy${sc.type === 'event' ? ' ev' : ''}`}
          style={
            sc.type === 'event'
              ? undefined
              : {
                top: sc.type === 'frame' ? sc.y || '18%' : sc.y || '12%',
                ...(sc.xLeft ? { left: sc.xLeft } : {}),
                ...(sc.xRight ? { right: sc.xRight } : {}),
              }
          }
        >
          {sc.lines.map((lineItem, lineIdx) => {
            const key = `${idx}-${lineIdx}`;
            const displayTxt = customOverrides[key] ?? lineItem.t;
            return (
              <div
                key={key}
                className={`rms-line rms-${lineItem.c}`}
                style={{
                  fontSize: lineItem.s || undefined,
                  animationDelay: `${0.12 + lineIdx * 0.22}s`,
                }}
                contentEditable={!isOutgoing && editing}
                suppressContentEditableWarning
                onBlur={(e) => {
                  const val = e.currentTarget.textContent || '';
                  setCustomOverrides((prev) => ({ ...prev, [key]: val }));
                }}
              >
                {displayTxt}
              </div>
            );
          })}

          {sc.type === 'event' && (
            <button
              type="button"
              className="rms-btn dir"
              title="Directions"
              onClick={(e) => {
                e.stopPropagation();
                window.open(
                  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(sc.place || 'Jaipur, Rajasthan')}`,
                  '_blank',
                  'noopener,noreferrer'
                );
              }}
            >
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
              </svg>
              <span>Directions</span>
            </button>
          )}
        </div>

        {sc.btn && (
          <button
            type="button"
            className="rms-btn"
            style={{ bottom: sc.end ? '8.5%' : '12%' }}
            onClick={(e) => {
              e.stopPropagation();
              navigateToScene(sc.end ? 0 : idx + 1, true);
            }}
          >
            {sc.btn}
          </button>
        )}

        {!isOutgoing && transitionDir > 0 && prevScene !== null && <div className="rms-pgshade" />}
      </div>
    );
  };

  const handleStageClick = (e) => {
    if (editing || sceneIdx < 0) return;
    if (e.target.closest('button, a, [contenteditable="true"]')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const tapX = e.clientX - rect.left;
    if (tapX < rect.width / 3) {
      navigateToScene(sceneIdx <= 0 ? -1 : sceneIdx - 1, true);
    } else {
      navigateToScene(sceneIdx + 1, true);
    }
  };

  return (
    <div id="rms-root">
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />

      <div
        id="rms-stage"
        className={[editing ? 'rms-paused' : '', isStudio ? 'rms-studio' : ''].filter(Boolean).join(' ')}
        onClick={handleStageClick}
      >
        {/* Top story progress bars */}
        {sceneIdx >= 0 && (
          <div id="rms-bars">
            {scenes.map((_, k) => (
              <b
                key={k}
                className={k < sceneIdx ? 'done' : k === sceneIdx ? 'on' : ''}
                style={{ '--d': `${scenes[sceneIdx]?.dur || 6000}ms` }}
                onClick={(e) => {
                  e.stopPropagation();
                  navigateToScene(k, true);
                }}
              >
                <i />
              </b>
            ))}
          </div>
        )}

        {/* Floating minimal tools */}
        <div className="rms-tools" onClick={(e) => e.stopPropagation()}>
          {onToggleSound && (
            <button
              type="button"
              title={isMuted ? 'Unmute music' : 'Mute music'}
              onClick={onToggleSound}
            >
              {isMuted ? '🔇' : '🔊'}
            </button>
          )}
          {!isStudio && sceneIdx >= 0 && (
            <button
              type="button"
              title="Edit text"
              onClick={() => setEditing((v) => !v)}
              style={editing ? { background: 'rgba(217,164,65,0.85)', color: '#241404' } : undefined}
            >
              ✎
            </button>
          )}
          {!isStudio && (
            <button
              type="button"
              title="Change background picture"
              onClick={() => fileInputRef.current?.click()}
            >
              🖼
            </button>
          )}
          {sceneIdx >= 0 && (
            <button
              type="button"
              title="Back to cover"
              onClick={() => navigateToScene(-1, true)}
            >
              ✕
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleUploadPicture}
        />

        {/* Current active scene + optional outgoing page for 3D page flip */}
        {renderSceneContent(sceneIdx, false)}
        {prevScene !== null && prevScene !== sceneIdx && renderSceneContent(prevScene, true)}
      </div>
    </div>
  );
};

export default RoyalMobileStoryCard;
