'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { weddingData } from '@/data/weddingData';
import { SliderProvider, resolveTemplate01Slide } from '@/context/SliderContext';
import { parseCoupleNames, formatCoupleDisplay } from '@/utils/coupleNames';

// Section 01: Preloader (Clean CSS radial gradient, no image file)
import Preloader from '@/components/template01/intro/Preloader';

// Sections 02 & 03: Grand Entrance & 3D Gate Opening Transition
import GrandEntranceGate from '@/components/template01/intro/GrandEntranceGate';

// Floating Luxury Navigation
import LuxuryFloatingNav from '@/components/template01/navigation/LuxuryFloatingNav';

// Horizontal Presentation: 1 Page At A Time (Right to Left Slider)
import HorizontalSlideDeck from '@/components/template01/presentation/HorizontalSlideDeck';

// Mobile-Only Royal Story Card Experience (shown exclusively in mobile/phone view of Template 01)
import RoyalMobileStoryCard from '@/components/template01/mobile/RoyalMobileStoryCard';

// Lifecycle State Machine Constants
const LIFECYCLE = {
  PRELOADER: 'PRELOADER',
  CLOSED_GATE: 'CLOSED_GATE',
  ENTERED: 'ENTERED',
};

/** Synchronize Studio events list into template weddingData events, mirroring combined Mehendi & Sangeet dates/venues. */
function syncTemplate01Events(customEvents) {
  if (!Array.isArray(customEvents) || !Array.isArray(weddingData.events)) return;
  const hasExplicitSangeet = customEvents.some((e) => {
    const key = `${e?.icon || ''} ${e?.name || ''}`.toLowerCase();
    return key.includes('sangeet') && !key.includes('mehendi');
  });
  customEvents.forEach((ev, i) => {
    const evKey = `${ev.icon || ''} ${ev.name || ''}`.toLowerCase();
    const targetEv =
      weddingData.events.find((w) => evKey.includes(w.id)) ||
      weddingData.events[i];
    if (targetEv) {
      if (ev.name) {
        targetEv.title = ev.name;
        targetEv.name = ev.name;
      }
      if (ev.date) targetEv.date = ev.date;
      if (ev.time) targetEv.time = ev.time;
      if (ev.venue) targetEv.venue = ev.venue;
    }
    if (!hasExplicitSangeet && evKey.includes('mehendi') && evKey.includes('sangeet')) {
      const sangeetEv = weddingData.events.find((w) => w.id === 'sangeet');
      if (sangeetEv) {
        if (ev.date) sangeetEv.date = ev.date;
        if (ev.venue) sangeetEv.venue = ev.venue;
      }
    }
  });
}

