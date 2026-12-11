import type { Metadata } from 'next';
import { headers } from 'next/headers';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { PlatformSettingsProvider, PlatformStatusBanner } from '@/context/PlatformSettingsContext';
import { NativeAppProvider } from '@/components/native/NativeAppProvider';
import MainContentShell from '@/components/layout/MainContentShell';
import { MarketingPixels } from '@/components/marketing/MarketingPixels';
import { SiteVisitTracker } from '@/components/analytics/SiteVisitTracker';
import { getPublicMarketingConfig } from '@/lib/marketing/config';
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/seo';

// Dynamic rendering enables per-request cryptographic CSP nonces (strict script-src without 'unsafe-inline')
export const dynamic = 'force-dynamic';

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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const hdrs = await headers();
  const nonce = hdrs.get('x-nonce') || undefined;
  const mkt = getPublicMarketingConfig();
  const safeHeadPixelId =
    mkt.pixelEnabled && /^\d{5,30}$/.test(mkt.pixelId) ? mkt.pixelId : '';
  const headPixelLiteral = safeHeadPixelId ? JSON.stringify(safeHeadPixelId) : '';

  return (
    <html lang="en">
      <head>
        {safeHeadPixelId ? (
          <>
            {/* Meta Pixel Code */}
            <script
              nonce={nonce}
              suppressHydrationWarning
              dangerouslySetInnerHTML={{
                __html: `!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
if(window.__yamFbqInited!==${headPixelLiteral}&&!/^\\/(admin|embed|invite|template-|valentine|birthday|date-planner|preview)(\\/|$)/.test(window.location.pathname)){window.__yamFbqInited=${headPixelLiteral};window.__yamInitialPvPath=window.location.pathname;window.__yamInitialPvEventId='yam_pageview_'+Date.now()+'_'+Math.random().toString(36).slice(2,10);fbq('init',${headPixelLiteral});fbq('track','PageView',undefined,{eventID:window.__yamInitialPvEventId});}`,
              }}
            />
            <noscript>
              <img
                height="1"
                width="1"
                style={{ display: 'none' }}
                src={`https://www.facebook.com/tr?id=${encodeURIComponent(safeHeadPixelId)}&ev=PageView&noscript=1`}
                alt=""
              />
            </noscript>
            {/* End Meta Pixel Code */}
          </>
        ) : null}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Alex+Brush&family=Allura&family=Baloo+2:wght@500;600;700&family=Cinzel:wght@500;600;700;800;900&family=Corinthia:wght@400;700&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=Great+Vibes&family=Inter:wght@300;400;500;600;700&family=Kalam:wght@400;700&family=Manrope:wght@300;400;500;600;700;800&family=Montserrat:wght@700;800;900&family=Outfit:wght@700;800;900&family=Pinyon+Script&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&family=Tiro+Devanagari+Hindi:ital@0;1&display=swap"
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
        <script nonce={nonce} suppressHydrationWarning src="https://checkout.razorpay.com/v1/checkout.js" async></script>
      </head>
      <body className="min-h-dvh flex flex-col bg-[#F8F4EC] text-[#49341F] selection:bg-[#EDE2CF] selection:text-[#49341F]">
        <MarketingPixels
          nonce={nonce}
          initialConfig={{
            pixelId: mkt.pixelId,
            pixelEnabled: mkt.pixelEnabled,
            ga4MeasurementId: mkt.ga4MeasurementId,
          }}
        />
        <SiteVisitTracker />
        <PlatformSettingsProvider>
          <CartProvider>
            <WishlistProvider>
              <NativeAppProvider>
                <PlatformStatusBanner />
                <Navbar />
                <MainContentShell>{children}</MainContentShell>
                <Footer />
              </NativeAppProvider>
            </WishlistProvider>
          </CartProvider>
        </PlatformSettingsProvider>
      </body>
    </html>
  );
}
