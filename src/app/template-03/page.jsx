'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import KeralaMobileStoryCard from '@/components/template03/mobile/KeralaMobileStoryCard';
import { parseCoupleNames } from '@/utils/coupleNames';

const EVENT_COLORS = ['#c99e3a', '#8c2346', '#4f7d3c', '#d17b2f', '#7a3b2e'];

const DEFAULT_EVENTS = [
  {
    n: 'Nalangu',
    tag: 'Turmeric, floral garlands & courtyard blessings',
    d: '2027-02-13T09:30',
    displayDate: 'Saturday, 13 February 2027',
    displayTime: '9:30 AM',
    v: 'Sundaram Residence',
    a: 'Madurai, Tamil Nadu',
    c: '#c99e3a',
  },
  {
    n: 'Jaanavasam',
    tag: 'Festive evening procession with nadaswaram',
    d: '2027-02-13T18:30',
    displayDate: 'Saturday, 13 February 2027',
    displayTime: '6:30 PM',
    v: 'Temple Tank Promenade',
    a: 'Madurai, Tamil Nadu',
    c: '#8c2346',
  },
  {
    n: 'Muhurtham',
    tag: 'Sacred Vedic chants & mangalsutra ceremony',
    d: '2027-02-14T06:15',
    displayDate: 'Sunday, 14 February 2027',
    displayTime: '6:15 AM – 7:45 AM',
    v: 'Sri Meenakshi Sundareswarar Kalyana Mandapam',
    a: 'Madurai, Tamil Nadu',
    c: '#4f7d3c',
  },
  {
    n: 'Reception',
    tag: 'Sadya feast & classical melodies under the stars',
    d: '2027-02-14T19:00',
    displayDate: 'Sunday, 14 February 2027',
    displayTime: '7:00 PM Onwards',
    v: 'Taj Pasumalai Hills',
    a: 'Madurai, Tamil Nadu',
    c: '#d17b2f',
  },
];

function splitNames(namesStr) {
  const { first, second } = parseCoupleNames(namesStr, {
    fallbackFirst: 'Karthik',
    fallbackSecond: 'Meenakshi',
    defaultJoiner: '&',
  });
  return [first, second];
}

function seekSafely(audioEl, targetSec) {
  if (!audioEl || !Number.isFinite(targetSec) || targetSec <= 0) return;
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
    audioEl.addEventListener('loadedmetadata', onMeta);
  }
}

