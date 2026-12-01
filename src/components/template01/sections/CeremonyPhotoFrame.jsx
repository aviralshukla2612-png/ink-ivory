'use client';

import React from 'react';

/**
 * Shared ceremony photo frame for Template 01 event sections.
 * Displays the user's customized ceremony photo (or royal default artwork)
 * with consistent framing, border accents, and dark/light theme support.
 */
export default function CeremonyPhotoFrame({ src, alt, dark = false }) {
  if (!src) return null;

  return (
    <div
      className={`w-44 sm:w-52 h-24 sm:h-28 rounded-xl overflow-hidden mb-2.5 shadow-md border ${
        dark
          ? 'border-[#D6B477]/50 bg-[#091321]/70'
          : 'border-[#8C6527]/35 bg-[#FBF6EC]/80'
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt || 'Ceremony Photo'}
        className="w-full h-full object-cover object-center transition-transform duration-300"
      />
    </div>
  );
}
