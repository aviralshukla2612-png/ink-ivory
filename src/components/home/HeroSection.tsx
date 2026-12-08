'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Edit3, Play, Sparkles } from 'lucide-react';
import { usePlatformSettings } from '@/context/PlatformSettingsContext';

export const HeroSection: React.FC = () => {
  const { formatPrice } = usePlatformSettings();

  return (
    <section
      id="hero"
      className="relative w-full lg:h-[calc(100vh-76px)] lg:min-h-[560px] lg:max-h-[860px] overflow-hidden bg-[#F8F4EC] flex items-center"
    >
      {/* Background Image: Full-bleed right composition on Desktop (lg+); soft luminous champagne ambient texture on Mobile (< lg) */}
      <div className="absolute inset-0 z-0 pointer-events-none select-none">
        <picture className="w-full h-full block">
          <source media="(max-width: 767px)" srcSet="/herobg-mobile.webp" type="image/webp" />
          <source media="(min-width: 768px)" srcSet="/herobg.webp" type="image/webp" />
          <img
            src="/herobg.webp"
            alt="You Are Mine luxury digital invitation web pages composition"
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover object-center lg:object-[85%_center] xl:object-right opacity-20 lg:opacity-100"
          />
        </picture>

        {/* Mobile luminous warm-ivory silk veil so foreground typography & fanned template showcase pop cleanly */}
        <div
          className="absolute inset-0 lg:hidden pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 95% 58% at 50% 44%, rgba(255,250,240,0.68) 0%, rgba(248,244,236,0.92) 72%, rgba(245,239,228,0.98) 100%)',
          }}
        />

        {/* Desktop soft left gradient overlay for contrast (preserves desktop layout identically) */}
        <div className="hidden lg:block absolute inset-y-0 left-0 w-[48%] bg-gradient-to-r from-[#F8F4EC]/90 via-[#F8F4EC]/60 to-transparent pointer-events-none" />
      </div>

      {/* Hero Content Container */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-6 sm:py-10 lg:py-12 flex items-center h-full">
        <div className="w-full lg:w-[48%] xl:w-[45%] flex flex-col items-center text-center lg:items-start lg:text-left justify-center">
          {/* Mobile Luxury Pill Badge / Desktop Classic Eyebrow */}
          <div className="mb-3 lg:mb-3">
            <span className="inline-flex lg:hidden items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFDF8]/95 border border-[#DFCEAF] shadow-2xs text-[10px] font-bold tracking-[0.16em] text-[#8C6837] uppercase">
              <Sparkles className="w-3 h-3 text-[#C5A059]" />
              <span>Bespoke Invitations · From {formatPrice(299)}</span>
            </span>
            <span className="hidden lg:inline text-[11.5px] font-semibold tracking-[0.24em] text-[#8C6837] uppercase">
              Personalized Event Web Pages
            </span>
          </div>

          {/* Main Headline */}
          <h1 className="flex flex-col gap-1 sm:gap-2.5 lg:gap-4 mb-2.5 sm:mb-4 lg:mb-5">
            <span className="hero-headline text-[27px] sm:text-4xl md:text-[40px] lg:text-[44px] xl:text-[48px] leading-[1.14] lg:leading-tight tracking-tight">
              Elegant Web Pages for
            </span>
            <span className="text-[27px] sm:text-4xl md:text-[40px] lg:text-[44px] xl:text-[48px] leading-[1.14] lg:leading-tight tracking-tight">
              <span className="hero-headline text-[#261A0F]">Life&apos;s</span>{' '}
              <span className="hero-special-moments">
                Special Moments
              </span>
            </span>
          </h1>

          {/* Supporting description */}
          <p className="text-[12.5px] sm:text-[13.5px] lg:text-sm text-[#574330] leading-[1.55] lg:leading-[1.6] max-w-[320px] sm:max-w-md mb-4 sm:mb-6 lg:mb-7 font-normal">
            Create sophisticated, animated invitation websites with music &amp; instant WhatsApp sharing.
          </p>

          {/* MOBILE & TABLET SHOWCASE (< lg): Fanned 3-Card Live Invitation Preview Fan */}
          <div className="lg:hidden relative w-full max-w-[340px] sm:max-w-[440px] h-[196px] sm:h-[236px] flex items-center justify-center mb-5 sm:mb-6 select-none">
            {/* Soft warm champagne spotlight glow behind the fanned invitation suite */}
            <div
              className="absolute inset-x-6 top-4 bottom-2 rounded-full blur-2xl pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(212,175,55,0.28) 0%, rgba(167,123,53,0.08) 60%, transparent 100%)',
              }}
            />

            {/* Left Angled Card — Royal Navy Wedding */}
            <Link
              href="/template-01"
              aria-label="Preview Royal Navy Wedding Invitation"
              className="group absolute left-3 sm:left-8 top-4 w-[104px] h-[142px] sm:w-[126px] sm:h-[172px] rounded-2xl overflow-hidden border border-[#D7B875]/75 bg-[#0A1120] shadow-[0_12px_26px_rgba(38,26,15,0.24)] -rotate-[9deg] origin-bottom-right transition-transform duration-300 hover:-rotate-[5deg] hover:scale-[1.03]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/templates/royal-navy-wedding-card.webp"
                alt="Royal Navy Wedding Invitation"
                className="block w-full h-full object-cover object-center"
              />
              <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/70 to-transparent" />
              <span className="absolute bottom-2 inset-x-1.5 text-[8.5px] font-semibold tracking-wider uppercase text-[#F4E6D0] text-center truncate">
                Royal Navy
              </span>
            </Link>

            {/* Right Angled Card — Mughal Archway Wedding */}
            <Link
              href="/template-07"
              aria-label="Preview Mughal Archway Wedding Invitation"
              className="group absolute right-3 sm:right-8 top-4 w-[104px] h-[142px] sm:w-[126px] sm:h-[172px] rounded-2xl overflow-hidden border border-[#D7B875]/75 bg-[#1B120C] shadow-[0_12px_26px_rgba(38,26,15,0.24)] rotate-[9deg] origin-bottom-left transition-transform duration-300 hover:rotate-[5deg] hover:scale-[1.03]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/templates/mughal-archway-card.webp"
                alt="Mughal Archway Wedding Invitation"
                className="block w-full h-full object-cover object-center"
              />
              <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/70 to-transparent" />
              <span className="absolute bottom-2 inset-x-1.5 text-[8.5px] font-semibold tracking-wider uppercase text-[#F4E6D0] text-center truncate">
                Mughal Arch
              </span>
            </Link>

            {/* Center Elevated Hero Card — Editorial Video Wedding */}
            <Link
              href="/template-09"
              aria-label="Preview Editorial Video Wedding Invitation"
              className="group relative z-10 w-[134px] h-[182px] sm:w-[162px] sm:h-[220px] rounded-2xl overflow-hidden border-2 border-[#D4AF37] bg-[#181615] shadow-[0_18px_38px_rgba(38,26,15,0.34)] transition-transform duration-300 hover:scale-[1.03]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/templates/editorial-video-card-v3.webp"
                alt="Editorial Video Wedding Invitation"
                className="block w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />

              {/* Top mini badge */}
              <span className="absolute top-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm border border-[#E5C982]/50 text-[8px] font-bold tracking-wider uppercase text-[#F8E7BE]">
                🎬 Music &amp; Video
              </span>

              {/* Bottom live preview pill */}
              <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 rounded-full bg-[#FFFDF8] text-[#1F1916] text-[9.5px] font-bold shadow-md">
                <span className="w-3.5 h-3.5 rounded-full bg-[#E5A842] flex items-center justify-center">
                  <Play className="w-2 h-2 fill-[#1F1916] text-[#1F1916] ml-0.5" />
                </span>
                <span>Live Demo</span>
              </span>
            </Link>
          </div>

          {/* CTA Buttons: Clean full-width pair on Mobile; inline on Desktop */}
          <div className="grid grid-cols-2 lg:flex lg:flex-wrap items-center gap-2.5 sm:gap-3.5 w-full max-w-[340px] sm:max-w-[420px] lg:max-w-none mb-4 sm:mb-6 lg:mb-8">
            {/* Primary Button */}
            <Link
              href="/templates"
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-6 py-3 text-[12px] sm:text-[13px] font-semibold text-white bg-gradient-to-r from-[#8C6D37] via-[#9E7C40] to-[#8C6D37] hover:brightness-95 rounded-xl lg:rounded-lg shadow-md shadow-[#8C6D37]/25 transition-all duration-150 group whitespace-nowrap"
            >
              <span>Explore Designs</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </Link>

            {/* Secondary Button */}
            <Link
              href="/customize/tpl-wedding-navy-01"
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-3 text-[12px] sm:text-[13px] font-semibold lg:font-medium text-[#49341F] bg-[#FFFDF8] hover:bg-white border border-[#8C6D37]/50 hover:border-[#8C6D37] rounded-xl lg:rounded-lg shadow-xs transition-all duration-150 whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5 shrink-0 text-[#8C6D37]" />
              <span>Create Page</span>
            </Link>
          </div>

          {/* Benefits Row: Crisp 3-column luxury pill strip on Mobile; classic inline row on Desktop */}
          <div className="grid grid-cols-3 lg:flex lg:flex-wrap items-center gap-2 sm:gap-4 lg:gap-7 w-full max-w-[340px] sm:max-w-[440px] lg:max-w-none px-2.5 py-2.5 lg:p-0 lg:pt-1 rounded-2xl lg:rounded-none bg-[#FFFDF8]/85 lg:bg-transparent border border-[#E8DFC8] lg:border-0 shadow-2xs lg:shadow-none text-[#49341F]">
            {/* Premium Designs */}
            <div className="flex flex-col lg:flex-row items-center justify-center gap-1 lg:gap-2">
              <svg className="w-4 h-4 stroke-[#8C6D37] fill-none shrink-0" viewBox="0 0 24 24" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 3h12l4 6-10 12L2 9z" />
                <path d="M10 3l2 6 2-6" />
                <path d="M2 9h20" />
              </svg>
              <span className="text-[10px] sm:text-[11px] lg:text-xs font-medium text-[#3E2B19] leading-tight">
                Premium Designs
              </span>
            </div>

            {/* Fully Customizable */}
            <div className="flex flex-col lg:flex-row items-center justify-center gap-1 lg:gap-2 border-x border-[#EDE2CF] lg:border-0 px-1 lg:px-0">
              <svg className="w-4 h-4 stroke-[#8C6D37] fill-none shrink-0" viewBox="0 0 24 24" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
              <span className="text-[10px] sm:text-[11px] lg:text-xs font-medium text-[#3E2B19] leading-tight">
                Fully Editable
              </span>
            </div>

            {/* Instant Live Publishing */}
            <div className="flex flex-col lg:flex-row items-center justify-center gap-1 lg:gap-2">
              <svg className="w-4 h-4 stroke-[#8C6D37] fill-none shrink-0" viewBox="0 0 24 24" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span className="text-[10px] sm:text-[11px] lg:text-xs font-medium text-[#3E2B19] leading-tight">
                Instant Live Link
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
