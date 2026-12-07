'use client';

import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { birthdayData } from '@/data/birthdayData';
import { BirthdayOpening } from '@/components/birthday/BirthdayOpening';
import { BirthdayHeader } from '@/components/birthday/BirthdayHeader';
import { BirthdayHero } from '@/components/birthday/BirthdayHero';
import { BirthdayHighlights } from '@/components/birthday/BirthdayHighlights';
import { MyWish } from '@/components/birthday/MyWish';
import { MemoriesGallery } from '@/components/birthday/MemoriesGallery';
import { BirthdayLetter } from '@/components/birthday/BirthdayLetter';
import { BirthdaySurprise } from '@/components/birthday/BirthdaySurprise';
import { FinalCelebration } from '@/components/birthday/FinalCelebration';
import { FloatingBalloons } from '@/components/common/FloatingBalloons';
import { GoldenParticles } from '@/components/common/GoldenParticles';
import { suppressStudioReverseSync, useStudioScrollSync } from '@/lib/studio/studioSync';
import { parseCoupleNames } from '@/utils/coupleNames';

export default function BirthdayPage() {
  const [data, setData] = useState(() => JSON.parse(JSON.stringify(birthdayData)));
  const [showOpening, setShowOpening] = useState(true);
  const [isStudio, setIsStudio] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');

  const audioRef = useRef(null);

  useStudioScrollSync(
    isStudio && !showOpening,
    [
      { id: 'hero', section: 'photo' },
      { id: 'wish', section: 'wish' },
      ...Array.from({ length: data?.memories?.length || 4 }, (_, i) => ({
        id: `memory-${i}`,
        section: 'memory',
        itemIndex: i,
      })),
      { id: 'note', section: 'letter' },
      { id: 'surprise', section: 'words' },
    ],
    [isStudio, showOpening, data?.memories?.length]
  );

  // Sync initial query params & demo mode
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    if (params.get('studio') === '1') {
      setIsStudio(true);
    }
    if (params.get('studio') === '1' || params.get('skipOpening') === 'true') {
      setShowOpening(false);
    }

    if (params.get('firstName') !== null || params.get('secondName') !== null) {
      setData((prev) => ({
        ...prev,
        recipientName: params.get('firstName') ?? prev.recipientName,
        senderName: params.get('secondName') ?? prev.senderName,
      }));
    } else if (params.get('names') || params.get('recipientName')) {
      const raw = params.get('names') || params.get('recipientName') || '';
      const parsed = parseCoupleNames(raw, {
        nameJoiner: params.get('nameJoiner'),
        fallbackFirst: birthdayData.recipientName,
        fallbackSecond: birthdayData.senderName,
      });
      setData((prev) => ({
        ...prev,
        senderName: parsed.second,
        recipientName: parsed.first || prev.recipientName,
      }));
    }

    if (params.get('heading')) {
      setData((prev) => ({
        ...prev,
        hero: { ...prev.hero, heading: params.get('heading') },
      }));
    }

    if (params.get('message')) {
      setData((prev) => ({
        ...prev,
        hero: { ...prev.hero, message: params.get('message') },
      }));
    }

    if (params.get('date')) {
      const dt = params.get('date');
      setData((prev) => ({
        ...prev,
        occasionDate: dt,
        date: dt,
      }));
    }

    if (params.get('photoUrl')) {
      const url = params.get('photoUrl');
      setData((prev) => ({
        ...prev,
        hero: { ...prev.hero, profileImage: url },
      }));
    }

    if (params.get('photoPosY')) {
      const y = parseFloat(params.get('photoPosY')) || 50;
      setData((prev) => ({
        ...prev,
        hero: { ...prev.hero, photoPositionY: y },
      }));
    }

    if (params.get('photoPosX')) {
      const x = parseFloat(params.get('photoPosX')) || 50;
      setData((prev) => ({
        ...prev,
        hero: { ...prev.hero, photoPositionX: x },
      }));
    }

    if (params.get('photoFit')) {
      const fit = params.get('photoFit');
      setData((prev) => ({
        ...prev,
        hero: { ...prev.hero, photoFit: fit },
      }));
    }

    if (params.get('photoScale')) {
      const scale = parseFloat(params.get('photoScale')) || 1;
      setData((prev) => ({
        ...prev,
        hero: { ...prev.hero, photoScale: scale },
      }));
    }

    try {
      const stored = sessionStorage.getItem('ink_ivory_custom_birthday');
      if (stored) {
        const parsed = JSON.parse(stored);
        setData((prev) => {
          const next = { ...prev };
          if (parsed.firstName !== undefined || parsed.secondName !== undefined) {
            if (parsed.firstName !== undefined) next.recipientName = parsed.firstName;
            if (parsed.secondName !== undefined) next.senderName = parsed.secondName;
          } else if (parsed.names) {
            const pCouple = parseCoupleNames(parsed.names, {
              nameJoiner: parsed.nameJoiner,
              fallbackFirst: prev.recipientName,
              fallbackSecond: prev.senderName,
            });
            next.recipientName = pCouple.first || next.recipientName;
            next.senderName = pCouple.second;
          }
          if (parsed.headline && next.hero) next.hero.heading = parsed.headline;
          if (parsed.message && next.hero) next.hero.message = parsed.message;
          if (parsed.date) {
            next.occasionDate = parsed.date;
            next.date = parsed.date;
          }
          if (parsed.letterMessage && next.letter) {
            next.letter = {
              ...next.letter,
              paragraphs: [
                `Dear ${next.recipientName},`,
                parsed.letterMessage,
                'Happy Birthday!',
                `With all my love,\n${next.senderName}`,
              ],
            };
          }
          if (parsed.photoUrl && next.hero) next.hero.profileImage = parsed.photoUrl;
          if (parsed.photoPositionY !== undefined && next.hero) next.hero.photoPositionY = parsed.photoPositionY;
          if (parsed.photoPositionX !== undefined && next.hero) next.hero.photoPositionX = parsed.photoPositionX;
          if (parsed.photoFit && next.hero) next.hero.photoFit = parsed.photoFit;
          if (parsed.photoScale !== undefined && next.hero) next.hero.photoScale = parsed.photoScale;
          if (parsed.memories && Array.isArray(parsed.memories) && next.memories) {
            next.memories = next.memories.map((mem, idx) => {
              const incoming = parsed.memories[idx] || {};
              const imgOverride = incoming.image || parsed[`memPhoto${idx + 1}`];
              return {
                ...mem,
                ...(incoming.date ? { date: incoming.date } : {}),
                ...(incoming.caption ? { caption: incoming.caption } : {}),
                ...(imgOverride ? { image: imgOverride } : {}),
              };
            });
          }
          return next;
        });
      }
    } catch (e) {}

    if (params.get('audioSource')) {
      const src = params.get('audioSource');
      setData((prev) => ({
        ...prev,
        music: { ...prev.music, source: src },
      }));
      if (audioRef.current) {
        audioRef.current.src = src;
        audioRef.current.load();
      }
    }

    if (params.get('audioStart') && audioRef.current) {
      audioRef.current.currentTime = parseFloat(params.get('audioStart')) || 0;
    }
  }, []);

  // Listen for Live Studio postMessage updates
  useEffect(() => {
    const handleMessage = (e) => {
      if (!e.data) return;
      if (e.data.action === 'pauseAudio') {
        if (audioRef.current) audioRef.current.pause();
        setMusicPlaying(false);
        return;
      }
      if (e.data.action === 'resumeAudio') {
        const t = Number(e.data.currentTime);
        const a = audioRef.current;
        if (a) {
          if (Number.isFinite(t) && t > 0 && a.paused) {
            try { a.currentTime = t; } catch {}
          }
          a.play().then(() => setMusicPlaying(true)).catch(() => {});
        }
        return;
      }
      if (e.data.type === 'INK_IVORY_FOCUS_SECTION') {
        suppressStudioReverseSync(950);
        const payload = e.data.payload || {};
        setShowOpening(false);
        const sec = payload.section || 'hero';
        setTimeout(() => {
          let targetId = 'hero';
          if (sec === 'memory') {
            targetId = `memory-${typeof payload.itemIndex === 'number' ? payload.itemIndex : 0}`;
          } else if (sec === 'letter') {
            targetId = 'note';
          } else {
            targetId = 'hero';
          }
          const el = document.getElementById(targetId) || document.getElementById('hero');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 80);
        return;
      }
      if (e.data.type !== 'INK_IVORY_CUSTOM_UPDATE') return;
      const p = e.data.payload || {};

      setData((prev) => {
        const next = { ...prev };
        if (p.firstName !== undefined || p.secondName !== undefined) {
          if (p.firstName !== undefined) next.recipientName = p.firstName;
          if (p.secondName !== undefined) next.senderName = p.secondName;
        } else if (p.names) {
          const pCouple = parseCoupleNames(p.names, {
            nameJoiner: p.nameJoiner,
            fallbackFirst: prev.recipientName,
            fallbackSecond: prev.senderName,
          });
          next.recipientName = pCouple.first || next.recipientName;
          next.senderName = pCouple.second;
        }
        if (p.headline) {
          next.hero = { ...next.hero, heading: p.headline };
        }
        if (p.message) {
          next.hero = { ...next.hero, message: p.message };
        }
        if (p.date) {
          next.occasionDate = p.date;
          next.date = p.date;
        }
        if (p.photoUrl && next.hero) {
          next.hero = { ...next.hero, profileImage: p.photoUrl };
        }
        if (p.photoPositionY !== undefined && next.hero) {
          next.hero = { ...next.hero, photoPositionY: p.photoPositionY };
        }
        if (p.photoPositionX !== undefined && next.hero) {
          next.hero = { ...next.hero, photoPositionX: p.photoPositionX };
        }
        if (p.photoFit && next.hero) {
          next.hero = { ...next.hero, photoFit: p.photoFit };
        }
        if (p.photoScale !== undefined && next.hero) {
          next.hero = { ...next.hero, photoScale: p.photoScale };
        }
        if (p.memories && Array.isArray(p.memories) && next.memories) {
          next.memories = next.memories.map((mem, idx) => {
            const incoming = p.memories[idx] || {};
            const hasExplicitImg = incoming.image !== undefined || p[`memPhoto${idx + 1}`] !== undefined;
            const imgVal = incoming.image !== undefined ? incoming.image : p[`memPhoto${idx + 1}`];
            const fallbackImg = birthdayData.memories?.[idx]?.image || mem.image;
            return {
              ...mem,
              ...(incoming.date ? { date: incoming.date } : {}),
              ...(incoming.caption ? { caption: incoming.caption } : {}),
              ...(hasExplicitImg ? { image: imgVal || fallbackImg } : {}),
            };
          });
        }
        if (p.letterMessage) {
          next.letter = {
            ...next.letter,
            paragraphs: [
              `Dear ${next.recipientName},`,
              p.letterMessage,
              'Happy Birthday!',
              `With all my love,\n${next.senderName}`,
            ],
          };
        }
        if (p.audioSource && audioRef.current) {
          if (!audioRef.current.src.endsWith(p.audioSource)) {
            audioRef.current.src = p.audioSource;
            audioRef.current.load();
            if (musicPlaying) {
              audioRef.current.play().catch(() => {});
            }
          }
        }
        if (p.audioStartTime !== undefined && audioRef.current) {
          audioRef.current.currentTime = parseFloat(p.audioStartTime);
        }
        return next;
      });
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [musicPlaying]);

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (musicPlaying) {
      audioRef.current.pause();
      setMusicPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => {});
    }
  };

  const handleOpenExperience = () => {
    setShowOpening(false);
    if (audioRef.current) {
      audioRef.current
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => {});
    }
  };

  const handleSkipOpening = () => {
    setShowOpening(false);
  };

  const handleScrollTo = (id) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen bg-[#FFF3EE] text-[#51363A] overflow-x-hidden selection:bg-[#F4CFCA] selection:text-[#681C2C] no-scrollbar">
      {/* Background Audio */}
      <audio
        ref={audioRef}
        src={data.music.source || '/audio/happy-birthday.mp3'}
        loop
        preload="auto"
      />

      {/* Opening Intro Gate */}
      <AnimatePresence>
        {showOpening && (
          <BirthdayOpening
            recipientName={data.recipientName}
            onOpen={handleOpenExperience}
            onSkip={handleSkipOpening}
          />
        )}
      </AnimatePresence>

      {/* Persistent Ambient Particles & Balloons */}
      <GoldenParticles />
      <FloatingBalloons count={7} />

      {/* Navigation Header */}
      <BirthdayHeader
        isPlaying={musicPlaying}
        onToggleMusic={toggleMusic}
        activeSection={activeSection}
        onNavigate={handleScrollTo}
      />

      {/* Section 02: Main Birthday Hero */}
      <BirthdayHero
        recipientName={data.recipientName}
        senderName={data.senderName}
        date={data.occasionDate || data.date}
        heading={data.hero.heading}
        message={data.hero.message}
        buttonText={data.hero.buttonText}
        backgroundImage={data.hero.backgroundImage}
        profileImage={data.hero.profileImage}
        photoPositionY={data.hero.photoPositionY}
        photoPositionX={data.hero.photoPositionX}
        photoFit={data.hero.photoFit}
        photoScale={data.hero.photoScale}
        cakeImage={data.hero.cakeImage}
        teddyImage={data.hero.teddyImage}
        onOpenSurprise={() => handleScrollTo('surprise')}
      />

      {/* Section 03: Birthday Highlights Strip */}
      <BirthdayHighlights
        highlights={data.highlights}
        onSelectSection={handleScrollTo}
      />

      {/* Section 04: My Wish */}
      <MyWish
        heading={data.wish.heading}
        subtitle={data.wish.subtitle}
        paragraphs={data.wish.paragraphs}
        recipientName={data.recipientName}
        senderName={data.senderName}
      />

      {/* Section 05: Our Memories */}
      <MemoriesGallery
        heading={data.memories.heading || 'Our Memories ♡'}
        subtitle={data.memories.subtitle}
        memories={data.memories}
      />

      {/* Section 06: A Little Note */}
      <BirthdayLetter
        heading={data.letter.heading}
        prompt={data.letter.prompt}
        date={data.occasionDate || data.date}
        paragraphs={data.letter.paragraphs}
        recipientName={data.recipientName}
        senderName={data.senderName}
      />

      {/* Section 07: Birthday Surprise */}
      <BirthdaySurprise
        heading={data.surprise.heading}
        subtext={data.surprise.subtext}
        buttonText={data.surprise.buttonText}
        surpriseHeading={data.surprise.surpriseHeading}
        surpriseMessage={data.surprise.surpriseMessage}
        recipientName={data.recipientName}
        senderName={data.senderName}
      />

      {/* Section 08: Final Celebration */}
      <FinalCelebration
        heading={data.finalCelebration.heading}
        quote={data.finalCelebration.quote}
        senderName={data.senderName}
        recipientName={data.recipientName}
        onReplay={() => {
          setShowOpening(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
