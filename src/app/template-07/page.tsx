'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import MughalArchwayInvitation, {
  MughalCustomState,
  MughalEventItem,
} from '@/components/template07/MughalArchwayInvitation';
import { parseCoupleNames } from '@/utils/coupleNames';

const DEFAULT_EVENTS: MughalEventItem[] = [
  { name: 'Mehndi', icon: 'mehendi', date: 'Monday, 25 January 2027', time: '5:00 PM', venue: 'Royal Courtyard, Al Zahiya' },
  { name: 'Sangeet & Dholki', icon: 'sangeet', date: 'Tuesday, 26 January 2027', time: '7:30 PM', venue: 'Moonlight Terrace, Dubai' },
  { name: 'Wedding Ceremony', icon: 'wedding', date: 'Wednesday, 27 January 2027', time: '6:30 PM', venue: 'Al Zahiya Wedding Hall, Dubai' },
  { name: 'Walima Reception', icon: 'reception', date: 'Thursday, 28 January 2027', time: '8:00 PM', venue: 'Grand Crystal Ballroom, Dubai' },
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

function buildInitialState(searchParams: URLSearchParams): MughalCustomState {
  let sessionCustom: Record<string, any> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw =
        sessionStorage.getItem('ink_ivory_custom_template-07') ||
        sessionStorage.getItem('youaremine_custom_template-07');
      if (raw) sessionCustom = JSON.parse(raw);
    } catch {}
  }

  const qFirst = searchParams.get('firstName') ?? searchParams.get('bride');
  const qSecond = searchParams.get('secondName') ?? searchParams.get('groom');
  const qJoiner = searchParams.get('nameJoiner');
  const qNames = searchParams.get('names');

  const parsedCouple = parseCoupleNames(qNames || sessionCustom.names || 'Shanaya Arshad & Faran Suhail', {
    firstName: qFirst !== null ? qFirst : sessionCustom.firstName,
    secondName: qSecond !== null ? qSecond : sessionCustom.secondName,
    nameJoiner: qJoiner !== null ? qJoiner : sessionCustom.nameJoiner,
    fallbackFirst: 'Shanaya Arshad',
    fallbackSecond: 'Faran Suhail',
    defaultJoiner: '&',
  });

  const mainDate = searchParams.get('date') || sessionCustom.date || 'Wednesday, 27 January 2027';
  const mainTime = searchParams.get('time') || sessionCustom.time || '6:30 PM';
  const mainVenue = searchParams.get('venue') || sessionCustom.venue || 'Al Zahiya Wedding Hall';
  const mainCity = searchParams.get('city') || sessionCustom.city || 'Dubai';

  let events: MughalEventItem[] = DEFAULT_EVENTS.map((ev) => ({ ...ev }));
  const qEventsJson = searchParams.get('eventsJson');
  let parsedQueryEvents: any[] | null = null;
  if (qEventsJson) {
    try {
      const parsed = JSON.parse(qEventsJson);
      if (Array.isArray(parsed) && parsed.length > 0) {
        parsedQueryEvents = parsed;
      }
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
        venue: ev.venue || mainVenue || base.venue,
      };
    });
  } else if (searchParams.get('date') || searchParams.get('venue')) {
    const wedIdx = events.length >= 3 ? 2 : events.length - 1;
    if (searchParams.get('date')) events[wedIdx].date = mainDate;
    if (searchParams.get('time')) events[wedIdx].time = mainTime;
    if (searchParams.get('venue')) events[wedIdx].venue = [mainVenue, mainCity].filter(Boolean).join(', ');
  }

  const audioSource =
    searchParams.get('audioSource') ||
    searchParams.get('songUrl') ||
    sessionCustom.audioSource ||
    '/audio/taaj-instrumental.mp3';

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

  return {
    firstName: parsedCouple.first,
    secondName: parsedCouple.second,
    joiner: parsedCouple.joiner,
    names: parsedCouple.second
      ? `${parsedCouple.first} ${parsedCouple.joiner || '&'} ${parsedCouple.second}`
      : parsedCouple.first,
    cardLanguage: searchParams.get('cardLanguage') || sessionCustom.cardLanguage || 'en',
    eyebrow: searchParams.get('eyebrow') ?? sessionCustom.eyebrow ?? 'Bismillah',
    requestLine:
      searchParams.get('requestLine') ??
      sessionCustom.requestLine ??
      'WE REQUEST THE HONOUR OF\nYOUR PRESENCE AT THE',
    headline: searchParams.get('headline') ?? sessionCustom.headline ?? 'Wedding Ceremony',
    introLine: searchParams.get('introLine') ?? sessionCustom.introLine ?? 'OF THEIR BELOVED DAUGHTER',
    brideParents:
      searchParams.get('brideParents') ??
      sessionCustom.brideParents ??
      'DAUGHTER OF MR. & MRS.\nMALIK ARSHAD NASEEM',
    groomParents:
      searchParams.get('groomParents') ??
      sessionCustom.groomParents ??
      'SON OF MR. & MRS.\nMALIK SUHAIL YAWAR',
    host:
      searchParams.get('host') ||
      searchParams.get('family') ||
      sessionCustom.host ||
      'Malik Arshad Naseem & Malik Suhail Yawar Families',
    mainDate,
    mainTime,
    venueLabel: searchParams.get('venueLabel') ?? sessionCustom.venueLabel ?? 'VENUE:',
    mainVenue,
    mainCity,
    mapUrl: searchParams.get('mapUrl') || sessionCustom.mapUrl || '',
    eventsHeading: searchParams.get('eventsHeading') ?? sessionCustom.eventsHeading ?? 'Celebrations',
    message:
      searchParams.get('message') ||
      sessionCustom.message ||
      'Your presence and heartfelt prayers will add timeless joy and grace to the beginning of our forever.',
    closingHeading:
      searchParams.get('closingHeading') || sessionCustom.closingHeading || 'With Warmest Wishes',
    closingNote:
      searchParams.get('closingNote') ||
      sessionCustom.closingNote ||
      'We joyfully await the honour of welcoming you',
    rsvp: searchParams.get('rsvp') || searchParams.get('whatsapp') || sessionCustom.rsvp || '+971 50 123 4567',
    weddingDate: searchParams.get('weddingDate') || sessionCustom.weddingDate || '2027-01-27T18:30:00+04:00',
    events,
    audioSource,
    audioStart,
    audioEnd,
  };
}

