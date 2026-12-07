'use client';

import React, { useState, useRef, useEffect } from 'react';
import { valentineData } from '@/data/valentineData';
import { ValentineHeader } from '@/components/valentine/ValentineHeader';
import { OpeningExperience } from '@/components/valentine/OpeningExperience';
import { ProposalSection } from '@/components/valentine/ProposalSection';
import { YesCelebration } from '@/components/valentine/YesCelebration';
import { OurStory } from '@/components/valentine/OurStory';
import { LoveLetter } from '@/components/valentine/LoveLetter';
import { MemoryGallery } from '@/components/valentine/MemoryGallery';
import { WhyYou } from '@/components/valentine/WhyYou';
import { FinalCelebration } from '@/components/valentine/FinalCelebration';
import { HeartParticles } from '@/components/common/HeartParticles';
import { RosePetals } from '@/components/common/RosePetals';
import { AnimatePresence } from 'framer-motion';
import { suppressStudioReverseSync, useStudioScrollSync } from '@/lib/studio/studioSync';
import { parseCoupleNames } from '@/utils/coupleNames';

export default function ValentinePage() {
  const [data, setData] = useState(() => {
    // Clone valentineData for local reactivity
    return JSON.parse(JSON.stringify(valentineData));
  });

  const [showOpening, setShowOpening] = useState(true);
  const [isStudio, setIsStudio] = useState(false);
  const [hasAccepted, setHasAccepted] = useState(false);
  const [showCelebrationModal, setShowCelebrationModal] = useState(false);
  const [triggerHeartExplosion, setTriggerHeartExplosion] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const audioRef = useRef(null);
  const proposalRef = useRef(null);

  useStudioScrollSync(
    isStudio && !showOpening,
    [
      { id: 'proposal-hero', section: 'names' },
      ...Array.from({ length: data?.story?.length || 5 }, (_, i) => ({
        id: `story-${i}`,
        section: 'story',
        itemIndex: i,
      })),
      { id: 'love-letter', section: 'letter' },
      ...Array.from({ length: data?.gallery?.length || 6 }, (_, i) => ({
        id: `gallery-${i}`,
        section: 'gallery',
        itemIndex: i,
      })),
      { id: 'why-you', section: 'words' },
    ],
    [isStudio, showOpening, data?.story?.length, data?.gallery?.length]
  );

  // Check URL params on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      // Skip opening only in Studio editor preview or explicit skipOpening flag (Live Demo plays opening animation!)
      if (urlParams.get('studio') === '1') {
        setIsStudio(true);
      }
      if (urlParams.get('studio') === '1' || urlParams.get('skipOpening') === 'true') {
        setShowOpening(false);
      }
      if (urlParams.get('firstName') !== null || urlParams.get('secondName') !== null || urlParams.get('nameJoiner') !== null) {
        const jFromNames = urlParams.get('names')
          ? parseCoupleNames(urlParams.get('names'), { nameJoiner: urlParams.get('nameJoiner') }).joiner
          : undefined;
        setData((prev) => ({
          ...prev,
          senderName: urlParams.get('firstName') ?? prev.senderName,
          recipientName: urlParams.get('secondName') ?? prev.recipientName,
          ...(urlParams.get('nameJoiner') !== null || jFromNames
            ? { nameJoiner: urlParams.get('nameJoiner') || jFromNames || prev.nameJoiner }
            : {}),
        }));
      } else if (urlParams.get('recipientName') || urlParams.get('names')) {
        const rawNames = urlParams.get('recipientName') || urlParams.get('names') || '';
        const parsed = parseCoupleNames(rawNames, {
          nameJoiner: urlParams.get('nameJoiner'),
          fallbackFirst: valentineData.senderName,
          fallbackSecond: valentineData.recipientName,
        });
        setData((prev) => ({
          ...prev,
          senderName: parsed.first || prev.senderName,
          recipientName: parsed.second,
          nameJoiner: parsed.joiner || prev.nameJoiner,
        }));
      }
      if (urlParams.get('date')) {
        const d = urlParams.get('date');
        setData((prev) => ({
          ...prev,
          date: d,
          letter: { ...prev.letter, date: d },
        }));
      }
      // Check stored custom values
      try {
        const stored = sessionStorage.getItem('ink_ivory_custom_valentine');
        if (stored) {
          const parsed = JSON.parse(stored);
          setData((prev) => {
            const next = { ...prev };
            if (parsed.firstName !== undefined || parsed.secondName !== undefined || parsed.nameJoiner !== undefined) {
              if (parsed.firstName !== undefined) next.senderName = parsed.firstName;
              if (parsed.secondName !== undefined) next.recipientName = parsed.secondName;
              if (parsed.nameJoiner !== undefined) next.nameJoiner = parsed.nameJoiner;
            } else if (parsed.names) {
              const pCouple = parseCoupleNames(parsed.names, {
                nameJoiner: parsed.nameJoiner,
                fallbackFirst: prev.senderName,
                fallbackSecond: prev.recipientName,
              });
              next.senderName = pCouple.first || next.senderName;
              next.recipientName = pCouple.second;
              next.nameJoiner = pCouple.joiner || next.nameJoiner;
            }
            if (parsed.date) {
              next.date = parsed.date;
              if (next.letter) next.letter.date = parsed.date;
              if (next.story && next.story[4]) next.story[4].date = parsed.date;
            }
            if (parsed.headline && next.proposal) next.proposal.heading = parsed.headline;
            if (parsed.message && next.proposal) next.proposal.subheading = parsed.message;
            if (parsed.letterMessage && next.letter) next.letter.paragraphs = [parsed.letterMessage];
            if (parsed.story && Array.isArray(parsed.story) && next.story) {
              next.story = next.story.map((st, idx) => {
                const incoming = parsed.story[idx] || {};
                const imgOverride = incoming.image || parsed[`storyImg${idx + 1}`];
                return {
                  ...st,
                  ...(incoming.title ? { title: incoming.title } : {}),
                  ...(incoming.date ? { date: incoming.date } : {}),
                  ...(incoming.description ? { description: incoming.description } : {}),
                  ...(imgOverride ? { image: imgOverride } : {}),
                };
              });
            }
            if (next.gallery) {
              next.gallery = next.gallery.map((g, idx) =>
                parsed[`galleryImg${idx + 1}`] ? { ...g, image: parsed[`galleryImg${idx + 1}`] } : g
              );
            }
            return next;
          });
        }
      } catch (e) { }
      if (urlParams.get('audioSource')) {
        const src = urlParams.get('audioSource');
        setData((prev) => ({
          ...prev,
          music: { ...prev.music, source: src },
        }));
        if (audioRef.current) {
          audioRef.current.src = src;
          audioRef.current.load();
        }
      }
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
          let targetId = 'proposal-hero';
          if (sec === 'story') {
            targetId = `story-${typeof payload.itemIndex === 'number' ? payload.itemIndex : 0}`;
          } else if (sec === 'gallery') {
            targetId = `gallery-${typeof payload.itemIndex === 'number' ? payload.itemIndex : 0}`;
          } else if (sec === 'letter') {
            targetId = 'love-letter';
          } else if (sec === 'photo') {
            targetId = 'story-0';
          }
          const el = document.getElementById(targetId) || document.getElementById('proposal-hero');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 80);
        return;
      }
      if (e.data.type === 'INK_IVORY_CUSTOM_UPDATE') {
        const p = e.data.payload || {};
        setData((prev) => {
          const updated = { ...prev };
          if (p.firstName !== undefined || p.secondName !== undefined || p.nameJoiner !== undefined) {
            if (p.firstName !== undefined) updated.senderName = p.firstName;
            if (p.secondName !== undefined) updated.recipientName = p.secondName;
            if (p.nameJoiner !== undefined) updated.nameJoiner = p.nameJoiner;
          } else if (p.names) {
            const pCouple = parseCoupleNames(p.names, {
              nameJoiner: p.nameJoiner,
              fallbackFirst: prev.senderName,
              fallbackSecond: prev.recipientName,
            });
            updated.senderName = pCouple.first || updated.senderName;
            updated.recipientName = pCouple.second;
            updated.nameJoiner = pCouple.joiner || updated.nameJoiner;
          }
          if (p.headline) {
            updated.proposal.heading = p.headline;
          }
          if (p.message) {
            updated.proposal.subheading = p.message;
          }
          if (p.letterMessage) {
            updated.letter.paragraphs = [p.letterMessage];
          }
          if (p.date) {
            updated.date = p.date;
            if (updated.letter) updated.letter.date = p.date;
            if (updated.story && updated.story[4]) updated.story[4].date = p.date;
          }
          if (p.story && Array.isArray(p.story) && updated.story) {
            updated.story = updated.story.map((st, idx) => {
              const incoming = p.story[idx] || {};
              const hasExplicitImg = incoming.image !== undefined || p[`storyImg${idx + 1}`] !== undefined;
              const imgVal = incoming.image !== undefined ? incoming.image : p[`storyImg${idx + 1}`];
              const fallbackImg = valentineData.story?.[idx]?.image || st.image;
              return {
                ...st,
                ...(incoming.title ? { title: incoming.title } : {}),
                ...(incoming.date ? { date: incoming.date } : {}),
                ...(incoming.description ? { description: incoming.description } : {}),
                ...(hasExplicitImg ? { image: imgVal || fallbackImg } : {}),
              };
            });
          }
          if (updated.gallery) {
            updated.gallery = updated.gallery.map((g, idx) => {
              if (p[`galleryImg${idx + 1}`] === undefined) return g;
              return {
                ...g,
                image: p[`galleryImg${idx + 1}`] || valentineData.gallery?.[idx]?.image || g.image,
              };
            });
          }
          if (p.audioSource && audioRef.current) {
            if (!audioRef.current.src.endsWith(p.audioSource)) {
              audioRef.current.src = p.audioSource;
              audioRef.current.load();
              if (musicPlaying) {
                audioRef.current.play().catch(() => { });
              }
            }
          }
          if (p.audioStartTime !== undefined && audioRef.current) {
            audioRef.current.currentTime = parseFloat(p.audioStartTime);
          }
          return updated;
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [musicPlaying]);

  // Set initial audio volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = 0.6;
    }
  }, []);

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (musicPlaying) {
      audioRef.current.pause();
      setMusicPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setMusicPlaying(true))
        .catch((err) => console.warn('Audio play blocked:', err));
    }
  };

  const handleOpenInvitation = () => {
    setShowOpening(false);
    if (audioRef.current && !musicPlaying) {
      audioRef.current
        .play()
        .then(() => setMusicPlaying(true))
        .catch((err) => console.warn('Audio play blocked:', err));
    }
  };

  const handleSkipOpening = () => {
    setShowOpening(false);
  };

  const handleAcceptProposal = () => {
    setHasAccepted(true);
    setTriggerHeartExplosion(true);
    setShowCelebrationModal(true);

    if (audioRef.current && !musicPlaying) {
      audioRef.current
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => { });
    }
  };

  const handleExploreStory = () => {
    const el = document.getElementById('our-story');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleReplay = () => {
    setHasAccepted(false);
    setShowCelebrationModal(false);
    setTriggerHeartExplosion(false);
    if (proposalRef.current) {
      proposalRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="relative min-h-screen min-h-[100dvh] bg-[#FFF4F0] text-[#4B3035] overflow-x-hidden selection:bg-[#F6D3D0] selection:text-[#641D2B] no-scrollbar">
      {/* Background Audio */}
      <audio
        ref={audioRef}
        src={data.music.source}
        loop
        preload="auto"
      />

      {/* Ambient Falling Rose Petals */}
      <RosePetals active={true} count={24} />

      {/* Heart Explosion Particle Burst upon YES */}
      <HeartParticles
        trigger={triggerHeartExplosion}
        onComplete={() => setTriggerHeartExplosion(false)}
      />

      {/* Opening Intro Experience */}
      <AnimatePresence>
        {showOpening && (
          <OpeningExperience
            onOpen={handleOpenInvitation}
            onSkip={handleSkipOpening}
            recipientName={data.recipientName}
          />
        )}
      </AnimatePresence>

      {/* Top Fixed Romantic Navigation Header */}
      <ValentineHeader
        musicPlaying={musicPlaying}
        onToggleMusic={toggleMusic}
        brandName={data.brandName}
        recipientName={data.recipientName}
      />

      {/* Main Valentine Proposal Section (uses /bgv.png) */}
      <ProposalSection
        data={data}
        onAccept={handleAcceptProposal}
        hasAccepted={hasAccepted}
        proposalRef={proposalRef}
      />

      {/* Full-Screen Celebration Modal upon YES */}
      <YesCelebration
        isOpen={showCelebrationModal}
        onClose={() => setShowCelebrationModal(false)}
        onExplore={handleExploreStory}
        data={data}
      />

      {/* Section 03: Our Story */}
      <OurStory story={data.story} />

      {/* Section 04: A Little Note (Love Letter Envelope) */}
      <LoveLetter
        letterData={data.letter}
        recipientName={data.recipientName}
      />

      {/* Section 05: Memory Gallery */}
      <MemoryGallery gallery={data.gallery} />

      {/* Section 06: Why You? */}
      <WhyYou reasons={data.reasons} />

      {/* Section 07: Final Celebration Footer */}
      <FinalCelebration
        celebrationData={data.finalCelebration}
        onReplay={handleReplay}
        senderName={data.senderName}
        recipientName={data.recipientName}
        nameJoiner={data.nameJoiner}
      />
    </div>
  );
}
