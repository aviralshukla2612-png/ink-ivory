'use client';

import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';

const STEPS = [
  {
    number: 1,
    title: 'Select your template',
    description:
      'Pick from royal palace, Sheesh Mahal, temple, birthday, or romantic animated designs.',
  },
  {
    number: 2,
    title: 'Add your details & photos',
    description:
      'Enter couple names, ceremony dates, and venues, and upload your photos if the template supports them.',
  },
  {
    number: 3,
    title: 'Choose your song',
    description:
      'Pick a romantic soundtrack from our curated music library or upload your own custom song.',
  },
  {
    number: 4,
    title: 'Publish & share on WhatsApp',
    description:
      'Go live instantly and share your invitation link with family and guests in one tap.',
  },
];

const FAQS = [
  {
    question: 'Can I personalize the invitation with our names and wedding details?',
    answer:
      "Absolutely! Make the invitation truly yours by adding the bride and groom's names, wedding date, event details, and other personal information supported by your chosen template.",
  },
  {
    question: 'How do I create my wedding invitation?',
    answer:
      'Simply explore our beautiful invitation templates, choose the design you love, and customize it with your special details. Your dream invitation is just a few steps away.',
  },
  {
    question: 'Can I share my invitation directly on WhatsApp?',
    answer:
      'Of course! Your digital invitation makes sharing effortless. Send it to your family, friends, and loved ones through WhatsApp or other supported sharing options.',
  },
  {
    question: 'Will my invitation look beautiful on mobile phones?',
    answer:
      'Yes! Our digital invitation designs are made to create a beautiful viewing experience on mobile devices, so your guests can enjoy your special announcement wherever they are.',
  },
  {
    question: 'Can I include multiple wedding functions in my invitation?',
    answer:
      'You can choose a template that supports your celebration details and include functions such as Haldi, Mehendi, Sangeet, Wedding, and Reception wherever the design allows.',
  },
  {
    question: 'Do my guests need to download an app to view the invitation?',
    answer:
      'Your digital invitation is designed to be shared online. Guests can open the invitation through its supported viewing link in a web browser without needing a dedicated invitation app.',
  },
  {
    question: 'Can I choose a different invitation style for my wedding?',
    answer:
      'Definitely! Explore our collection of elegant, romantic, and creative invitation designs to find the perfect style that reflects your love story and celebration.',
  },
  {
    question: 'Can I use YouAreMine for occasions other than weddings?',
    answer:
      "Yes! YouAreMine is designed for celebrating special moments, including birthdays, anniversaries, Valentine's Day, romantic surprises, and other occasions featured in our collection.",
  },
  {
    question: 'What if I need help creating my invitation?',
    answer:
      "We're here to help! If you have questions about choosing a template or personalizing your invitation, reach out to our support team and we'll help you make your special moment memorable.",
  },
];

export const HowItWorks: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFaq = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="how-it-works"
      className="relative w-full py-20 md:py-28 overflow-hidden border-t border-[#E6D9C5]/70 bg-[#FAF6F0]"
    >
      {/* Subtle Luxury Champagne-Gold Ambient Glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 70% 50% at 15% 20%, rgba(214, 177, 114, 0.10), transparent 70%), radial-gradient(ellipse 65% 55% at 85% 80%, rgba(198, 164, 103, 0.08), transparent 70%)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: How it works */}
          <div className="lg:col-span-5">
            <h2 className="font-serif text-3xl sm:text-4xl md:text-[42px] font-semibold text-[#1E140B] tracking-tight mb-9">
              How it works
            </h2>

            <div className="space-y-8">
              {STEPS.map((step) => (
                <div key={step.number} className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-[#EFE0E3] border border-[#DFC6CB] text-[#8F3A4E] font-serif text-sm font-semibold flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    {step.number}
                  </div>
                  <div>
                    <h3 className="text-[16px] sm:text-[17px] font-semibold text-[#1E140B] mb-1">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#5E4B3B]">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Questions */}
          <div className="lg:col-span-7">
            <h2 className="font-serif text-3xl sm:text-4xl md:text-[42px] font-semibold text-[#1E140B] tracking-tight mb-7">
              Questions
            </h2>

            <div className="divide-y divide-[#E4D6C1] border-t border-b border-[#E4D6C1] bg-[#FFFDF9] rounded-2xl px-5 sm:px-7 shadow-[0_12px_32px_rgba(45,30,15,0.04)]">
              {FAQS.map((faq, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div key={idx} className="py-5">
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <span className="text-[15px] sm:text-[16px] font-semibold text-[#1E140B] group-hover:text-[#8F3A4E] transition-colors">
                        {faq.question}
                      </span>
                      <span className="text-[#7A644E] shrink-0">
                        {isOpen ? (
                          <X className="w-4 h-4" />
                        ) : (
                          <Plus className="w-4 h-4" />
                        )}
                      </span>
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm leading-relaxed text-[#5E4B3B] pr-6">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
