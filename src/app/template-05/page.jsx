'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import WatercolorMobileStoryCard from '@/components/template05/mobile/WatercolorMobileStoryCard';
import { parseCoupleNames } from '@/utils/coupleNames';

const DEFAULT_EVENTS = [
  {
    n: 'Nalangu',
    tag: 'Turmeric, sandalwood paste and playful games — a joyful, traditional beginning for the bride and groom.',
    d: '2027-01-25T10:00',
    displayDate: '25 January 2027',
    displayTime: '10:00 AM',
    v: 'AVM Rajeswari Kalyana Mandapam',
    a: 'Chennai, Tamil Nadu',
  },
  {
    n: 'Mapillai Azhaippu',
    tag: 'The groom is welcomed with warmth and aarti, as both families come together to begin the celebrations.',
    d: '2027-01-25T18:00',
    displayDate: '25 January 2027',
    displayTime: '6:00 PM',
    v: 'AVM Rajeswari Kalyana Mandapam',
    a: 'Chennai, Tamil Nadu',
  },
  {
    n: 'Muhurtham',
    tag: 'The sacred moment: the thaali, the saptapadi and the blessings of everyone we hold dear.',
    d: '2027-01-26T09:00',
    displayDate: '26 January 2027',
    displayTime: '9:00 AM',
    v: 'AVM Rajeswari Kalyana Mandapam',
    a: 'Chennai, Tamil Nadu',
  },
  {
    n: 'Reception',
    tag: 'An evening of warm wishes, happy conversations, photographs and celebration with everyone we love.',
    d: '2027-01-26T19:00',
    displayDate: '26 January 2027',
    displayTime: '7:00 PM',
    v: 'AVM Rajeswari Kalyana Mandapam',
    a: 'Chennai, Tamil Nadu',
  },
];

