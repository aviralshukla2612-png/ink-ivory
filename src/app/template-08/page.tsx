'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import JaipurStoryInvitation, {
  JaipurCustomState,
  JaipurEventItem,
} from '@/components/template08/JaipurStoryInvitation';
import { parseCoupleNames } from '@/utils/coupleNames';

const DEFAULT_EVENTS: JaipurEventItem[] = [
  { name: 'Mehndi', icon: 'mehendi', date: '15 July 2026', time: '4:00 PM Onwards', venue: 'Jai Mahal Palace, Jaipur' },
  { name: 'Haldi', icon: 'haldi', date: '16 July 2026', time: '10:00 AM Onwards', venue: 'Jai Mahal Palace, Jaipur' },
  { name: 'Sangeet', icon: 'sangeet', date: '16 July 2026', time: '07:00 PM Onwards', venue: 'Jai Mahal Palace, Jaipur' },
  { name: 'Wedding Ceremony', icon: 'wedding', date: '17 July 2026', time: '7:45 PM Onwards', venue: 'Jai Mahal Palace, Jaipur' },
];

function seekSafely(audioEl: HTMLAudioElement | null, targetSec: number) {
  if (!audioEl || !Number.isFinite(targetSec) || targetSec < 0) return;
  if (audioEl.readyState >= 1) {
    try {
      audioEl.currentTime = targetSec;
    } catch {}
  } else {
    const onMeta = () => {
      try {
        audioEl.currentTime = targetSec;
      } catch {}
      audioEl.removeEventListener('loadedmetadata', onMeta);
    };
    audioEl.addEventListener('loadedmetadata', onMeta, { once: true });
  }
}

