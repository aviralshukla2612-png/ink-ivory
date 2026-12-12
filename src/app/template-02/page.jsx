'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import UdaipurGouacheMobileCard from '@/components/template02/mobile/UdaipurGouacheMobileCard';
import { parseCoupleNames } from '@/utils/coupleNames';

const DEFAULT_EVENTS = [
  { name: 'Haldi', icon: 'haldi', date: 'Friday, 12 February 2027', time: '10:00 AM', venue: 'Family home, Jaipur' },
  { name: 'Mehendi', icon: 'mehendi', date: 'Friday, 12 February 2027', time: '4:00 PM', venue: 'The courtyard, Jaipur' },
  { name: 'Sangeet', icon: 'sangeet', date: 'Friday, 12 February 2027', time: '8:00 PM', venue: 'Rooftop lawns, Jaipur' },
  { name: 'Wedding', icon: 'wedding', date: 'Saturday, 13 February 2027', time: '7:30 PM', venue: 'Rambagh Palace, Jaipur' },
  { name: 'Reception', icon: 'reception', date: 'Sunday, 14 February 2027', time: '8:00 PM', venue: 'Rambagh Palace, Jaipur' },
];

function splitNames(namesStr) {
  const { first, second } = parseCoupleNames(namesStr, {
    fallbackFirst: 'Arjun',
    fallbackSecond: 'Sia',
    defaultJoiner: '&',
  });
  return [first, second];
}

function seekSafely(audioEl, targetSec) {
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

function buildInitialState(searchParams) {
  let sessionCustom = {};
  if (typeof window !== 'undefined') {
    try {
      const raw =
        sessionStorage.getItem('ink_ivory_custom_template-02') ||
        sessionStorage.getItem('ink_ivory_custom_wedding_data') ||
        sessionStorage.getItem('youaremine_custom_template-02');
      if (raw) sessionCustom = JSON.parse(raw);
    } catch {}
  }

  const qFirst = searchParams.get('firstName') ?? searchParams.get('groom');
  const qSecond = searchParams.get('secondName') ?? searchParams.get('bride');
  const qJoiner = searchParams.get('nameJoiner');
  const qNames = searchParams.get('names');
  const parsedCouple = parseCoupleNames(qNames || sessionCustom.names || 'Arjun & Sia', {
    firstName: qFirst !== null ? qFirst : sessionCustom.firstName,
    secondName: qSecond !== null ? qSecond : sessionCustom.secondName,
    nameJoiner: qJoiner !== null ? qJoiner : sessionCustom.nameJoiner,
    fallbackFirst: 'Arjun',
    fallbackSecond: 'Sia',
    defaultJoiner: '&',
  });

  const firstName = parsedCouple.first;
  const secondName = parsedCouple.second;
  const nameJoiner = parsedCouple.joiner;

  const date = searchParams.get('date') || sessionCustom.date || 'Saturday, 13 February 2027';
  const time = searchParams.get('time') || sessionCustom.time || '7:30 PM Onwards';
  const venue = searchParams.get('venue') || sessionCustom.venue || 'Rambagh Palace, Jaipur';
  const city = searchParams.get('city') || sessionCustom.city || 'Jaipur, Rajasthan';

  let events = DEFAULT_EVENTS.map((ev, idx) => {
    const qPhoto = searchParams.get(`evPhoto${idx + 1}`);
    return qPhoto ? { ...ev, photo: qPhoto } : { ...ev };
  });

  if (Array.isArray(sessionCustom.events) && sessionCustom.events.length > 0) {
    events = sessionCustom.events.map((ev, idx) => {
      const base = DEFAULT_EVENTS[idx] || DEFAULT_EVENTS[DEFAULT_EVENTS.length - 1];
      const photo =
        ev.photo !== undefined
          ? ev.photo
          : sessionCustom[`evPhoto${idx + 1}`] || searchParams.get(`evPhoto${idx + 1}`) || null;
      return {
        name: ev.name || base.name,
        icon: ev.icon || base.icon,
        date: ev.date || date || base.date,
        time: ev.time || base.time,
        venue: ev.venue || venue || base.venue,
        photo,
      };
    });
  } else if (events.length > 0) {
    const wedIdx = events.length >= 4 ? 3 : events.length - 1;
    if (searchParams.get('date')) events[wedIdx].date = date;
    if (searchParams.get('time')) events[wedIdx].time = time;
    if (searchParams.get('venue')) events[wedIdx].venue = venue;
  }

  const audioSource =
    searchParams.get('audioSource') ||
    searchParams.get('songUrl') ||
    sessionCustom.audioSource ||
    '/audio/kudmayi.mp3';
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
    firstName,
    secondName,
    nameJoiner,
    cardLanguage: searchParams.get('cardLanguage') || sessionCustom.cardLanguage || 'en',
    eyebrow: searchParams.get('eyebrow') || sessionCustom.eyebrow || 'WITH JOY, WE INVITE YOU TO CELEBRATE',
    host: searchParams.get('host') || searchParams.get('family') || sessionCustom.host || 'The Joshi and Vyas families',
    family: searchParams.get('host') || searchParams.get('family') || sessionCustom.host || 'The Joshi and Vyas families',
    groomParents:
      searchParams.get('groomParents') ||
      sessionCustom.groomParents ||
      'Smt. Madhuri & Shri Prakash Joshi',
    brideParents:
      searchParams.get('brideParents') ||
      sessionCustom.brideParents ||
      'Smt. Hema & Shri Kiran Vyas',
    message:
      searchParams.get('message') ||
      sessionCustom.message ||
      'Together with their families, invite you to celebrate their wedding and shower your gracious blessings.',
    rsvp: searchParams.get('rsvp') || sessionCustom.rsvp || '',
    date,
    time,
    venue,
    city,
    weddingDate: searchParams.get('weddingDate') || sessionCustom.weddingDate || '2027-02-13T19:30:00+05:30',
    events,
    audioSource,
    audioStart,
    audioEnd,
  };
}