function Template07Inner() {
  const searchParams = useSearchParams();
  const queryString = searchParams ? searchParams.toString() : '';
  const viewParam = searchParams.get('view') || '';
  const isStudio = searchParams.get('studio') === '1' || searchParams.get('skipEnvelope') === '1';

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
  const [customState, setCustomState] = useState<MughalCustomState>(initialState);
  const [focusRequest, setFocusRequest] = useState<any>(() => {
    const qCard = searchParams.get('card');
    if (qCard === '1') return { section: 'venue', nonce: 1 };
    if (qCard === '2') return { section: 'events', nonce: 1 };
    if (qCard === '3') return { section: 'rsvp', nonce: 1 };
    return null;
  });
  const [navRequest, setNavRequest] = useState<{ dir: 'prev' | 'next'; nonce: number } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  useEffect(() => {
    setCustomState(initialState);
  }, [initialState]);

  useEffect(() => {
    const audio = new Audio(customState.audioSource || '/audio/taaj-instrumental.mp3');
    audio.loop = customState.audioEnd <= customState.audioStart;
    audio.preload = 'auto';
    audio.volume = 0.78;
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
            fallbackFirst: prev.firstName || 'Shanaya Arshad',
            fallbackSecond: prev.secondName || 'Faran Suhail',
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
            requestLine: p.requestLine !== undefined ? String(p.requestLine) : prev.requestLine,
            headline: p.headline !== undefined ? String(p.headline) : prev.headline,
            introLine: p.introLine !== undefined ? String(p.introLine) : prev.introLine,
            brideParents: p.brideParents !== undefined ? String(p.brideParents) : prev.brideParents,
            groomParents: p.groomParents !== undefined ? String(p.groomParents) : prev.groomParents,
            host: p.host !== undefined ? String(p.host) : p.family !== undefined ? String(p.family) : prev.host,
            mainDate: p.date !== undefined ? String(p.date) : prev.mainDate,
            mainTime: p.time !== undefined ? String(p.time) : prev.mainTime,
            venueLabel: p.venueLabel !== undefined ? String(p.venueLabel) : prev.venueLabel,
            mainVenue: p.venue !== undefined ? String(p.venue) : prev.mainVenue,
            mainCity: p.city !== undefined ? String(p.city) : prev.mainCity,
            mapUrl: p.mapUrl !== undefined ? String(p.mapUrl) : prev.mapUrl,
            eventsHeading: p.eventsHeading !== undefined ? String(p.eventsHeading) : prev.eventsHeading,
            message: p.message !== undefined ? String(p.message) : prev.message,
            closingHeading: p.closingHeading !== undefined ? String(p.closingHeading) : prev.closingHeading,
            closingNote: p.closingNote !== undefined ? String(p.closingNote) : prev.closingNote,
            rsvp: p.rsvp !== undefined ? String(p.rsvp) : prev.rsvp,
            weddingDate: p.weddingDate !== undefined ? String(p.weddingDate) : prev.weddingDate,
            events: Array.isArray(p.events) ? p.events : prev.events,
            audioSource: p.audioSource !== undefined ? String(p.audioSource || '/audio/taaj-instrumental.mp3') : prev.audioSource,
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
    <MughalArchwayInvitation
      customState={customState}
      viewMode={viewMode}
      isStudio={isStudio}
      isMuted={isMuted}
      isPlaying={isPlaying}
      onToggleSound={toggleSound}
      onUserInteractAudio={handleInteraction}
      focusRequest={focusRequest}
      navRequest={navRequest}
    />
  );
}

export default function Template07Page() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-[#ede1d3] text-[#7E4F48] font-serif text-lg">
          Opening royal archway invitation...
        </div>
      }
    >
      <Template07Inner />
    </Suspense>
  );
}
