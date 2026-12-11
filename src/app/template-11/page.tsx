'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import SheeshMahalInvitation, {
  SheeshMahalCustomState,
  SheeshMahalEventItem,
} from '@/components/template11/SheeshMahalInvitation';
import { parseCoupleNames } from '@/utils/coupleNames';

const DEFAULT_EVENTS: SheeshMahalEventItem[] = [
  {
    name: 'Mehendi',
    icon: 'mehendi',
    date: 'THU, 19 NOV',
    time: '5:00 pm',
    venue: 'The garden terrace, Udaipur',
  },
  {
    name: 'Sangeet',
    icon: 'sangeet',
    date: 'FRI, 20 NOV',
    time: '7:30 pm',
    venue: 'The darbar hall, Udaipur',
  },
  {
    name: 'Wedding',
    icon: 'wedding',
    date: 'SAT, 21 NOV',
    time: '7:00 pm',
    venue: 'By the lake, with dinner after the pheras',
  },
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

function buildInitialState(searchParams: URLSearchParams): SheeshMahalCustomState {
  let sessionCustom: Record<string, any> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw =
        sessionStorage.getItem('ink_ivory_custom_template-11') ||
        sessionStorage.getItem('youaremine_custom_template-11');
      if (raw) sessionCustom = JSON.parse(raw);
    } catch {}
  }

  const qFirst = searchParams.get('firstName') ?? searchParams.get('bride');
  const qSecond = searchParams.get('secondName') ?? searchParams.get('groom');
  const qJoiner = searchParams.get('nameJoiner');
  const qNames = searchParams.get('names');

  const parsedCouple = parseCoupleNames(qNames || sessionCustom.names || 'Aarav & Meera', {
    firstName: qFirst !== null ? qFirst : sessionCustom.firstName,
    secondName: qSecond !== null ? qSecond : sessionCustom.secondName,
    nameJoiner: qJoiner !== null ? qJoiner : sessionCustom.nameJoiner,
    fallbackFirst: 'Aarav',
    fallbackSecond: 'Meera',
    defaultJoiner: '&',
  });

  const mainDate = searchParams.get('date') || sessionCustom.date || 'Saturday, 21 November 2026';
  const mainTime = searchParams.get('time') || sessionCustom.time || '7:00 PM Onwards';
  const mainVenue = searchParams.get('venue') || sessionCustom.venue || 'The Sheesh Mahal Pavilion';
  const mainCity = searchParams.get('city') || sessionCustom.city || 'Udaipur, Rajasthan';

  let events: SheeshMahalEventItem[] = DEFAULT_EVENTS.map((ev) => ({ ...ev }));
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

  const getStr = (key: string, fallback = '') => {
    const q = searchParams.get(key);
    if (q !== null) return q;
    if (sessionCustom[key] !== undefined && sessionCustom[key] !== null) return String(sessionCustom[key]);
    return fallback;
  };

  if (rawEventsSource) {
    events = rawEventsSource.map((ev: any, idx: number) => {
      const base = DEFAULT_EVENTS[idx] || DEFAULT_EVENTS[DEFAULT_EVENTS.length - 1];
      const qEvPhoto = searchParams.get(`evPhoto${idx + 1}`);
      const sEvPhoto = sessionCustom[`evPhoto${idx + 1}`];
      return {
        name: ev.name || base.name,
        icon: ev.icon || base.icon,
        date: ev.date || mainDate || base.date,
        time: ev.time || base.time,
        venue: ev.venue || mainVenue || base.venue,
        photo: ev.photo || qEvPhoto || sEvPhoto || null,
      };
    });
  } else if (searchParams.get('date') || searchParams.get('venue')) {
    const wedIdx = events.length >= 3 ? 2 : events.length - 1;
    if (searchParams.get('date')) events[wedIdx].date = mainDate;
    if (searchParams.get('time')) events[wedIdx].time = mainTime;
    if (searchParams.get('venue')) events[wedIdx].venue = [mainVenue, mainCity].filter(Boolean).join(', ');
    events = events.map((ev, idx) => ({
      ...ev,
      photo: searchParams.get(`evPhoto${idx + 1}`) || sessionCustom[`evPhoto${idx + 1}`] || null,
    }));
  } else {
    events = events.map((ev, idx) => ({
      ...ev,
      photo: searchParams.get(`evPhoto${idx + 1}`) || sessionCustom[`evPhoto${idx + 1}`] || null,
    }));
  }

  const audioSource =
    searchParams.get('audioSource') ||
    searchParams.get('songUrl') ||
    sessionCustom.audioSource ||
    '/audio/mangal-rang.mp3';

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
    cardLanguage: getStr('cardLanguage', 'en'),
    eyebrow: getStr('eyebrow', "You're invited"),
    headline: getStr('headline', 'TO A WEDDING IN UDAIPUR'),
    sacredInvocation:
      searchParams.get('sacredInvocation') ?? sessionCustom.sacredInvocation ?? '॥ श्री गणेशाय नमः ॥',
    requestLine:
      searchParams.get('requestLine') ??
      sessionCustom.requestLine ??
      'With the blessings of our elders, you are invited to the wedding of',
    brideParents:
      searchParams.get('brideParents') ??
      sessionCustom.brideParents ??
      'Daughter of Smt. Nandini & Shri Rajendra Singh Rathore',
    groomParents:
      searchParams.get('groomParents') ??
      sessionCustom.groomParents ??
      'Son of Smt. Kavita & Shri Vikramaditya Mewar',
    host:
      searchParams.get('host') ||
      searchParams.get('family') ||
      sessionCustom.host ||
      'The Mewar & Rathore Families',
    eldersBlessing: getStr('eldersBlessing', ''),
    littleOnes: getStr('littleOnes', ''),
    mainDate,
    mainTime,
    mainVenue,
    mainCity,
    mapUrl: searchParams.get('mapUrl') || sessionCustom.mapUrl || 'https://maps.google.com/?q=Udaipur+City+Palace',
    eventsHeading: searchParams.get('eventsHeading') ?? sessionCustom.eventsHeading ?? 'The celebrations',
    message:
      searchParams.get('message') ||
      sessionCustom.message ||
      'Beneath a thousand shimmering mirrors by the lake, join us as two hearts light a lifetime together.',
    storyTitle1: getStr('storyTitle1', ''),
    storyDesc1: getStr('storyDesc1', ''),
    storyTitle2: getStr('storyTitle2', ''),
    storyDesc2: getStr('storyDesc2', ''),
    storyTitle3: getStr('storyTitle3', ''),
    storyDesc3: getStr('storyDesc3', ''),
    galleryImg1: getStr('galleryImg1', ''),
    galleryCaption1: getStr('galleryCaption1', ''),
    galleryImg2: getStr('galleryImg2', ''),
    galleryCaption2: getStr('galleryCaption2', ''),
    galleryImg3: getStr('galleryImg3', ''),
    galleryCaption3: getStr('galleryCaption3', ''),
    galleryImg4: getStr('galleryImg4', ''),
    galleryCaption4: getStr('galleryCaption4', ''),
    venuePhoto: getStr('venuePhoto', ''),
    travelLine1: getStr('travelLine1', ''),
    travelLine2: getStr('travelLine2', ''),
    stayTitle: getStr('stayTitle', ''),
    stayInfo: getStr('stayInfo', ''),
    dressPhoto: getStr('dressPhoto', ''),
    dressIntro: getStr('dressIntro', ''),
    dress1Title: getStr('dress1Title', ''),
    dress1Note: getStr('dress1Note', ''),
    dress2Title: getStr('dress2Title', ''),
    dress2Note: getStr('dress2Note', ''),
    dress3Title: getStr('dress3Title', ''),
    dress3Note: getStr('dress3Note', ''),
    songTitle: getStr('songTitle', 'Mangal Rang (Ramayana)'),
    songSubtitle: getStr('songSubtitle', ''),
    songCoverPhoto: getStr('songCoverPhoto', ''),
    closingHeading:
      searchParams.get('closingHeading') || sessionCustom.closingHeading || 'With Love & Blessings',
    closingNote:
      searchParams.get('closingNote') ||
      sessionCustom.closingNote ||
      'With love, the Mewar & Rathore families',
    rsvp: searchParams.get('rsvp') || searchParams.get('whatsapp') || sessionCustom.rsvp || '+91 98765 43210',
    weddingDate: searchParams.get('weddingDate') || sessionCustom.weddingDate || '2026-11-21T19:00:00+05:30',
    events,
    audioSource,
    audioStart,
    audioEnd,
  };
}

