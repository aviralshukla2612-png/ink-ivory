const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const outDir = 'd:/ess card/play_store_package';
const phoneDir = path.join(outDir, '03_phone_screenshots_1080x1920');
const tab7Dir = path.join(outDir, '04_tablet_7inch_1200x1920');
const tab10Dir = path.join(outDir, '05_tablet_10inch_1600x2560');
const deskDir = path.join(outDir, '06_desktop_chromebook_1920x1080');

// All available high-fidelity app screens from your project
const showcaseScreens = [
  {
    src: 'd:/ess card/template04_screenshots/template04_mobile_gate.png',
    title: 'GRAND ROYAL ENTRANCE',
    subtitle: 'Touch to open ceremonial palace gates with royal music',
    tag: '3D INTERACTIVE GATES'
  },
  {
    src: 'd:/ess card/template04_screenshots/template04_mobile_slide1.png',
    title: 'BESPOKE ROYAL WEDDING',
    subtitle: 'Hand-pressed gold foil stationery and personalized details',
    tag: 'HAND-CRAFTED ATELIER'
  },
  {
    src: 'd:/ess card/template04_screenshots/template04_mobile_slide2.png',
    title: 'SAVE THE DATE CALENDAR',
    subtitle: 'Sacred dates, royal countdown, and auspicious timings',
    tag: 'CEREMONY SCHEDULER'
  },
  {
    src: 'd:/ess card/template04_screenshots/template04_mobile_slide3.png',
    title: 'MULTI-DAY ITINERARY',
    subtitle: 'Dedicated slides for Haldi, Mehendi, Sangeet & Reception',
    tag: 'EVENT TIMELINES'
  },
  {
    src: 'd:/ess card/template04_screenshots/template04_mobile_slide4.png',
    title: 'FAMILY BLESSINGS',
    subtitle: 'Honor parents, family lineage, and heartfelt invocations',
    tag: 'SACRED BLESSINGS'
  },
  {
    src: 'd:/ess card/template04_screenshots/template04_mobile_slide5.png',
    title: 'PALACE VENUE & DIRECTIONS',
    subtitle: 'Integrated Google Maps navigation for all wedding guests',
    tag: 'ONE-TAP NAVIGATION'
  },
  {
    src: 'd:/ess card/template04_screenshots/template04_mobile_slide6.png',
    title: 'SEND WISHES ON WHATSAPP',
    subtitle: 'Personalized celebration greetings with zero RSVP hassle',
    tag: 'EFFORTLESS SHARING'
  }
];

