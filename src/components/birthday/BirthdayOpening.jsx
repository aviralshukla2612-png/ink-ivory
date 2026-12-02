'use client';

import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { GoldenParticles } from '@/components/common/GoldenParticles';
import { FloatingBalloons } from '@/components/common/FloatingBalloons';
import { BirthdayConfetti } from '@/components/common/BirthdayConfetti';

export function BirthdayOpening({ recipientName: _recipientName = 'Ananya', onOpen: _onOpen, onSkip }) {
  const onSkipRef = useRef(onSkip);

  useEffect(() => {
    onSkipRef.current = onSkip;
  }, [onSkip]);

  useEffect(() => {
    const tAuto = setTimeout(() => {
      if (typeof onSkipRef.current === 'function') onSkipRef.current();
    }, 3300);
    return () => clearTimeout(tAuto);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#FFF3EE] overflow-hidden select-none"
    >
      {/* Pure Birthday Celebration Animation: Auto-rising Balloons, Confetti & Golden Shimmer */}
      <GoldenParticles />
      <FloatingBalloons count={18} />
      <BirthdayConfetti active={true} />

      {/* Subtle radial ambient blush glows */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#F4CFCA]/45 via-transparent to-[#F9E3DE]/35" />
      <div className="absolute w-[520px] h-[520px] rounded-full bg-[#E9CFA9]/25 blur-3xl pointer-events-none -top-24 -left-24 animate-pulse" />
      <div className="absolute w-[520px] h-[520px] rounded-full bg-[#F4CFCA]/35 blur-3xl pointer-events-none -bottom-24 -right-24 animate-pulse" />

      {/* Skip Button */}
      <button
        type="button"
        onClick={onSkip}
        className="absolute top-5 right-5 z-30 text-xs font-sans font-medium text-[#681C2C]/80 hover:text-[#681C2C] px-4 py-1.5 rounded-full border border-[#681C2C]/20 bg-white/55 hover:bg-white/85 backdrop-blur-md transition-all cursor-pointer"
      >
        Skip opening
      </button>
    </motion.div>
  );
}