function Template11Inner() {
  const searchParams = useSearchParams();
  const queryString = searchParams ? searchParams.toString() : '';
  const viewParam = searchParams.get('view') || '';
  const isStudio = searchParams.get('studio') === '1';
  const skipOpening = searchParams.get('skipOpening') === 'true' || searchParams.get('skipOpening') === '1';

  const [viewMode, setViewMode] = useState<'phone' | 'laptop'>(() => {
    if (viewParam === 'phone') return 'phone';
    if (viewParam === 'laptop') return 'laptop';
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
  const [customState, setCustomState] = useState<SheeshMahalCustomState>(initialState);
  const [focusRequest, setFocusRequest] = useState<any>(null);
  const [navRequest, setNavRequest] = useState<{ dir: 'prev' | 'next'; nonce: number } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [audioProgress, setAudioProgress] = useState(32);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  useEffect(() => {
    setCustomState(initialState);
  }, [initialState]);

  useEffect(() => {
    const audio = new Audio(customState.audioSource || '/audio/mangal-rang.mp3');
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
      const clipEnd =
        customState.audioEnd > customState.audioStart
          ? customState.audioEnd
          : Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration
            : 0;
      const span = clipEnd - customState.audioStart;
      if (span > 0) {
        const pct = ((audio.currentTime - customState.audioStart) / span) * 100;
        setAudioProgress(Math.max(4, Math.min(100, pct)));
      }
    };
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTimeUpdate);

    try {
      const targetOrigin =
        window.location.origin && window.location.origin !== 'null' ? window.location.origin : '*';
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
            firstName:
              p.firstName !== undefined ? p.firstName : p.bride !== undefined ? p.bride : prev.firstName,
            secondName:
              p.secondName !== undefined ? p.secondName : p.groom !== undefined ? p.groom : prev.secondName,
            nameJoiner: p.nameJoiner !== undefined ? p.nameJoiner : prev.joiner,
            fallbackFirst: prev.firstName || 'Aarav',
            fallbackSecond: prev.secondName || 'Meera',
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
          const nextEnd =
            nextEndExplicit > nextStart ? nextEndExplicit : nextClip > 0 ? nextStart + nextClip : 0;

          const nextEvents = Array.isArray(p.events)
            ? p.events.map((ev: any, idx: number) => ({
                name: ev?.name || '',
                icon: ev?.icon || '',
                date: ev?.date || ev?.when || '',
                time: ev?.time || '',
                venue: ev?.venue || ev?.where || '',
                photo: ev?.photo !== undefined ? ev.photo : p[`evPhoto${idx + 1}`] ?? prev.events[idx]?.photo ?? null,
              }))
            : prev.events.map((ev, idx) =>
                p[`evPhoto${idx + 1}`] !== undefined ? { ...ev, photo: p[`evPhoto${idx + 1}`] || null } : ev
              );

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
            sacredInvocation: p.sacredInvocation !== undefined ? String(p.sacredInvocation) : prev.sacredInvocation,
            requestLine: p.requestLine !== undefined ? String(p.requestLine) : prev.requestLine,
            headline: p.headline !== undefined ? String(p.headline) : prev.headline,
            brideParents: p.brideParents !== undefined ? String(p.brideParents) : prev.brideParents,
            groomParents: p.groomParents !== undefined ? String(p.groomParents) : prev.groomParents,
            host:
              p.host !== undefined ? String(p.host) : p.family !== undefined ? String(p.family) : prev.host,
            eldersBlessing: p.eldersBlessing !== undefined ? String(p.eldersBlessing) : prev.eldersBlessing,
            littleOnes: p.littleOnes !== undefined ? String(p.littleOnes) : prev.littleOnes,
            mainDate: p.date !== undefined ? String(p.date) : prev.mainDate,
            mainTime: p.time !== undefined ? String(p.time) : prev.mainTime,
            mainVenue: p.venue !== undefined ? String(p.venue) : prev.mainVenue,
            mainCity: p.city !== undefined ? String(p.city) : prev.mainCity,
            mapUrl: p.mapUrl !== undefined ? String(p.mapUrl) : prev.mapUrl,
            eventsHeading: p.eventsHeading !== undefined ? String(p.eventsHeading) : prev.eventsHeading,
            message: p.message !== undefined ? String(p.message) : prev.message,
            storyTitle1: p.storyTitle1 !== undefined ? String(p.storyTitle1) : prev.storyTitle1,
            storyDesc1: p.storyDesc1 !== undefined ? String(p.storyDesc1) : prev.storyDesc1,
            storyTitle2: p.storyTitle2 !== undefined ? String(p.storyTitle2) : prev.storyTitle2,
            storyDesc2: p.storyDesc2 !== undefined ? String(p.storyDesc2) : prev.storyDesc2,
            storyTitle3: p.storyTitle3 !== undefined ? String(p.storyTitle3) : prev.storyTitle3,
            storyDesc3: p.storyDesc3 !== undefined ? String(p.storyDesc3) : prev.storyDesc3,
            galleryImg1: p.galleryImg1 !== undefined ? String(p.galleryImg1) : prev.galleryImg1,
            galleryCaption1: p.galleryCaption1 !== undefined ? String(p.galleryCaption1) : prev.galleryCaption1,
            galleryImg2: p.galleryImg2 !== undefined ? String(p.galleryImg2) : prev.galleryImg2,
            galleryCaption2: p.galleryCaption2 !== undefined ? String(p.galleryCaption2) : prev.galleryCaption2,
            galleryImg3: p.galleryImg3 !== undefined ? String(p.galleryImg3) : prev.galleryImg3,
            galleryCaption3: p.galleryCaption3 !== undefined ? String(p.galleryCaption3) : prev.galleryCaption3,
            galleryImg4: p.galleryImg4 !== undefined ? String(p.galleryImg4) : prev.galleryImg4,
            galleryCaption4: p.galleryCaption4 !== undefined ? String(p.galleryCaption4) : prev.galleryCaption4,
            venuePhoto: p.venuePhoto !== undefined ? String(p.venuePhoto) : prev.venuePhoto,
            travelLine1: p.travelLine1 !== undefined ? String(p.travelLine1) : prev.travelLine1,
            travelLine2: p.travelLine2 !== undefined ? String(p.travelLine2) : prev.travelLine2,
            stayTitle: p.stayTitle !== undefined ? String(p.stayTitle) : prev.stayTitle,
            stayInfo: p.stayInfo !== undefined ? String(p.stayInfo) : prev.stayInfo,
            dressPhoto: p.dressPhoto !== undefined ? String(p.dressPhoto) : prev.dressPhoto,
            dressIntro: p.dressIntro !== undefined ? String(p.dressIntro) : prev.dressIntro,
            dress1Title: p.dress1Title !== undefined ? String(p.dress1Title) : prev.dress1Title,
            dress1Note: p.dress1Note !== undefined ? String(p.dress1Note) : prev.dress1Note,
            dress2Title: p.dress2Title !== undefined ? String(p.dress2Title) : prev.dress2Title,
            dress2Note: p.dress2Note !== undefined ? String(p.dress2Note) : prev.dress2Note,
            dress3Title: p.dress3Title !== undefined ? String(p.dress3Title) : prev.dress3Title,
            dress3Note: p.dress3Note !== undefined ? String(p.dress3Note) : prev.dress3Note,
            songTitle: p.songTitle !== undefined ? String(p.songTitle) : prev.songTitle,
            songSubtitle: p.songSubtitle !== undefined ? String(p.songSubtitle) : prev.songSubtitle,
            songCoverPhoto: p.songCoverPhoto !== undefined ? String(p.songCoverPhoto) : prev.songCoverPhoto,
            closingHeading: p.closingHeading !== undefined ? String(p.closingHeading) : prev.closingHeading,
            closingNote: p.closingNote !== undefined ? String(p.closingNote) : prev.closingNote,
            rsvp: p.rsvp !== undefined ? String(p.rsvp) : prev.rsvp,
            weddingDate: p.weddingDate !== undefined ? String(p.weddingDate) : prev.weddingDate,
            events: nextEvents,
            audioSource:
              p.audioSource !== undefined
                ? String(p.audioSource || '/audio/mangal-rang.mp3')
                : prev.audioSource,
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
    audio.volume = 0;
    audio
      .play()
      .then(() => {
        let start: number | null = null;
        const targetVol = 0.72;
        const duration = 2400;
        const fade = (now: number) => {
          if (!audioRef.current || audioRef.current.paused || audioRef.current.muted) return;
          if (start === null) start = now;
          const p = Math.max(0, Math.min(1, (now - start) / duration));
          audioRef.current.volume = Math.max(0, Math.min(1, targetVol * p));
          if (p < 1) window.requestAnimationFrame(fade);
        };
        window.requestAnimationFrame(fade);
      })
      .catch(() => {});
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

  const restartAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    seekSafely(audio, customState.audioStart || 0);
    setAudioProgress(4);
    if (isMuted || audio.paused) {
      audio.muted = false;
      setIsMuted(false);
      audio.play().catch(() => {});
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlBg = document.documentElement.style.backgroundColor;
    const prevBodyBg = document.body.style.backgroundColor;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.backgroundColor = '#0B0910';
    document.body.style.backgroundColor = '#0B0910';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.backgroundColor = prevHtmlBg;
      document.body.style.backgroundColor = prevBodyBg;
    };
  }, []);

  return (
    <SheeshMahalInvitation
      customState={customState}
      viewMode={viewMode}
      isStudio={isStudio}
      skipOpening={skipOpening}
      isMuted={isMuted}
      isPlaying={isPlaying}
      audioProgress={audioProgress}
      onToggleSound={toggleSound}
      onRestartAudio={restartAudio}
      onUserInteractAudio={handleInteraction}
      focusRequest={focusRequest}
      navRequest={navRequest}
    />
  );
}

export default function Template11Page() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-[#080C10] text-[#D7B97A] font-serif text-lg tracking-widest">
          Entering the Sheesh Mahal...
        </div>
      }
    >
      <Template11Inner />
    </Suspense>
  );
}
