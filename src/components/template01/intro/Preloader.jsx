'use client';

import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { SKY_LANTERN_KEYFRAMES, SkyLanternGraphic } from '../effects/WishLanterns';

const AUTO_LOADING_LANTERNS = [
  { id: 'pl-1', left: 10, bottom: -4, size: 46, duration: 5.0, delay: -2.4, sway: 20 },
  { id: 'pl-2', left: 22, bottom: -10, size: 54, duration: 5.2, delay: -1.6, sway: -24 },
  { id: 'pl-3', left: 36, bottom: -8, size: 44, duration: 5.0, delay: -0.9, sway: 18 },
  { id: 'pl-4', left: 50, bottom: -12, size: 60, duration: 5.4, delay: -2.0, sway: -16 },
  { id: 'pl-5', left: 66, bottom: -6, size: 48, duration: 4.9, delay: -1.3, sway: 24 },
  { id: 'pl-6', left: 78, bottom: -10, size: 54, duration: 5.3, delay: -2.7, sway: -22 },
  { id: 'pl-7', left: 88, bottom: -4, size: 42, duration: 4.7, delay: -0.4, sway: 18 },
  { id: 'pl-8', left: 15, bottom: -14, size: 46, duration: 5.1, delay: 0.15, sway: 26 },
  { id: 'pl-9', left: 41, bottom: -12, size: 52, duration: 5.0, delay: 0.45, sway: -20 },
  { id: 'pl-10', left: 57, bottom: -14, size: 48, duration: 5.2, delay: 0.85, sway: 22 },
  { id: 'pl-11', left: 73, bottom: -12, size: 44, duration: 4.9, delay: 1.2, sway: -24 },
  { id: 'pl-12', left: 85, bottom: -14, size: 50, duration: 5.1, delay: 1.6, sway: 16 },
];

/**
 * Section 01: Cinematic Opening Lantern Sequence (Preloader)
 * - Clean full-bleed blurred Udaipur midnight lake palace scene (textless pure animation)
 * - Auto-releasing golden sky wish lanterns rising across the night sky
 * - Subtle top-right "Skip opening" control; fades seamlessly into Royal Gate after ~3.5s
 */
export const Preloader = ({ onComplete, coupleNames: _coupleNames = 'Aarav & Riya' }) => {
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
    </div>
  );
};

export default Preloader;
