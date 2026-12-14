import React from 'react';
import { HeroSection } from '@/components/home/HeroSection';
import { ShopByOccasion } from '@/components/home/ShopByOccasion';
import { FeaturedTemplates } from '@/components/home/FeaturedTemplates';
import { HowItWorks } from '@/components/home/HowItWorks';
import { WhyChooseInkAndIvory } from '@/components/home/WhyChooseCardly';
import { Testimonials } from '@/components/home/Testimonials';
import { JsonLd } from '@/components/seo/JsonLd';
import { HomeInitialLoader } from '@/components/home/HomeInitialLoader';
import { buildPageMetadata, SITE_NAME, SITE_URL } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'You Are Mine — Luxury Digital Wedding & Event Invitation Websites',
  description:
    'Create bespoke animated digital wedding invitations, engagement websites, and birthday cards with music, countdowns, maps, and instant WhatsApp sharing at ₹299.',
  path: '/',
  keywords: [
    'digital wedding invitation India',
    'online wedding invite with music',
    'animated wedding invitation website',
    'royal Indian wedding e-card',
    'You Are Mine invitations',
  ],
});

export default function HomePage() {
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.webp`,
    sameAs: ['https://www.instagram.com/youaremine.online/'],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: 'concierge@youaremine.online',
    },
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/templates?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <div className="flex flex-col w-full">
      <HomeInitialLoader />
      <JsonLd data={[organizationSchema, websiteSchema]} />
      {/* SECTION 2: HERO BANNER (Full Viewport Hero Experience) */}
      <HeroSection />

      {/* SECTION 3: SHOP BY OCCASION (Dedicated Standalone Strip with Botanical & Ribbon Accents) */}
      <ShopByOccasion />

      {/* SECTION 4: FEATURED DESIGNS (Dedicated Gallery Section with bg1.png Background) */}
      <FeaturedTemplates />

      {/* SECTION 5: HOW IT WORKS (3 SIMPLE DIGITAL STEPS) */}
      <HowItWorks />

      {/* SECTION 6: WHY CHOOSE YOU ARE MINE */}
      <WhyChooseInkAndIvory />

      {/* SECTION 7: CUSTOMER TESTIMONIALS */}
      <Testimonials />
    </div>
  );
}
