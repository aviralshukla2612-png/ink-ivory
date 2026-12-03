'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { reportStudioActiveSection, suppressStudioReverseSync } from '@/lib/studio/studioSync';

const SCENES = [
  { id: 'save-the-date', label: 'Save the Date', bg: '/template-05-mobile/scene1.png' },
  { id: 'couple', label: 'Couple', bg: '/template-05-mobile/scene2.png' },
  { id: 'celebrations', label: 'Celebrations', bg: '/template-05-mobile/scene3.png' },
  { id: 'venue', label: 'Venue', bg: '/template-05-mobile/scene4.png' },
  { id: 'blessings', label: 'Blessings', bg: '/template-05-mobile/scene5.png' },
];

const PETAL_COLS = ['#f4a7be', '#f2cf70', '#a93256', '#fff8eb'];

const MONTH_INDEX = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2,
  april: 3, apr: 3, may: 4, june: 5, jun: 5, july: 6, jul: 6,
  august: 7, aug: 7, september: 8, sep: 8, sept: 8, october: 9, oct: 9,
  november: 10, nov: 10, december: 11, dec: 11,
};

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
      let hours = 9;
      let mins = 0;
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
  return new Date('2027-01-26T09:00:00+05:30');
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

const SCOPED_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Jost:wght@400;500;600&family=Cinzel:wght@500;600&display=swap');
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
#wms-root {
  --wms-maroon: #681632;
  --wms-ink: #432622;
  --wms-muted: #6c4a42;
  --wms-gold: #a57b2c;
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  background: #f6dae6;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-family: "Jost", system-ui, sans-serif;
}
#wms-stage {
  position: relative;
  width: 100%;
  max-width: 480px;
  height: 100%;
  margin: 0 auto;
  overflow: hidden;
  background: #fbe4ee;
  container-type: size;
  user-select: none;
  color: var(--wms-ink);
  isolation: isolate;
}
.wms-layer { position: absolute; inset: 0; }
/* Locks the watercolor image (768x1376) and all overlays to the exact same 9:16 canvas regardless of device/Studio height */
.wms-canvas {
  position: absolute;
  left: 50%;
  top: 38%;
  transform: translate(-50%, -38%);
  width: max(100cqw, calc(100cqh * 768 / 1376));
  height: calc(max(100cqw, calc(100cqh * 768 / 1376)) * 1376 / 768);
  container-type: inline-size;
  overflow: hidden;
  pointer-events: none;
}
.wms-canvas > * {
  pointer-events: auto;
}
.wms-art-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  display: block;
  pointer-events: none;
}
.wms-scene-enter {
  animation: wmsSceneIn .58s cubic-bezier(.22,1,.36,1) both;
}
@keyframes wmsSceneIn {
  from { opacity: 0; transform: translateY(10px) scale(.985); }
  to { opacity: 1; transform: none; }
}
.wms-stagger > * {
  opacity: 0;
  animation: wmsRise .65s ease forwards;
}
.wms-stagger > :nth-child(1) { animation-delay: .08s; }
.wms-stagger > :nth-child(2) { animation-delay: .18s; }
.wms-stagger > :nth-child(3) { animation-delay: .28s; }
.wms-stagger > :nth-child(4) { animation-delay: .38s; }
.wms-stagger > :nth-child(5) { animation-delay: .48s; }
@keyframes wmsRise {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}

/* Falling Petals & Atchathai Shower */
.wms-petals {
  position: absolute; inset: 0; z-index: 4;
  pointer-events: none; overflow: hidden;
}
.wms-pt {
  position: absolute; top: -6%; border-radius: 65% 35% 65% 35%;
  animation: wmsPetalFall linear infinite;
}
@keyframes wmsPetalFall {
  from { top: -6%; transform: translateX(0) rotate(0deg); }
  to { top: 106%; transform: translateX(var(--dx)) rotate(520deg); }
}
.wms-atch-burst {
  position: absolute; top: -5%; border-radius: 60% 40% 60% 40%;
  animation: wmsBurstFall 3.2s cubic-bezier(.2,.7,.4,1) forwards;
}
@keyframes wmsBurstFall {
  0% { top: -4%; opacity: 1; transform: translateX(0) rotate(0deg) scale(.8); }
  80% { opacity: .95; }
  100% { top: 105%; opacity: 0; transform: translateX(var(--dx)) rotate(720deg) scale(1.1); }
}