function Template01Content() {
  const searchParams = useSearchParams();
  const isPublished = searchParams.get('published') === 'true';
  const isDemo = searchParams.get('mode') === 'demo' || searchParams.get('demo') === 'true';
  const isStudio = searchParams.get('studio') === '1' || searchParams.get('skipOpening') === 'true';
  const viewMode = searchParams.get('view') || '';
  const autoParam = searchParams.get('auto');
  
  // Completely disable auto-advance so user manually browses at their own pace
  const shouldAutoAdvance = false;

  // Synchronously extract custom personalization parameters from searchParams
  const customNames = searchParams.get('names');
  const customFirstName = searchParams.get('firstName');
  const customSecondName = searchParams.get('secondName');
  const customJoiner = searchParams.get('nameJoiner');
  const customLanguage = searchParams.get('cardLanguage');
  const customDate = searchParams.get('date');
  const customTime = searchParams.get('time');
  const customVenue = searchParams.get('venue');
  const customCity = searchParams.get('city');
  const customBrideParents = searchParams.get('brideParents');
  const customGroomParents = searchParams.get('groomParents');
  const customAudioStart = searchParams.get('audioStart') || searchParams.get('audioStartTime');
  const customAudioEnd = searchParams.get('audioEnd') || searchParams.get('audioEndTime');
  const customAudioClip = searchParams.get('audioClipDuration');
  const customAudioSource = searchParams.get('audioSource');

  // Keep reactive studio postMessage edits so stale initial iframe URL params never revert live selections
  const [liveFields, setLiveFields] = useState(null);

  // Synchronously read sessionStorage on client if available
  let sessionCustom = {};
  if (typeof window !== 'undefined') {
    try {
      const stored =
        sessionStorage.getItem('ink_ivory_custom_template-01') ||
        sessionStorage.getItem('ink_ivory_custom_wedding_data');
      if (stored) sessionCustom = JSON.parse(stored);
    } catch (e) {}
  }

  const pickField = (liveVal, sessionVal, queryVal, fallback = undefined) => {
    if (liveVal !== undefined && liveVal !== null) return liveVal;
    if (isStudio && !isPublished) {
      if (sessionVal !== undefined && sessionVal !== null) return sessionVal;
      if (queryVal !== undefined && queryVal !== null) return queryVal;
    } else {
      if (queryVal !== undefined && queryVal !== null) return queryVal;
      if (sessionVal !== undefined && sessionVal !== null) return sessionVal;
    }
    return fallback;
  };

  const {
    first: effectiveFirst,
    second: effectiveSecond,
    joiner: effectiveJoiner,
  } = parseCoupleNames(
    pickField(liveFields?.names, sessionCustom.names, customNames, weddingData.couple.names || 'Aarav & Riya'),
    {
      firstName: pickField(liveFields?.firstName, sessionCustom.firstName, customFirstName, undefined),
      secondName: pickField(liveFields?.secondName, sessionCustom.secondName, customSecondName, undefined),
      nameJoiner: pickField(liveFields?.nameJoiner, sessionCustom.nameJoiner, customJoiner, undefined),
      fallbackFirst: 'Aarav',
      fallbackSecond: 'Riya',
      defaultJoiner: '&',
    }
  );
  const effectiveCardLanguage = pickField(
    liveFields?.cardLanguage,
    sessionCustom.cardLanguage,
    customLanguage,
    'en'
  );
  const effectiveNames = formatCoupleDisplay(effectiveFirst, effectiveSecond, effectiveJoiner);
  const effectiveDate = pickField(liveFields?.date, sessionCustom.date, customDate, weddingData.couple.dateDisplay);
  const effectiveTime = pickField(liveFields?.time, sessionCustom.time, customTime, weddingData.couple.timeDisplay);
  const effectiveCity = pickField(liveFields?.city, sessionCustom.city, customCity, weddingData.couple.cityDisplay);
  const effectiveVenue = pickField(liveFields?.venue, sessionCustom.venue, customVenue, weddingData.venue.name);
  const effectiveBrideParents = pickField(liveFields?.brideParents, sessionCustom.brideParents, customBrideParents, weddingData.families?.brideSide?.parents);
  const effectiveGroomParents = pickField(liveFields?.groomParents, sessionCustom.groomParents, customGroomParents, weddingData.families?.groomSide?.parents);
  const effectiveHost = pickField(liveFields?.host, sessionCustom.host, searchParams.get('host'), '');
  const effectiveMessage = pickField(liveFields?.message, sessionCustom.message, searchParams.get('message'), '');
  const effectiveRsvp = pickField(liveFields?.rsvp, sessionCustom.rsvp, searchParams.get('rsvp'), '');
  const effectiveAudioStart = Number(liveFields?.audioStartTime ?? customAudioStart) || Number(sessionCustom.audioStartTime) || 4;
  const effectiveAudioEnd = Number(liveFields?.audioEndTime ?? customAudioEnd) || Number(sessionCustom.audioEndTime) || (customAudioClip ? (effectiveAudioStart + Number(customAudioClip)) : 0);

  // Immediately synchronize static singleton so all child modules render updated values on frame 1
  weddingData.couple.firstName = effectiveFirst;
  weddingData.couple.secondName = effectiveSecond;
  weddingData.couple.nameJoiner = effectiveJoiner;
  weddingData.couple.cardLanguage = effectiveCardLanguage;
  weddingData.couple.names = effectiveNames;
  weddingData.couple.namesShort = effectiveSecond
    ? `${effectiveFirst.charAt(0).toUpperCase()} ${effectiveJoiner} ${effectiveSecond.charAt(0).toUpperCase()}`
    : effectiveFirst.slice(0, 2).toUpperCase();
  weddingData.couple.dateDisplay = effectiveDate;
  weddingData.couple.timeDisplay = effectiveTime;
  weddingData.couple.cityDisplay = effectiveCity;
  weddingData.venue.name = effectiveVenue;
  if (effectiveMessage) weddingData.couple.personalMessage = effectiveMessage;
  if (effectiveRsvp) weddingData.rsvpNumber = effectiveRsvp;
  if (weddingData.families?.brideSide) {
    weddingData.families.brideSide.parents = effectiveBrideParents;
  }
  if (weddingData.families?.groomSide) {
    weddingData.families.groomSide.parents = effectiveGroomParents;
  }
  if (weddingData.families && effectiveHost) {
    weddingData.families.host = effectiveHost;
  }
  if (sessionCustom.events && Array.isArray(sessionCustom.events) && weddingData.events) {
    syncTemplate01Events(sessionCustom.events);
  }

  // Force re-render state trigger
  const [renderTick, setRenderTrigger] = useState(0);
  const [initialSlide, setInitialSlide] = useState(0);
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

  // Play cinematic signature opening animation first in Live Demo & visitor views (skip only in Studio editor left pane)
  const [lifecycleState, setLifecycleState] = useState(() => {
    return isStudio ? LIFECYCLE.CLOSED_GATE : LIFECYCLE.PRELOADER;
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const audioRef = useRef(null);
  const mainRef = useRef(null);

  // 1. Audio setup, custom data injection and session check
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleMessage = (e) => {
      if (e.data?.action === 'pauseAudio') {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.muted = true;
        }
        setIsMuted(true);
        setIsPlaying(false);
        return;
      }
      if (e.data?.action === 'resumeAudio') {
        const t = Number(e.data.currentTime);
        const a = audioRef.current;
        if (a) {
          if (Number.isFinite(t) && t > 0 && a.paused) {
            try { a.currentTime = t; } catch {}
          }
          a.muted = false;
          a.play()
            .then(() => {
              setIsMuted(false);
              setIsPlaying(true);
            })
            .catch(() => {
              a.muted = true;
            });
        }
        return;
      }
      if (e.data?.type === 'INK_IVORY_FOCUS_SECTION') {
        const nextIdx = resolveTemplate01Slide(e.data.payload);
        setInitialSlide(nextIdx);
        setLifecycleState(LIFECYCLE.ENTERED);
        return;
      }
      if (e.data?.type === 'INK_IVORY_CUSTOM_UPDATE') {
        const d = e.data.payload || {};
        setLiveFields((prev) => ({ ...(prev || {}), ...d }));
        if (d.cardLanguage !== undefined) {
          weddingData.couple.cardLanguage = d.cardLanguage;
        }
        if (
          d.firstName !== undefined ||
          d.secondName !== undefined ||
          d.nameJoiner !== undefined ||
          d.names !== undefined
        ) {
          const parsedCouple = parseCoupleNames(d.names, {
            firstName: d.firstName,
            secondName: d.secondName,
            nameJoiner: d.nameJoiner,
            fallbackFirst: weddingData.couple.firstName || 'Aarav',
            fallbackSecond: weddingData.couple.secondName ?? '',
            defaultJoiner: weddingData.couple.nameJoiner || '&',
          });
          weddingData.couple.firstName = parsedCouple.first;
          weddingData.couple.secondName = parsedCouple.second;
          weddingData.couple.nameJoiner = parsedCouple.joiner;
          weddingData.couple.names = formatCoupleDisplay(
            parsedCouple.first,
            parsedCouple.second,
            parsedCouple.joiner
          );
          weddingData.couple.namesShort = parsedCouple.second
            ? `${parsedCouple.first.charAt(0).toUpperCase()} ${parsedCouple.joiner} ${parsedCouple.second.charAt(0).toUpperCase()}`
            : parsedCouple.first.slice(0, 2).toUpperCase();
        }
        if (d.date) weddingData.couple.dateDisplay = d.date;
        if (d.time) weddingData.couple.timeDisplay = d.time;
        if (d.city) weddingData.couple.cityDisplay = d.city;
        if (d.venue) weddingData.venue.name = d.venue;
        if (d.brideParents && weddingData.families?.brideSide) {
          weddingData.families.brideSide.parents = d.brideParents;
        }
        if (d.groomParents && weddingData.families?.groomSide) {
          weddingData.families.groomSide.parents = d.groomParents;
        }
        if (d.host !== undefined && weddingData.families) {
          weddingData.families.host = d.host;
        }
        if (d.message !== undefined) {
          weddingData.couple.personalMessage = d.message;
        }
        if (d.rsvp !== undefined) {
          weddingData.rsvpNumber = d.rsvp;
        }
        if (d.events && Array.isArray(d.events) && weddingData.events) {
          syncTemplate01Events(d.events);
        }
        if (d.audioStartTime !== undefined && audioRef.current) {
          audioRef.current.currentTime = Number(d.audioStartTime);
        }
        if (d.audioSource && audioRef.current && !audioRef.current.src.endsWith(d.audioSource)) {
          audioRef.current.src = d.audioSource;
          audioRef.current.load();
          if (d.audioStartTime !== undefined) {
            audioRef.current.currentTime = Number(d.audioStartTime);
          }
          if (!isMuted) {
            audioRef.current.play().catch(() => {});
          }
        }
        setRenderTrigger((v) => v + 1);
      }
    };
    window.addEventListener('message', handleMessage);

    // Check if session storage has newer data and trigger a reactive state update
    try {
      const stored = sessionStorage.getItem('ink_ivory_custom_wedding_data');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.names && parsed.names !== weddingData.couple.names && !customNames) {
          weddingData.couple.names = parsed.names;
          setRenderTrigger((v) => v + 1);
        }
      }
    } catch (e) {}

    // In demo mode, do NOT skip the gate from sessionStorage
    if (!isDemo) {
      try {
        const alreadyEntered = sessionStorage.getItem('ink_ivory_gate_opened');
        if (alreadyEntered === 'true') {
          setLifecycleState(LIFECYCLE.ENTERED);
        }
      } catch (e) {
        // Ignore
      }
    }

    // Audio setup: Aaj Sajeya (Alaya F & Goldie Sohel - Saregama Music) or custom user selection
    const audioSrc = customAudioSource || sessionCustom.audioSource || weddingData.music?.source || '/audio/aaj-sajeya.mp3';
    const audio = new Audio(audioSrc);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.6;
    audioRef.current = audio;

    audio.addEventListener('play', () => setIsPlaying(true));
    audio.addEventListener('pause', () => setIsPlaying(false));
    audio.addEventListener('timeupdate', () => {
      if (effectiveAudioEnd > effectiveAudioStart && audio.currentTime >= effectiveAudioEnd) {
        audio.currentTime = effectiveAudioStart;
      }
    });
    audio.addEventListener('timeupdate', () => {
      if (effectiveAudioEnd > effectiveAudioStart && audio.currentTime >= effectiveAudioEnd) {
        audio.currentTime = effectiveAudioStart;
      }
    });

    return () => {
      window.removeEventListener('message', handleMessage);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, [isDemo]);

  // 2. Lock body scroll — Template 01 is a full-screen horizontal slide deck (1 page at a time)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, []);

  // Transition handlers
  const handlePreloaderComplete = () => {
    setLifecycleState(LIFECYCLE.CLOSED_GATE);
  };

  const handleGateInteraction = () => {
    if (audioRef.current) {
      audioRef.current.muted = false;
      setIsMuted(false);
      if (audioRef.current.currentTime < 1) {
        audioRef.current.currentTime = effectiveAudioStart;
      }
      audioRef.current.play().catch(() => {});
    }
  };

  const handleGateOpened = () => {
    setLifecycleState(LIFECYCLE.ENTERED);
    if (!isDemo) {
      try {
        sessionStorage.setItem('ink_ivory_gate_opened', 'true');
      } catch (e) {
        // Ignore
      }
    }
  };

  const handleReplayEntrance = () => {
    setLifecycleState(LIFECYCLE.CLOSED_GATE);
  };

  const toggleSound = () => {
    if (!audioRef.current) return;
    if (isMuted) {
      audioRef.current.muted = false;
      setIsMuted(false);
      if (!isPlaying) {
        if (audioRef.current.currentTime < 1) {
          audioRef.current.currentTime = effectiveAudioStart;
        }
        audioRef.current.play().catch(() => {});
      }
    } else {
      audioRef.current.muted = true;
      setIsMuted(true);
    }
  };

  if (isMobileView) {
    return (
      <main
        ref={mainRef}
        className="fixed inset-0 w-full h-full bg-[#17120f] text-[#F7F0E3] select-none overflow-hidden"
      >
        {lifecycleState === LIFECYCLE.PRELOADER && (
          <Preloader coupleNames={effectiveNames} onComplete={handlePreloaderComplete} />
        )}
        {lifecycleState !== LIFECYCLE.PRELOADER && (
          <RoyalMobileStoryCard
            weddingData={weddingData}
            isStudio={isStudio}
            isMuted={isMuted}
            onToggleSound={toggleSound}
            onInteraction={handleGateInteraction}
            renderTick={renderTick}
          />
        )}
      </main>
    );
  }

  return (
    <main
      ref={mainRef}
      className="relative w-full h-full min-h-screen bg-[#091321] text-[#F7F0E3] font-manrope selection:bg-[#D6B477] selection:text-[#091321]"
    >
      {/* SECTION 01 — CINEMATIC AUTO-LANTERN OPENING */}
      {lifecycleState === LIFECYCLE.PRELOADER && (
        <Preloader coupleNames={effectiveNames} onComplete={handlePreloaderComplete} />
      )}

      {/* SECTIONS 02 & 03 — GRAND ENTRANCE & 3D GATE OPENING */}
      {lifecycleState === LIFECYCLE.CLOSED_GATE && (
        <GrandEntranceGate
          weddingData={weddingData}
          onGateOpened={handleGateOpened}
          onGateInteraction={handleGateInteraction}
        />
      )}

      {/* RENDER INVITATION HORIZONTAL SLIDER & NAVIGATION ONLY AFTER ENTERING */}
      {lifecycleState === LIFECYCLE.ENTERED && (
        <SliderProvider
          active={lifecycleState === LIFECYCLE.ENTERED}
          autoAdvance={shouldAutoAdvance}
          autoInterval={2000}
          initialSlide={initialSlide}
        >
          {/* FLOATING LUXURY CONTROLS (Brand, Menu, Sound, Replay) - hide in phone demo mode for cleaner screen */}
          {(!isDemo || viewMode !== 'phone') && (
            <LuxuryFloatingNav
              isPlaying={isPlaying}
              isMuted={isMuted}
              onToggleSound={toggleSound}
              onReplayEntrance={handleReplayEntrance}
            />
          )}

          {/* HORIZONTAL SLIDE DECK (1 PAGE AT A TIME, RIGHT TO LEFT SLIDER) */}
          <HorizontalSlideDeck />
        </SliderProvider>
      )}
    </main>
  );
}

export default function Template01Page() {
  return (
    <Suspense
      fallback={
        <div className="w-screen h-screen bg-[#091321] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-[#D6B477] border-t-transparent animate-spin" />
        </div>
      }
    >
      <Template01Content />
    </Suspense>
  );
}
