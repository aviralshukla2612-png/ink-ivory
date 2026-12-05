const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const width = 1024;
const height = 500;
const packageDir = 'd:/ess card/play_store_package';
const fgDir = path.join(packageDir, '02_feature_graphic_1024x500');

async function buildCustomerFeatureGraphic() {
  console.log('Building customer-facing Play Store Feature Graphic (1024x500)...');

  // 1. Base Background: Royal palace architecture with dark luxury vignette
  const bgPath = 'd:/ess card/public/02_grand_entrance_closed_gate.png';
  let base = sharp(bgPath).resize(width, height, { fit: 'cover', position: 'center' });

  // 2. Prepare 3 Real Template Cards (Udaipur Palace, Royal Navy, Thirumanam)
  const tplUdaipurPath = 'd:/ess card/play_store_package/08_all_8_template_first_pages/04-udaipur-paper-palace-cover.png';
  const tplNavyPath = 'd:/ess card/play_store_package/08_all_8_template_first_pages/01-royal-navy-palace-cover.png';
  const tplThiruPath = 'd:/ess card/play_store_package/08_all_8_template_first_pages/03-traditional-thirumanam-cover.png';
  const tplLakePath = 'd:/ess card/play_store_package/08_all_8_template_first_pages/02-lake-palace-heritage-cover.png';

  const cardW = 190;
  const cardH = 340;

  // Function to create a phone frame with screen content
  async function makePhoneMockup(imagePath, borderColor = '#D4AF37') {
    const screenBuf = await sharp(imagePath)
      .resize(cardW - 12, cardH - 24, { fit: 'cover' })
      .png()
      .toBuffer();

    const frameSvg = Buffer.from(`
      <svg width="${cardW}" height="${cardH}">
        <defs>
          <linearGradient id="phoneBorder" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#F3E5AB" />
            <stop offset="50%" stop-color="#C5A059" />
            <stop offset="100%" stop-color="#8C6D37" />
          </linearGradient>
          <filter id="shadow" x="-10%" y="-10%" width="130%" height="130%">
            <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.75" />
          </filter>
        </defs>
        <!-- Phone Outer Body with Gold Rim -->
        <rect x="0" y="0" width="${cardW}" height="${cardH}" rx="24" fill="#12060A" stroke="url(#phoneBorder)" stroke-width="4" filter="url(#shadow)" />
        <!-- Screen Bezel -->
        <rect x="6" y="12" width="${cardW - 12}" height="${cardH - 24}" rx="18" fill="#000000" />
      </svg>
    `);

    return sharp(frameSvg)
      .composite([{ input: screenBuf, top: 12, left: 6 }])
      .png()
      .toBuffer();
  }

  const phoneNavy = await makePhoneMockup(tplNavyPath);
  const phoneUdaipur = await makePhoneMockup(tplUdaipurPath);
  const phoneThiru = await makePhoneMockup(tplThiruPath);

  // 3. Logo & Brand Typography SVG
  const logoSrc = 'd:/ess card/public/logo-dark-bg.png';
  const logoBuf = await sharp(logoSrc)
    .resize(320, null, { fit: 'inside' })
    .png()
    .toBuffer();

  const luxuryOverlaySvg = Buffer.from(`
    <svg width="${width}" height="${height}">
      <defs>
        <linearGradient id="goldText" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#EED59B" />
          <stop offset="50%" stop-color="#FFF2D6" />
          <stop offset="100%" stop-color="#C5A059" />
        </linearGradient>
        <linearGradient id="goldBox" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#C5A059" stop-opacity="0.3" />
          <stop offset="100%" stop-color="#8C6D37" stop-opacity="0.1" />
        </linearGradient>
        <radialGradient id="darkBg" cx="20%" cy="50%" r="80%">
          <stop offset="0%" stop-color="#0E0306" stop-opacity="0.82" />
          <stop offset="60%" stop-color="#14060B" stop-opacity="0.75" />
          <stop offset="100%" stop-color="#0E0306" stop-opacity="0.9" />
        </radialGradient>
      </defs>

      <!-- Background Dimmer for Contrast -->
      <rect x="0" y="0" width="${width}" height="${height}" fill="url(#darkBg)" />

      <!-- Outer Luxury Gold Double Border -->
      <rect x="18" y="18" width="${width - 36}" height="${height - 36}" fill="none" stroke="#C5A059" stroke-width="1.5" stroke-opacity="0.6" rx="14" />
      <rect x="24" y="24" width="${width - 48}" height="${height - 48}" fill="none" stroke="#EED59B" stroke-width="0.75" stroke-opacity="0.35" rx="10" />

      <!-- Left Side Heading -->
      <g transform="translate(60, 85)">
        <text x="0" y="32" font-family="serif" font-size="34" font-weight="700" fill="url(#goldText)" letter-spacing="3.5">
          YOU ARE MINE
        </text>
        <text x="0" y="62" font-family="sans-serif" font-size="14" font-weight="600" fill="#E8D2C0" letter-spacing="3">
          ROYAL DIGITAL INVITATIONS
        </text>

        <!-- Accent Line -->
        <line x1="0" y1="80" x2="260" y2="80" stroke="#C5A059" stroke-width="1.5" stroke-opacity="0.7" />

        <!-- Feature List Items -->
        <g transform="translate(0, 115)">
          <!-- Item 1 -->
          <circle cx="8" cy="-5" r="4" fill="#D4AF37" />
          <text x="24" y="0" font-family="sans-serif" font-size="14" font-weight="600" fill="#FFF2D6" letter-spacing="0.5">
            8 Handcrafted Celebration Themes
          </text>
          <text x="24" y="18" font-family="sans-serif" font-size="11.5" fill="#C5B2A2">
            Royal Palace, Heritage Temple &amp; Romance
          </text>

          <!-- Item 2 -->
          <circle cx="8" cy="45" r="4" fill="#D4AF37" />
          <text x="24" y="50" font-family="sans-serif" font-size="14" font-weight="600" fill="#FFF2D6" letter-spacing="0.5">
            116+ Curated Celebration Soundtracks
          </text>
          <text x="24" y="68" font-family="sans-serif" font-size="11.5" fill="#C5B2A2">
            Classical Shehnai, Flute, &amp; Bollywood Melodies
          </text>

          <!-- Item 3 -->
          <circle cx="8" cy="95" r="4" fill="#D4AF37" />
          <text x="24" y="100" font-family="sans-serif" font-size="14" font-weight="600" fill="#FFF2D6" letter-spacing="0.5">
            Interactive 3D Gates &amp; Multi-Slide Timeline
          </text>
          <text x="24" y="118" font-family="sans-serif" font-size="11.5" fill="#C5B2A2">
            Ceremony schedule, map navigation &amp; blessings
          </text>

          <!-- Item 4 -->
          <circle cx="8" cy="145" r="4" fill="#D4AF37" />
          <text x="24" y="150" font-family="sans-serif" font-size="14" font-weight="600" fill="#FFF2D6" letter-spacing="0.5">
            Instant WhatsApp &amp; Guest Sharing
          </text>
          <text x="24" y="168" font-family="sans-serif" font-size="11.5" fill="#C5B2A2">
            Live RSVP tracking &amp; guestbook wishes
          </text>
        </g>

        <!-- Premium Badge -->
        <rect x="0" y="325" width="230" height="34" rx="17" fill="url(#goldBox)" stroke="#D4AF37" stroke-width="1" />
        <text x="115" y="347" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="700" fill="#F8E5B8" letter-spacing="2">
          BESPOKE ATELIER EDITION
        </text>
      </g>
    </svg>
  `);

  // Composite everything:
  // Base background + Luxury Overlay + 3 Displayed Phone Cards (stacked/angled layout on right)
  const finalImage = await base
    .composite([
      { input: luxuryOverlaySvg, top: 0, left: 0 },
      // Card 1 (Navy - slightly left, behind)
      { input: phoneNavy, top: 95, left: 470 },
      // Card 3 (Thirumanam - right, behind)
      { input: phoneThiru, top: 95, left: 790 },
      // Card 2 (Udaipur Paper Palace - center elevated in front)
      { input: phoneUdaipur, top: 75, left: 630 },
    ])
    .flatten({ background: '#0E0306' }) // Strictly NO alpha channel
    .removeAlpha()
    .png({ progressive: false })
    .toBuffer();

  // Save to play_store_package and app_store_assets
  const outPng = path.join(fgDir, 'feature_graphic_1024x500.png');
  const outJpg = path.join(fgDir, 'feature_graphic_1024x500.jpg');
  const backupPng = 'd:/ess card/app_store_assets/06_feature_graphic_store_banner.png';

  fs.writeFileSync(outPng, finalImage);
  fs.writeFileSync(backupPng, finalImage);

  await sharp(finalImage)
    .jpeg({ quality: 96 })
    .toFile(outJpg);

  const meta = await sharp(outPng).metadata();
  console.log(`=== SUCCESS: Customer Feature Graphic Generated! ${meta.width}x${meta.height}, hasAlpha: ${meta.hasAlpha}, size: ${finalImage.length} bytes ===`);
}

buildCustomerFeatureGraphic().catch(console.error);