function Template02Inner() {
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
  const [navRequest, setNavRequest] = useState(null);
  const [isMuted, setIsMuted] = useState(true);

  const iframeRef = useRef(null);
  const audioRef = useRef(null);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const audioBoundsRef = useRef({
    start: initialState.audioStart,
    end: initialState.audioEnd,
  });
  audioBoundsRef.current = {
    start: customState.audioStart,
    end: customState.audioEnd,
  };

  useEffect(() => {
    setCustomState(initialState);
  }, [initialState]);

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

    const audio = new Audio(initialState.audioSource || '/audio/kudmayi.mp3');
    audio.loop = initialState.audioEnd <= initialState.audioStart;
    audio.preload = 'auto';
    audio.volume = 0.75;
    if (initialState.audioStart > 0) {
      seekSafely(audio, initialState.audioStart);
    }
    audioRef.current = audio;

    const onTimeUpdate = () => {
      const { start, end } = audioBoundsRef.current;
      if (end > start && audio.currentTime >= end) {
        audio.currentTime = start;
      }
    };
    audio.addEventListener('timeupdate', onTimeUpdate);

    const handleMobileMessage = (e) => {
      if (!e.data) return;
      if (e.data.action === 'pauseAudio') {
        audio.pause();
        audio.muted = true;
        setIsMuted(true);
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
            })
            .catch(() => {
              audio.muted = true;
            });
        } else {
          setIsMuted(false);
        }
        return;
      }
      if (e.data.action === 'prevSlide') {
        setNavRequest({ dir: 'prev', _ts: Date.now() });
        return;
      }
      if (e.data.action === 'nextSlide') {
        setNavRequest({ dir: 'next', _ts: Date.now() });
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
            p.groom !== undefined ||
            p.bride !== undefined ||
            p.nameJoiner !== undefined ||
            p.names !== undefined;
          const parsedCouple = hasNameUpdate
            ? parseCoupleNames(p.names, {
                firstName: p.firstName ?? p.groom,
                secondName: p.secondName ?? p.bride,
                nameJoiner: p.nameJoiner,
                fallbackFirst: prev.firstName || 'Arjun',
                fallbackSecond: prev.secondName ?? '',
                defaultJoiner: prev.nameJoiner || '&',
              })
            : { first: prev.firstName, second: prev.secondName, joiner: prev.nameJoiner };
          const nextDate = p.date || prev.date;
          const nextTime = p.time || prev.time;
          const nextVenue = p.venue || prev.venue;
          const nextCity = p.city || prev.city;

          let nextEvents = prev.events;
          if (Array.isArray(p.events) && p.events.length > 0) {
            nextEvents = p.events.map((ev, idx) => {
              const old = prev.events[idx] || prev.events[prev.events.length - 1] || DEFAULT_EVENTS[0];
              const photoOverride = ev.photo !== undefined ? ev.photo : p[`evPhoto${idx + 1}`];
              return {
                name: ev.name || old.name,
                icon: ev.icon || old.icon,
                date: ev.date || nextDate || old.date,
                time: ev.time || old.time,
                venue: ev.venue || nextVenue || old.venue,
                photo: photoOverride !== undefined ? photoOverride : old.photo,
              };
            });
          } else if ((p.date || p.time || p.venue) && prev.events.length > 0) {
            const targetIdx = prev.events.length >= 4 ? 3 : prev.events.length - 1;
            nextEvents = prev.events.map((ev, idx) =>
              idx === targetIdx
                ? {
                    ...ev,
                    date: p.date || ev.date,
                    time: p.time || ev.time,
                    venue: p.venue || ev.venue,
                  }
                : ev
            );
          }

          const nextStart =
            p.audioStartTime !== undefined ? Number(p.audioStartTime) || 0 : prev.audioStart;
          const nextClip =
            p.audioClipDuration !== undefined ? Number(p.audioClipDuration) || 0 : 0;
          const nextEnd =
            p.audioEndTime !== undefined
              ? Number(p.audioEndTime) || 0
              : nextClip > 0
                ? nextStart + nextClip
                : prev.audioEnd;

          return {
            ...prev,
            firstName: parsedCouple.first,
            secondName: parsedCouple.second,
            nameJoiner: parsedCouple.joiner,
            cardLanguage: p.cardLanguage !== undefined ? p.cardLanguage : prev.cardLanguage,
            eyebrow: p.eyebrow !== undefined ? p.eyebrow : prev.eyebrow,
            host: p.host !== undefined ? p.host : p.family !== undefined ? p.family : prev.host,
            family: p.host !== undefined ? p.host : p.family !== undefined ? p.family : prev.family,
            groomParents: p.groomParents !== undefined ? p.groomParents : prev.groomParents,
            brideParents: p.brideParents !== undefined ? p.brideParents : prev.brideParents,
            message: p.message !== undefined ? p.message : prev.message,
            rsvp: p.rsvp !== undefined ? p.rsvp : prev.rsvp,
            date: nextDate,
            time: nextTime,
            venue: nextVenue,
            city: nextCity,
            weddingDate: p.weddingDate !== undefined ? p.weddingDate : prev.weddingDate,
            events: nextEvents,
            audioSource: p.audioSource || p.songUrl || prev.audioSource,
            audioStart: nextStart,
            audioEnd: nextEnd,
          };
        });

        const nextAudio = p.audioSource || p.songUrl;
        const nextStart =
          p.audioStartTime !== undefined ? Number(p.audioStartTime) || 0 : audioBoundsRef.current.start;
        if (nextAudio && !audio.src.endsWith(nextAudio)) {
          audio.src = nextAudio;
          audio.loop =
            !(p.audioClipDuration > 0 || p.audioEndTime > nextStart);
          audio.load();
          if (nextStart > 0) seekSafely(audio, nextStart);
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
      <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#1d0f18]">
        <UdaipurGouacheMobileCard
          customState={customState}
          isStudio={isStudio}
          isMuted={isMuted}
          onToggleSound={toggleSound}
          onInteraction={handleInteraction}
          focusRequest={focusRequest}
          navRequest={navRequest}
        />
      </div>
    );
  }

  const laptopSrc = queryString ? `/template-02.html?${queryString}` : '/template-02.html';

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#22332a]">
      <iframe
        ref={iframeRef}
        src={laptopSrc}
        onLoad={() => {
          try {
            window.parent?.postMessage({ type: 'INK_IVORY_CHILD_FRAME_READY' }, window.location.origin);
          } catch {}
        }}
        title="Template 02 - Arjun & Sia Luxury Wedding Invitation"
        className="w-full h-full border-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        allow="autoplay; encrypted-media"
      />
    </div>
  );
}

export default function Template02Page() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-[#22332a] text-[#f6e9c8] font-serif text-lg">
          Opening wedding invitation...
        </div>
      }
    >
      <Template02Inner />
    </Suspense>
  );
}