function buildInitialState(searchParams: URLSearchParams): JaipurCustomState {
  let sessionCustom: Record<string, any> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw =
        sessionStorage.getItem('ink_ivory_custom_template-08') ||
        sessionStorage.getItem('youaremine_custom_template-08');
      if (raw) sessionCustom = JSON.parse(raw);
    } catch {}
  }

  const qFirst = searchParams.get('firstName') ?? searchParams.get('bride');
  const qSecond = searchParams.get('secondName') ?? searchParams.get('groom');
  const qJoiner = searchParams.get('nameJoiner');
  const qNames = searchParams.get('names');
  const parsedCouple = parseCoupleNames(
    qNames || sessionCustom.names || 'Kunwari Shreya Kanwar & Kunwar Jay Pratap Chandel',
    {
      firstName: qFirst !== null ? qFirst : sessionCustom.firstName,
      secondName: qSecond !== null ? qSecond : sessionCustom.secondName,
      nameJoiner: qJoiner !== null ? qJoiner : sessionCustom.nameJoiner,
      fallbackFirst: 'Kunwari Shreya Kanwar',
      fallbackSecond: 'Kunwar Jay Pratap Chandel',
      defaultJoiner: '&',
    }
  );

  const mainDate = searchParams.get('date') || sessionCustom.date || '17 July 2026';
  const mainTime = searchParams.get('time') || sessionCustom.time || '7:45 PM Onwards';
  const mainVenue = searchParams.get('venue') || sessionCustom.venue || 'Jai Mahal Palace';
  const mainCity = searchParams.get('city') || sessionCustom.city || 'Jaipur';

  let events: JaipurEventItem[] = DEFAULT_EVENTS.map((ev) => ({ ...ev }));
  const qEventsJson = searchParams.get('eventsJson');
  let parsedQueryEvents: any[] | null = null;
  if (qEventsJson) {
    try {
      const parsed = JSON.parse(qEventsJson);
      if (Array.isArray(parsed) && parsed.length > 0) parsedQueryEvents = parsed;
    } catch {}
  }

  const rawEventsSource =
    parsedQueryEvents ||
    (Array.isArray(sessionCustom.events) && sessionCustom.events.length > 0
      ? sessionCustom.events
      : null);

  if (rawEventsSource) {
    events = rawEventsSource.map((ev: any, idx: number) => {
      const base = DEFAULT_EVENTS[idx] || DEFAULT_EVENTS[DEFAULT_EVENTS.length - 1];
      return {
        name: ev.name || base.name,
        icon: ev.icon || base.icon,
        date: ev.date || mainDate || base.date,
        time: ev.time || base.time,
        venue: ev.venue || [mainVenue, mainCity].filter(Boolean).join(', ') || base.venue,
      };
    });
  }

  const audioSource =
    searchParams.get('audioSource') ||
    searchParams.get('songUrl') ||
    sessionCustom.audioSource ||
    '/audio/alfaaz.mp3';

  const startRaw = Number(
    searchParams.get('audioStart') ??
      searchParams.get('audioStartTime') ??
      sessionCustom.audioStartTime ??
      0
  );
  const endRaw = Number(
    searchParams.get('audioEnd') ??
      searchParams.get('audioEndTime') ??
      sessionCustom.audioEndTime ??
      0
  );
  const durRaw = Number(
    searchParams.get('audioDuration') ??
      searchParams.get('audioClipDuration') ??
      sessionCustom.audioClipDuration ??
      0
  );
  const audioStart = Number.isFinite(startRaw) && startRaw > 0 ? startRaw : 0;
  const audioEnd =
    Number.isFinite(endRaw) && endRaw > audioStart
      ? endRaw
      : Number.isFinite(durRaw) && durRaw > 0
        ? audioStart + durRaw
        : 0;

  const numOr = (qVal: string | null, sVal: any, fallback: number) => {
    const n = Number(qVal !== null ? qVal : sVal);
    return Number.isFinite(n) ? n : fallback;
  };

  return {
    firstName: parsedCouple.first,
    secondName: parsedCouple.second,
    joiner: parsedCouple.joiner,
    names: parsedCouple.second
      ? `${parsedCouple.first} ${parsedCouple.joiner || '&'} ${parsedCouple.second}`
      : parsedCouple.first,
    cardLanguage: searchParams.get('cardLanguage') || sessionCustom.cardLanguage || 'en',
    eyebrow: searchParams.get('eyebrow') || sessionCustom.eyebrow || 'SHREE GANESHAYA NAMAH',
    headline: searchParams.get('headline') || sessionCustom.headline || 'Wedding Ceremony',
    brideParents:
      searchParams.get('brideParents') ??
      sessionCustom.brideParents ??
      'Daughter of Thakur Saheb Rajendra Singh Chouhan & Thakurni Sa Selja Kanwar Chauhan',
    groomParents:
      searchParams.get('groomParents') ??
      sessionCustom.groomParents ??
      'Son of Thakur Saheb Virendra Singh Chandel & Thakurani Sa Kirti Kanwar Chandel',
    host:
      searchParams.get('host') ||
      searchParams.get('family') ||
      sessionCustom.host ||
      'The Chauhan & Chandel Families',
    mainDate,
    mainTime,
    mainVenue,
    mainCity,
    mapUrl: searchParams.get('mapUrl') || sessionCustom.mapUrl || '',
    message:
      searchParams.get('message') ||
      sessionCustom.message ||
      'With the blessings of our beloved elders and the love of our family and friends, we joyfully invite you to celebrate the beautiful wedding journey of',
    closingHeading:
      searchParams.get('closingHeading') || sessionCustom.closingHeading || 'With Love & Gratitude',
    closingNote:
      searchParams.get('closingNote') ||
      sessionCustom.closingNote ||
      'Together, we seek your presence and blessings as we begin this new chapter of love, happiness, and togetherness.',
    rsvp: searchParams.get('rsvp') || searchParams.get('whatsapp') || sessionCustom.rsvp || '+91 98765 43210',
    groomPhotoUrl: searchParams.get('groomPhotoUrl') || sessionCustom.groomPhotoUrl || '',
    bridePhotoUrl: searchParams.get('bridePhotoUrl') || sessionCustom.bridePhotoUrl || '',
    groomPhotoPositionX: numOr(searchParams.get('groomPhotoPositionX'), sessionCustom.groomPhotoPositionX, 50),
    groomPhotoPositionY: numOr(searchParams.get('groomPhotoPositionY'), sessionCustom.groomPhotoPositionY, 18),
    groomPhotoScale: numOr(searchParams.get('groomPhotoScale'), sessionCustom.groomPhotoScale, 1),
    bridePhotoPositionX: numOr(searchParams.get('bridePhotoPositionX'), sessionCustom.bridePhotoPositionX, 50),
    bridePhotoPositionY: numOr(searchParams.get('bridePhotoPositionY'), sessionCustom.bridePhotoPositionY, 18),
    bridePhotoScale: numOr(searchParams.get('bridePhotoScale'), sessionCustom.bridePhotoScale, 1),
    weddingDate: searchParams.get('weddingDate') || sessionCustom.weddingDate || '2026-07-17T19:45:00+05:30',
    events,
    audioSource,
    audioStart,
    audioEnd,
  };
}

