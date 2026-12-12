'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import UdaipurMobileStoryCard from '@/components/template04/mobile/UdaipurMobileStoryCard';
import { parseCoupleNames } from '@/utils/coupleNames';

const EVENT_COLORS = ['#f2b705', '#6fae6a', '#b36bc4', '#d9506f', '#c98b32'];

const DEFAULT_EVENTS = [
  {
    n: 'Haldi',
    tag: 'Yellow, giggles and a lot of turmeric',
    d: '2027-03-11T11:00',
    displayDate: 'Thursday, 11 March 2027',
    displayTime: '11:00 AM',
    v: 'Mehta Residence',
    a: 'Fatehsagar Road, Udaipur',
    c: '#f2b705',
  },
  {
    n: 'Mehendi',
    tag: 'Henna, chai and gossip',
    d: '2027-03-11T16:00',
    displayDate: 'Thursday, 11 March 2027',
    displayTime: '4:00 PM',
    v: 'Mehta Residence',
    a: 'Fatehsagar Road, Udaipur',
    c: '#6fae6a',
  },
  {
    n: 'Sangeet',
    tag: 'Dance like nobody is watching',
    d: '2027-03-12T19:30',
    displayDate: 'Friday, 12 March 2027',
    displayTime: '7:30 PM',
    v: 'The Garden Palace',
    a: 'Lake Pichola, Udaipur',
    c: '#b36bc4',
  },
  {
    n: 'Wedding',
    tag: 'Seven vows beneath the palace stars',
    d: '2027-03-13T18:30',
    displayDate: 'Saturday, 13 March 2027',
    displayTime: '6:30 PM',
    v: 'The Grand Mahal',
    a: 'City Palace Road, Udaipur',
    c: '#d9506f',
  },
];

function splitNames(namesStr) {
  const { first, second } = parseCoupleNames(namesStr, {
    fallbackFirst: 'Tara',
    fallbackSecond: 'Kabir',
    defaultJoiner: '&',
  });
  return [first, second];
}

function buildInitialState(searchParams) {
  let sessionCustom = {};
  if (typeof window !== 'undefined') {
    try {
      const raw =
        sessionStorage.getItem('ink_ivory_custom_template-04') ||
        sessionStorage.getItem('youaremine_custom_template-04');
      if (raw) sessionCustom = JSON.parse(raw);
    } catch { }
  }

  const qFirst = searchParams.get('firstName') ?? searchParams.get('bride');
  const qSecond = searchParams.get('secondName') ?? searchParams.get('groom');
  const qJoiner = searchParams.get('nameJoiner');
  const qNames = searchParams.get('names');
  const parsedCouple = parseCoupleNames(qNames || sessionCustom.names || 'Tara & Kabir', {
    firstName: qFirst !== null ? qFirst : (sessionCustom.firstName ?? sessionCustom.bride),
    secondName: qSecond !== null ? qSecond : (sessionCustom.secondName ?? sessionCustom.groom),
    nameJoiner: qJoiner !== null ? qJoiner : sessionCustom.nameJoiner,
    fallbackFirst: 'Tara',
    fallbackSecond: 'Kabir',
    defaultJoiner: '&',
  });

  const bride = parsedCouple.first;
  const groom = parsedCouple.second;
  const joiner = parsedCouple.joiner;

  const mainDate = searchParams.get('date') || sessionCustom.date || 'Saturday, 13 March 2027';
  const mainTime = searchParams.get('time') || sessionCustom.time || '6:30 PM Onwards';
  const mainVenue = searchParams.get('venue') || sessionCustom.venue || 'The Grand Mahal, City Palace Road';
  const mainCity = searchParams.get('city') || sessionCustom.city || 'Udaipur, Rajasthan';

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
    const last = events[events.length - 1];
    if (searchParams.get('date')) last.displayDate = mainDate;
    if (searchParams.get('time')) last.displayTime = mainTime;
    if (searchParams.get('venue')) last.v = mainVenue;
    if (searchParams.get('city')) last.a = mainCity;
  }

  const audioSource =
    searchParams.get('audioSource') || sessionCustom.audioSource || '/audio/mangal-rang.mp3';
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
    brideP: searchParams.get('brideParents') || sessionCustom.brideParents || 'Daughter of Meera & Rohit Mehta',
    groomP: searchParams.get('groomParents') || sessionCustom.groomParents || 'Son of Neha & Vikram Kapoor',
    family:
      searchParams.get('host') ||
      searchParams.get('family') ||
      sessionCustom.host ||
      'With love, the Mehta & Kapoor Families',
    message:
      searchParams.get('message') ||
      sessionCustom.message ||
      'Join us as we step into forever surrounded by the people who mean the most to us.',
    whatsapp: String(
      searchParams.get('rsvp') ||
      searchParams.get('whatsapp') ||
      sessionCustom.rsvp ||
      '919999999999'
    ).replace(/[^\d+]/g, '') || '919999999999',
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

