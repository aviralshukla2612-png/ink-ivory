'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import LotusStoryInvitation, {
  DEFAULT_LOTUS_SCENE_IMAGES,
  LotusCustomState,
  LotusEventItem,
  LotusFocusCommand,
} from '@/components/template10/LotusStoryInvitation';
import { parseCoupleNames } from '@/utils/coupleNames';

const DEFAULT_LOTUS_EVENTS: LotusEventItem[] = [
  {
    name: 'Haldi',
    icon: 'haldi',
    date: '25 Nov 2026',
    time: 'at 10:00 am',
    venue: 'At our residence',
    photo: DEFAULT_LOTUS_SCENE_IMAGES.haldi,
    color: '#7a5a3a',
  },
  {
    name: 'Mehndi',
    icon: 'mehendi',
    date: '25 Nov 2026',
    time: 'at 06:00 pm',
    venue: 'At our residence',
    photo: DEFAULT_LOTUS_SCENE_IMAGES.mehndi,
    color: '#1f6b44',
  },
  {
    name: 'Sangeet',
    icon: 'sangeet',
    date: '25 Nov 2026',
    time: 'at 09:00 pm',
    venue: 'At our residence',
    photo: DEFAULT_LOTUS_SCENE_IMAGES.sangeet,
    color: '#4a3322',
  },
  {
    name: 'Baraat',
    icon: 'baraat',
    date: '26 Nov 2026',
    time: 'at 09:00 am',
    venue: 'From our residence',
    photo: DEFAULT_LOTUS_SCENE_IMAGES.baraat,
    color: '#c7324a',
  },
  {
    name: 'Wedding',
    icon: 'wedding',
    date: '26 Nov 2026',
    time: 'at 12:00 pm',
    venue: 'AGP GRAND HOTEL',
    photo: DEFAULT_LOTUS_SCENE_IMAGES.wedding,
    color: '#c7324a',
  },
  {
    name: 'Reception',
    icon: 'reception',
    date: '26 Nov 2026',
    time: 'at 12:00 pm',
    venue: 'AGP GRAND HOTEL',
    photo: DEFAULT_LOTUS_SCENE_IMAGES.reception,
    color: '#c7324a',
  },
];

const DEFAULT_AUDIO = '/audio/din-shagna-da.mp3';
const DEFAULT_SONG_TITLE = 'Din Shagna Da — Jasleen Royal (Phillauri)';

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