function Template08Inner() {
  const searchParams = useSearchParams();
  const queryString = searchParams ? searchParams.toString() : '';
  const viewParam = searchParams.get('view') || '';
  const isStudio = searchParams.get('studio') === '1';
  const skipGate = searchParams.get('skipGate') === '1' || searchParams.get('autoplay') === '1';
  const tParam = searchParams.get('t');
  const initialTime = tParam !== null && Number.isFinite(Number(tParam)) ? Number(tParam) : null;

  const [viewMode, setViewMode] = useState<'phone' | 'laptop'>(() => {
    if (viewParam === 'phone') return 'phone';
    if (viewParam === 'laptop') return 'laptop';
    if (typeof window !== 'undefined' && window.innerWidth < 768) return 'phone';
    return 'laptop';
  });

  useEffect(() => {
    if (viewParam === 'phone') {
      setViewMode('phone');
      return;
    }
    if (viewParam === 'laptop') {
      setViewMode('laptop');
      return;
    }
    const syncViewport = () => {
      setViewMode(window.innerWidth < 768 ? 'phone' : 'laptop');
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, [viewParam]);

  const initialState = useMemo(() => buildInitialState(searchParams), [queryString]);
  const [customState, setCustomState] = useState<JaipurCustomState>(initialState);
  const [focusRequest, setFocusRequest] = useState<any>(null);
  const [navRequest, setNavRequest] = useState<{ dir: 'prev' | 'next'; nonce: number } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  useEffect(() => {
    setCustomState(initialState);
  }, [initialState]);

  // Persistent royal soundtrack defaulting to Alfaaz (/audio/alfaaz.mp3)
  useEffect(() => {
    const audio = new Audio(customState.audioSource || '/audio/alfaaz.mp3');
    audio.loop = customState.audioEnd <= customState.audioStart;
    audio.preload = 'auto';
    audio.volume = 0.8;
    if (customState.audioStart > 0) {
      seekSafely(audio, customState.audioStart);
    }
    audioRef.current = audio;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onTimeUpdate = () => {
      if (customState.audioEnd > customState.audioStart && audio.currentTime >= customState.audioEnd) {
        audio.currentTime = customState.audioStart;
      }
    };
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTimeUpdate);

    try {
      const targetOrigin = window.location.origin && window.location.origin !== 'null' ? window.location.origin : '*';
      window.parent?.postMessage({ type: 'INK_IVORY_CHILD_FRAME_READY' }, targetOrigin);
    } catch {}

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.pause();
      audio.src = '';
    };
  }, [customState.audioSource, customState.audioStart, customState.audioEnd]);

  // Live Studio & Embed postMessage synchronization
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (window.location.origin && window.location.origin !== 'null' && e.origin !== window.location.origin) {
        return;
      }
      const msg = e?.data;
      if (!msg) return;

      if (msg.action === 'pauseAudio') {
        audioRef.current?.pause();
        if (audioRef.current) audioRef.current.muted = true;
        setIsMuted(true);
        return;
      }
      if (msg.action === 'resumeAudio') {
        const audio = audioRef.current;
        if (!audio) return;
        const t = Number(msg.currentTime);
        if (Number.isFinite(t) && t > 0 && Math.abs((audio.currentTime || 0) - t) > 0.8) {
          seekSafely(audio, t);
        }
        audio.muted = false;
        setIsMuted(false);
        audio.play().catch(() => {});
        return;
      }
      if (msg.action === 'prevSlide') {
        setNavRequest({ dir: 'prev', nonce: Date.now() });
        return;
      }
      if (msg.action === 'nextSlide') {
        setNavRequest({ dir: 'next', nonce: Date.now() });
        return;
      }
      if (msg.action === 'toggleAudio') {
        const audio = audioRef.current;
        if (!audio) return;
        if (isMutedRef.current || audio.paused) {
          audio.muted = false;
          setIsMuted(false);
          audio.play().catch(() => {});
        } else {
          audio.pause();
          setIsMuted(true);
        }
        return;
      }

      if (msg.type === 'INK_IVORY_FOCUS_SECTION' && msg.payload) {
        setFocusRequest({ ...msg.payload, nonce: Date.now() });
        return;
      }

      if (msg.type === 'INK_IVORY_CUSTOM_UPDATE' && msg.payload) {
        const p = msg.payload;
        setCustomState((prev) => {
          const parsedCouple = parseCoupleNames(p.names !== undefined ? p.names : prev.names, {
            firstName: p.firstName !== undefined ? p.firstName : p.bride !== undefined ? p.bride : prev.firstName,
            secondName: p.secondName !== undefined ? p.secondName : p.groom !== undefined ? p.groom : prev.secondName,
            nameJoiner: p.nameJoiner !== undefined ? p.nameJoiner : prev.joiner,
            fallbackFirst: prev.firstName || 'Kunwari Shreya Kanwar',
            fallbackSecond: prev.secondName || 'Kunwar Jay Pratap Chandel',
            defaultJoiner: prev.joiner || '&',
          });

          const nextStart =
            p.audioStartTime !== undefined ? Number(p.audioStartTime) || 0 : prev.audioStart;
          const nextEndExplicit =
            p.audioEndTime !== undefined ? Number(p.audioEndTime) || 0 : 0;
          const nextClip =
            p.audioClipDuration !== undefined
              ? Number(p.audioClipDuration) || 0
              : prev.audioEnd > prev.audioStart
                ? prev.audioEnd - prev.audioStart
                : 0;
          const nextEnd = nextEndExplicit > nextStart ? nextEndExplicit : nextClip > 0 ? nextStart + nextClip : 0;

          return {
            ...prev,
            firstName: parsedCouple.first,
            secondName: parsedCouple.second,
            joiner: parsedCouple.joiner,
            names: parsedCouple.second
              ? `${parsedCouple.first} ${parsedCouple.joiner || '&'} ${parsedCouple.second}`
              : parsedCouple.first,
            cardLanguage: p.cardLanguage !== undefined ? String(p.cardLanguage) : prev.cardLanguage,
            eyebrow: p.eyebrow !== undefined ? String(p.eyebrow) : prev.eyebrow,
            headline: p.headline !== undefined ? String(p.headline) : prev.headline,
            brideParents: p.brideParents !== undefined ? String(p.brideParents) : prev.brideParents,
            groomParents: p.groomParents !== undefined ? String(p.groomParents) : prev.groomParents,
            host: p.host !== undefined ? String(p.host) : p.family !== undefined ? String(p.family) : prev.host,
            mainDate: p.date !== undefined ? String(p.date) : prev.mainDate,
            mainTime: p.time !== undefined ? String(p.time) : prev.mainTime,
            mainVenue: p.venue !== undefined ? String(p.venue) : prev.mainVenue,
            mainCity: p.city !== undefined ? String(p.city) : prev.mainCity,
            mapUrl: p.mapUrl !== undefined ? String(p.mapUrl) : prev.mapUrl,
            message: p.message !== undefined ? String(p.message) : prev.message,
            closingHeading: p.closingHeading !== undefined ? String(p.closingHeading) : prev.closingHeading,
            closingNote: p.closingNote !== undefined ? String(p.closingNote) : prev.closingNote,
            rsvp: p.rsvp !== undefined ? String(p.rsvp) : prev.rsvp,
            groomPhotoUrl: p.groomPhotoUrl !== undefined ? String(p.groomPhotoUrl) : prev.groomPhotoUrl,
            bridePhotoUrl: p.bridePhotoUrl !== undefined ? String(p.bridePhotoUrl) : prev.bridePhotoUrl,
            groomPhotoPositionX: p.groomPhotoPositionX !== undefined ? Number(p.groomPhotoPositionX) : prev.groomPhotoPositionX,
            groomPhotoPositionY: p.groomPhotoPositionY !== undefined ? Number(p.groomPhotoPositionY) : prev.groomPhotoPositionY,
            groomPhotoScale: p.groomPhotoScale !== undefined ? Number(p.groomPhotoScale) : prev.groomPhotoScale,
            bridePhotoPositionX: p.bridePhotoPositionX !== undefined ? Number(p.bridePhotoPositionX) : prev.bridePhotoPositionX,
            bridePhotoPositionY: p.bridePhotoPositionY !== undefined ? Number(p.bridePhotoPositionY) : prev.bridePhotoPositionY,
            bridePhotoScale: p.bridePhotoScale !== undefined ? Number(p.bridePhotoScale) : prev.bridePhotoScale,
            weddingDate: p.weddingDate !== undefined ? String(p.weddingDate) : prev.weddingDate,
            events: Array.isArray(p.events) && p.events.length > 0 ? p.events : prev.events,
            audioSource: p.audioSource !== undefined ? String(p.audioSource || '/audio/alfaaz.mp3') : prev.audioSource,
            audioStart: nextStart,
            audioEnd: nextEnd,
          };
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleInteraction = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = false;
    setIsMuted(false);
    if (audio.currentTime < 0.5 && customState.audioStart > 0) {
      seekSafely(audio, customState.audioStart);
    }
    audio.play().catch(() => {});
  };

  const toggleSound = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isMuted || audio.paused) {
      audio.muted = false;
      setIsMuted(false);
      if (audio.currentTime < 0.5 && customState.audioStart > 0) {
        seekSafely(audio, customState.audioStart);
      }
      audio.play().catch(() => {});
    } else {
      audio.muted = true;
      audio.pause();
      setIsMuted(true);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prevHtml = document.documentElement.style.overflow;
    const prevBody = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
    };
  }, []);

  return (
    <JaipurStoryInvitation
      customState={customState}
      viewMode={viewMode}
      isStudio={isStudio}
      initialTime={initialTime}
      skipGate={skipGate}
      isMuted={isMuted}
      isPlaying={isPlaying}
      onToggleSound={toggleSound}
      onUserInteractAudio={handleInteraction}
      focusRequest={focusRequest}
      navRequest={navRequest}
    />
  );
}

export default function Template08Page() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-[#0e0809] text-[#ffd36b] font-serif text-lg">
          Opening royal Jaipur wedding story...
        </div>
      }
    >
      <Template08Inner />
    </Suspense>
  );
}
