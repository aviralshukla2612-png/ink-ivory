'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import LakesidePalaceInvitation, {
  LakesideCustomState,
  LakesideEventItem,
} from '@/components/template06/LakesidePalaceInvitation';
import { parseCoupleNames } from '@/utils/coupleNames';

const DEFAULT_EVENTS: LakesideEventItem[] = [
  { name: 'Haldi', icon: 'haldi', date: 'Friday, 12 February 2027', time: '10:00 AM', venue: 'Family Courtyard, Jaipur' },
  { name: 'Mehendi', icon: 'mehendi', date: 'Friday, 12 February 2027', time: '4:00 PM', venue: 'Lakeside Veranda, Udaipur' },
  { name: 'Sangeet', icon: 'sangeet', date: 'Friday, 12 February 2027', time: '8:00 PM', venue: 'Palace Lawns, Udaipur' },
  { name: 'Wedding', icon: 'wedding', date: 'Saturday, 13 February 2027', time: '8:30 AM', venue: 'Taj Lake Palace, Udaipur' },
  { name: 'Reception', icon: 'reception', date: 'Sunday, 14 February 2027', time: '8:00 PM', venue: 'City Palace Durbar Hall, Udaipur' },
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

function buildInitialState(searchParams: URLSearchParams): LakesideCustomState {
  let sessionCustom: Record<string, any> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw =
        sessionStorage.getItem('ink_ivory_custom_template-06') ||
        sessionStorage.getItem('youaremine_custom_template-06');
      if (raw) sessionCustom = JSON.parse(raw);
    } catch {}
  }

  const qFirst = searchParams.get('firstName') ?? searchParams.get('groom');
  const qSecond = searchParams.get('secondName') ?? searchParams.get('bride');
  const qJoiner = searchParams.get('nameJoiner');
  const qNames = searchParams.get('names');
  const parsedCouple = parseCoupleNames(qNames || sessionCustom.names || 'Raghav & Ananya', {
    firstName: qFirst !== null ? qFirst : sessionCustom.firstName,
    secondName: qSecond !== null ? qSecond : sessionCustom.secondName,
    nameJoiner: qJoiner !== null ? qJoiner : sessionCustom.nameJoiner,
    fallbackFirst: 'Raghav',
    fallbackSecond: 'Ananya',
    defaultJoiner: '&',
  });

  const mainDate = searchParams.get('date') || sessionCustom.date || 'Saturday, 13 February 2027';
  const mainTime = searchParams.get('time') || sessionCustom.time || '8:30 AM';
  const mainVenue = searchParams.get('venue') || sessionCustom.venue || 'Taj Lake Palace, Udaipur';
  const mainCity = searchParams.get('city') || sessionCustom.city || 'Udaipur, Rajasthan';

  let events: LakesideEventItem[] = DEFAULT_EVENTS.map((ev, idx) => {
    const qPhoto = searchParams.get(`evPhoto${idx + 1}`);
    return qPhoto ? { ...ev, photo: qPhoto } : { ...ev };
  });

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
        photo: ev.photo !== undefined ? ev.photo : sessionCustom[`evPhoto${idx + 1}`] || searchParams.get(`evPhoto${idx + 1}`) || null,
      };
    });
  } else if (searchParams.get('date') || searchParams.get('venue')) {
    const wedIdx = events.length >= 4 ? 3 : events.length - 1;
    if (searchParams.get('date')) events[wedIdx].date = mainDate;
    if (searchParams.get('time')) events[wedIdx].time = mainTime;
    if (searchParams.get('venue')) events[wedIdx].venue = mainVenue;
  }

  const audioSource =
    searchParams.get('audioSource') ||
    searchParams.get('songUrl') ||
    sessionCustom.audioSource ||
    '/audio/tum-prem-ho.mp3';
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
    names: parsedCouple.second ? `${parsedCouple.first} ${parsedCouple.joiner || '&'} ${parsedCouple.second}` : parsedCouple.first,
    cardLanguage: searchParams.get('cardLanguage') || sessionCustom.cardLanguage || 'en',
    eyebrow: searchParams.get('eyebrow') || sessionCustom.eyebrow || 'With the blessings of Lord Ganesha',
    headline: searchParams.get('headline') || sessionCustom.headline || 'invite you to celebrate their wedding',
    eldersBlessing: searchParams.get('eldersBlessing') || sessionCustom.eldersBlessing || 'Smt. Kamla Devi & Shri Mohan Lal Singhania',
    groomParents: searchParams.get('groomParents') || sessionCustom.groomParents || 'Smt. Sunita & Shri Ramesh Kapoor • Jaipur',
    brideParents: searchParams.get('brideParents') || sessionCustom.brideParents || 'Smt. Kavita & Shri Anil Mehta • Udaipur',
    lovingMemory: searchParams.get('lovingMemory') || sessionCustom.lovingMemory || 'Late Shri Hari Narayan Kapoor',
    host: searchParams.get('host') || searchParams.get('family') || sessionCustom.host || 'Shri Vinod & Smt. Rekha Kapoor',
    littleOnes: searchParams.get('littleOnes') || sessionCustom.littleOnes || "Do come to our chachu's wedding! — Ishaan and Myra",
    mainDate,
    mainTime,
    mainVenue,
    mainCity,
    mapUrl: searchParams.get('mapUrl') || sessionCustom.mapUrl || '',
    message:
      searchParams.get('message') ||
      sessionCustom.message ||
      'Together with our families, we joyfully invite you to celebrate this eternal union and shower your gracious blessings.',
    closingHeading: searchParams.get('closingHeading') || sessionCustom.closingHeading || 'Your presence, our blessing',
    closingNote: searchParams.get('closingNote') || sessionCustom.closingNote || 'With folded hands and open hearts, we await you',
    rsvp: searchParams.get('rsvp') || searchParams.get('whatsapp') || sessionCustom.rsvp || '+91 98765 43210',
    groomPhotoUrl: searchParams.get('groomPhotoUrl') || sessionCustom.groomPhotoUrl || '',
    bridePhotoUrl: searchParams.get('bridePhotoUrl') || sessionCustom.bridePhotoUrl || '',
    groomPhotoPositionX: numOr(searchParams.get('groomPhotoPositionX'), sessionCustom.groomPhotoPositionX, 50),
    groomPhotoPositionY: numOr(searchParams.get('groomPhotoPositionY'), sessionCustom.groomPhotoPositionY, 15),
    groomPhotoScale: numOr(searchParams.get('groomPhotoScale'), sessionCustom.groomPhotoScale, 1),
    bridePhotoPositionX: numOr(searchParams.get('bridePhotoPositionX'), sessionCustom.bridePhotoPositionX, 50),
    bridePhotoPositionY: numOr(searchParams.get('bridePhotoPositionY'), sessionCustom.bridePhotoPositionY, 15),
    bridePhotoScale: numOr(searchParams.get('bridePhotoScale'), sessionCustom.bridePhotoScale, 1),
    weddingDate: searchParams.get('weddingDate') || sessionCustom.weddingDate || '2027-02-13T08:30:00+05:30',
    events,
    audioSource,
    audioStart,
    audioEnd,
  };
}