function buildInitialState(searchParams: URLSearchParams): LotusCustomState {
  const isDemo = searchParams.get('mode') === 'demo';
  const isStudio = searchParams.get('studio') === '1';
  const isPublished = searchParams.get('published') === 'true';

  // Clean isolation: in pure Live Demo mode, ignore stale sessionStorage edits
  let sessionCustom: Record<string, any> = {};
  if (typeof window !== 'undefined' && (isStudio || (!isDemo && !isPublished))) {
    try {
      const raw =
        sessionStorage.getItem('ink_ivory_custom_template-10') ||
        sessionStorage.getItem('youaremine_custom_template-10');
      if (raw) sessionCustom = JSON.parse(raw);
    } catch {}
  }

  const pickStr = (qKeys: string[], sessionVal: any, fallback: string) => {
    for (const key of qKeys) {
      const qVal = searchParams.get(key);
      if (qVal !== null) return qVal;
    }
    if (sessionVal !== undefined && sessionVal !== null) return String(sessionVal);
    return fallback;
  };

  const qFirst = searchParams.get('firstName') ?? searchParams.get('groom');
  const qSecond = searchParams.get('secondName') ?? searchParams.get('bride');
  const qJoiner = searchParams.get('nameJoiner');
  const qNames = searchParams.get('names');

  const parsedCouple = parseCoupleNames(qNames || sessionCustom.names || 'Rahul Weds Soniya', {
    firstName: qFirst !== null ? qFirst : sessionCustom.firstName,
    secondName: qSecond !== null ? qSecond : sessionCustom.secondName,
    nameJoiner: qJoiner !== null ? qJoiner : sessionCustom.nameJoiner,
    fallbackFirst: 'Rahul',
    fallbackSecond: 'Soniya',
    defaultJoiner: 'Weds',
  });

  const mainDate = pickStr(['date'], sessionCustom.date, '26 Nov 2026');
  const mainTime = pickStr(['time'], sessionCustom.time, 'at 12:00 pm');
  const mainVenue = pickStr(['venue'], sessionCustom.venue, 'AGP GRAND HOTEL');
  const mainCity = pickStr(['city'], sessionCustom.city, '');

  let events: LotusEventItem[] = DEFAULT_LOTUS_EVENTS.map((ev) => ({ ...ev }));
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
      const base = DEFAULT_LOTUS_EVENTS[idx] || DEFAULT_LOTUS_EVENTS[DEFAULT_LOTUS_EVENTS.length - 1];
      const qPhoto = searchParams.get(`evPhoto${idx + 1}`);
      const sessionPhoto = sessionCustom[`evPhoto${idx + 1}`];
      return {
        name: ev?.name ?? base.name,
        icon: ev?.icon ?? base.icon,
        date: ev?.date ?? mainDate ?? base.date,
        time: ev?.time ?? base.time,
        venue: ev?.venue ?? mainVenue ?? base.venue,
        photo: qPhoto || ev?.photo || sessionPhoto || base.photo,
        color: ev?.color || base.color,
      };
    });
  } else {
    events = events.map((base, idx) => {
      const qPhoto = searchParams.get(`evPhoto${idx + 1}`);
      const sessionPhoto = sessionCustom[`evPhoto${idx + 1}`];
      return {
        ...base,
        photo: qPhoto || sessionPhoto || base.photo,
      };
    });
  }

  const audioSource =
    searchParams.get('audioSource') ||
    searchParams.get('songUrl') ||
    sessionCustom.audioSource ||
    DEFAULT_AUDIO;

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

  return {
    firstName: parsedCouple.first,
    secondName: parsedCouple.second,
    nameJoiner: parsedCouple.joiner || 'Weds',
    names: parsedCouple.second
      ? `${parsedCouple.first} & ${parsedCouple.second}`
      : parsedCouple.first,
    cardLanguage: pickStr(['cardLanguage'], sessionCustom.cardLanguage, 'en'),
    eyebrow: pickStr(['eyebrow', 'sanskrit'], sessionCustom.eyebrow, '॥ श्री गणेशाय नमः ॥'),
    groomParents: pickStr(
      ['groomParents'],
      sessionCustom.groomParents,
      'S/o : Smt. Sarita Devi & Shri. Rajesh Singh'
    ),
    brideParents: pickStr(
      ['brideParents'],
      sessionCustom.brideParents,
      'D/o : Smt. Vinita Devi & Shri. Satyam Singh'
    ),
    closingHeading: pickStr(['closingHeading'], sessionCustom.closingHeading, ''),
    closingNote: pickStr(['closingNote', 'blessing'], sessionCustom.closingNote, 'With love & blessings'),
    date: mainDate,
    time: mainTime,
    venue: mainVenue,
    city: mainCity,
    rsvp: pickStr(['rsvp'], sessionCustom.rsvp, ''),
    sceneImg1: pickStr(['sceneImg1'], sessionCustom.sceneImg1, DEFAULT_LOTUS_SCENE_IMAGES.ganesh),
    sceneImg2: pickStr(
      ['sceneImg2', 'photoUrl'],
      sessionCustom.sceneImg2 || sessionCustom.photoUrl,
      DEFAULT_LOTUS_SCENE_IMAGES.couple
    ),
    sceneImg9: pickStr(
      ['sceneImg9', 'endPhoto'],
      sessionCustom.sceneImg9 || sessionCustom.endPhoto,
      DEFAULT_LOTUS_SCENE_IMAGES.final
    ),
    events,
    audioSource,
    songTitle: pickStr(['songTitle'], sessionCustom.songTitle, DEFAULT_SONG_TITLE),
    audioStartTime: Number.isFinite(startRaw) && startRaw >= 0 ? startRaw : 0,
    audioEndTime: Number.isFinite(endRaw) && endRaw > 0 ? endRaw : 0,
    audioClipDuration: Number.isFinite(durRaw) && durRaw > 0 ? durRaw : 0,
  };
}