async function generatePremiumFramedScreenshots() {
  // 1. Phone Mockups: 1080 x 1920 (9:16)
  const phoneW = 1080;
  const phoneH = 1920;
  const cardW = 760;
  const cardH = 1380;
  const cardX = Math.floor((phoneW - cardW) / 2);
  const cardY = 460;

  for (let i = 0; i < showcaseScreens.length; i++) {
    const item = showcaseScreens[i];
    const screenBuffer = await sharp(item.src)
      .resize(cardW, cardH, { fit: 'cover' })
      .toBuffer();

    const escapedTitle = item.title.replace(/&/g, '&amp;');
    const escapedSubtitle = item.subtitle.replace(/&/g, '&amp;');
    const escapedTag = item.tag.replace(/&/g, '&amp;');

    const bannerSvg = Buffer.from(`
      <svg width="${phoneW}" height="${phoneH}">
        <defs>
          <linearGradient id="bgGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#2D0B16" />
            <stop offset="45%" stop-color="#1A050D" />
            <stop offset="100%" stop-color="#0E0207" />
          </linearGradient>
          <linearGradient id="goldBorder" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#F3E5AB" />
            <stop offset="50%" stop-color="#D4AF37" />
            <stop offset="100%" stop-color="#AA771C" />
          </linearGradient>
          <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="16" stdDeviation="24" flood-color="#000000" flood-opacity="0.8" />
          </filter>
        </defs>
        <!-- Luxury Canvas Background -->
        <rect width="${phoneW}" height="${phoneH}" fill="url(#bgGrad)" />
        <!-- Top Arch Badge -->
        <rect x="${Math.floor((phoneW - 240) / 2)}" y="110" width="240" height="36" rx="18" fill="rgba(212, 175, 55, 0.15)" stroke="url(#goldBorder)" stroke-width="1.5" />
        <text x="50%" y="133" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#F3E5AB" letter-spacing="2">
          ${escapedTag}
        </text>
        <!-- Main Gold Headline -->
        <text x="50%" y="220" text-anchor="middle" font-family="serif" font-size="44" font-weight="700" fill="#FFFFFF" letter-spacing="1">
          ${escapedTitle}
        </text>
        <!-- Subtitle -->
        <text x="50%" y="280" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="400" fill="#D8B77B" letter-spacing="0.5">
          ${escapedSubtitle}
        </text>
        <!-- Smartphone Luxury Bezel Outer Shadow -->
        <rect x="${cardX - 12}" y="${cardY - 12}" width="${cardW + 24}" height="${cardH + 24}" rx="48" fill="#1C1819" stroke="url(#goldBorder)" stroke-width="3" filter="url(#shadow)" />
        <!-- Inner Border -->
        <rect x="${cardX - 4}" y="${cardY - 4}" width="${cardW + 8}" height="${cardH + 8}" rx="40" fill="none" stroke="#222222" stroke-width="2" />
      </svg>
    `);

    // Rounded screen mask for device viewport
    const roundedScreen = await sharp(screenBuffer)
      .composite([{
        input: Buffer.from(`<svg width="${cardW}" height="${cardH}"><rect width="${cardW}" height="${cardH}" rx="36" fill="#fff" /></svg>`),
        blend: 'dest-in'
      }])
      .png()
      .toBuffer();

    await sharp(bannerSvg)
      .composite([{ input: roundedScreen, left: cardX, top: cardY }])
      .jpeg({ quality: 95 })
      .toFile(path.join(phoneDir, `phone_${String(i + 1).padStart(2, '0')}.jpg`));
  }
  console.log('Created: Premium Framed Phone Screenshots (1080x1920)');

  // 2. 7-inch & 10-inch Tablets
  for (let i = 0; i < showcaseScreens.length; i++) {
    const item = showcaseScreens[i];
    const srcPhone = path.join(phoneDir, `phone_${String(i + 1).padStart(2, '0')}.jpg`);
    await sharp(srcPhone)
      .resize(1200, 1920, { fit: 'cover' })
      .jpeg({ quality: 95 })
      .toFile(path.join(tab7Dir, `tablet_7inch_${String(i + 1).padStart(2, '0')}.jpg`));

    await sharp(srcPhone)
      .resize(1600, 2560, { fit: 'cover' })
      .jpeg({ quality: 95 })
      .toFile(path.join(tab10Dir, `tablet_10inch_${String(i + 1).padStart(2, '0')}.jpg`));
  }
  console.log('Created: Premium Tablet Screenshots (7-inch & 10-inch)');

  // 3. Desktop / Chromebook Showcase (1920 x 1080 Landscape)
  const deskW = 1920;
  const deskH = 1080;
  for (let i = 0; i < showcaseScreens.length; i++) {
    const item = showcaseScreens[i];
    const devW = 480;
    const devH = 870;
    const devX = 1250;
    const devY = 110;

    const devScreen = await sharp(item.src)
      .resize(devW, devH, { fit: 'cover' })
      .composite([{
        input: Buffer.from(`<svg width="${devW}" height="${devH}"><rect width="${devW}" height="${devH}" rx="32" fill="#fff" /></svg>`),
        blend: 'dest-in'
      }])
      .png()
      .toBuffer();

    const escapedTitle = item.title.replace(/&/g, '&amp;');
    const escapedSubtitle = item.subtitle.replace(/&/g, '&amp;');
    const escapedTag = item.tag.replace(/&/g, '&amp;');

    const deskSvg = Buffer.from(`
      <svg width="${deskW}" height="${deskH}">
        <defs>
          <linearGradient id="bgDesk" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#240711" />
            <stop offset="50%" stop-color="#140208" />
            <stop offset="100%" stop-color="#080003" />
          </linearGradient>
          <linearGradient id="goldD" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#F3E5AB" />
            <stop offset="50%" stop-color="#D4AF37" />
            <stop offset="100%" stop-color="#AA771C" />
          </linearGradient>
          <filter id="sh" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="20" stdDeviation="30" flood-color="#000000" flood-opacity="0.9" />
          </filter>
        </defs>
        <rect width="${deskW}" height="${deskH}" fill="url(#bgDesk)" />
        <!-- Badge -->
        <rect x="140" y="320" width="280" height="42" rx="21" fill="rgba(212, 175, 55, 0.15)" stroke="url(#goldD)" stroke-width="1.5" />
        <text x="280" y="347" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#F3E5AB" letter-spacing="2">
          ${escapedTag}
        </text>
        <!-- Editorial Title -->
        <text x="140" y="440" font-family="serif" font-size="56" font-weight="700" fill="#FFFFFF" letter-spacing="1">
          ${escapedTitle}
        </text>
        <!-- Subtitle -->
        <text x="140" y="510" font-family="sans-serif" font-size="24" font-weight="400" fill="#D8B77B" letter-spacing="0.5">
          ${escapedSubtitle}
        </text>
        <!-- Feature Points -->
        <text x="140" y="600" font-family="serif" font-size="20" fill="#EED59B" letter-spacing="1">
          &#x2726; Interactive 3D Opening Palace Gates
        </text>
        <text x="140" y="640" font-family="serif" font-size="20" fill="#EED59B" letter-spacing="1">
          &#x2726; Synchronized Background Sitar &amp; Shehnai Melodies
        </text>
        <text x="140" y="680" font-family="serif" font-size="20" fill="#EED59B" letter-spacing="1">
          &#x2726; Instant One-Tap Google Maps Navigation &amp; WhatsApp Wishes
        </text>
        <!-- Device Frame -->
        <rect x="${devX - 10}" y="${devY - 10}" width="${devW + 20}" height="${devH + 20}" rx="42" fill="#1A1819" stroke="url(#goldD)" stroke-width="3" filter="url(#sh)" />
      </svg>
    `);

    await sharp(deskSvg)
      .composite([{ input: devScreen, left: devX, top: devY }])
      .jpeg({ quality: 95 })
      .toFile(path.join(deskDir, `desktop_${String(i + 1).padStart(2, '0')}.jpg`));
  }
  console.log('Created: Premium Desktop & Chromebook Screenshots (1920x1080)');
}

generatePremiumFramedScreenshots().catch(console.error);
