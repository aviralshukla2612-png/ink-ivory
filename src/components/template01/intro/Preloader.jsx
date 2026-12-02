'use client';

import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { SKY_LANTERN_KEYFRAMES, SkyLanternGraphic } from '../effects/WishLanterns';

const AUTO_LOADING_LANTERNS = [
  { id: 'pl-1', left: 8, bottom: -4, size: 42, duration: 4.8, delay: 0.0, sway: 20 },
  { id: 'pl-2', left: 19, bottom: -10, size: 52, duration: 5.2, delay: 0.18, sway: -24 },
  { id: 'pl-3', left: 32, bottom: -8, size: 44, duration: 5.0, delay: 0.45, sway: 18 },
  { id: 'pl-4', left: 48, bottom: -12, size: 58, duration: 5.4, delay: 0.3, sway: -16 },
  { id: 'pl-5', left: 64, bottom: -6, size: 48, duration: 4.9, delay: 0.12, sway: 24 },
  { id: 'pl-6', left: 77, bottom: -10, size: 54, duration: 5.3, delay: 0.55, sway: -22 },
  { id: 'pl-7', left: 89, bottom: -4, size: 40, duration: 4.7, delay: 0.25, sway: 18 },
  { id: 'pl-8', left: 14, bottom: -14, size: 46, duration: 5.1, delay: 0.95, sway: 26 },
  { id: 'pl-9', left: 40, bottom: -12, size: 50, duration: 5.0, delay: 1.2, sway: -20 },
  { id: 'pl-10', left: 56, bottom: -14, size: 46, duration: 5.2, delay: 1.45, sway: 22 },
  { id: 'pl-11', left: 72, bottom: -12, size: 44, duration: 4.9, delay: 1.7, sway: -24 },
  { id: 'pl-12', left: 84, bottom: -14, size: 48, duration: 5.1, delay: 1.95, sway: 16 },
];

/**
 * Section 01: Cinematic Opening Lantern Sequence (Preloader)
 * - Clean full-bleed blurred Udaipur midnight lake palace scene (no clunky progress UI)
 * - Auto-releasing golden sky wish lanterns rising across the night sky
 * - Subtle top-right "Skip opening" control; fades seamlessly into Royal Gate after ~3.5s
 */
export const Preloader = ({ onComplete, coupleNames = 'Aarav & Riya' }) => {
  const [isFadingOut, setIsFadingOut] = useState(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let isCancelled = false;

    const criticalAssets = [
      '/02_grand_entrance_closed_gate.png',
      '/04_welcome_intro.png',
      '/15_closing_thank_you.png',
    ];

    criticalAssets.forEach((src) => {
      if (typeof window !== 'undefined') {
        const img = new window.Image();
        img.src = src;
      }
    });

    const fadeTimer = setTimeout(() => {
      if (isCancelled) return;
      setIsFadingOut(true);
    }, 3300);

    const completeTimer = setTimeout(() => {
      if (isCancelled) return;
      if (typeof onCompleteRef.current === 'function') {
        onCompleteRef.current();
      }
    }, 3950);

    return () => {
      isCancelled = true;
      clearTimeout(fadeTimer);
      clearTimeout(completeTimer);
    };
  }, []);

  const handleSkip = () => {
    setIsFadingOut(true);
    setTimeout(() => {
      if (typeof onCompleteRef.current === 'function') {
        onCompleteRef.current();
      }
    }, 280);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060C18] transition-opacity duration-700 select-none overflow-hidden ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <style dangerouslySetInnerHTML={{ __html: SKY_LANTERN_KEYFRAMES }} />

      {/* Top-Right Subtle "Skip opening" Pill */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-5 right-5 z-30 text-xs font-manrope font-medium text-[#F3E2BD]/85 hover:text-[#FFFDF7] bg-[#091321]/65 hover:bg-[#122038]/85 border border-[#D6B477]/35 px-4 py-1.5 rounded-full backdrop-blur-md transition-all cursor-pointer focus:outline-none"
      >
        Skip opening
      </button>

      {/* Blurred Atmospheric Lake Palace Backdrop (matching Closing Celebration scene) */}
      <div className="absolute inset-0 pointer-events-none">
        <Image
          src="/15_closing_thank_you.png"
          alt="Royal Udaipur Night Celebration Atmosphere"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-55 scale-110 blur-[6px]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(16, 30, 54, 0.35) 0%, rgba(7, 13, 24, 0.72) 55%, rgba(4, 7, 14, 0.92) 100%)',
          }}
        />
      </div>

      {/* Automatic Rising Sky Wish Lanterns */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]" aria-hidden="true">
        {AUTO_LOADING_LANTERNS.map((l) => (
          <div
            key={l.id}
            className="absolute will-change-transform"
            style={{
              left: `${l.left}%`,
              bottom: `${l.bottom}%`,
              width: `${l.size}px`,
              height: `${l.size * 1.3}px`,
              '--sway-x': `${l.sway}px`,
              opacity: 0,
              animation: `skyLanternFloat ${l.duration}s cubic-bezier(0.25, 0.1, 0.25, 1) ${l.delay}s infinite`,
            }}
          >
            <div className="relative w-full h-full">
              <div className="absolute inset-0 bg-[#FFB732]/45 rounded-full blur-xl scale-150 animate-pulse" />
              <SkyLanternGraphic gradientId={`preloaderGlow-${l.id}`} />
            </div>
          </div>
        ))}
      </div>

      {/* Minimal Floating Ambient Centerpiece (unobtrusive over the lanterns sky) */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-md pointer-events-none">
        <div className="w-16 h-16 sm:w-20 sm:h-20 mb-3 flex items-center justify-center opacity-90">
          <svg
            viewBox="0 0 100 80"
            className="w-full h-full text-[#D6B477] drop-shadow-[0_0_18px_rgba(214,180,119,0.75)]"
            fill="none"
          >
            <path d="M50 8 C44 28 40 45 50 64 C60 45 56 28 50 8 Z" stroke="#D6B477" strokeWidth="1.8" fill="rgba(214,180,119,0.22)" />
            <path d="M50 22 C34 33 26 48 40 65 C46 51 47 38 50 22 Z" stroke="#D6B477" strokeWidth="1.4" fill="rgba(214,180,119,0.16)" />
            <path d="M50 22 C66 33 74 48 60 65 C54 51 53 38 50 22 Z" stroke="#D6B477" strokeWidth="1.4" fill="rgba(214,180,119,0.16)" />
            <path d="M24 68 Q50 78 76 68" stroke="#E7CEA0" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </div>
        <h2 className="font-cormorant text-3xl sm:text-5xl font-medium text-[#FFFDF7] tracking-wide drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
          {coupleNames}
        </h2>
        <p className="mt-2 font-serif italic text-xs sm:text-sm text-[#E7CEA0]/85 tracking-[0.22em] uppercase drop-shadow">
          Releasing wishes under the Udaipur stars
        </p>
      </div>
    </div>
  );
};

export default Preloader;