/* Top Progress & Controls */
.wms-progress {
  position: absolute; top: 8px; left: 12px; right: 86px; z-index: 25;
  display: flex; gap: 4px;
}
.wms-progress.studio { top: 28px; left: 16px; right: 92px; }
.wms-prog-seg {
  flex: 1; height: 3px; border-radius: 99px;
  background: rgba(104, 22, 50, .2); overflow: hidden; cursor: pointer;
}
.wms-prog-fill {
  height: 100%; border-radius: 99px;
  background: linear-gradient(90deg, #9d742c, #681632);
  transition: width .3s ease;
}

.wms-tools {
  position: absolute; top: 8px; right: 10px; z-index: 30;
  display: flex; gap: 5px;
}
.wms-tools.studio { top: 26px; right: 10px; }
.wms-tools button {
  width: 28px; height: 28px; border-radius: 50%;
  border: 1px solid rgba(165,123,44,.42);
  background: rgba(255,246,249,.82); backdrop-filter: blur(4px);
  color: var(--wms-maroon); font-size: 12px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 2px 8px rgba(104,22,50,.12);
}

/* Side Navigation Chevrons */
.wms-chev {
  position: absolute; top: 48%; z-index: 20; transform: translateY(-50%);
  width: 5.4cqw; height: 10cqw; border: 0;
  background: rgba(104,22,50,.16); backdrop-filter: blur(3px);
  color: var(--wms-maroon); font-size: 2.8cqw; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background .2s ease;
}
.wms-chev:hover { background: rgba(104,22,50,.28); }
.wms-chev.l { left: 0; border-radius: 0 8cqw 8cqw 0; }
.wms-chev.r { right: 0; border-radius: 8cqw 0 0 8cqw; }

/* ========= SCENE 1: SAVE THE DATE ========= */
.wms-s1-ribbon {
  position: absolute; left: 24.5%; right: 29.5%; top: 19.65%; height: 5.05%;
  display: flex; align-items: center; justify-content: center; text-align: center;
  font: 700 3.6cqw "Cinzel", serif; letter-spacing: .16em;
  color: #fffaf8; text-shadow: 0 1px 4px rgba(72,14,34,.58);
  text-transform: uppercase;
  white-space: nowrap;
}
.wms-s1-body {
  position: absolute; left: 11%; right: 11%; top: 28.9%; height: 25.8%;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  text-align: center; gap: .95cqw;
}
.wms-eyebrow {
  font: 500 2.4cqw "Cinzel", serif; letter-spacing: .2em;
  text-transform: uppercase; color: var(--wms-gold);
}
.wms-tamil {
  font: 600 3.35cqw/1.25 "Jost", sans-serif; color: var(--wms-gold);
}
.wms-names {
  font: 500 7.4cqw/1.05 "Playfair Display", serif; color: var(--wms-maroon);
}
.wms-names em {
  font-style: italic; font-weight: 400; color: var(--wms-gold);
  font-size: .72em; margin: 0 .14em;
}
.wms-date-pill {
  font: 600 2.15cqw/1 "Jost", sans-serif; letter-spacing: .12em;
  text-transform: uppercase; color: var(--wms-maroon);
  border: 1px solid rgba(165,123,44,.48); border-radius: 999px;
  padding: 1.05cqw 2.6cqw; background: rgba(255,250,247,.78);
  white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis;
}
.wms-cd-row {
  display: flex; gap: 2.8cqw; justify-content: center; margin-top: .25cqw;
}
.wms-cd-item { text-align: center; min-width: 10.5cqw; }
.wms-cd-item b {
  display: block; font: 600 4.3cqw/1 "Playfair Display", serif; color: var(--wms-maroon);
}
.wms-cd-item i {
  display: block; font: 500 1.7cqw "Cinzel", serif; font-style: normal;
  letter-spacing: .14em; text-transform: uppercase; color: var(--wms-muted);
  margin-top: .4cqw;
}
.wms-cta {
  margin-top: .75cqw; border: 0; border-radius: 999px; padding: 2cqw 5.4cqw;
  background: linear-gradient(135deg, #7f1e3f, #581029);
  color: #fff7ec; font: 500 2.85cqw "Cinzel", serif; letter-spacing: .16em;
  text-transform: uppercase; cursor: pointer;
  box-shadow: 0 5px 16px rgba(104,22,50,.28), inset 0 1px 0 rgba(255,228,176,.35);
}

/* ========= SCENE 2: COUPLE & PARENTS ========= */
.wms-s2-banner {
  position: absolute; left: 16%; right: 16%; top: 29.2%; height: 6.4%;
  display: flex; align-items: center; justify-content: center; text-align: center;
  font: 600 3.15cqw "Jost", sans-serif; letter-spacing: .1em;
  color: #8f6318;
}
.wms-s2-body {
  position: absolute; left: 13%; right: 13%; top: 38%; height: 27%;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  text-align: center; gap: 1.05cqw;
}
.wms-msg {
  font: 400 3cqw/1.28 "Cormorant Garamond", serif;
  color: var(--wms-ink); max-width: 94%;
}
.wms-parents-box {
  display: flex; flex-direction: column; gap: .5cqw;
  font: 500 2.45cqw/1.25 "Jost", sans-serif; color: var(--wms-maroon);
}
.wms-parents-box em {
  font: italic 400 2.4cqw "Playfair Display", serif; color: var(--wms-gold);
}

/* ========= SCENE 3: CELEBRATIONS ========= */
.wms-s3-scroll {
  position: absolute; left: 24%; right: 24%; top: 12.1%; height: 6.2%;
  display: flex; align-items: center; justify-content: center; text-align: center;
  font: 600 5.3cqw "Playfair Display", serif; color: var(--wms-maroon);
}
.wms-s3-panel {
  position: absolute; left: 16%; right: 16%; top: 28.8%; height: 32.2%;
  display: flex; flex-direction: column; align-items: center; justify-content: space-between;
  padding: 1.8cqw 2.4cqw; text-align: center;
}
.wms-ev-tabs {
  display: flex; flex-wrap: wrap; gap: 1.2cqw; justify-content: center; width: 100%;
}
.wms-ev-tab {
  border: 1px solid rgba(104,22,50,.25); border-radius: 999px;
  padding: .95cqw 2.4cqw; background: rgba(255,252,248,.65);
  color: var(--wms-muted); font: 500 2.2cqw "Jost", sans-serif;
  cursor: pointer; transition: all .2s ease;
}
.wms-ev-tab.active {
  background: var(--wms-maroon); color: #fff7ec; border-color: var(--wms-maroon);
  box-shadow: 0 3px 10px rgba(104,22,50,.22);
}
.wms-ev-card {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 1.1cqw; width: 100%;
}
.wms-ev-title {
  font: 500 6.4cqw/1.08 "Playfair Display", serif; color: var(--wms-maroon);
}
.wms-ev-when {
  font: 600 2.7cqw/1.25 "Jost", sans-serif; color: var(--wms-ink);
}
.wms-ev-where {
  font: 400 2.9cqw/1.25 "Cormorant Garamond", serif; color: var(--wms-muted);
}
.wms-ev-desc {
  font: 400 2.55cqw/1.35 "Jost", sans-serif; color: var(--wms-ink);
  max-width: 96%; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}

/* ========= SCENE 4: VENUE ========= */
.wms-s4-monogram {
  position: absolute; left: 0; right: 0; margin: 0 auto; top: 21.8%;
  width: 22cqw; height: 12.5%;
  display: flex; align-items: center; justify-content: center; text-align: center;
  font: italic 600 6.4cqw "Playfair Display", serif;
  color: #4f1325; text-shadow: 0 1px 0 rgba(255,244,210,.6);
}
.wms-s4-body {
  position: absolute; left: 13%; right: 13%; top: 38%; height: 29.5%;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  text-align: center; gap: 1.5cqw;
}
.wms-venue-name {
  font: 500 6cqw/1.1 "Playfair Display", serif; color: var(--wms-maroon);
}
.wms-venue-addr {
  font: 400 2.9cqw/1.35 "Jost", sans-serif; color: var(--wms-ink); max-width: 90%;
}
.wms-stay-note {
  font: 400 2.55cqw/1.35 "Cormorant Garamond", serif; color: var(--wms-muted); max-width: 88%;
}
.wms-map-btn {
  display: inline-flex; align-items: center; gap: 1.4cqw;
  border-radius: 999px; border: 1px solid rgba(165,123,44,.55);
  background: rgba(255,251,246,.82); padding: 1.8cqw 4.8cqw;
  color: var(--wms-maroon); text-decoration: none;
  font: 600 2.55cqw "Cinzel", serif; letter-spacing: .16em; text-transform: uppercase;
  box-shadow: 0 4px 12px rgba(104,22,50,.12);
}

/* ========= SCENE 5: BLESSINGS & ATCHATHAI ========= */
.wms-s5-banner {
  position: absolute; left: 18%; right: 18%; top: 28.4%; height: 8.3%;
  display: flex; align-items: center; justify-content: center; text-align: center;
  font: 600 3.55cqw "Cinzel", serif; letter-spacing: .18em;
  text-transform: uppercase; color: var(--wms-maroon);
}
.wms-s5-body {
  position: absolute; left: 13%; right: 13%; top: 41.2%; height: 25.5%;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  text-align: center; gap: 1.8cqw;
}
.wms-atch-btn {
  border: 0; border-radius: 999px; padding: 2.2cqw 6cqw;
  background: linear-gradient(135deg, #7f1e3f, #581029);
  color: #fff7ec; font: 500 2.8cqw "Cinzel", serif;
  letter-spacing: .15em; text-transform: uppercase; cursor: pointer;
  box-shadow: 0 6px 18px rgba(104,22,50,.28), inset 0 1px 0 rgba(255,228,176,.35);
}
.wms-replay-link {
  background: none; border: 0; padding: .6cqw 2cqw;
  color: var(--wms-muted); font: 500 2.4cqw "Cinzel", serif;
  letter-spacing: .16em; text-transform: uppercase; cursor: pointer;
  text-decoration: underline; text-underline-offset: 3px;
}
.wms-toast {
  position: absolute; bottom: 5%; left: 6%; right: 6%; width: fit-content; max-width: 88%; margin: 0 auto;
  z-index: 35; background: rgba(104,22,50,.92); color: #fff8ee;
  padding: 1.6cqw 4.2cqw; border-radius: 999px; text-align: center;
  font: 500 2.5cqw "Jost", sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  box-shadow: 0 6px 20px rgba(0,0,0,.22);
  animation: wmsRise .35s ease both;
}
.wms-rule {
  width: 16cqw; height: 6px; flex-shrink: 0; position: relative;
  background:
    linear-gradient(90deg, transparent, #b38936) 0 50%/42% 1px no-repeat,
    linear-gradient(270deg, transparent, #b38936) 100% 50%/42% 1px no-repeat;
}
.wms-rule:after {
  content: ""; position: absolute; left: 50%; top: 50%;
  width: 4.5px; height: 4.5px; background: #8f651d;
  transform: translate(-50%, -50%) rotate(45deg);
}
@media (prefers-reduced-motion: reduce) {
  #wms-stage * { animation-duration: .01s !important; }
}
`;

const ScopedStyleSheet = React.memo(function ScopedStyleSheet() {
  return <style dangerouslySetInnerHTML={{ __html: SCOPED_CSS }} />;
});

const CoverCountdown = React.memo(function CoverCountdown({ targetDate }) {
  const [cd, setCd] = useState({ d: '00', h: '00', m: '00', s: '00' });

  useEffect(() => {
    const tick = () => {
      let diff = Math.max(0, (targetDate.getTime() - Date.now()) / 1000);
      const vals = [86400, 3600, 60, 1].map((unit) => {
        const v = Math.floor(diff / unit);
        diff %= unit;
        return String(v).padStart(2, '0');
      });
      setCd({ d: vals[0], h: vals[1], m: vals[2], s: vals[3] });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  return (
    <div className="wms-cd-row">
      {[
        ['Days', cd.d],
        ['Hours', cd.h],
        ['Minutes', cd.m],
        ['Seconds', cd.s],
      ].map(([label, val]) => (
        <div className="wms-cd-item" key={label}>
          <b>{val}</b>
          <i>{label}</i>
        </div>
      ))}
    </div>
  );
});

const AmbientPetals = React.memo(function AmbientPetals() {
  return (
    <div className="wms-petals" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => {
        const s = 4 + ((i * 1.9) % 4);
        return (
          <i
            key={i}
            className="wms-pt"
            style={{
              left: `${(i * 41) % 100}%`,
              width: `${(s * 1.25).toFixed(1)}px`,
              height: `${s.toFixed(1)}px`,
              background: PETAL_COLS[i % PETAL_COLS.length],
              opacity: 0.72,
              animationDuration: `${7 + ((i * 1.7) % 6)}s`,
              animationDelay: `-${(i * 1.1) % 8}s`,
              '--dx': `${((i * 29) % 64) - 32}px`,
            }}
          />
        );
      })}
    </div>
  );
});

export default function WatercolorMobileStoryCard({
  customState,
  isStudio = false,
  isMuted = true,
  onToggleSound = () => {},
  onInteraction = () => {},
  focusRequest = null,
}) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [activeEventIdx, setActiveEventIdx] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [toastMsg, setToastMsg] = useState('');

  const touchStartRef = useRef(null);
  const autoTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const firstName = customState.bride || 'Arun Kumar';
  const secondName = customState.groom || 'Meenakshi Priya';
  const joiner = customState.joiner || '&';
  const monogram =
    customState.monogram ||
    `${firstName.trim().charAt(0).toUpperCase() || 'A'} ${joiner} ${secondName.trim().charAt(0).toUpperCase() || 'M'}`;

  const events = Array.isArray(customState.events) ? customState.events : [];
  const safeEventIdx = Math.min(activeEventIdx, Math.max(0, events.length - 1));
  const activeEvent = events[safeEventIdx] || {};

  const targetDate = useMemo(
    () => parseDateSafe(customState.mainDate, customState.mainTime, customState.weddingDate),
    [customState.mainDate, customState.mainTime, customState.weddingDate]
  );

  useEffect(() => {
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const pendingUserSyncRef = useRef(false);

  useEffect(() => {
    if (!isStudio || !pendingUserSyncRef.current) return;
    pendingUserSyncRef.current = false;
    if (sceneIdx === 0) {
      reportStudioActiveSection(true, { section: 'names' });
    } else if (sceneIdx === 1) {
      reportStudioActiveSection(true, { section: 'family' });
    } else if (sceneIdx === 2) {
      reportStudioActiveSection(true, { section: 'event', eventIndex: safeEventIdx });
    } else if (sceneIdx === 3) {
      reportStudioActiveSection(true, { section: 'when_where' });
    } else if (sceneIdx === 4) {
      reportStudioActiveSection(true, { section: 'words' });
    }
  }, [isStudio, sceneIdx, safeEventIdx]);

  // Studio section navigation sync
  useEffect(() => {
    if (!focusRequest || !focusRequest.section) return;
    suppressStudioReverseSync(950);
    pendingUserSyncRef.current = false;
    const sec = focusRequest.section;
    if (sec === 'hero' || sec === 'photo' || sec === 'top') {
      setSceneIdx(0);
      return;
    }
    if (sec === 'family' || sec === 'story' || sec === 'ringsPhoto') {
      setSceneIdx(1);
      return;
    }
    if (sec === 'event') {
      let idx = typeof focusRequest.eventIndex === 'number' ? focusRequest.eventIndex : -1;
      if (idx < 0 && focusRequest.eventName) {
        const q = String(focusRequest.eventName).toLowerCase();
        idx = events.findIndex((ev) => String(ev.n || '').toLowerCase().includes(q));
      }
      setActiveEventIdx(Math.max(0, idx));
      setSceneIdx(2);
      return;
    }
    if (sec === 'details' || sec === 'venuePhoto') {
      setSceneIdx(3);
      return;
    }
    if (sec === 'endPhoto' || sec === 'rsvp' || sec === 'music') {
      setSceneIdx(4);
    }
  }, [focusRequest, events]);

  const goScene = (next, fromUser = false) => {
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    if (fromUser) pendingUserSyncRef.current = true;
    const wrapped = (next + SCENES.length) % SCENES.length;
    setSceneIdx(wrapped);
  };

  // Gentle auto-advance in guest mode once user opens past Cover
  useEffect(() => {
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    if (isStudio || sceneIdx === 0) return;
    autoTimerRef.current = setTimeout(() => {
      setSceneIdx((prev) => (prev + 1) % SCENES.length);
    }, 6800);
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [sceneIdx, isStudio]);

  // Listen to LiveDemoModal header Next/Prev, showerAtchathai & keyboard navigation
  useEffect(() => {
    const onMsg = (e) => {
      if (!e.data) return;
      if (e.data.action === 'nextSlide') {
        if (sceneIdx === 0) onInteraction();
        goScene(sceneIdx + 1, true);
      } else if (e.data.action === 'prevSlide') {
        goScene(sceneIdx - 1, true);
      } else if (e.data.action === 'showerAtchathai') {
        triggerAtchathai();
      }
    };
    const onKey = (e) => {
      if (e.key === 'ArrowRight') goScene(sceneIdx + 1, true);
      else if (e.key === 'ArrowLeft') goScene(sceneIdx - 1, true);
    };
    window.addEventListener('message', onMsg);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('message', onMsg);
      document.removeEventListener('keydown', onKey);
    };
  });

  const triggerAtchathai = () => {
    onInteraction();
    setBurstKey((k) => k + 1);
    setToastMsg('Blessings showered with yellow rice & petals ✨');
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3200);
  };

  const activeScene = SCENES[sceneIdx];
  const stageClass = isStudio ? 'studio' : '';
  const venuePlace = formatPlace(customState.mainVenue, customState.mainCity);
  const mapHref =
    customState.mapUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(customState.venueAddress || venuePlace)}`;

  return (
    <div id="wms-root">
      <ScopedStyleSheet />
      <div
        id="wms-stage"
        onTouchStart={(e) => {
          const t = e.changedTouches?.[0];
          if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current) return;
          const t = e.changedTouches?.[0];
          if (!t) return;
          const dx = t.clientX - touchStartRef.current.x;
          const dy = t.clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          if (Math.abs(dx) > 40 && Math.abs(dx) >= Math.abs(dy)) {
            if (sceneIdx === 0) onInteraction();
            goScene(dx < 0 ? sceneIdx + 1 : sceneIdx - 1, true);
          }
        }}
      >
        {/* Locked 9:16 Artwork + Overlay Canvas (prevents drift across Studio / phone aspect ratios) */}
        <div className="wms-canvas">
          <div key={`scene-${activeScene.id}`} className="wms-layer wms-scene-enter">
            <img
              src={activeScene.bg}
              alt={activeScene.label}
              className="wms-art-img"
              draggable={false}
            />

            {/* SCENE 1: SAVE THE DATE */}
            {sceneIdx === 0 && (
              <div className="wms-layer wms-stagger" key="s1">
                <div className="wms-s1-ribbon">Save the Date</div>
                <div className="wms-s1-body">
                  <div className="wms-eyebrow">{customState.eyebrow || 'Two hearts, one journey'}</div>
                  <div className="wms-names">
                    <span>{firstName}</span> <em>{joiner}</em> <span>{secondName}</span>
                  </div>
                  <div className="wms-date-pill">
                    {customState.mainDate} • {customState.mainCity}
                  </div>
                  <CoverCountdown targetDate={targetDate} />
                  <button
                    type="button"
                    className="wms-cta"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInteraction();
                      goScene(1, true);
                    }}
                  >
                    Open the invitation
                  </button>
                </div>
              </div>
            )}

            {/* SCENE 2: COUPLE & PARENTS */}
            {sceneIdx === 1 && (
              <div className="wms-layer wms-stagger" key="s2">
                <div className="wms-s2-banner">
                  {customState.tamilBlessing || 'ஸ்ரீ கணேசாய நமஹ'}
                </div>
                <div className="wms-s2-body">
                  <div className="wms-tamil">
                    {customState.tamilTagline || 'இரு இதயங்கள், ஒரு பயணம்'}
                  </div>
                  <div className="wms-names" style={{ fontSize: '7.2cqw' }}>
                    <span>{firstName}</span> <em>{joiner}</em> <span>{secondName}</span>
                  </div>
                  <i className="wms-rule" />
                  <div className="wms-msg">
                    {customState.message ||
                      'With the blessings of our elders, we cordially invite you to celebrate this eternal union.'}
                  </div>
                  {(customState.groomP || customState.brideP) && (
                    <div className="wms-parents-box">
                      {customState.groomP && <div>{customState.groomP}</div>}
                      {customState.groomP && customState.brideP && <em>with</em>}
                      {customState.brideP && <div>{customState.brideP}</div>}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SCENE 3: CELEBRATIONS */}
            {sceneIdx === 2 && (
              <div className="wms-layer wms-stagger" key="s3">
                <div className="wms-s3-scroll">Celebrations</div>
                <div className="wms-s3-panel">
                  <div className="wms-ev-tabs">
                    {events.map((ev, idx) => (
                      <button
                        key={`${ev.n}-${idx}`}
                        type="button"
                        className={`wms-ev-tab ${idx === safeEventIdx ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          pendingUserSyncRef.current = true;
                          setActiveEventIdx(idx);
                        }}
                      >
                        {ev.n}
                      </button>
                    ))}
                  </div>
                  <div className="wms-ev-card" key={`ev-${safeEventIdx}-${activeEvent.n}`}>
                    <div className="wms-ev-title">{activeEvent.n}</div>
                    <i className="wms-rule" />
                    <div className="wms-ev-when">
                      {activeEvent.displayDate || customState.mainDate}
                      {(activeEvent.displayTime || customState.mainTime) && (
                        <> · {activeEvent.displayTime || customState.mainTime}</>
                      )}
                    </div>
                    <div className="wms-ev-where">
                      {formatPlace(activeEvent.v || customState.mainVenue, activeEvent.a || customState.mainCity)}
                    </div>
                    {activeEvent.tag && <div className="wms-ev-desc">{activeEvent.tag}</div>}
                  </div>
                </div>
              </div>
            )}

            {/* SCENE 4: VENUE */}
            {sceneIdx === 3 && (
              <div className="wms-layer wms-stagger" key="s4">
                <div className="wms-s4-monogram">{monogram}</div>
                <div className="wms-s4-body">
                  <div className="wms-eyebrow">The Sacred Mandapam</div>
                  <div className="wms-venue-name">{customState.mainVenue}</div>
                  <i className="wms-rule" />
                  <div className="wms-venue-addr">
                    {customState.venueAddress || venuePlace}
                  </div>
                  {customState.stayInfo && (
                    <div className="wms-stay-note">{customState.stayInfo}</div>
                  )}
                  <a
                    href={mapHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="wms-map-btn"
                  >
                    Get Directions
                  </a>
                </div>
              </div>
            )}

            {/* SCENE 5: BLESSINGS & ATCHATHAI */}
            {sceneIdx === 4 && (
              <div className="wms-layer wms-stagger" key="s5">
                <div className="wms-s5-banner">With Blessings</div>
                <div className="wms-s5-body">
                  <div className="wms-tamil" style={{ fontSize: '3.9cqw' }}>
                    {customState.closingBlessing || 'வாழ்க வளமுடன்'}
                  </div>
                  <div className="wms-msg" style={{ fontSize: '3.45cqw', fontWeight: 500, color: 'var(--wms-maroon)' }}>
                    {customState.family
                      ? `Hosted with love by ${customState.family}`
                      : 'With warm hearts, we await your gracious presence'}
                  </div>
                  <button
                    type="button"
                    className="wms-atch-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerAtchathai();
                    }}
                  >
                    Shower the Atchathai ✨
                  </button>
                  <button
                    type="button"
                    className="wms-replay-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      goScene(0, true);
                    }}
                  >
                    Replay from Start
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Ambient Floating Petals */}
        <AmbientPetals />

        {/* Atchathai Petal Burst Overlay */}
        {burstKey > 0 && (
          <div key={`burst-${burstKey}`} className="wms-petals" aria-hidden="true">
            {Array.from({ length: 34 }, (_, i) => {
              const s = 5 + ((i * 2.3) % 5);
              return (
                <i
                  key={i}
                  className="wms-atch-burst"
                  style={{
                    left: `${(i * 31) % 96 + 2}%`,
                    width: `${(s * 1.3).toFixed(1)}px`,
                    height: `${s.toFixed(1)}px`,
                    background: PETAL_COLS[i % PETAL_COLS.length],
                    animationDelay: `${((i % 10) * 0.06).toFixed(2)}s`,
                    '--dx': `${((i * 47) % 120) - 60}px`,
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Top Progress Bars */}
        <div className={`wms-progress ${stageClass}`}>
          {SCENES.map((sc, i) => (
            <div
              key={sc.id}
              className="wms-prog-seg"
              title={sc.label}
              onClick={(e) => {
                e.stopPropagation();
                if (i > 0) onInteraction();
                goScene(i, true);
              }}
            >
              <div
                className="wms-prog-fill"
                style={{ width: i <= sceneIdx ? '100%' : '0%' }}
              />
            </div>
          ))}
        </div>

        {/* Top-Right Controls: Sound Toggle + Back to Start */}
        <div className={`wms-tools ${stageClass}`}>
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
          {sceneIdx > 0 && (
            <button
              type="button"
              title="Back to start"
              aria-label="Back to Save the Date"
              onClick={(e) => {
                e.stopPropagation();
                goScene(0, true);
              }}
            >
              ✕
            </button>
          )}
        </div>

        {/* Side Navigation Arrows */}
        {sceneIdx > 0 && (
          <button
            type="button"
            className="wms-chev l"
            aria-label="Previous scene"
            onClick={(e) => {
              e.stopPropagation();
              goScene(sceneIdx - 1, true);
            }}
          >
            ◀
          </button>
        )}
        {sceneIdx < SCENES.length - 1 && (
          <button
            type="button"
            className="wms-chev r"
            aria-label="Next scene"
            onClick={(e) => {
              e.stopPropagation();
              if (sceneIdx === 0) onInteraction();
              goScene(sceneIdx + 1, true);
            }}
          >
            ▶
          </button>
        )}

        {toastMsg && <div className="wms-toast">{toastMsg}</div>}
      </div>
    </div>
  );
}