function splitNames(namesStr) {
  const { first, second } = parseCoupleNames(namesStr, {
    fallbackFirst: 'Arun Kumar',
    fallbackSecond: 'Meenakshi Priya',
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
    audioEl.addEventListener('loadedmetadata', onMeta, { once: true });
  }
}

function buildInitialState(searchParams) {
  let sessionCustom = {};
  if (typeof window !== 'undefined') {
    try {
      const raw =
        sessionStorage.getItem('ink_ivory_custom_template-05') ||
        sessionStorage.getItem('ink_ivory_custom_wedding_data') ||
        sessionStorage.getItem('youaremine_custom_template-05');
      if (raw) sessionCustom = JSON.parse(raw);
    } catch {}
  }

  const qFirst = searchParams.get('firstName') ?? searchParams.get('bride');
  const qSecond = searchParams.get('secondName') ?? searchParams.get('groom');
  const qJoiner = searchParams.get('nameJoiner');
  const qNames = searchParams.get('names');
  const parsedCouple = parseCoupleNames(qNames || sessionCustom.names || 'Arun Kumar & Meenakshi Priya', {
    firstName: qFirst !== null ? qFirst : sessionCustom.firstName,
    secondName: qSecond !== null ? qSecond : sessionCustom.secondName,
    nameJoiner: qJoiner !== null ? qJoiner : sessionCustom.nameJoiner,
    fallbackFirst: 'Arun Kumar',
    fallbackSecond: 'Meenakshi Priya',
    defaultJoiner: '&',
  });

  const bride = parsedCouple.first;
  const groom = parsedCouple.second;
  const joiner = parsedCouple.joiner;

  const mainDate = searchParams.get('date') || sessionCustom.date || '25 – 26 January 2027';
  const mainTime = searchParams.get('time') || sessionCustom.time || '9:00 AM Onwards';
  const mainVenue =
    searchParams.get('venue') || sessionCustom.venue || 'AVM Rajeswari Kalyana Mandapam';
  const mainCity = searchParams.get('city') || sessionCustom.city || 'Chennai, Tamil Nadu';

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
    searchParams.get('audioSource') ||
    searchParams.get('songUrl') ||
    sessionCustom.audioSource ||
    '/audio/kaafi-hai-na.mp3';
  const audioStart =
    Number(searchParams.get('audioStart') || searchParams.get('audioStartTime') || sessionCustom.audioStartTime) || 0;
  const audioEndRaw =
    Number(searchParams.get('audioEnd') || searchParams.get('audioEndTime') || sessionCustom.audioEndTime) || 0;
  const audioClip =
    Number(
      searchParams.get('audioDuration') ||
        searchParams.get('audioClipDuration') ||
        sessionCustom.audioClipDuration
    ) || 0;
  const audioEnd = audioEndRaw || (audioClip ? audioStart + audioClip : 0);

  return {
    bride,
    groom,
    joiner,
    cardLanguage: searchParams.get('cardLanguage') || sessionCustom.cardLanguage || 'en',
    monogram: searchParams.get('monogram') || sessionCustom.monogram || '',
    eyebrow: searchParams.get('eyebrow') || sessionCustom.eyebrow || 'Two hearts, one journey',
    tamilBlessing:
      searchParams.get('tamilBlessing') || sessionCustom.tamilBlessing || 'ஸ்ரீ கணேசாய நமஹ',
    tamilTagline:
      searchParams.get('tamilTagline') ||
      sessionCustom.tamilTagline ||
      'இரு இதயங்கள், ஒரு பயணம்',
    closingBlessing:
      searchParams.get('closingBlessing') || sessionCustom.closingBlessing || 'வாழ்க வளமுடன்',
    brideP:
      searchParams.get('brideParents') ||
      sessionCustom.brideParents ||
      'Sri. K. Subramanian & Smt. Deepa Subramanian',
    groomP:
      searchParams.get('groomParents') ||
      sessionCustom.groomParents ||
      'Sri. R. Ramesh & Smt. Latha Ramesh',
    family:
      searchParams.get('host') ||
      searchParams.get('family') ||
      sessionCustom.host ||
      'The Ramesh & Subramanian Families',
    message:
      searchParams.get('message') ||
      sessionCustom.message ||
      'With the blessings of our elders, we cordially invite you to celebrate this eternal union and shower your gracious blessings.',
    whatsapp:
      String(
        searchParams.get('rsvp') ||
          searchParams.get('whatsapp') ||
          sessionCustom.rsvp ||
          '919840012345'
      ).replace(/[^\d+]/g, '') || '919840012345',
    mainDate,
    mainTime,
    mainVenue,
    mainCity,
    venueAddress:
      searchParams.get('venueAddress') ||
      sessionCustom.venueAddress ||
      'AVM Rajeswari Kalyana Mandapam, 10th Avenue, Chennai',
    stayInfo:
      searchParams.get('stayInfo') ||
      sessionCustom.stayInfo ||
      'Accommodation, railway station, airport and metro guidance available upon request.',
    mapUrl: searchParams.get('mapUrl') || sessionCustom.mapUrl || '',
    weddingDate:
      searchParams.get('weddingDate') || sessionCustom.weddingDate || '2027-01-26T09:00:00+05:30',
    events,
    audioSource,
    audioStart,
    audioEnd,
  };
}

function Template05Inner() {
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

  // Mobile-view single-stream Audio + Studio postMessage listener (Laptop forwards to /template-05.html)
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

    const audio = new Audio(initialState.audioSource || '/audio/kaafi-hai-na.mp3');
    audio.loop = initialState.audioEnd <= initialState.audioStart;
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
                fallbackFirst: prev.bride || 'Arun Kumar',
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
            eyebrow: p.eyebrow !== undefined ? p.eyebrow : prev.eyebrow,
            tamilBlessing: p.tamilBlessing !== undefined ? p.tamilBlessing : prev.tamilBlessing,
            tamilTagline: p.tamilTagline !== undefined ? p.tamilTagline : prev.tamilTagline,
            closingBlessing: p.closingBlessing !== undefined ? p.closingBlessing : prev.closingBlessing,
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
            venueAddress: p.venueAddress !== undefined ? p.venueAddress : prev.venueAddress,
            stayInfo: p.stayInfo !== undefined ? p.stayInfo : prev.stayInfo,
            mapUrl: p.mapUrl !== undefined ? p.mapUrl : prev.mapUrl,
            weddingDate: p.weddingDate !== undefined ? p.weddingDate : prev.weddingDate,
            events: nextEvents,
            audioSource: p.audioSource || p.songUrl || prev.audioSource,
            audioStart: p.audioStartTime !== undefined ? Number(p.audioStartTime) || 0 : prev.audioStart,
          };
        });

        const nextAudio = p.audioSource || p.songUrl;
        if (nextAudio && !audio.src.endsWith(nextAudio)) {
          audio.src = nextAudio;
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

  // Lock outer document scroll so mobile watercolor view & Studio mockup have zero side scrollbars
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
      <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#f6dae6]">
        <WatercolorMobileStoryCard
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

  const laptopSrc = queryString ? `/template-05.html?${queryString}` : '/template-05.html';

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#fbf4e4]">
      <iframe
        ref={iframeRef}
        src={laptopSrc}
        onLoad={() => {
          try {
            window.parent?.postMessage({ type: 'INK_IVORY_CHILD_FRAME_READY' }, window.location.origin);
          } catch {}
        }}
        title="Template 05 - Arun & Meenakshi Traditional South Indian Wedding Invitation"
        className="w-full h-full border-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        allow="autoplay; encrypted-media; clipboard-write"
      />
    </div>
  );
}

export default function Template05Page() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-[#f6dae6] text-[#681632] font-serif text-lg">
          Opening traditional wedding invitation...
        </div>
      }
    >
      <Template05Inner />
    </Suspense>
  );
}
