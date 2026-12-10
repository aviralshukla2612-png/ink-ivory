'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import EditorialVideoInvitation, {
  EditorialCustomState,
  EditorialEventItem,
} from '@/components/template09/EditorialVideoInvitation';
import { parseCoupleNames } from '@/utils/coupleNames';

const DEFAULT_EVENTS: EditorialEventItem[] = [
  { name: 'CEREMONY', icon: 'ceremony', time: '3:30 PM', venue: '8221 SUNSET BLVD, WEST HOLLYWOOD' },
  { name: 'COCKTAIL', icon: 'cocktail', time: '4:30 PM', venue: '8221 SUNSET BLVD, WEST HOLLYWOOD' },
  { name: 'PHOTOS', icon: 'photos', time: '5:00 PM', venue: '8221 SUNSET BLVD, WEST HOLLYWOOD' },
  { name: 'DINNER', icon: 'dinner', time: '6:30 PM', venue: '8221 SUNSET BLVD, WEST HOLLYWOOD' },
  { name: 'PARTY', icon: 'party', time: '8:00 PM', venue: '8221 SUNSET BLVD, WEST HOLLYWOOD' },
];

const DEFAULT_DETAIL_1_BODY =
  'Semi-formal and elegant. Feel free to add a touch of pastel to match our theme.';
const DEFAULT_DETAIL_2_BODY =
  'Shuttles will be available to transport guests from the ceremony to the reception. Shuttles will depart right after the ceremony.';
const DEFAULT_DETAIL_3_BODY =
  'We have reserved rooms for you at the Hotel du Parc, located just a few minutes from the reception venue. Mention "Wedding of Rachelle & Michael" when booking to receive a special rate.';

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