function buildInitialState(searchParams) {
  let sessionCustom = {};
  if (typeof window !== 'undefined') {
    try {
      const raw =
        sessionStorage.getItem('ink_ivory_custom_template-03') ||
        sessionStorage.getItem('ink_ivory_custom_wedding_data') ||
        sessionStorage.getItem('youaremine_custom_template-03');
      if (raw) sessionCustom = JSON.parse(raw);
    } catch {}
  }

  const qFirst = searchParams.get('firstName') ?? searchParams.get('bride');
  const qSecond = searchParams.get('secondName') ?? searchParams.get('groom');
  const qJoiner = searchParams.get('nameJoiner');
  const qNames = searchParams.get('names');
  const parsedCouple = parseCoupleNames(qNames || sessionCustom.names || 'Karthik & Meenakshi', {
    firstName: qFirst !== null ? qFirst : sessionCustom.firstName,
    secondName: qSecond !== null ? qSecond : sessionCustom.secondName,
    nameJoiner: qJoiner !== null ? qJoiner : sessionCustom.nameJoiner,
    fallbackFirst: 'Karthik',
    fallbackSecond: 'Meenakshi',
    defaultJoiner: '&',
  });

  const bride = parsedCouple.first;
  const groom = parsedCouple.second;
  const joiner = parsedCouple.joiner;

  const mainDate = searchParams.get('date') || sessionCustom.date || 'Sunday, 14 February 2027';
  const mainTime = searchParams.get('time') || sessionCustom.time || '6:15 AM – 7:45 AM (Muhurtham)';
  const mainVenue =
    searchParams.get('venue') ||
    sessionCustom.venue ||
    'Sri Meenakshi Sundareswarar Kalyana Mandapam, Madurai';
  const mainCity = searchParams.get('city') || sessionCustom.city || 'Madurai, Tamil Nadu';

  let events = DEFAULT_EVENTS.map((ev) => ({ ...ev }));
  if (Array.isArray(sessionCustom.events) && sessionCustom.events.length > 0) {
    events = sessionCustom.events.map((ev, idx) => {
      const prev = DEFAULT_EVENTS[idx] || DEFAULT_EVENTS[DEFAULT_EVENTS.length - 1];
      return {
        n: ev.name || prev.n,
        tag: ev.description || ev.tag || prev.tag,
        d: ev.isoDate || prev.d,
        displayDate: ev.date || ev.when || mainDate,
        displayTime: ev.time || prev.displayTime,
        v: ev.venue || ev.where || prev.v,
        a: ev.city || prev.a,
        c: EVENT_COLORS[idx % EVENT_COLORS.length],
      };
    });
  } else if (events.length > 0) {
    const muhurthamIdx = events.length >= 3 ? 2 : events.length - 1;
    if (searchParams.get('date')) events[muhurthamIdx].displayDate = mainDate;
    if (searchParams.get('time')) events[muhurthamIdx].displayTime = mainTime;
    if (searchParams.get('venue')) events[muhurthamIdx].v = mainVenue;
    if (searchParams.get('city')) events[muhurthamIdx].a = mainCity;
  }

  const audioSource =
    searchParams.get('audioSource') || sessionCustom.audioSource || '/audio/mast-magan.mp3';
  const audioStart =
    Number(searchParams.get('audioStart') || searchParams.get('audioStartTime') || sessionCustom.audioStartTime) || 0;
  const audioEndRaw =
    Number(searchParams.get('audioEnd') || searchParams.get('audioEndTime') || sessionCustom.audioEndTime) || 0;
  const audioClip =
    Number(searchParams.get('audioClipDuration') || sessionCustom.audioClipDuration) || 0;
  const audioEnd = audioEndRaw || (audioClip ? audioStart + audioClip : 0);

  return {
    bride,
    groom,
    joiner,
    cardLanguage: searchParams.get('cardLanguage') || sessionCustom.cardLanguage || 'en',
    monogram: searchParams.get('monogram') || sessionCustom.monogram || '',
    brideP:
      searchParams.get('brideParents') ||
      sessionCustom.brideParents ||
      'Smt. Saraswathi & Shri Ramanathan',
    groomP:
      searchParams.get('groomParents') ||
      sessionCustom.groomParents ||
      'Smt. Kalyani & Shri Sundaram',
    family:
      searchParams.get('host') ||
      searchParams.get('family') ||
      sessionCustom.host ||
      'Sundaram & Kalyani / Ramanathan & Saraswathi Families',
    message:
      searchParams.get('message') ||
      sessionCustom.message ||
      'Together with our families, we joyfully invite you to bless our sacred temple wedding in Madurai.',
    whatsapp:
      String(
        searchParams.get('rsvp') ||
          searchParams.get('whatsapp') ||
          sessionCustom.rsvp ||
          '919444012345'
      ).replace(/[^\d+]/g, '') || '919444012345',
    mainDate,
    mainTime,
    mainVenue,
    mainCity,
    events,
    audioSource,
    audioStart,
    audioEnd,
  };
}