function Template06Inner() {
  const searchParams = useSearchParams();
  const queryString = searchParams ? searchParams.toString() : '';
  const viewParam = searchParams.get('view') || '';
  const isStudio = searchParams.get('studio') === '1';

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
  const [customState, setCustomState] = useState<LakesideCustomState>(initialState);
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

  // Setup persistent single audio stream defaulting to Tum Prem Ho
  useEffect(() => {
    const audio = new Audio(customState.audioSource || '/audio/tum-prem-ho.mp3');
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
            firstName: p.firstName !== undefined ? p.firstName : p.groom !== undefined ? p.groom : prev.firstName,
            secondName: p.secondName !== undefined ? p.secondName : p.bride !== undefined ? p.bride : prev.secondName,
            nameJoiner: p.nameJoiner !== undefined ? p.nameJoiner : prev.joiner,
            fallbackFirst: prev.firstName || 'Raghav',
            fallbackSecond: prev.secondName || 'Ananya',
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
            names: parsedCouple.second ? `${parsedCouple.first} ${parsedCouple.joiner || '&'} ${parsedCouple.second}` : parsedCouple.first,
            cardLanguage: p.cardLanguage !== undefined ? String(p.cardLanguage) : prev.cardLanguage,
            eyebrow: p.eyebrow !== undefined ? String(p.eyebrow) : prev.eyebrow,
            headline: p.headline !== undefined ? String(p.headline) : prev.headline,
            eldersBlessing: p.eldersBlessing !== undefined ? String(p.eldersBlessing) : prev.eldersBlessing,
            groomParents: p.groomParents !== undefined ? String(p.groomParents) : prev.groomParents,
            brideParents: p.brideParents !== undefined ? String(p.brideParents) : prev.brideParents,
            lovingMemory: p.lovingMemory !== undefined ? String(p.lovingMemory) : prev.lovingMemory,
            host: p.host !== undefined ? String(p.host) : p.family !== undefined ? String(p.family) : prev.host,
            littleOnes: p.littleOnes !== undefined ? String(p.littleOnes) : prev.littleOnes,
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
            audioSource: p.audioSource !== undefined ? String(p.audioSource || '/audio/tum-prem-ho.mp3') : prev.audioSource,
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
    <LakesidePalaceInvitation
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

export default function Template06Page() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-[#28151f] text-[#fbf6ec] font-serif text-lg">
          Opening wedding invitation...
        </div>
      }
    >
      <Template06Inner />
    </Suspense>
  );
}
