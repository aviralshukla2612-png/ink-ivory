'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, PenLine, X, CheckCircle2 } from 'lucide-react';

interface TestimonialItem {
  id?: string;
  name: string;
  role: string;
  quote: string;
  rating?: number;
  image: string;
  href: string;
}

const FALLBACK_TESTIMONIALS: TestimonialItem[] = [
  {
    name: 'Aarav & Meera',
    role: 'Sheesh Mahal Theme',
    quote:
      'We customized our Sheesh Mahal invite in 10 minutes with our own song and photos. Every guest messaged us asking which studio designed it!',
    rating: 5,
    image: '/images/templates/sheesh-mahal-card.webp',
    href: '/templates/sheesh-mahal-mirror-palace-wedding',
  },
  {
    name: 'Riya & Arjun',
    role: 'Royal Navy Theme',
    quote:
      'Shared our wedding invite across 4 countries. Everyone loved the royal doors animation and custom soundtrack!',
    rating: 5,
    image: '/images/templates/royal-navy-wedding-card.jpg',
    href: '/templates/the-royal-navy-wedding',
  },
  {
    name: 'Kabir & Tara',
    role: 'Paper Palace Theme',
    quote:
      'Sharing one clean link saved us weeks of printing stress. The Hindi/English toggle was a huge hit with our grandparents.',
    rating: 5,
    image: '/images/templates/udaipur-palace-wedding-card.webp',
    href: '/templates/paper-palace-wedding',
  },
  {
    name: 'Karthik & Meenakshi',
    role: 'Thirumanam Theme',
    quote:
      'The typography, music, and interactive RSVP made our South Indian wedding invite feel like a bespoke heirloom.',
    rating: 5,
    image: '/images/templates/thirumanam-temple-card.webp',
    href: '/templates/thirumanam-south-indian-temple-wedding',
  },
  {
    name: 'Shreya & Jay',
    role: 'Jaipur Palace Theme',
    quote:
      'Our family WhatsApp group was flooded with compliments! The animated scenes felt like a mini wedding film.',
    rating: 5,
    image: '/images/templates/jaipur-royal-story-card.webp',
    href: '/templates/royal-jaipur-palace-story',
  },
  {
    name: 'Faran & Shanaya',
    role: 'Mughal Archway Theme',
    quote:
      'The 3D wax-seal envelope opening felt so regal on every phone screen. Effortless to edit and share.',
    rating: 5,
    image: '/images/templates/mughal-archway-card.webp',
    href: '/templates/royal-mughal-archway-wedding',
  },
  {
    name: 'Raghav & Ananya',
    role: 'Lakeside Terrace Theme',
    quote:
      'The watercolor palace art and music together created pure magic. Guests kept replaying it!',
    rating: 5,
    image: '/images/templates/lakeside-palace-card.webp',
    href: '/templates/royal-terrace-palace-wedding',
  },
  {
    name: 'Rhea & Ananya',
    role: 'Botanical Birthday Theme',
    quote:
      'Surprised my sister on her 25th birthday—she literally cried happy tears when the music and photos popped up!',
    rating: 5,
    image: '/images/birthday/birthday-preview-card.webp',
    href: '/templates/interactive-birthday-celebration',
  },
];

const THEME_OPTIONS = [
  { label: 'Sheesh Mahal Theme', image: '/images/templates/sheesh-mahal-card.webp', href: '/templates/sheesh-mahal-mirror-palace-wedding' },
  { label: 'Royal Navy Theme', image: '/images/templates/royal-navy-wedding-card.jpg', href: '/templates/the-royal-navy-wedding' },
  { label: 'Paper Palace Theme', image: '/images/templates/udaipur-palace-wedding-card.webp', href: '/templates/paper-palace-wedding' },
  { label: 'Thirumanam Theme', image: '/images/templates/thirumanam-temple-card.webp', href: '/templates/thirumanam-south-indian-temple-wedding' },
  { label: 'Jaipur Palace Theme', image: '/images/templates/jaipur-royal-story-card.webp', href: '/templates/royal-jaipur-palace-story' },
  { label: 'Mughal Archway Theme', image: '/images/templates/mughal-archway-card.webp', href: '/templates/royal-mughal-archway-wedding' },
  { label: 'Lakeside Terrace Theme', image: '/images/templates/lakeside-palace-card.webp', href: '/templates/royal-terrace-palace-wedding' },
  { label: 'Botanical Birthday Theme', image: '/images/birthday/birthday-preview-card.webp', href: '/templates/interactive-birthday-celebration' },
];