function Template10Inner() {
  const searchParams = useSearchParams();
  const [custom, setCustom] = useState<LotusCustomState>(() => buildInitialState(searchParams));
  const [focusCommand, setFocusCommand] = useState<LotusFocusCommand | null>(() => {
    const qSlide = searchParams.get('slide') ?? searchParams.get('scene');
    if (qSlide !== null && qSlide !== '') {
      const n = Number(qSlide);
      if (Number.isInteger(n) && n >= 0) return { sceneIndex: n, nonce: 0, pauseForEdit: false };
    }
    return null;
  });
  const [navCommand, setNavCommand] = useState<{ dir: 'prev' | 'next'; nonce: number } | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userWantedSoundRef = useRef(false);
  const focusNonceRef = useRef(1);
  const eventsLenRef = useRef(custom.events.length);
  eventsLenRef.current = custom.events.length;

  const viewParam = searchParams.get('view') || '';
  const isStudio = searchParams.get('studio') === '1';
  const autoAdvance = searchParams.get('auto') !== 'false' && !isStudio;
  const viewMode: 'phone' | 'laptop' | 'auto' =
    viewParam === 'phone' ? 'phone' : viewParam === 'laptop' ? 'laptop' : 'auto';

  // Announce readiness to LiveDemoModal / Embed audio handover
  useEffect(() => {
    try {
      const targetOrigin = window.location.origin && window.location.origin !== 'null' ? window.location.origin : '*';
      window.parent?.postMessage({ type: 'INK_IVORY_CHILD_FRAME_READY' }, targetOrigin);
    } catch {}
  }, []);

  // Reload & swap audio cleanly whenever custom.audioSource changes
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const nextSrc = custom.audioSource || DEFAULT_AUDIO;
    const startSec = Math.max(0, Number(custom.audioStartTime) || 0);
    const hasClip =
      custom.audioEndTime > startSec || Number(custom.audioClipDuration) > 0;

    el.loop = !hasClip;
    const currentAttr = el.getAttribute('src') || '';
    if (currentAttr !== nextSrc) {
      const wasPlaying = !el.paused && !el.muted;
      el.setAttribute('src', nextSrc);
      el.load();
      if (startSec > 0) seekSafely(el, startSec);
      if (wasPlaying || userWantedSoundRef.current) {
        el.muted = false;
        el.play()
          .then(() => {
            setIsMuted(false);
            setIsAudioPlaying(true);
          })
          .catch(() => {});
      }
    }
  }, [custom.audioSource, custom.audioStartTime, custom.audioEndTime, custom.audioClipDuration]);

  // Enforce clip window looping (Instagram-style trimmer)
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
    const onPlay = () => setIsAudioPlaying(true);
    const onPause = () => setIsAudioPlaying(false);

    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    return () => {
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
    };
  }, [custom.audioStartTime, custom.audioEndTime, custom.audioClipDuration]);

  const unlockAudio = useCallback(() => {
    if (isStudio) return;
    const el = audioRef.current;
    if (!el || userWantedSoundRef.current) return;
    userWantedSoundRef.current = true;
    const startSec = Math.max(0, Number(custom.audioStartTime) || 0);
    if (el.paused) {
      if (startSec > 0 && el.currentTime < startSec) seekSafely(el, startSec);
      el.muted = false;
      el.volume = 0.78;
      setIsMuted(false);
      el.play()
        .then(() => setIsAudioPlaying(true))
        .catch(() => {
          userWantedSoundRef.current = false;
        });
    }
  }, [isStudio, custom.audioStartTime]);

  const toggleAudio = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    const startSec = Math.max(0, Number(custom.audioStartTime) || 0);
    if (el.paused || el.muted) {
      userWantedSoundRef.current = true;
      if (startSec > 0 && el.currentTime < startSec) seekSafely(el, startSec);
      el.muted = false;
      el.volume = 0.78;
      setIsMuted(false);
      el.play()
        .then(() => setIsAudioPlaying(true))
        .catch(() => {});
    } else {
      userWantedSoundRef.current = false;
      el.muted = true;
      el.pause();
      setIsMuted(true);
      setIsAudioPlaying(false);
    }
  }, [custom.audioStartTime]);

  // Listen for Studio postMessage live updates, focus jumps, and LiveDemoModal audio controls
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (window.location.origin && window.location.origin !== 'null' && event.origin !== window.location.origin) {
        return;
      }
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.action === 'pauseAudio') {
        const el = audioRef.current;
        if (el) {
          el.pause();
          el.muted = true;
        }
        setIsMuted(true);
        setIsAudioPlaying(false);
        return;
      }

      if (data.action === 'resumeAudio') {
        const el = audioRef.current;
        if (!el) return;
        const t = Number(data.currentTime);
        if (Number.isFinite(t) && t > 0 && Math.abs((el.currentTime || 0) - t) > 0.8) {
          seekSafely(el, t);
        }
        userWantedSoundRef.current = true;
        el.muted = false;
        el.volume = 0.78;
        setIsMuted(false);
        el.play()
          .then(() => setIsAudioPlaying(true))
          .catch(() => {});
        return;
      }

      if (data.action === 'nextSlide') {
        setNavCommand({ dir: 'next', nonce: Date.now() });
        return;
      }
      if (data.action === 'prevSlide') {
        setNavCommand({ dir: 'prev', nonce: Date.now() });
        return;
      }

      if (data.type === 'INK_IVORY_FOCUS_SECTION') {
        const payload = data.payload || {};
        const sec = String(payload.section || data.section || '').toLowerCase();
        const evCount = eventsLenRef.current;
        let targetScene: number | null = null;

        if (sec === 'ganesh' || sec === 'sceneimg1' || sec === 'eyebrow' || sec === 'sanskrit') {
          targetScene = 0;
        } else if (
          sec === 'hero' ||
          sec === 'names' ||
          sec === 'couple' ||
          sec === 'family' ||
          sec === 'sceneimg2' ||
          sec === 'photo'
        ) {
          targetScene = 1;
        } else if (sec === 'event' || sec === 'events' || sec === 'when_where') {
          const idx = typeof payload.eventIndex === 'number' && payload.eventIndex >= 0 ? payload.eventIndex : 0;
          targetScene = Math.min(2 + idx, 2 + Math.max(0, evCount - 1));
        } else if (
          sec === 'closing' ||
          sec === 'words' ||
          sec === 'sceneimg9' ||
          sec === 'endphoto' ||
          sec === 'music'
        ) {
          targetScene = 2 + evCount;
        } else if (sec.startsWith('evphoto')) {
          const n = parseInt(sec.replace('evphoto', ''), 10);
          if (Number.isFinite(n) && n >= 1) {
            targetScene = Math.min(2 + (n - 1), 2 + Math.max(0, evCount - 1));
          }
        }

        if (targetScene !== null) {
          focusNonceRef.current += 1;
          setFocusCommand({
            sceneIndex: targetScene,
            nonce: focusNonceRef.current,
            pauseForEdit: true,
          });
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
            fallbackFirst: prev.firstName || 'Rahul',
            fallbackSecond: prev.secondName || 'Soniya',
            defaultJoiner: 'Weds',
          });

          const nextEvents =
            Array.isArray(p.events) && p.events.length > 0
              ? p.events.map((ev: any, idx: number) => {
                  const base =
                    prev.events[idx] ||
                    DEFAULT_LOTUS_EVENTS[idx] ||
                    DEFAULT_LOTUS_EVENTS[DEFAULT_LOTUS_EVENTS.length - 1];
                  const explicitEvPhoto = p[`evPhoto${idx + 1}`];
                  return {
                    name: ev?.name !== undefined ? String(ev.name) : base.name,
                    icon: ev?.icon ?? base.icon,
                    date: ev?.date !== undefined ? String(ev.date) : base.date,
                    time: ev?.time !== undefined ? String(ev.time) : base.time,
                    venue: ev?.venue !== undefined ? String(ev.venue) : base.venue,
                    photo:
                      ev?.photo !== undefined
                        ? String(ev.photo || '') || (DEFAULT_LOTUS_EVENTS[idx]?.photo ?? base.photo)
                        : explicitEvPhoto !== undefined
                          ? String(explicitEvPhoto || '') || (DEFAULT_LOTUS_EVENTS[idx]?.photo ?? base.photo)
                          : base.photo,
                    color: ev?.color || base.color,
                  };
                })
              : prev.events.map((ev, idx) => {
                  const explicitEvPhoto = p[`evPhoto${idx + 1}`];
                  if (explicitEvPhoto !== undefined) {
                    return {
                      ...ev,
                      photo:
                        String(explicitEvPhoto || '') ||
                        DEFAULT_LOTUS_EVENTS[idx]?.photo ||
                        ev.photo,
                    };
                  }
                  return ev;
                });

          const nextScene1 =
            p.sceneImg1 !== undefined
              ? String(p.sceneImg1 || '') || DEFAULT_LOTUS_SCENE_IMAGES.ganesh
              : prev.sceneImg1;
          const nextScene2 =
            p.sceneImg2 !== undefined
              ? String(p.sceneImg2 || '') || DEFAULT_LOTUS_SCENE_IMAGES.couple
              : p.photoUrl !== undefined
                ? String(p.photoUrl || '') || DEFAULT_LOTUS_SCENE_IMAGES.couple
                : prev.sceneImg2;
          const nextScene9 =
            p.sceneImg9 !== undefined
              ? String(p.sceneImg9 || '') || DEFAULT_LOTUS_SCENE_IMAGES.final
              : p.endPhoto !== undefined
                ? String(p.endPhoto || '') || DEFAULT_LOTUS_SCENE_IMAGES.final
                : prev.sceneImg9;

          return {
            ...prev,
            firstName: parsedCouple.first,
            secondName: parsedCouple.second,
            nameJoiner: parsedCouple.joiner || 'Weds',
            names: parsedCouple.second
              ? `${parsedCouple.first} & ${parsedCouple.second}`
              : parsedCouple.first,
            cardLanguage: p.cardLanguage !== undefined ? String(p.cardLanguage) : prev.cardLanguage,
            eyebrow: p.eyebrow !== undefined ? String(p.eyebrow) : prev.eyebrow,
            groomParents: p.groomParents !== undefined ? String(p.groomParents) : prev.groomParents,
            brideParents: p.brideParents !== undefined ? String(p.brideParents) : prev.brideParents,
            closingHeading:
              p.closingHeading !== undefined ? String(p.closingHeading) : prev.closingHeading,
            closingNote: p.closingNote !== undefined ? String(p.closingNote) : prev.closingNote,
            date: p.date !== undefined ? String(p.date) : prev.date,
            time: p.time !== undefined ? String(p.time) : prev.time,
            venue: p.venue !== undefined ? String(p.venue) : prev.venue,
            city: p.city !== undefined ? String(p.city) : prev.city,
            rsvp: p.rsvp !== undefined ? String(p.rsvp) : prev.rsvp,
            sceneImg1: nextScene1,
            sceneImg2: nextScene2,
            sceneImg9: nextScene9,
            events: nextEvents,
            audioSource:
              p.audioSource !== undefined ? String(p.audioSource || DEFAULT_AUDIO) : prev.audioSource,
            songTitle: p.songTitle !== undefined ? String(p.songTitle) : prev.songTitle,
            audioStartTime:
              p.audioStartTime !== undefined ? Number(p.audioStartTime) || 0 : prev.audioStartTime,
            audioEndTime:
              p.audioEndTime !== undefined ? Number(p.audioEndTime) || 0 : prev.audioEndTime,
            audioClipDuration:
              p.audioClipDuration !== undefined
                ? Number(p.audioClipDuration) || 0
                : prev.audioClipDuration,
          };
        });
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const handleSceneChange = useCallback(
    (
      sceneIdx: number,
      _total: number,
      kind: 'ganesh' | 'couple' | 'event' | 'closing',
      eventIdx?: number
    ) => {
      if (typeof window === 'undefined' || !window.parent || window.parent === window) return;
      try {
        const payload =
          kind === 'event'
            ? { section: 'event', eventIndex: eventIdx ?? 0, slideIndex: sceneIdx }
            : kind === 'ganesh'
              ? { section: 'names', slideIndex: sceneIdx }
              : kind === 'couple'
                ? { section: 'names', slideIndex: sceneIdx }
                : { section: 'words', slideIndex: sceneIdx };
        const targetOrigin = window.location.origin && window.location.origin !== 'null' ? window.location.origin : '*';
        window.parent.postMessage(
          { type: 'INK_IVORY_PREVIEW_ACTIVE_SECTION', payload },
          targetOrigin
        );
      } catch {}
    },
    []
  );

  return (
    <>
      <audio
        ref={audioRef}
        src={custom.audioSource || DEFAULT_AUDIO}
        loop
        preload="auto"
        className="hidden"
      />
      <LotusStoryInvitation
        custom={custom}
        isStudio={isStudio}
        autoAdvance={autoAdvance}
        viewMode={viewMode}
        focusCommand={focusCommand}
        navCommand={navCommand}
        isMuted={isMuted}
        isAudioPlaying={isAudioPlaying}
        onUnlockAudio={unlockAudio}
        onToggleAudio={toggleAudio}
        onSceneChange={handleSceneChange}
      />
    </>
  );
}

export default function Template10Page() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 bg-[#120b08] flex items-center justify-center text-[#f1dba4] font-serif text-sm tracking-widest uppercase">
          Opening Royal Lotus Invitation...
        </div>
      }
    >
      <Template10Inner />
    </Suspense>
  );
}
