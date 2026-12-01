'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { weddingData } from '@/data/weddingData';
import { SliderProvider, resolveTemplate01Slide } from '@/context/SliderContext';

// Section 01: Preloader (Clean CSS radial gradient, no image file)
import Preloader from '@/components/template01/intro/Preloader';

// Sections 02 & 03: Grand Entrance & 3D Gate Opening Transition
import GrandEntranceGate from '@/components/template01/intro/GrandEntranceGate';

// Floating Luxury Navigation
import LuxuryFloatingNav from '@/components/template01/navigation/LuxuryFloatingNav';

// Horizontal Presentation: 1 Page At A Time (Right to Left Slider)
import HorizontalSlideDeck from '@/components/template01/presentation/HorizontalSlideDeck';

// Lifecycle State Machine Constants
const LIFECYCLE = {
  PRELOADER: 'PRELOADER',
  CLOSED_GATE: 'CLOSED_GATE',
  ENTERED: 'ENTERED',
};

function Template01Content() {
  const searchParams = useSearchParams();
  const isDemo = searchParams.get('mode') === 'demo' || searchParams.get('demo') === 'true';
  const viewMode = searchParams.get('view') || 'laptop';
  const autoParam = searchParams.get('auto');
  
  // Completely disable auto-advance so user manually browses at their own pace
  const shouldAutoAdvance = false;

  // Synchronously extract custom personalization parameters from searchParams
  const customNames = searchParams.get('names');
  const customDate = searchParams.get('date');
  const customTime = searchParams.get('time');
  const customVenue = searchParams.get('venue');
  const customCity = searchParams.get('city');
  const customBrideParents = searchParams.get('brideParents');
  const customGroomParents = searchParams.get('groomParents');
  const customPhotoUrl = searchParams.get('photoUrl');
  const customPhotoFit = searchParams.get('photoFit');
  const customPhotoPosX = searchParams.get('photoPosX') || searchParams.get('photoPositionX');
  const customPhotoPosY = searchParams.get('photoPosY') || searchParams.get('photoPositionY');
  const customPhotoScale = searchParams.get('photoScale');
  const customAudioStart = searchParams.get('audioStart') || searchParams.get('audioStartTime');
  const customAudioEnd = searchParams.get('audioEnd') || searchParams.get('audioEndTime');
  const customAudioClip = searchParams.get('audioClipDuration');
  const customAudioSource = searchParams.get('audioSource');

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

  // Derive effective personalized values synchronously before initial render
  const effectiveNames = customNames || sessionCustom.names || weddingData.couple.names || 'Aarav & Riya';
  const effectiveDate = customDate || sessionCustom.date || weddingData.couple.dateDisplay;
  const effectiveTime = customTime || sessionCustom.time || weddingData.couple.timeDisplay;
  const effectiveCity = customCity || sessionCustom.city || weddingData.couple.cityDisplay;
  const effectiveVenue = customVenue || sessionCustom.venue || weddingData.venue.name;
  const effectiveBrideParents = customBrideParents || sessionCustom.brideParents || weddingData.families?.brideSide?.parents;
  const effectiveGroomParents = customGroomParents || sessionCustom.groomParents || weddingData.families?.groomSide?.parents;
  const effectivePhotoUrl =
    customPhotoUrl ||
    (sessionCustom.photoUrl && !String(sessionCustom.photoUrl).startsWith('blob:') ? sessionCustom.photoUrl : null) ||
    weddingData.couple.heroImage ||
    '/template-01/gallery-1.jpg';
  const effectiveAudioStart = Number(customAudioStart) || Number(sessionCustom.audioStartTime) || 4;
  const effectiveAudioEnd = Number(customAudioEnd) || Number(sessionCustom.audioEndTime) || (customAudioClip ? (effectiveAudioStart + Number(customAudioClip)) : 0);

  // Immediately synchronize static singleton so all child modules render updated values on frame 1
  weddingData.couple.names = effectiveNames;
  weddingData.couple.dateDisplay = effectiveDate;
  weddingData.couple.timeDisplay = effectiveTime;
  weddingData.couple.cityDisplay = effectiveCity;
  weddingData.couple.heroImage = effectivePhotoUrl;
  weddingData.couple.photoFit = customPhotoFit || sessionCustom.photoFit || weddingData.couple.photoFit || 'cover';
  weddingData.couple.photoPositionX = customPhotoPosX !== null ? Number(customPhotoPosX) : (sessionCustom.photoPositionX ?? weddingData.couple.photoPositionX ?? 50);
  weddingData.couple.photoPositionY = customPhotoPosY !== null ? Number(customPhotoPosY) : (sessionCustom.photoPositionY ?? weddingData.couple.photoPositionY ?? 50);
  weddingData.couple.photoScale = customPhotoScale !== null ? Number(customPhotoScale) : (sessionCustom.photoScale ?? weddingData.couple.photoScale ?? 1);
  weddingData.venue.name = effectiveVenue;
  if (weddingData.families?.brideSide) {
    weddingData.families.brideSide.parents = effectiveBrideParents;
  }
  if (weddingData.families?.groomSide) {
    weddingData.families.groomSide.parents = effectiveGroomParents;
  }
  if (weddingData.events) {
    for (let i = 1; i <= 5; i++) {
      const qEvPhoto = searchParams.get(`evPhoto${i}`);
      if (qEvPhoto && weddingData.events[i - 1]) {
        weddingData.events[i - 1].photo = qEvPhoto;
        weddingData.events[i - 1].image = qEvPhoto;
      }
    }
  }
  if (sessionCustom.events && Array.isArray(sessionCustom.events) && weddingData.events) {
    sessionCustom.events.forEach((ev, i) => {
      const evKey = `${ev.icon || ''} ${ev.name || ''}`.toLowerCase();
      const targetEv =
        weddingData.events.find((w) => evKey.includes(w.id)) ||
        weddingData.events[i];
      if (targetEv) {
        if (ev.name) {
          targetEv.name = ev.name;
          targetEv.title = ev.name;
        }
        if (ev.date) targetEv.date = ev.date;
        if (ev.time) targetEv.time = ev.time;
        if (ev.venue) targetEv.venue = ev.venue;
        const p = ev.photo || sessionCustom[`evPhoto${i + 1}`];
        if (p) {
          targetEv.photo = p;
          targetEv.image = p;
        }
      }
    });
  }

  // Force re-render state trigger
  const [, setRenderTrigger] = useState(0);
  const [initialSlide, setInitialSlide] = useState(0);

  // ALWAYS start at CLOSED_GATE in demo mode so user experiences the grand gate entrance first!
  // "when user click on this then it all will start"
  const [lifecycleState, setLifecycleState] = useState(() => {
    return isDemo ? LIFECYCLE.CLOSED_GATE : LIFECYCLE.PRELOADER;
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const audioRef = useRef(null);
  const mainRef = useRef(null);

  // 1. Audio setup, custom data injection and session check
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleMessage = (e) => {
      if (e.data?.type === 'INK_IVORY_FOCUS_SECTION') {
        const nextIdx = resolveTemplate01Slide(e.data.payload);
        setInitialSlide(nextIdx);
        setLifecycleState(LIFECYCLE.ENTERED);
        return;
      }
      if (e.data?.type === 'INK_IVORY_CUSTOM_UPDATE') {
        const d = e.data.payload || {};
        if (d.names) weddingData.couple.names = d.names;
        if (d.date) weddingData.couple.dateDisplay = d.date;
        if (d.time) weddingData.couple.timeDisplay = d.time;
        if (d.city) weddingData.couple.cityDisplay = d.city;
        if (d.venue) weddingData.venue.name = d.venue;
        if (d.photoUrl && !String(d.photoUrl).startsWith('blob:')) weddingData.couple.heroImage = d.photoUrl;
        if (d.photoFit) weddingData.couple.photoFit = d.photoFit;
        if (d.photoPositionX !== undefined) weddingData.couple.photoPositionX = Number(d.photoPositionX);
        if (d.photoPositionY !== undefined) weddingData.couple.photoPositionY = Number(d.photoPositionY);
        if (d.photoScale !== undefined) weddingData.couple.photoScale = Number(d.photoScale);
        if (d.brideParents && weddingData.families?.brideSide) {
          weddingData.families.brideSide.parents = d.brideParents;
        }
        if (d.groomParents && weddingData.families?.groomSide) {
          weddingData.families.groomSide.parents = d.groomParents;
        }
        if (d.events && Array.isArray(d.events) && weddingData.events) {
          d.events.forEach((ev, i) => {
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
              const p = ev.photo || d[`evPhoto${i + 1}`];
              if (p) {
                targetEv.photo = p;
                targetEv.image = p;
              } else if (p === '') {
                targetEv.photo = null;
              }
            }
          });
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

  return (
    <main
      ref={mainRef}
      className="relative w-full h-full min-h-screen bg-[#091321] text-[#F7F0E3] font-manrope selection:bg-[#D6B477] selection:text-[#091321]"
    >
      {/* SECTION 01 — PRELOADER (Clean CSS radial gradient, no image) */}
      {lifecycleState === LIFECYCLE.PRELOADER && (
        <Preloader onComplete={handlePreloaderComplete} />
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
