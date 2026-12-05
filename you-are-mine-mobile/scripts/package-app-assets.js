const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const targetDir = 'C:/Users/Aviral Shukla/.gemini/antigravity/brain/0e60cdcb-b6c9-4942-99e7-df69bfa539b7/app_store_assets';
if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

const filesToCopy = [
  // Logos
  { src: 'd:/ess card/public/logo.png', dest: '01_logo_primary.png' },
  { src: 'd:/ess card/public/logo-dark-bg.png', dest: '02_logo_dark_bg.png' },
  { src: 'd:/ess card/public/logo-icon.png', dest: '03_logo_icon_512.png' },
  { src: 'd:/ess card/public/logo-original.png', dest: '04_logo_highres_original.png' },
  { src: 'd:/ess card/you-are-mine-mobile/assets/icon.png', dest: '05_app_icon_1024.png' },
  // Feature Graphics and Banners
  { src: 'd:/ess card/public/herobg.png', dest: '06_feature_graphic_store_banner.png' },
  { src: 'd:/ess card/public/featured-bg.png', dest: '07_featured_showcase_banner.png' },
  { src: 'd:/ess card/public/occasion-bg.png', dest: '08_occasions_banner.png' },
  { src: 'd:/ess card/public/testimonialbg.png', dest: '09_luxury_editorial_banner.png' },
  { src: 'd:/ess card/you-are-mine-mobile/assets/grand-entrance-gate.png', dest: '10_grand_entrance_gate_graphic.png' },
  // Real App Screenshots (Canonical Mobile Viewports)
  { src: 'd:/ess card/template04_screenshots/template04_mobile_gate.png', dest: 'screenshot_01_grand_entrance_gate.png' },
  { src: 'd:/ess card/template04_screenshots/template04_mobile_slide1.png', dest: 'screenshot_02_royal_intro_slide.png' },
  { src: 'd:/ess card/template04_screenshots/template04_mobile_slide2.png', dest: 'screenshot_03_save_the_date_slide.png' },
  { src: 'd:/ess card/template04_screenshots/template04_mobile_slide3.png', dest: 'screenshot_04_itinerary_events_slide.png' },
  { src: 'd:/ess card/template04_screenshots/template04_mobile_slide4.png', dest: 'screenshot_05_family_blessings_slide.png' },
  { src: 'd:/ess card/template04_screenshots/template04_mobile_slide5.png', dest: 'screenshot_06_palace_venue_location_slide.png' },
  { src: 'd:/ess card/template04_screenshots/template04_mobile_slide6.png', dest: 'screenshot_07_closing_thank_you_slide.png' },
  { src: 'd:/ess card/template04_screenshots/template04_website_reference.png', dest: 'screenshot_08_website_canonical_reference.png' }
];

filesToCopy.forEach(f => {
  if (fs.existsSync(f.src)) {
    fs.copyFileSync(f.src, path.join(targetDir, f.dest));
    console.log('Copied:', f.dest, fs.statSync(path.join(targetDir, f.dest)).size, 'bytes');
  } else {
    console.warn('Source missing:', f.src);
  }
});

const zipPath = 'C:/Users/Aviral Shukla/.gemini/antigravity/brain/0e60cdcb-b6c9-4942-99e7-df69bfa539b7/YOU_ARE_MINE_APP_ASSETS_BUNDLE.zip';
console.log('Files copied successfully.');