function buildInitialState(searchParams: URLSearchParams): EditorialCustomState {
  let sessionCustom: Record<string, any> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw =
        sessionStorage.getItem('ink_ivory_custom_template-09') ||
        sessionStorage.getItem('youaremine_custom_template-09');
      if (raw) sessionCustom = JSON.parse(raw);
    } catch {}
  }

  const qFirst = searchParams.get('firstName') ?? searchParams.get('bride');
  const qSecond = searchParams.get('secondName') ?? searchParams.get('groom');
  const qJoiner = searchParams.get('nameJoiner');
  const qNames = searchParams.get('names');

  const parsedCouple = parseCoupleNames(qNames || sessionCustom.names || 'Rachelle and Michael', {
    firstName: qFirst !== null ? qFirst : sessionCustom.firstName,
    secondName: qSecond !== null ? qSecond : sessionCustom.secondName,
    nameJoiner: qJoiner !== null ? qJoiner : sessionCustom.nameJoiner,
    fallbackFirst: 'Rachelle',
    fallbackSecond: 'Michael',
    defaultJoiner: 'and',
  });

  const mainDate = searchParams.get('date') || sessionCustom.date || 'Saturday, 22 July 2026';
  const mainTime = searchParams.get('time') || sessionCustom.time || 'AT 3:30 PM';
  const mainVenue = searchParams.get('venue') || sessionCustom.venue || '8221 Sunset Blvd';
  const mainCity = searchParams.get('city') || sessionCustom.city || 'West Hollywood';

  let events: EditorialEventItem[] = DEFAULT_EVENTS.map((ev) => ({ ...ev }));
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
        date: ev.date || mainDate,
        time: ev.time || base.time,
        venue: ev.venue || [mainVenue, mainCity].filter(Boolean).join(', ') || base.venue,
      };
    });
  }

  const audioSource =
    searchParams.get('audioSource') ||
    searchParams.get('songUrl') ||
    sessionCustom.audioSource ||
    '/audio/leja-instrumental.mp3';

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

  const pickStr = (qKey: string, sessionVal: any, fallback: string) => {
    const qVal = searchParams.get(qKey);
    if (qVal !== null) return qVal;
    if (sessionVal !== undefined && sessionVal !== null) return String(sessionVal);
    return fallback;
  };

  return {
    firstName: parsedCouple.first,
    secondName: parsedCouple.second,
    nameJoiner: parsedCouple.joiner || 'and',
    names: parsedCouple.second
      ? `${parsedCouple.first} ${parsedCouple.joiner || 'and'} ${parsedCouple.second}`
      : parsedCouple.first,
    eyebrow: pickStr('eyebrow', sessionCustom.eyebrow, 'TOGETHER WITH THEIR FAMILIES'),
    requestLine: pickStr(
      'requestLine',
      sessionCustom.requestLine,
      'INVITE YOU\nTO THEIR WEDDING CELEBRATION'
    ),
    date: mainDate,
    time: mainTime,
    venue: mainVenue,
    city: mainCity,
    mapUrl: pickStr('mapUrl', sessionCustom.mapUrl, ''),
    eventsHeading: pickStr('eventsHeading', sessionCustom.eventsHeading, 'PROGRAM'),
    events,
    detailsHeading: pickStr('detailsHeading', sessionCustom.detailsHeading, 'DETAILS'),
    detail1Title: pickStr('detail1Title', sessionCustom.detail1Title, 'DRESS CODE'),
    detail1Body: pickStr('detail1Body', sessionCustom.detail1Body, DEFAULT_DETAIL_1_BODY),
    detail2Title: pickStr('detail2Title', sessionCustom.detail2Title, 'TRANSPORTATION'),
    detail2Body: pickStr('detail2Body', sessionCustom.detail2Body, DEFAULT_DETAIL_2_BODY),
    detail3Title: pickStr('detail3Title', sessionCustom.detail3Title, 'ACCOMMODATION'),
    detail3Body: pickStr('detail3Body', sessionCustom.detail3Body, DEFAULT_DETAIL_3_BODY),
    rsvpPrefix: pickStr('rsvpPrefix', sessionCustom.rsvpPrefix, 'please'),
    rsvpDeadline: pickStr('rsvpDeadline', sessionCustom.rsvpDeadline, 'BY JULY 15'),
    rsvp: pickStr('rsvp', sessionCustom.rsvp, 'RACHELLE@GMAIL.COM'),
    closingNote: pickStr('closingNote', sessionCustom.closingNote, 'thank you'),
    heroVideoUrl: pickStr('heroVideoUrl', sessionCustom.heroVideoUrl, ''),
    programVideoUrl: pickStr('programVideoUrl', sessionCustom.programVideoUrl, ''),
    closingVideoUrl: pickStr('closingVideoUrl', sessionCustom.closingVideoUrl, ''),
    audioSource,
    audioStartTime: Number.isFinite(startRaw) && startRaw >= 0 ? startRaw : 0,
    audioEndTime: Number.isFinite(endRaw) && endRaw > 0 ? endRaw : 0,
    audioClipDuration: Number.isFinite(durRaw) && durRaw > 0 ? durRaw : 0,
  };
}

