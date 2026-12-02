'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { RosePetals } from '@/components/common/RosePetals';
import { HeartParticles } from '@/components/common/HeartParticles';

const AUTO_RISING_HEARTS = [
  { id: 'vh-1', left: '8%', startVh: '78vh', size: 26, duration: 4.8, delay: 0.0, drift: 18 },
  { id: 'vh-2', left: '19%', startVh: '34vh', size: 22, duration: 5.2, delay: 0.1, drift: -22 },
  { id: 'vh-3', left: '31%', startVh: '60vh', size: 30, duration: 4.7, delay: 0.05, drift: 16 },
  { id: 'vh-4', left: '46%', startVh: '22vh', size: 26, duration: 5.0, delay: 0.15, drift: 14 },
  { id: 'vh-5', left: '61%', startVh: '68vh', size: 24, duration: 5.1, delay: 0.0, drift: -18 },
  { id: 'vh-6', left: '74%', startVh: '42vh', size: 32, duration: 4.9, delay: 0.12, drift: 22 },
  { id: 'vh-7', left: '88%', startVh: '54vh', size: 22, duration: 5.3, delay: 0.08, drift: -16 },
  { id: 'vh-8', left: '25%', startVh: '86vh', size: 24, duration: 5.0, delay: 0.25, drift: 20 },
  { id: 'vh-9', left: '54%', startVh: '84vh', size: 28, duration: 4.8, delay: 0.3, drift: -15 },
  { id: 'vh-10', left: '82%', startVh: '90vh', size: 24, duration: 5.1, delay: 0.35, drift: 16 },
];

export const OpeningExperience = ({ onOpen: _onOpen, onSkip, recipientName: _recipientName = "Riya" }) => {
  const [burstOnLoad, setBurstOnLoad] = useState(false);
  const onSkipRef = useRef(onSkip);

  useEffect(() => {
    onSkipRef.current = onSkip;
  }, [onSkip]);

  useEffect(() => {
    const tBurst = setTimeout(() => setBurstOnLoad(true), 180);
    const tAutoFinish = setTimeout(() => {
      if (typeof onSkipRef.current === 'function') onSkipRef.current();
    }, 3300);
    return () => {
      clearTimeout(tBurst);
      clearTimeout(tAutoFinish);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-[#FFF4F0] via-[#FBE7E3] to-[#F6D3D0] overflow-hidden select-none"
    >
      {/* Pure Valentine Opening Animation: Falling Rose Petals, Heart Burst & Rising Glowing Hearts */}
      <RosePetals active count={34} />
      <HeartParticles trigger={burstOnLoad} />
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[4]" aria-hidden="true">
        {AUTO_RISING_HEARTS.map((h) => (
          <motion.div
            key={h.id}
            initial={{ y: h.startVh, x: 0, opacity: 0.78, scale: 0.9 }}
            animate={{
              y: [h.startVh, '-18vh'],
              x: [0, h.drift, -h.drift * 0.5],
              opacity: [0.78, 0.85, 0],
              scale: [0.9, 1.08, 0.65],
            }}
            transition={{
              duration: h.duration,
              delay: h.delay,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            style={{ left: h.left }}
            className="absolute top-0 text-[#B51F3B]/75 drop-shadow-[0_4px_14px_rgba(181,31,59,0.3)]"
          >
            <Heart style={{ width: h.size, height: h.size }} className="fill-current" />
          </motion.div>
        ))}
      </div>

      {/* Atmospheric Radial Romantic Glows */}
      <div className="absolute w-[540px] h-[540px] rounded-full bg-gradient-to-tr from-[#E9A7A9]/35 to-[#F6D3D0]/20 blur-3xl pointer-events-none -top-24 -left-24" />
      <div className="absolute w-[540px] h-[540px] rounded-full bg-gradient-to-bl from-[#B51F3B]/15 to-transparent blur-3xl pointer-events-none -bottom-24 -right-24" />

      {/* Subtle Skip Button in Top Right */}
      <button
        type="button"
        onClick={onSkip}
        className="absolute top-5 right-5 z-30 text-xs font-sans font-medium text-[#641D2B]/80 hover:text-[#641D2B] bg-white/55 hover:bg-white/85 border border-[#641D2B]/20 px-4 py-1.5 rounded-full backdrop-blur-md transition-all cursor-pointer"
      >
        Skip opening
      </button>
    </motion.div>
  );
};