export const Testimonials: React.FC = () => {
  const [items, setItems] = useState<TestimonialItem[]>(FALLBACK_TESTIMONIALS);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [themeLabel, setThemeLabel] = useState(THEME_OPTIONS[0].label);
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const syncTestimonials = () => {
      fetch('/api/testimonials', { cache: 'no-store' })
        .then((r) => r.json())
        .then((json) => {
          if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
            setItems(json.data);
          }
        })
        .catch(() => {});
    };

    syncTestimonials();
    window.addEventListener('focus', syncTestimonials);
    const interval = setInterval(syncTestimonials, 10000);
    return () => {
      window.removeEventListener('focus', syncTestimonials);
      clearInterval(interval);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const selected = THEME_OPTIONS.find((t) => t.label === themeLabel) || THEME_OPTIONS[0];
      const res = await fetch('/api/testimonials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          role: selected.label,
          rating,
          quote,
          image: selected.image,
          href: selected.href,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json?.error || 'Could not submit review.');
        return;
      }
      setItems((prev) => [json.data, ...prev]);
      setSubmitted(true);
      setName('');
      setQuote('');
      setRating(5);
      setTimeout(() => {
        setModalOpen(false);
        setSubmitted(false);
      }, 1400);
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="relative w-full py-12 md:py-14 overflow-hidden border-t border-[#E6D9C5]/70 bg-[#FAF6F0]">
      <style>{`
        @keyframes yamHorizontalMarquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .yam-h-marquee {
          display: flex;
          width: max-content;
          will-change: transform;
          animation: yamHorizontalMarquee 42s linear infinite;
        }
        .yam-h-marquee-wrap:hover .yam-h-marquee {
          animation-play-state: paused;
        }
      `}</style>

      {/* Generated Luxury Champagne-Silk & Gold-Foil Background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center pointer-events-none"
        style={{
          backgroundImage: "url('/images/testimonials-bg.jpg')",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#FAF6F0]/60 via-[#FAF6F0]/35 to-[#FAF6F0]/70 pointer-events-none"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#9A7440] mb-1.5">
            In Their Own Words
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-[42px] font-semibold text-[#1E140B] tracking-tight leading-tight">
            Couples and families love us
          </h2>
          <p className="text-sm sm:text-base text-[#6A5745] mt-1.5">
            Hover any card to read their story, or share your own experience.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[#C6A467] bg-white/90 hover:bg-[#1E140B] hover:text-white text-[#1E140B] text-xs font-semibold tracking-wide shadow-sm transition-all cursor-pointer"
          >
            <PenLine className="w-3.5 h-3.5" />
            Write a Review
          </button>
        </div>
      </div>

      {/* Horizontal Marquee with Soft Left/Right Fade */}
      <div className="yam-h-marquee-wrap relative w-full overflow-hidden">
        <div className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-24 z-20 bg-gradient-to-r from-[#FAF6F0] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-24 z-20 bg-gradient-to-l from-[#FAF6F0] to-transparent" />

        <div className="yam-h-marquee gap-5 px-4">
          {[...items, ...items].map((item, idx) => (
            <Link
              key={`${item.id || item.name}-${idx}`}
              href={item.href}
              className="group relative shrink-0 w-[250px] sm:w-[270px] h-[350px] sm:h-[370px] rounded-3xl overflow-hidden border border-[#DFC9A6] shadow-[0_14px_34px_rgba(30,20,11,0.12)] transition-transform duration-300 hover:-translate-y-1.5 hover:border-[#C6A467]"
            >
              {/* Full-Bleed Portrait / Template Art */}
              <Image
                src={item.image}
                alt={`${item.name} — ${item.role}`}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-105"
                sizes="270px"
              />

              {/* Subtle Top-Right Arrow Circle */}
              <div className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full border border-white/50 bg-[#1E140B]/35 backdrop-blur-md text-white flex items-center justify-center transition-all duration-300 group-hover:bg-[#C6A467] group-hover:border-[#C6A467] group-hover:scale-105">
                <ArrowUpRight className="w-4 h-4" />
              </div>

              {/* Frosted Glass Bottom Overlay */}
              <div className="absolute inset-x-0 bottom-0 z-10 p-4 bg-gradient-to-t from-[#160E08]/95 via-[#160E08]/75 to-transparent backdrop-blur-[6px] transition-all duration-300">
                <div className="text-[12px] tracking-[0.12em] text-[#E5B95C] mb-1">
                  {'★'.repeat(Math.min(5, Math.max(1, item.rating || 5)))}
                </div>
                <p className="font-serif text-[18px] font-semibold text-white leading-tight">
                  {item.name}
                </p>
                <p className="text-[11.5px] font-medium text-[#E6D5B8] mt-0.5">
                  {item.role}
                </p>

                {/* Quote smoothly expands on hover */}
                <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out">
                  <p className="overflow-hidden text-[12px] leading-relaxed text-[#F5EFE6]/95 mt-0 group-hover:mt-2.5">
                    “{item.quote}”
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Frontend Write a Review Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] border border-[#DFC9A6] rounded-3xl w-full max-w-md p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close review modal"
              className="absolute top-4 right-4 text-[#7A644E] hover:text-[#1E140B] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#9A7440] mb-1">
              Share Your Story
            </p>
            <h3 className="font-serif text-2xl font-semibold text-[#1E140B] mb-4">
              Write a Review
            </h3>

            {submitted ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                <p className="font-serif text-lg text-[#1E140B]">
                  Thank you! Your review is now live.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#5E4B3B] mb-1">
                    Your Name(s)
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="e.g. Aarav & Meera"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFD2BE] bg-white text-sm text-[#1E140B]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#5E4B3B] mb-1">
                      Theme Used
                    </label>
                    <select
                      value={themeLabel}
                      onChange={(e) => setThemeLabel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] bg-white text-sm text-[#1E140B]"
                    >
                      {THEME_OPTIONS.map((t) => (
                        <option key={t.label} value={t.label}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5E4B3B] mb-1">
                      Rating
                    </label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] bg-white text-sm text-[#1E140B]"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {'★'.repeat(n)} ({n}/5)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5E4B3B] mb-1">
                    Your Review
                  </label>
                  <textarea
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    required
                    rows={3}
                    placeholder="Tell us how your guests loved the invitation..."
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFD2BE] bg-white text-sm text-[#1E140B]"
                  />
                </div>

                {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-[#1E140B] hover:bg-[#3A2818] text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
