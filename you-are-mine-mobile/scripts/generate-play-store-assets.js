const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const outDir = 'd:/ess card/play_store_package';
const dirs = [
  outDir,
  path.join(outDir, '01_app_icon_512x512'),
  path.join(outDir, '02_feature_graphic_1024x500'),
  path.join(outDir, '03_phone_screenshots_1080x1920'),
  path.join(outDir, '04_tablet_7inch_1200x1920'),
  path.join(outDir, '05_tablet_10inch_1600x2560'),
  path.join(outDir, '06_desktop_chromebook_1920x1080'),
];
dirs.forEach(d => { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); });

async function processGraphics() {
  // 1. App Icon 512x512 (exact Play Console spec: 32-bit PNG, up to 1024KB, 512x512)
  const logoSrc = 'd:/ess card/public/logo-icon.png';
  await sharp(logoSrc)
    .resize(512, 512, { fit: 'contain', background: { r: 74, g: 23, b: 37, alpha: 1 } }) // #4A1725 luxury maroon
    .png()
    .toFile(path.join(outDir, '01_app_icon_512x512', 'play_store_icon_512x512.png'));
  console.log('Generated: 512x512 App Icon');

  // 2. Feature Graphic 1024x500 (exact Play Console spec: JPEG or 24-bit PNG, no alpha, 1024x500)
  const heroSrc = 'd:/ess card/public/herobg.png';
  const logoOverlay = 'd:/ess card/public/logo-dark-bg.png';
  const logoBuffer = await sharp(logoOverlay).resize(480, null).toBuffer();

  await sharp(heroSrc)
    .resize(1024, 500, { fit: 'cover', position: 'center' })
    .composite([{ input: logoBuffer, gravity: 'center' }])
    .png()
    .toFile(path.join(outDir, '02_feature_graphic_1024x500', 'feature_graphic_1024x500.png'));
  console.log('Generated: 1024x500 Feature Graphic');

  // Source screenshots
  const ssDir = 'd:/ess card/template04_screenshots';
  const rawScreenshots = [
    { src: path.join(ssDir, 'template04_mobile_gate.png'), name: '01_grand_entrance_gate' },
    { src: path.join(ssDir, 'template04_mobile_slide1.png'), name: '02_royal_intro_welcome' },
    { src: path.join(ssDir, 'template04_mobile_slide2.png'), name: '03_save_the_date_calendar' },
    { src: path.join(ssDir, 'template04_mobile_slide3.png'), name: '04_wedding_itinerary_events' },
    { src: path.join(ssDir, 'template04_mobile_slide4.png'), name: '05_family_blessings' },
    { src: path.join(ssDir, 'template04_mobile_slide5.png'), name: '06_palace_venue_location' },
    { src: path.join(ssDir, 'template04_mobile_slide6.png'), name: '07_closing_thank_you_wishes' }
  ];

  // 3. Phone Screenshots: 1080 x 1920 (9:16 portrait)
  for (const item of rawScreenshots) {
    await sharp(item.src)
      .resize(1080, 1920, { fit: 'contain', background: { r: 255, g: 250, b: 241, alpha: 1 } }) // #fffaf1 ivory
      .png()
      .toFile(path.join(outDir, '03_phone_screenshots_1080x1920', `phone_${item.name}.png`));
  }
  console.log('Generated: Phone Screenshots (1080x1920)');

  // 4. 7-inch Tablet Screenshots: 1200 x 1920
  for (const item of rawScreenshots) {
    await sharp(item.src)
      .resize(1200, 1920, { fit: 'contain', background: { r: 255, g: 250, b: 241, alpha: 1 } })
      .png()
      .toFile(path.join(outDir, '04_tablet_7inch_1200x1920', `tablet_7inch_${item.name}.png`));
  }
  console.log('Generated: 7-inch Tablet Screenshots (1200x1920)');

  // 5. 10-inch Tablet Screenshots: 1600 x 2560
  for (const item of rawScreenshots) {
    await sharp(item.src)
      .resize(1600, 2560, { fit: 'contain', background: { r: 255, g: 250, b: 241, alpha: 1 } })
      .png()
      .toFile(path.join(outDir, '05_tablet_10inch_1600x2560', `tablet_10inch_${item.name}.png`));
  }
  console.log('Generated: 10-inch Tablet Screenshots (1600x2560)');

  // 6. Desktop / Chromebook Screenshots: 1920 x 1080 (16:9 landscape)
  const canonicalWebRef = path.join(ssDir, 'template04_website_reference.png');
  for (const item of rawScreenshots) {
    await sharp(item.src)
      .resize(1920, 1080, { fit: 'contain', background: { r: 30, g: 8, b: 16, alpha: 1 } }) // #1E0810 dark luxury background
      .png()
      .toFile(path.join(outDir, '06_desktop_chromebook_1920x1080', `desktop_${item.name}.png`));
  }
  if (fs.existsSync(canonicalWebRef)) {
    await sharp(canonicalWebRef)
      .resize(1920, 1080, { fit: 'contain', background: { r: 30, g: 8, b: 16, alpha: 1 } })
      .png()
      .toFile(path.join(outDir, '06_desktop_chromebook_1920x1080', `desktop_08_canonical_full_reference.png`));
  }
  console.log('Generated: Desktop & Chromebook Screenshots (1920x1080)');
}

processGraphics().catch(console.error);
