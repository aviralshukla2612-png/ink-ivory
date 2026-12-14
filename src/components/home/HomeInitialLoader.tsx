'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';

export function HomeInitialLoader() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 1100);
    const hideTimer = setTimeout(() => setVisible(false), 1550);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#FAF6F0] transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative w-44 h-28 sm:w-56 sm:h-36 mb-4 animate-pulse">
        <Image
          src="/logo.webp"
          alt="You Are Mine"
          fill
          className="object-contain"
          priority
        />
      </div>
      <p className="font-serif text-xl font-semibold text-[#1E140B] tracking-wide">
        You Are Mine
      </p>
      <p className="text-[11px] uppercase tracking-[0.25em] text-[#9A7440] mt-1">
        Bespoke Digital Invitations
      </p>
    </div>
  );
}
