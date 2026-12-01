'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Smartphone,
  Laptop,
} from 'lucide-react';
import { Template } from '@/types';

interface LiveDemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  template: Template;
  initialDevice?: 'phone' | 'laptop';
}

export const LiveDemoModal: React.FC<LiveDemoModalProps> = ({
  isOpen,
  onClose,
  template,
  initialDevice = 'phone',
}) => {
  const [device, setDevice] = useState<'phone' | 'laptop'>(initialDevice);
  const [mounted, setMounted] = useState(false);
  const phoneIframeRef = useRef<HTMLIFrameElement>(null);
  const laptopIframeRef = useRef<HTMLIFrameElement>(null);
  const scrollContainerRef = useRef<HTMLElement>(null);
  const phoneSectionRef = useRef<HTMLElement>(null);
  const laptopSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync initial device & reset scroll position when modal opens
  useEffect(() => {
    if (isOpen) {
      setDevice(initialDevice);
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => {
        if (initialDevice === 'laptop' && laptopSectionRef.current) {
          laptopSectionRef.current.scrollIntoView({ behavior: 'auto' });
        } else if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = 0;
        }
      });
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen, initialDevice]);

  // Sync header Phone/Laptop indicator as user scrolls between views
  useEffect(() => {
    const root = scrollContainerRef.current;
    const phoneEl = phoneSectionRef.current;
    const laptopEl = laptopSectionRef.current;
    if (!isOpen || !root || !phoneEl || !laptopEl) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setDevice(entry.target === laptopEl ? 'laptop' : 'phone');
          }
        });
      },
      { root, threshold: 0.52 }
    );

    io.observe(phoneEl);
    io.observe(laptopEl);
    return () => io.disconnect();
  }, [isOpen]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  let baseUrl = template.liveDemoUrl || '/template-01';
  if (baseUrl === '/template-05') baseUrl = '/template-05.html';
  if (baseUrl === '/template-04') baseUrl = '/template-04.html';
  if (baseUrl === '/template-03') baseUrl = '/template-03.html';
  if (baseUrl === '/template-02') baseUrl = '/template-02.html';

  const phoneDemoUrl = `${baseUrl}?mode=demo&view=phone&auto=false`;
  const laptopDemoUrl = `${baseUrl}?mode=demo&view=laptop`;

  const scrollToSection = (target: 'phone' | 'laptop') => {
    setDevice(target);
    const el = target === 'phone' ? phoneSectionRef.current : laptopSectionRef.current;
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePrev = () => {
    const activeIframe = device === 'laptop' ? laptopIframeRef.current : phoneIframeRef.current;
    activeIframe?.contentWindow?.postMessage({ action: 'prevSlide' }, '*');
  };

  const handleNext = () => {
    const activeIframe = device === 'laptop' ? laptopIframeRef.current : phoneIframeRef.current;
    activeIframe?.contentWindow?.postMessage({ action: 'nextSlide' }, '*');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] bg-[#070B12]/95 backdrop-blur-xl flex flex-col text-[#F8F4EC] select-none animate-in fade-in duration-300"
      role="dialog"
      aria-modal="true"
    >
      {/* 1. TOP CONTROL BAR (Matching User's Reference Screenshot) */}
      <header className="h-16 px-4 sm:px-8 border-b border-[#232F46] bg-[#0E1524]/90 flex items-center justify-between gap-4 z-20 shrink-0">

        {/* Left: Back + Navigation Arrows */}
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#CBD5E1] hover:text-white bg-[#192236] hover:bg-[#222E48] border border-[#2B3A59] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>

          <div className="flex items-center gap-1 bg-[#151D2E] p-1 rounded-lg border border-[#24314A]">
            <button
              onClick={handlePrev}
              title="Previous Slide"
              className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#202B40] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[11px] text-[#64748B] px-1 font-mono">|</span>
            <button
              onClick={handleNext}
              title="Next Slide"
              className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#202B40] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span className="hidden md:inline-block font-serif text-sm text-[#E2D5BE] truncate max-w-[200px]">
            {template.title}
          </span>
        </div>

        {/* Center: Device View Switcher (clicks scroll smoothly; also auto-syncs on scroll) */}
        <div className="flex items-center bg-[#131B2C] p-1 rounded-full border border-[#263450] shadow-inner">
          <button
            onClick={() => scrollToSection('phone')}
            className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
              device === 'phone'
                ? 'bg-[#E5A842] text-[#0E1524] font-semibold shadow-md'
                : 'text-[#94A3B8] hover:text-[#E2D5BE]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Phone</span>
          </button>

          <button
            onClick={() => scrollToSection('laptop')}
            className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
              device === 'laptop'
                ? 'bg-[#E5A842] text-[#0E1524] font-semibold shadow-md'
                : 'text-[#94A3B8] hover:text-[#E2D5BE]'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>Laptop</span>
          </button>
        </div>

        {/* Right: Golden Action Button */}
        <div className="flex items-center gap-3">
          <Link
            href={`/customize/${template.id}`}
            onClick={onClose}
            className="px-3.5 sm:px-6 py-2 rounded-xl bg-[#E5A842] hover:bg-[#D49832] text-[#0E1524] font-semibold text-xs sm:text-sm tracking-wide shadow-[0_4px_18px_rgba(229,168,66,0.35)] transition-all transform hover:scale-[1.02] active:scale-[0.98] flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Choose this design</span>
            <span className="font-sans">→</span>
          </Link>
        </div>
      </header>

      {/* 2. SCROLLABLE DEMO SHOWCASE: FIRST MOBILE VIEW -> SCROLL DOWN FOR LAPTOP VIEW */}
      <main
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth relative bg-[radial-gradient(ellipse_at_top,rgba(229,168,66,0.12)_0%,rgba(14,21,36,0.92)_45%,#060A11_100%)]"
      >
        {/* =========================================================================
            STAGE 1: MOBILE VIEW FIRST (Centered Portrait Mobile Preview + Ambient Glow)
            ========================================================================= */}
        <section
          ref={phoneSectionRef}
          className="relative min-h-[calc(100dvh-64px)] w-full flex flex-col items-center justify-center px-3 py-4 sm:py-6"
        >
          {/* Ambient radial glow behind phone frame */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <div className="w-[min(560px,95vw)] h-[min(560px,70vh)] bg-[#E5A842]/12 rounded-full blur-[130px]" />
          </div>

          <div className="relative z-10 flex flex-col items-center w-full max-w-md">
            {/* Realistic Smartphone Frame (responsive width, full unobscured mobile viewport) */}
            <div className="relative w-[min(390px,calc(100vw-24px))] h-[min(760px,calc(100dvh-144px))] min-h-[480px] rounded-[36px] sm:rounded-[42px] border-[8px] sm:border-[10px] border-[#181F2C] shadow-[0_25px_70px_rgba(0,0,0,0.88),0_0_40px_rgba(229,168,66,0.16)] bg-[#091321] overflow-hidden flex flex-col">
              {/* Live Mobile Invitation Iframe */}
              <iframe
                ref={phoneIframeRef}
                src={phoneDemoUrl}
                title="Live Mobile Wedding Invitation Demo"
                className="w-full h-full border-none bg-[#091321]"
              />
            </div>

            {/* Scroll Prompt Cue -> Smooth Scrolls to Laptop View Below */}
            <button
              type="button"
              onClick={() => scrollToSection('laptop')}
              className="mt-3.5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#131B2C]/90 hover:bg-[#1C2740] border border-[#E5A842]/35 text-xs font-medium text-[#F3DFB8] shadow-lg transition-all cursor-pointer group"
            >
              <Laptop className="w-3.5 h-3.5 text-[#E5A842]" />
              <span>Scroll down for Laptop View</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#E5A842] group-hover:translate-y-0.5 transition-transform" />
            </button>
          </div>
        </section>

        {/* =========================================================================
            STAGE 2: LAPTOP VIEW (Appears When Scrolling Down)
            ========================================================================= */}
        <section
          ref={laptopSectionRef}
          className="relative min-h-[calc(100dvh-64px)] w-full flex flex-col items-center justify-center px-3 sm:px-8 py-6 sm:py-8 border-t border-[#1F2B42]/70 bg-[radial-gradient(ellipse_at_center,rgba(229,168,66,0.08)_0%,#060A11_75%)]"
        >
          <div className="w-full max-w-6xl flex flex-col items-center">
            <div className="w-full flex items-center justify-between gap-2 mb-3 px-1">
              <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                <Laptop className="w-4 h-4 text-[#E5A842]" />
                <span className="font-medium tracking-wide">Widescreen Laptop View</span>
              </div>

              <button
                type="button"
                onClick={() => scrollToSection('phone')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#131B2C] hover:bg-[#1C2740] border border-[#2B3A59] text-xs font-medium text-[#E2D5BE] transition-colors cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5 text-[#E5A842]" />
                <span>Back to Mobile View</span>
              </button>
            </div>

            {/* Widescreen Laptop Screen Mockup */}
            <div className="relative w-full h-[min(78dvh,740px)] min-h-[420px] rounded-2xl border-[5px] sm:border-[6px] border-[#1C2536] shadow-[0_24px_60px_rgba(0,0,0,0.9),0_0_40px_rgba(229,168,66,0.12)] bg-[#091321] overflow-hidden flex flex-col">
              {/* Laptop Top Bezel with Camera */}
              <div className="h-5 bg-[#1C2536] flex items-center justify-center px-4 shrink-0">
                <div className="w-1.5 h-1.5 rounded-full bg-[#0F172A]" />
              </div>

              {/* Live Widescreen Invitation Iframe */}
              <iframe
                ref={laptopIframeRef}
                src={laptopDemoUrl}
                title="Live Laptop Wedding Invitation Demo"
                className="w-full h-full border-none bg-[#091321]"
              />
            </div>

            {/* Bottom Interaction Hint */}
            <div className="mt-2.5 text-[11px] text-[#94A3B8] font-manrope flex flex-wrap items-center justify-center gap-2 text-center">
              <span>Scroll inside preview to explore all ceremonies</span>
              <span className="hidden sm:inline">•</span>
              <span className="hidden sm:inline">Use Header Phone / Laptop to switch views</span>
            </div>
          </div>
        </section>
      </main>
    </div>,
    document.body
  );
};

export default LiveDemoModal;