function Template04Inner() {
  const searchParams = useSearchParams();
  const queryString = searchParams ? searchParams.toString() : '';
  const viewMode = searchParams.get('view') || '';
  const isStudio = searchParams.get('studio') === '1' || searchParams.get('skipOpening') === 'true';

  const [isMobileView, setIsMobileView] = useState(() => (
    viewMode === 'phone' || (viewMode !== 'laptop' && typeof window !== 'undefined' && window.innerWidth < 768)
  ));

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

  // Mobile-view Audio + Studio postMessage listener (Laptop forwards into /template-04.html)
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

    const audio = new Audio(initialState.audioSource || '/audio/mangal-rang.mp3');
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.75;
    if (initialState.audioStart > 0) {
      try { audio.currentTime = initialState.audioStart; } catch { }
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
        if (Number.isFinite(t) && t > 0 && audio.paused) {
          try { audio.currentTime = t; } catch { }
        }
        audio.muted = false;
        audio
          .play()
          .then(() => {
            setIsMuted(false);
            setIsPlaying(true);
          })
          .catch(() => {
            audio.muted = true;
          });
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
              fallbackFirst: prev.bride || 'Tara',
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
            nextEvents = prev.events.map((ev, idx) =>
              idx === prev.events.length - 1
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
            brideP: p.brideParents !== undefined ? p.brideParents : prev.brideP,
            groomP: p.groomParents !== undefined ? p.groomParents : prev.groomP,
            family: p.host !== undefined ? p.host : (p.family !== undefined ? p.family : prev.family),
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
            try { audio.currentTime = Number(p.audioStartTime) || 0; } catch { }
          }
          if (!isMutedRef.current) {
            audio.play().catch(() => { });
          }
        } else if (p.audioStartTime !== undefined) {
          try { audio.currentTime = Number(p.audioStartTime) || 0; } catch { }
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
      try { audio.currentTime = customState.audioStart; } catch { }
    }
    audio.play().catch(() => { });
  };

  const toggleSound = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isMuted || audio.paused) {
      audio.muted = false;
      setIsMuted(false);
      if (audio.currentTime < 0.5 && customState.audioStart > 0) {
        try { audio.currentTime = customState.audioStart; } catch { }
      }
      audio.play().catch(() => { });
    } else {
      audio.muted = true;
      audio.pause();
      setIsMuted(true);
    }
  };

  // Lock outer document scroll so iframe/phone mockups never show a side scrollbar or bottom padding strip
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
        <UdaipurMobileStoryCard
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

  const laptopSrc = queryString ? `/template-04.html?${queryString}` : '/template-04.html';

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#f4d6cc]">
      <iframe
        ref={iframeRef}
        src={laptopSrc}
        onLoad={() => {
          try {
            window.parent?.postMessage({ type: 'INK_IVORY_CHILD_FRAME_READY' }, window.location.origin);
          } catch { }
        }}
        title="Template 04 - Tara & Kabir The Grand Udaipur Palace Wedding"
        className="w-full h-full border-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        allow="autoplay; encrypted-media; clipboard-write"
      />
    </div>
  );
}

export default function Template04Page() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-[#f4d6cc] text-[#5a3a3a] font-serif text-lg">
          Opening royal palace invitation...
        </div>
      }
    >
      <Template04Inner />
    </Suspense>
  );
}
