'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { RosePetals } from '@/components/common/RosePetals';
import { HeartParticles } from '@/components/common/HeartParticles';
import { triggerLoveAndCrackersBlast } from './LoveFirecrackerBlast';

const AUTO_RISING_DATE_HEARTS = [
  { id: 'dh-1', left: '10%', startVh: '76vh', size: 26, duration: 4.8, delay: 0.0, drift: 16 },
  { id: 'dh-2', left: '22%', startVh: '44vh', size: 22, duration: 5.2, delay: 0.1, drift: -20 },
  { id: 'dh-3', left: '36%', startVh: '62vh', size: 28, duration: 4.6, delay: 0.05, drift: 18 },
  { id: 'dh-4', left: '50%', startVh: '28vh', size: 24, duration: 5.0, delay: 0.15, drift: 14 },
  { id: 'dh-5', left: '65%', startVh: '70vh', size: 30, duration: 4.9, delay: 0.0, drift: -18 },
  { id: 'dh-6', left: '78%', startVh: '38vh', size: 24, duration: 5.1, delay: 0.2, drift: 18 },
  { id: 'dh-7', left: '89%', startVh: '56vh', size: 26, duration: 4.8, delay: 0.1, drift: -15 },
  { id: 'dh-8', left: '42%', startVh: '86vh', size: 22, duration: 5.2, delay: 0.25, drift: 16 },
  { id: 'dh-9', left: '71%', startVh: '88vh', size: 26, duration: 5.0, delay: 0.3, drift: -16 },
];

export default function DatePlannerOpening({ recipientName: _recipientName = 'Riya', onOpen: _onOpen, onSkip }) {
  const [burstOnLoad, setBurstOnLoad] = useState(false);
  const onSkipRef = useRef(onSkip);

  useEffect(() => {
    onSkipRef.current = onSkip;
  }, [onSkip]);

  useEffect(() => {
    const tBurst = setTimeout(() => setBurstOnLoad(true), 120);
    const tBlast = setTimeout(() => {
      try {
        triggerLoveAndCrackersBlast();
      } catch { }
    }, 180);
    const tAuto = setTimeout(() => {
      if (typeof onSkipRef.current === 'function') onSkipRef.current();
    }, 3300);
    return () => {
      clearTimeout(tBurst);
      clearTimeout(tBlast);
      clearTimeout(tAuto);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#FFF2ED] overflow-hidden select-none"
    >
      {/* Pure Date Planner Opening Animation: Rose Petals, Sparkle Love Blast & Auto-Rising Hearts */}
      <RosePetals count={34} />
      <HeartParticles trigger={burstOnLoad} />
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]" aria-hidden="true">
        {AUTO_RISING_DATE_HEARTS.map((h) => (
          <motion.div
            key={h.id}
            initial={{ y: h.startVh, x: 0, opacity: 0.78, scale: 0.9 }}
            animate={{
              y: [h.startVh, '-18vh'],
              x: [0, h.drift, -h.drift * 0.5],
              opacity: [0.78, 0.85, 0],
              scale: [0.9, 1.08, 0.7],
            }}
            transition={{
              duration: h.duration,
              delay: h.delay,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            style={{ left: h.left }}
            className="absolute top-0 text-[#B51F3B]/75 drop-shadow-[0_4px_12px_rgba(181,31,59,0.28)]"
          >
            <Heart style={{ width: h.size, height: h.size }} className="fill-current" />
          </motion.div>
        ))}
      </div>

      {/* Warm Ambient Romantic Radial Glows */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#F3D0C9]/45 via-transparent to-[#F9E4DE]/40" />
      <div className="absolute w-[520px] h-[520px] rounded-full bg-[#E7A5A4]/25 blur-3xl pointer-events-none -top-24 -left-24 animate-pulse" />
      <div className="absolute w-[520px] h-[520px] rounded-full bg-[#F3D0C9]/35 blur-3xl pointer-events-none -bottom-24 -right-24 animate-pulse" />

      {/* Skip Button */}
      <button
        type="button"
        onClick={onSkip}
        className="absolute top-5 right-5 z-30 text-xs font-sans font-medium text-[#641A2A]/80 hover:text-[#641A2A] px-4 py-1.5 rounded-full border border-[#641A2A]/20 bg-white/55 hover:bg-white/85 backdrop-blur-md transition-all cursor-pointer"
      >
        Skip opening
      </button>
    </motion.div>
  );
}