function Template03Inner() {
  const searchParams = useSearchParams();
  const queryString = searchParams ? searchParams.toString() : '';
  const viewMode = searchParams.get('view') || '';
  const isStudio = searchParams.get('studio') === '1';

  const [isMobileView, setIsMobileView] = useState(
    () =>
      viewMode === 'phone' ||
      (viewMode !== 'laptop' && typeof window !== 'undefined' && window.innerWidth < 768)
  );

  useEffect(() => {
    if (viewMode === 'phone') {
      setIsMobileView(true);
      return;
    }
    if (viewMode === 'laptop') {
      setIsMobileView(false);
      return;
    }
    const syncViewport = () => setIsMobileView(window.innerWidth < 768);
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, [viewMode]);

  const initialState = useMemo(() => buildInitialState(searchParams), [queryString]);
  const [customState, setCustomState] = useState(initialState);
  const [focusRequest, setFocusRequest] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const iframeRef = useRef(null);
  const audioRef = useRef(null);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  useEffect(() => {
    setCustomState(initialState);
  }, [initialState]);

  // Mobile-view Audio + Studio postMessage listener (Laptop forwards directly to /template-03.html)
  useEffect(() => {
    if (!isMobileView) {
      const forwardMsg = (e) => {
        if (e.origin === window.location.origin && e.data && iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(e.data, window.location.origin);
        }
      };
      window.addEventListener('message', forwardMsg);
      return () => window.removeEventListener('message', forwardMsg);
    }

    const audio = new Audio(initialState.audioSource || '/audio/mast-magan.mp3');
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.75;
    if (initialState.audioStart > 0) {
      seekSafely(audio, initialState.audioStart);
    }
    audioRef.current = audio;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onTimeUpdate = () => {
      if (initialState.audioEnd > initialState.audioStart && audio.currentTime >= initialState.audioEnd) {
        audio.currentTime = initialState.audioStart;
      }
    };
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTimeUpdate);

    const handleMobileMessage = (e) => {
      if (!e.data) return;
      if (e.data.action === 'pauseAudio') {
        audio.pause();
        audio.muted = true;
        setIsMuted(true);
        setIsPlaying(false);
        return;
      }
      if (e.data.action === 'resumeAudio') {
        const t = Number(e.data.currentTime);
        if (Number.isFinite(t) && t > 0 && Math.abs((audio.currentTime || 0) - t) > 0.8) {
          seekSafely(audio, t);
        }
        audio.muted = false;
        if (audio.paused) {
          audio
            .play()
            .then(() => {
              setIsMuted(false);
              setIsPlaying(true);
            })
            .catch(() => {
              audio.muted = true;
            });
        } else {
          setIsMuted(false);
          setIsPlaying(true);
        }
        return;
      }
      if (e.data.type === 'INK_IVORY_FOCUS_SECTION') {
        setFocusRequest({ ...(e.data.payload || {}), _ts: Date.now() });
        return;
      }
      if (e.data.type === 'INK_IVORY_CUSTOM_UPDATE') {
        const p = e.data.payload || {};
        setCustomState((prev) => {
          const hasNameUpdate =
            p.firstName !== undefined ||
            p.secondName !== undefined ||
            p.bride !== undefined ||
            p.groom !== undefined ||
            p.nameJoiner !== undefined ||
            p.names !== undefined;
          const parsedCouple = hasNameUpdate
            ? parseCoupleNames(p.names, {
                firstName: p.firstName ?? p.bride,
                secondName: p.secondName ?? p.groom,
                nameJoiner: p.nameJoiner,
                fallbackFirst: prev.bride || 'Karthik',
                fallbackSecond: prev.groom ?? '',
                defaultJoiner: prev.joiner || '&',
              })
            : { first: prev.bride, second: prev.groom, joiner: prev.joiner };
          const nextMainDate = p.date || prev.mainDate;
          const nextMainTime = p.time || prev.mainTime;
          const nextMainVenue = p.venue || prev.mainVenue;
          const nextMainCity = p.city || prev.mainCity;

          let nextEvents = prev.events;
          if (Array.isArray(p.events) && p.events.length > 0) {
            nextEvents = p.events.map((ev, idx) => {
              const old = prev.events[idx] || prev.events[prev.events.length - 1] || DEFAULT_EVENTS[0];
              return {
                n: ev.name || old.n,
                tag: ev.description || ev.tag || old.tag,
                d: ev.isoDate || old.d,
                displayDate: ev.date || ev.when || nextMainDate,
                displayTime: ev.time || old.displayTime,
                v: ev.venue || ev.where || old.v,
                a: ev.city || old.a,
                c: old.c || EVENT_COLORS[idx % EVENT_COLORS.length],
              };
            });
          } else if ((p.date || p.time || p.venue || p.city) && prev.events.length > 0) {
            const targetIdx = prev.events.length >= 3 ? 2 : prev.events.length - 1;
            nextEvents = prev.events.map((ev, idx) =>
              idx === targetIdx
                ? {
                    ...ev,
                    displayDate: p.date || ev.displayDate,
                    displayTime: p.time || ev.displayTime,
                    v: p.venue || ev.v,
                    a: p.city || ev.a,
                  }
                : ev
            );
          }

          return {
            ...prev,
            bride: parsedCouple.first,
            groom: parsedCouple.second,
            joiner: parsedCouple.joiner,
            cardLanguage: p.cardLanguage !== undefined ? p.cardLanguage : prev.cardLanguage,
            monogram: p.monogram !== undefined ? p.monogram : prev.monogram,
            brideP: p.brideParents !== undefined ? p.brideParents : prev.brideP,
            groomP: p.groomParents !== undefined ? p.groomParents : prev.groomP,
            family: p.host !== undefined ? p.host : p.family !== undefined ? p.family : prev.family,
            message: p.message !== undefined ? p.message : prev.message,
            whatsapp:
              p.rsvp !== undefined || p.whatsapp !== undefined
                ? String(p.rsvp ?? p.whatsapp ?? prev.whatsapp).replace(/[^\d+]/g, '') || prev.whatsapp
                : prev.whatsapp,
            mainDate: nextMainDate,
            mainTime: nextMainTime,
            mainVenue: nextMainVenue,
            mainCity: nextMainCity,
            events: nextEvents,
            audioSource: p.audioSource || prev.audioSource,
            audioStart: p.audioStartTime !== undefined ? Number(p.audioStartTime) || 0 : prev.audioStart,
          };
        });

        if (p.audioSource && !audio.src.endsWith(p.audioSource)) {
          audio.src = p.audioSource;
          audio.load();
          if (p.audioStartTime !== undefined) {
            seekSafely(audio, Number(p.audioStartTime) || 0);
          }
          if (!isMutedRef.current) {
            audio.play().catch(() => {});
          }
        } else if (p.audioStartTime !== undefined) {
          seekSafely(audio, Number(p.audioStartTime) || 0);
        }
      }
    };

    window.addEventListener('message', handleMobileMessage);
    return () => {
      window.removeEventListener('message', handleMobileMessage);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.pause();
      audio.src = '';
    };
  }, [isMobileView, initialState.audioSource, initialState.audioStart, initialState.audioEnd]);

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

  // Lock outer document scroll so mobile story and Studio phone mockup have zero side scrollbars
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  if (isMobileView) {
    return (
      <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#15110e]">
        <KeralaMobileStoryCard
          customState={customState}
          isStudio={isStudio}
          isMuted={isMuted}
          onToggleSound={toggleSound}
          onInteraction={handleInteraction}
          focusRequest={focusRequest}
        />
      </div>
    );
  }

  const laptopSrc = queryString ? `/template-03.html?${queryString}` : '/template-03.html';

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#ece7db]">
      <iframe
        ref={iframeRef}
        src={laptopSrc}
        onLoad={() => {
          try {
            window.parent?.postMessage({ type: 'INK_IVORY_CHILD_FRAME_READY' }, window.location.origin);
          } catch {}
        }}
        title="Template 03 - Karthik & Meenakshi Thirumanam Temple Wedding"
        className="w-full h-full border-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        allow="autoplay; encrypted-media; clipboard-write"
      />
    </div>
  );
}

export default function Template03Page() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-[#15110e] text-[#f1d79a] font-serif text-lg">
          Opening temple invitation...
        </div>
      }
    >
      <Template03Inner />
    </Suspense>
  );
}
