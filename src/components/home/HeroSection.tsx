'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Edit3, Play, Sparkles } from 'lucide-react';
import { usePlatformSettings } from '@/context/PlatformSettingsContext';

interface ShowcaseCard {
  id: string;
  label: string;
  badge: string;
  href: string;
  image: string;
  bg: string;
}

const MOBILE_SHOWCASE_DECK: ShowcaseCard[] = [
  {
    id: 'tpl-10',
    label: 'Lotus Story',
    badge: '🪷 9-Scene Story',
    href: '/template-10',
    image: '/images/templates/lotus-temple-story-card.webp',
    bg: '#120B08',
  },
  {
    id: 'tpl-09',
    label: 'Editorial Video',
    badge: '🎬 Music & Video',
    href: '/template-09',
    image: '/images/templates/editorial-video-card-v3.webp',
    bg: '#181615',
  },
  {
    id: 'tpl-07',
    label: 'Mughal Arch',
    badge: '🕌 Mughal Story',
    href: '/template-07',
    image: '/images/templates/mughal-archway-card.webp',
    bg: '#1B120C',
  },
  {
    id: 'tpl-08',
    label: 'Jaipur Story',
    badge: '👑 Royal Cinema',
    href: '/template-08',
    image: '/images/templates/jaipur-royal-story-card.webp',
    bg: '#241216',
  },
  {
    id: 'tpl-06',
    label: 'Lake Palace',
    badge: '📖 3D Flipbook',
    href: '/template-06',
    image: '/images/templates/lakeside-palace-card.webp',
    bg: '#1F1710',
  },
  {
    id: 'tpl-04',
    label: 'Udaipur Palace',
    badge: '🏰 Pop-Up Gate',
    href: '/template-04',
    image: '/images/templates/udaipur-palace-wedding-card.webp',
    bg: '#231618',
  },
  {
    id: 'tpl-02',
    label: 'Royal Heritage',
    badge: '🪔 Kudmayi',
    href: '/template-02',
    image: '/images/templates/arjun-sia-heritage-card.webp',
    bg: '#1E170F',
  },
  {
    id: 'tpl-01',
    label: 'Royal Navy',
    badge: '✨ Gold Foil',
    href: '/template-01',
    image: '/images/templates/royal-navy-wedding-card.webp',
    bg: '#0A1120',
  },
];