function Template09Inner() {
  const searchParams = useSearchParams();
  const [custom, setCustom] = useState<EditorialCustomState>(() => buildInitialState(searchParams));
  const [focusCommand, setFocusCommand] = useState<{ slide: number; nonce: number } | null>(() => {
    const qSlide = searchParams.get('slide') ?? searchParams.get('card');
    if (qSlide !== null && qSlide !== '') {
      const n = Number(qSlide);
      if (Number.isInteger(n) && n >= 0 && n < 4) return { slide: n, nonce: 0 };
    }
    return null;
  });
  const [isMuted, setIsMuted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isPlayingRef = useRef(false);
  const currentSlideRef = useRef<number>(focusCommand?.slide ?? 0);
  const focusNonceRef = useRef<number>(1);

  const jumpToSlide = useCallback((idx: number) => {
    const clamped = ((idx % 4) + 4) % 4;
    currentSlideRef.current = clamped;
    focusNonceRef.current += 1;
    setFocusCommand({ slide: clamped, nonce: focusNonceRef.current });
  }, []);

  const viewParam = searchParams.get('view') || '';
  const isStudio =
    searchParams.get('studio') === '1' || searchParams.get('skipEnvelope') === '1';
  const skipOpening = isStudio || focusCommand !== null;
  const autoAdvance = searchParams.get('auto') !== 'false' && !isStudio;
  const viewMode: 'phone' | 'laptop' | 'auto' =
    viewParam === 'phone' ? 'phone' : viewParam === 'laptop' ? 'laptop' : 'auto';

  const startMusic = useCallback(() => {
    const el = audioRef.current;
    if (!el || !custom.audioSource) return;
    const startSec = Math.max(0, Number(custom.audioStartTime) || 0);
    if (el.paused) {
      if (el.currentTime < startSec) seekSafely(el, startSec);
      el.muted = false;
      setIsMuted(false);
      el.play()
        .then(() => {
          isPlayingRef.current = true;
        })
        .catch(() => {});
    }
  }, [custom.audioSource, custom.audioStartTime]);

  const toggleAudio = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused || el.muted) {
      el.muted = false;
      setIsMuted(false);
      el.play().catch(() => {});
    } else {
      el.muted = true;
      setIsMuted(true);
    }
  }, []);

  // Audio clip looping support (Instagram-style start/end clip window)
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onTimeUpdate = () => {
      const startSec = Math.max(0, Number(custom.audioStartTime) || 0);
      const endSec =
        custom.audioEndTime > startSec
          ? custom.audioEndTime
          : custom.audioClipDuration > 0
            ? startSec + custom.audioClipDuration
            : 0;
      if (endSec > startSec && el.currentTime >= endSec) {
        seekSafely(el, startSec);
      }
    };
    el.addEventListener('timeupdate', onTimeUpdate);
    return () => el.removeEventListener('timeupdate', onTimeUpdate);
  }, [custom.audioStartTime, custom.audioEndTime, custom.audioClipDuration]);

  // Listen for Studio postMessage live updates, section jumps, and Demo modal controls
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (window.location.origin && window.location.origin !== 'null' && event.origin !== window.location.origin) {
        return;
      }
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.action === 'pauseAudio') {
        audioRef.current?.pause();
        return;
      }
      if (data.action === 'resumeAudio' && isPlayingRef.current) {
        audioRef.current?.play().catch(() => {});
        return;
      }
      if (data.action === 'nextSlide') {
        jumpToSlide(currentSlideRef.current + 1);
        return;
      }
      if (data.action === 'prevSlide') {
        jumpToSlide(currentSlideRef.current - 1);
        return;
      }

      if (data.type === 'INK_IVORY_FOCUS_SECTION') {
        const sec = String(data.payload?.section || data.section || '').toLowerCase();
        if (sec === 'hero' || sec === 'names' || sec === 'photo' || sec === 'herovideourl') {
          jumpToSlide(0);
        } else if (sec === 'event' || sec === 'events' || sec === 'program' || sec === 'programvideourl') {
          jumpToSlide(1);
        } else if (sec === 'details' || sec === 'venue' || sec === 'when_where') {
          jumpToSlide(2);
        } else if (sec === 'closing' || sec === 'closingvideourl' || sec === 'music') {
          jumpToSlide(3);
        }
        return;
      }

      if (data.type === 'INK_IVORY_CUSTOM_UPDATE' && data.payload) {
        const p = data.payload;
        setCustom((prev) => {
          const parsedCouple = parseCoupleNames(p.names ?? prev.names, {
            firstName: p.firstName !== undefined ? p.firstName : undefined,
            secondName: p.secondName !== undefined ? p.secondName : undefined,
            nameJoiner: p.nameJoiner !== undefined ? p.nameJoiner : prev.nameJoiner,
            fallbackFirst: prev.firstName || 'Rachelle',
            fallbackSecond: prev.secondName || 'Michael',
            defaultJoiner: 'and',
          });

          const nextEvents =
            Array.isArray(p.events) && p.events.length > 0
              ? p.events.map((ev: any, idx: number) => {
                  const base = DEFAULT_EVENTS[idx] || DEFAULT_EVENTS[DEFAULT_EVENTS.length - 1];
                  return {
                    name: ev?.name ?? base.name,
                    icon: ev?.icon ?? base.icon,
                    date: ev?.date ?? p.date ?? prev.date,
                    time: ev?.time ?? base.time,
                    venue: ev?.venue ?? base.venue,
                  };
                })
              : prev.events;

          return {
            ...prev,
            firstName: parsedCouple.first,
            secondName: parsedCouple.second,
            nameJoiner: parsedCouple.joiner || 'and',
            names: parsedCouple.second
              ? `${parsedCouple.first} ${parsedCouple.joiner || 'and'} ${parsedCouple.second}`
              : parsedCouple.first,
            eyebrow: p.eyebrow !== undefined ? String(p.eyebrow) : prev.eyebrow,
            requestLine: p.requestLine !== undefined ? String(p.requestLine) : prev.requestLine,
            date: p.date !== undefined ? String(p.date) : prev.date,
            time: p.time !== undefined ? String(p.time) : prev.time,
            venue: p.venue !== undefined ? String(p.venue) : prev.venue,
            city: p.city !== undefined ? String(p.city) : prev.city,
            mapUrl: p.mapUrl !== undefined ? String(p.mapUrl) : prev.mapUrl,
            eventsHeading: p.eventsHeading !== undefined ? String(p.eventsHeading) : prev.eventsHeading,
            events: nextEvents,
            detailsHeading: p.detailsHeading !== undefined ? String(p.detailsHeading) : prev.detailsHeading,
            detail1Title: p.detail1Title !== undefined ? String(p.detail1Title) : prev.detail1Title,
            detail1Body: p.detail1Body !== undefined ? String(p.detail1Body) : prev.detail1Body,
            detail2Title: p.detail2Title !== undefined ? String(p.detail2Title) : prev.detail2Title,
            detail2Body: p.detail2Body !== undefined ? String(p.detail2Body) : prev.detail2Body,
            detail3Title: p.detail3Title !== undefined ? String(p.detail3Title) : prev.detail3Title,
            detail3Body: p.detail3Body !== undefined ? String(p.detail3Body) : prev.detail3Body,
            rsvpPrefix: p.rsvpPrefix !== undefined ? String(p.rsvpPrefix) : prev.rsvpPrefix,
            rsvpDeadline: p.rsvpDeadline !== undefined ? String(p.rsvpDeadline) : prev.rsvpDeadline,
            rsvp: p.rsvp !== undefined ? String(p.rsvp) : prev.rsvp,
            closingNote: p.closingNote !== undefined ? String(p.closingNote) : prev.closingNote,
            heroVideoUrl: p.heroVideoUrl !== undefined ? String(p.heroVideoUrl) : prev.heroVideoUrl,
            programVideoUrl: p.programVideoUrl !== undefined ? String(p.programVideoUrl) : prev.programVideoUrl,
            closingVideoUrl: p.closingVideoUrl !== undefined ? String(p.closingVideoUrl) : prev.closingVideoUrl,
            audioSource: p.audioSource !== undefined ? String(p.audioSource) : prev.audioSource,
            audioStartTime:
              p.audioStartTime !== undefined ? Number(p.audioStartTime) || 0 : prev.audioStartTime,
            audioEndTime:
              p.audioEndTime !== undefined ? Number(p.audioEndTime) || 0 : prev.audioEndTime,
            audioClipDuration:
              p.audioClipDuration !== undefined ? Number(p.audioClipDuration) || 0 : prev.audioClipDuration,
          };
        });
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [jumpToSlide]);

  const handleSlideChange = useCallback((idx: number) => {
    currentSlideRef.current = idx;
    if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
      const sectionMap = ['names', 'event', 'details', 'closing'];
      try {
        const targetOrigin = window.location.origin && window.location.origin !== 'null' ? window.location.origin : '*';
        window.parent.postMessage(
          {
            type: 'INK_IVORY_PREVIEW_ACTIVE_SECTION',
            payload: { section: sectionMap[idx] || 'names', slideIndex: idx },
          },
          targetOrigin
        );
      } catch {}
    }
  }, []);

  return (
    <>
      <audio
        ref={audioRef}
        src={custom.audioSource || '/audio/leja-instrumental.mp3'}
        loop
        preload="none"
        className="hidden"
      />
      <EditorialVideoInvitation
        custom={custom}
        isStudio={isStudio}
        skipOpening={skipOpening}
        autoAdvance={autoAdvance}
        viewMode={viewMode}
        focusCommand={focusCommand}
        onSlideChange={handleSlideChange}
        onEnvelopeOpen={startMusic}
        isMuted={isMuted}
        onToggleAudio={toggleAudio}
      />
    </>
  );
}

export default function Template09Page() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 bg-[#181615] flex items-center justify-center text-[#D8B872] font-serif text-sm tracking-widest uppercase">
          Loading Invitation...
        </div>
      }
    >
      <Template09Inner />
    </Suspense>
  );
}
