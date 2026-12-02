'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Heart, Sparkles, MailOpen } from 'lucide-react';
import { motion } from 'framer-motion';
import { RosePetals } from '@/components/common/RosePetals';
import { HeartParticles } from '@/components/common/HeartParticles';

const AUTO_RISING_HEARTS = [
  { id: 'vh-1', left: '8%', size: 24, duration: 5.5, delay: 0.0, drift: 18 },
  { id: 'vh-2', left: '20%', size: 18, duration: 6.2, delay: 0.45, drift: -22 },
  { id: 'vh-3', left: '34%', size: 28, duration: 5.2, delay: 0.9, drift: 16 },
  { id: 'vh-4', left: '66%', size: 22, duration: 5.8, delay: 0.25, drift: -18 },
  { id: 'vh-5', left: '78%', size: 30, duration: 5.4, delay: 0.7, drift: 22 },
  { id: 'vh-6', left: '90%', size: 20, duration: 6.0, delay: 1.1, drift: -16 },
  { id: 'vh-7', left: '48%', size: 24, duration: 5.6, delay: 1.4, drift: 14 },
];

export const OpeningExperience = ({ onOpen, onSkip, recipientName = "Riya" }) => {
  const [isOpening, setIsOpening] = useState(false);
  const [burstOnLoad, setBurstOnLoad] = useState(false);
  const onSkipRef = useRef(onSkip);

  useEffect(() => {
    onSkipRef.current = onSkip;
  }, [onSkip]);

  useEffect(() => {
    const tBurst = setTimeout(() => setBurstOnLoad(true), 220);
    const tAutoFinish = setTimeout(() => {
      setIsOpening(true);
      if (typeof onSkipRef.current === 'function') onSkipRef.current();
    }, 3400);
    return () => {
      clearTimeout(tBurst);
      clearTimeout(tAutoFinish);
    };
  }, []);

  const handleStart = () => {
    setIsOpening(true);
    setTimeout(() => {
      onOpen();
    }, 850);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-[#FFF4F0] via-[#FBE7E3] to-[#F6D3D0] p-4 overflow-hidden select-none"
    >
      {/* Signature Valentine Animation: Falling Rose Petals, Initial Heart Burst & Auto-Rising Glowing Hearts */}
      <RosePetals active count={24} />
      <HeartParticles trigger={burstOnLoad} />
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[4]" aria-hidden="true">
        {AUTO_RISING_HEARTS.map((h) => (
          <motion.div
            key={h.id}
            initial={{ y: '108vh', x: 0, opacity: 0, scale: 0.7 }}
            animate={{
              y: ['108vh', '50vh', '-18vh'],
              x: [0, h.drift, -h.drift * 0.5],
              opacity: [0, 0.78, 0],
              scale: [0.75, 1.05, 0.65],
            }}
            transition={{
              duration: h.duration,
              delay: h.delay,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            style={{ left: h.left }}
            className="absolute bottom-0 text-[#B51F3B]/65 drop-shadow-[0_4px_12px_rgba(181,31,59,0.28)]"
          >
            <Heart style={{ width: h.size, height: h.size }} className="fill-current" />
          </motion.div>
        ))}
      </div>
      {/* Decorative ambient glowing circles */}
      <div className="absolute w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-[#E9A7A9]/30 to-[#F6D3D0]/20 blur-3xl pointer-events-none -top-20 -left-20" />
      <div className="absolute w-[500px] h-[500px] rounded-full bg-gradient-to-bl from-[#B51F3B]/10 to-transparent blur-3xl pointer-events-none -bottom-20 -right-20" />

      {/* Skip Button in Top Right */}
      <button
        onClick={onSkip}
        className="absolute top-6 right-6 text-xs uppercase tracking-widest font-sans font-semibold text-[#641D2B]/60 hover:text-[#641D2B] bg-white/40 hover:bg-white/80 border border-[#641D2B]/15 px-4 py-2 rounded-full backdrop-blur-sm transition-all"
      >
        Skip Intro ✕
      </button>

      {/* Center Interactive Envelope & Love Letter Card */}
      <div className="max-w-md w-full text-center relative z-10 flex flex-col items-center">
        {/* Pulsing Sacred Heart Medallion */}
        <motion.div
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="w-20 h-20 rounded-full bg-gradient-to-br from-[#B51F3B] to-[#641D2B] flex items-center justify-center text-white shadow-xl shadow-[#B51F3B]/25 mb-6 border-2 border-[#FFFCFA]"
        >
          <Heart className="w-10 h-10 fill-current" />
        </motion.div>

        {/* Delicate Handwritten Greeting */}
        <span className="font-['Allura',cursive] text-3xl sm:text-4xl text-[#B51F3B] mb-2 block">
          Dearest {recipientName},
        </span>

        {/* Main Anticipation Eyebrow & Title */}
        <p className="text-xs tracking-[0.3em] font-sans font-bold uppercase text-[#641D2B]/75 mb-3">
          AN YOU ARE MINE ROMANTIC PROPOSAL
        </p>

        <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#641D2B] font-bold leading-tight mb-4">
          Someone has a very special question for you...
        </h1>

        <p className="font-serif italic text-base sm:text-lg text-[#4B3035]/80 max-w-sm mb-8 leading-relaxed">
          A sealed digital love letter waiting to be opened with all the tenderness in the world.
        </p>

        {/* Interactive Open Invitation Button */}
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleStart}
          disabled={isOpening}
          className="relative group overflow-hidden px-8 py-4 rounded-full bg-gradient-to-r from-[#B51F3B] via-[#C42A45] to-[#641D2B] text-white font-sans font-bold text-sm sm:text-base tracking-wider uppercase shadow-xl shadow-[#B51F3B]/35 flex items-center gap-3 transition-all"
        >
          {/* Continuous metallic light shine effect */}
          <span className="absolute top-0 -left-[100%] w-1/2 h-full bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12 group-hover:animate-none animate-[shine_3s_infinite]" />
          <MailOpen className="w-5 h-5 text-[#F6D3D0]" />
          <span>Open My Love Letter</span>
          <Sparkles className="w-4 h-4 text-[#F6D3D0]" />
        </motion.button>

        {/* Bottom subtle note */}
        <span className="text-[11px] font-sans text-[#641D2B]/50 tracking-wider uppercase mt-6">
          Press to begin the music &amp; experience ♡
        </span>
      </div>
    </motion.div>
  );
};
