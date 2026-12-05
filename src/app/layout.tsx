import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { NativeAppProvider } from '@/components/native/NativeAppProvider';
import MainContentShell from '@/components/layout/MainContentShell';
import { MarketingPixels } from '@/components/marketing/MarketingPixels';
import { getPublicMarketingConfig } from '@/lib/marketing/config';
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/seo';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const mkt = getPublicMarketingConfig();
  const verificationOther: Record<string, string> = {};
  if (mkt.metaDomainVerification) {
    verificationOther['facebook-domain-verification'] = mkt.metaDomainVerification;
  }

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: 'You Are Mine — Bespoke Digital Invitation Web Pages for Life’s Special Moments',
      template: '%s | You Are Mine',
    },
    description:
      'Discover, personalize, and publish luxury interactive digital invitation web pages for weddings, engagements, anniversaries, birthdays, and special moments.',
    keywords: [
      'digital wedding invitation website',
      'luxury digital invitation India',
      'online wedding card with music and RSVP',
      'interactive wedding website',
      'personalized digital invitation web page',
      'anniversary invitation page',
    ],
    icons: {
      icon: '/favicon.ico',
      shortcut: '/favicon.ico',
      apple: '/logo.webp',
    },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_IN',
      url: SITE_URL,
      title: 'You Are Mine — Bespoke Digital Invitation Web Pages',
      description:
        'Discover, personalize, and publish luxury interactive digital invitation web pages for weddings, anniversaries, and milestone celebrations.',
      images: [
        {
          url: DEFAULT_OG_IMAGE,
          width: 1200,
          height: 630,
          alt: 'You Are Mine — Bespoke Digital Invitations',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'You Are Mine — Bespoke Digital Invitation Web Pages',
      description:
        'Luxury interactive digital invitations with wax-seal envelopes, live music, countdowns, and guest RSVPs.',
      images: [DEFAULT_OG_IMAGE],
    },
    verification: {
      ...(mkt.googleSiteVerification ? { google: mkt.googleSiteVerification } : {}),
      ...(Object.keys(verificationOther).length > 0 ? { other: verificationOther } : {}),
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const mkt = getPublicMarketingConfig();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Alex+Brush&family=Allura&family=Cinzel:wght@500;600;700;800;900&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=Great+Vibes&family=Inter:wght@300;400;500;600;700&family=Manrope:wght@300;400;500;600;700;800&family=Montserrat:wght@700;800;900&family=Outfit:wght@700;800;900&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&display=swap"
          rel="stylesheet"
        />
        {/* Critical LCP Image Preload for Mobile (<768px: 32KB) & Desktop (>=768px: 121KB) */}
        <link
          rel="preload"
          as="image"
          href="/herobg-mobile.webp"
          media="(max-width: 767px)"
          type="image/webp"
          fetchPriority="high"
        />
        <link
          rel="preload"
          as="image"
          href="/herobg.webp"
          media="(min-width: 768px)"
          type="image/webp"
          fetchPriority="high"
        />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="theme-color" content="#F8F4EC" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />
        <script src="https://checkout.razorpay.com/v1/checkout.js" async></script>
        <script
          async
          src="https://seomastertool.emperorsmartsolutions.com/p/emp.js?k=emp_pk_455faa2fa234144805a2"
        ></script>
      </head>
      <body className="min-h-dvh flex flex-col bg-[#F8F4EC] text-[#49341F] selection:bg-[#EDE2CF] selection:text-[#49341F]">
        <MarketingPixels
          initialConfig={{
            pixelId: mkt.pixelId,
            pixelEnabled: mkt.pixelEnabled,
            ga4MeasurementId: mkt.ga4MeasurementId,
          }}
        />
        <CartProvider>
          <WishlistProvider>
            <NativeAppProvider>
              <Navbar />
              <MainContentShell>{children}</MainContentShell>
              <Footer />
            </NativeAppProvider>
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