function getCircularOffset(index: number, active: number, total: number): number {
  let diff = index - active;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export const HeroSection: React.FC = () => {
  const { formatPrice } = usePlatformSettings();
  const [activeCard, setActiveCard] = useState(0);
  const pauseUntilRef = useRef<number>(0);
  const touchStartXRef = useRef<number | null>(null);

  const deckLen = MOBILE_SHOWCASE_DECK.length;

  // Silky continuous auto-shuffle on mobile/tablet every 2.8 seconds
  useEffect(() => {
    const id = setInterval(() => {
      if (Date.now() < pauseUntilRef.current) return;
      setActiveCard((prev) => (prev + 1) % deckLen);
    }, 2800);
    return () => clearInterval(id);
  }, [deckLen]);

  const jumpToCard = (idx: number) => {
    pauseUntilRef.current = Date.now() + 4500;
    setActiveCard(((idx % deckLen) + deckLen) % deckLen);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchStartXRef.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || !e.changedTouches[0]) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 32) {
      jumpToCard(dx < 0 ? activeCard + 1 : activeCard - 1);
    }
  };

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

          {/* MOBILE & TABLET SHOWCASE (< lg): Smooth Shuffling 3D Fanned Invitation Deck */}
          <div className="lg:hidden w-full max-w-[348px] sm:max-w-[440px] mb-4 sm:mb-6 select-none">
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative w-full h-[196px] sm:h-[238px] flex items-center justify-center touch-pan-y"
            >
              {/* Soft warm champagne spotlight glow behind the fanned invitation suite */}
              <div
                className="absolute inset-x-6 top-4 bottom-2 rounded-full blur-2xl pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(212,175,55,0.28) 0%, rgba(167,123,53,0.08) 60%, transparent 100%)',
                }}
              />

              {MOBILE_SHOWCASE_DECK.map((card, idx) => {
                const offset = getCircularOffset(idx, activeCard, deckLen);
                const isCenter = offset === 0;
                const isLeft = offset === -1;
                const isRight = offset === 1;
                const isVisible = Math.abs(offset) <= 1;
                const isStaging = Math.abs(offset) === 2;

                let transform = 'translate3d(0, 14px, 0) scale(0.62) rotate(0deg)';
                let opacity = 0;
                let zIndex = 1;

                if (isCenter) {
                  transform = 'translate3d(0, 0, 0) scale(1) rotate(0deg)';
                  opacity = 1;
                  zIndex = 30;
                } else if (isLeft) {
                  transform = 'translate3d(-78%, 10px, 0) scale(0.80) rotate(-9deg)';
                  opacity = 0.96;
                  zIndex = 20;
                } else if (isRight) {
                  transform = 'translate3d(78%, 10px, 0) scale(0.80) rotate(9deg)';
                  opacity = 0.96;
                  zIndex = 20;
                } else if (offset === -2) {
                  transform = 'translate3d(-112%, 18px, 0) scale(0.64) rotate(-15deg)';
                  opacity = 0;
                  zIndex = 10;
                } else if (offset === 2) {
                  transform = 'translate3d(112%, 18px, 0) scale(0.64) rotate(15deg)';
                  opacity = 0;
                  zIndex = 10;
                }

                const cardStyle: React.CSSProperties = {
                  transform,
                  opacity,
                  zIndex,
                  backgroundColor: card.bg,
                  pointerEvents: isVisible ? 'auto' : 'none',
                  transition:
                    'transform 720ms cubic-bezier(0.22, 1, 0.36, 1), opacity 540ms ease, box-shadow 540ms ease',
                  willChange: isVisible || isStaging ? 'transform, opacity' : 'auto',
                };

                const cardInner = (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.image}
                      alt={`${card.label} Wedding Invitation`}
                      loading={idx <= 2 || idx === deckLen - 1 ? 'eager' : 'lazy'}
                      className="block w-full h-full object-cover object-center"
                    />
                    <div
                      className={`absolute inset-0 transition-opacity duration-500 ${
                        isCenter
                          ? 'bg-gradient-to-t from-black/75 via-transparent to-black/25'
                          : 'bg-gradient-to-t from-black/70 via-transparent to-transparent'
                      }`}
                    />

                    {/* Center-only top badge & Live Demo pill */}
                    <span
                      className={`absolute top-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm border border-[#E5C982]/50 text-[8px] font-bold tracking-wider uppercase text-[#F8E7BE] transition-opacity duration-300 ${
                        isCenter ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      {card.badge}
                    </span>

                    <span
                      className={`absolute bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 rounded-full bg-[#FFFDF8] text-[#1F1916] text-[9.5px] font-bold shadow-md transition-all duration-300 ${
                        isCenter ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full bg-[#E5A842] flex items-center justify-center">
                        <Play className="w-2 h-2 fill-[#1F1916] text-[#1F1916] ml-0.5" />
                      </span>
                      <span>Live Demo</span>
                    </span>

                    {/* Side-wing subtle title label */}
                    <span
                      className={`absolute bottom-2 inset-x-1.5 text-[9px] font-semibold tracking-wider uppercase text-[#F4E6D0] text-center truncate transition-opacity duration-300 ${
                        isCenter ? 'opacity-0' : 'opacity-100'
                      }`}
                    >
                      {card.label}
                    </span>
                  </>
                );

                const frameClass = `absolute top-1.5 w-[134px] h-[182px] sm:w-[162px] sm:h-[220px] rounded-2xl overflow-hidden ${
                  isCenter
                    ? 'border-2 border-[#D4AF37] shadow-[0_18px_38px_rgba(38,26,15,0.34)]'
                    : 'border border-[#D7B875]/75 shadow-[0_12px_26px_rgba(38,26,15,0.22)] cursor-pointer'
                }`;

                return (
                  <Link
                    key={card.id}
                    href={card.href}
                    onClick={(e) => {
                      if (!isCenter) {
                        e.preventDefault();
                        jumpToCard(idx);
                      }
                    }}
                    aria-label={
                      isCenter
                        ? `Preview ${card.label} Invitation`
                        : `Focus ${card.label} Invitation`
                    }
                    tabIndex={isVisible ? 0 : -1}
                    className={frameClass}
                    style={cardStyle}
                  >
                    {cardInner}
                  </Link>
                );
              })}
            </div>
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
