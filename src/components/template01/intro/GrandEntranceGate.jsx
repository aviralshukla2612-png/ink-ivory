'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import gsap from 'gsap';
import { Sparkles, ArrowRight } from 'lucide-react';
import { getCardStrings } from '@/lib/i18n/card-languages';
import FormattedCoupleNames from '../ui/FormattedCoupleNames';

/**
 * Sections 02 & 03: Grand Entrance & Physical Gate Opening Transition
 * - Photorealistic 16:9 royal Indian palace entrance
 * - Left and right door panels with 3D perspective rotation (outer hinges)
 * - Interior golden light flare and camera push-in
 * - Seamless transition into the wedding website
 */
export const GrandEntranceGate = ({
  weddingData,
  onGateOpened = () => {},
  onGateInteraction = () => {},
}) => {
  const [hasInteracted, setHasInteracted] = useState(false);

  const containerRef = useRef(null);
  const leftDoorRef = useRef(null);
  const rightDoorRef = useRef(null);
  const contentRef = useRef(null);
  const lightBloomRef = useRef(null);

  const handleOpenGate = () => {
    if (hasInteracted) return;
    setHasInteracted(true);

    if (typeof onGateInteraction === 'function') {
      onGateInteraction();
    }

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      onComplete: () => {
        if (typeof onGateOpened === 'function') {
          onGateOpened();
        }
      },
    });

    // 1. Fade out the CTA content
    tl.to(contentRef.current, {
      opacity: 0,
      y: -25,
      duration: 0.5,
      ease: 'power2.out',
    });

    // 2. Light flare blooms from center seam
    tl.to(
      lightBloomRef.current,
      {
        opacity: 0.95,
        scale: 1.3,
        duration: 0.8,
        ease: 'power2.in',
      },
      '-=0.2'
    );

    // 3. 3D Door opening outwards from center seam
    tl.to(
      leftDoorRef.current,
      {
        rotateY: -75,
        xPercent: -40,
        opacity: 0,
        duration: 1.6,
        ease: 'power3.inOut',
      },
      '-=0.6'
    );

    tl.to(
      rightDoorRef.current,
      {
        rotateY: 75,
        xPercent: 40,
        opacity: 0,
        duration: 1.6,
        ease: 'power3.inOut',
      },
      '<='
    );

    // 4. Camera forward zoom push into the palace
    tl.to(
      containerRef.current,
      {
        scale: 1.08,
        opacity: 0,
        duration: 0.8,
        ease: 'power2.inOut',
      },
      '-=0.6'
    );
  };

  const handleSkip = () => {
    if (typeof onGateInteraction === 'function') {
      onGateInteraction();
    }
    if (typeof onGateOpened === 'function') {
      onGateOpened();
    }
  };

  const searchParams = useSearchParams();
  const queryNames = searchParams?.get('names');

  let sessionNames = null;
  if (typeof window !== 'undefined') {
    try {
      const s = sessionStorage.getItem('ink_ivory_custom_wedding_data');
      if (s) sessionNames = JSON.parse(s)?.names;
    } catch (e) {}
  }

  const [liveUpdate, setLiveUpdate] = useState(null);

  React.useEffect(() => {
    const handleMsg = (e) => {
      if (e.data?.type === 'INK_IVORY_CUSTOM_UPDATE' && e.data.payload) {
        setLiveUpdate((prev) => ({ ...(prev || {}), ...e.data.payload }));
      }
    };
    window.addEventListener('message', handleMsg);
    return () => window.removeEventListener('message', handleMsg);
  }, []);

  const coupleNames =
    liveUpdate?.names ||
    weddingData?.couple?.names ||
    queryNames ||
    sessionNames ||
    'Aarav & Riya';

  const couple = {
    ...weddingData?.couple,
    names: coupleNames,
    firstName: liveUpdate?.firstName ?? weddingData?.couple?.firstName,
    secondName: liveUpdate?.secondName ?? weddingData?.couple?.secondName,
    nameJoiner: liveUpdate?.nameJoiner ?? weddingData?.couple?.nameJoiner,
    cardLanguage: liveUpdate?.cardLanguage ?? weddingData?.couple?.cardLanguage,
  };
  const t = getCardStrings(couple.cardLanguage);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-40 w-full h-full bg-[#091321] overflow-hidden select-none"
      style={{ perspective: '1400px' }}
    >
      {/* 3D Gate Doors Container (Split into Left & Right Panels) */}
      <div className="absolute inset-0 w-full h-full flex pointer-events-none overflow-hidden">
        {/* Left Gate Panel */}
        <div
          ref={leftDoorRef}
          className="relative w-1/2 shrink-0 h-full overflow-hidden origin-left"
          style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}
        >
          <div className="absolute top-0 left-0 w-[200%] h-full">
            <Image
              src="/02_grand_entrance_closed_gate.png"
              alt="Grand Entrance Palace Gate - Left"
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
          {/* Subtle 3D edge shading */}
          <div className="absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-black/60 to-transparent pointer-events-none" />
        </div>

        {/* Right Gate Panel */}
        <div
          ref={rightDoorRef}
          className="relative w-1/2 shrink-0 h-full overflow-hidden origin-right"
          style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}
        >
          <div className="absolute top-0 right-0 w-[200%] h-full">
            <Image
              src="/02_grand_entrance_closed_gate.png"
              alt="Grand Entrance Palace Gate - Right"
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
          {/* Subtle 3D edge shading */}
          <div className="absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-black/60 to-transparent pointer-events-none" />
        </div>
      </div>

      {/* Center Golden Light Flare / Bloom (Revealed when doors crack open) */}
      <div
        ref={lightBloomRef}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70vw] h-[80vh] rounded-full bg-gradient-to-r from-transparent via-[#FFF1C5] to-transparent blur-3xl opacity-0 pointer-events-none z-20"
      />

      {/* Atmospheric Vignette Overlay */}
      <div className="absolute inset-0 bg-radial-gradient from-transparent via-black/20 to-black/70 pointer-events-none z-10" />

      {/* Central Royal Invitation Badge & Gate Opener CTA */}
      <div
        ref={contentRef}
        className="relative z-30 w-full flex flex-col items-center justify-center h-full px-4 text-center select-none"
      >
        <div className="mx-auto max-w-[310px] sm:max-w-[410px] w-full flex flex-col items-center p-5 sm:p-7 rounded-2xl bg-[#091321]/82 backdrop-blur-md border border-[#D6B477]/40 shadow-[0_18px_50px_rgba(0,0,0,0.85),inset_0_0_24px_rgba(214,180,119,0.12)]">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#D6B477]/30 bg-[#D6B477]/10 text-[#E7CEA0] text-[9px] sm:text-[10px] font-manrope font-semibold tracking-[0.2em] uppercase mb-2.5">
            <Sparkles className="w-3 h-3 text-[#D6B477]" />
            <span>{t.royalInvitationEyebrow}</span>
          </div>

          <p className="font-serif italic text-[11px] sm:text-xs text-[#D6B477] tracking-widest uppercase mb-1">
            {t.weddingCelebrationOf}
          </p>

          <h2 className="font-cormorant text-2xl sm:text-3xl md:text-[38px] text-[#FAF5ED] font-medium leading-[1.12] tracking-tight mb-2.5 drop-shadow-md flex flex-wrap items-baseline justify-center">
            <FormattedCoupleNames
              names={couple.names}
              firstName={couple.firstName}
              secondName={couple.secondName}
              nameJoiner={couple.nameJoiner}
              joinerClassName="text-[#D6B477]"
            />
          </h2>

          <div className="flex items-center justify-center gap-2.5 my-1.5 mb-3.5 sm:mb-4">
            <div className="h-[1px] w-10 sm:w-12 bg-gradient-to-r from-transparent to-[#D6B477]" />
            <span className="text-[10px] text-[#D6B477]">✦</span>
            <div className="h-[1px] w-10 sm:w-12 bg-gradient-to-l from-transparent to-[#D6B477]" />
          </div>

          <p className="font-manrope text-[11px] sm:text-xs text-[#EFE3CD]/90 leading-relaxed mb-5 max-w-[270px] sm:max-w-xs">
            Step through the royal palace gates to immerse in sacred Vedic rituals, riverside festivities, and joyous wedding ceremonies.
          </p>

          {/* Enter Royal Celebration CTA Button */}
          <button
            type="button"
            onClick={handleOpenGate}
            className="group relative inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-2.5 sm:py-3 rounded-full bg-gradient-to-r from-[#D6B477] via-[#E7CEA0] to-[#D6B477] text-[#091321] font-manrope text-[11px] sm:text-xs font-bold tracking-[0.16em] uppercase shadow-[0_8px_24px_rgba(214,180,119,0.35)] hover:shadow-[0_12px_32px_rgba(214,180,119,0.55)] transition-all duration-300 hover:scale-[1.03] active:scale-95 cursor-pointer focus:outline-none"
          >
            <span>{t.openInvitation}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#091321] group-hover:translate-x-1 transition-transform" />
          </button>

          {/* Quick Skip button */}
          <button
            type="button"
            onClick={handleSkip}
            className="mt-3 text-[10px] font-manrope text-[#D6B477]/75 hover:text-[#FFFDF7] tracking-widest uppercase transition-colors underline underline-offset-4 cursor-pointer focus:outline-none"
          >
            {t.continueBtn} →
          </button>
        </div>
      </div>
    </div>
  );
};

export default GrandEntranceGate;
