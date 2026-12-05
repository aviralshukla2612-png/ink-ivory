const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const srcDir = 'd:/ess card/real_app_captures';
const phoneRawDir = 'd:/ess card/PLAY_CONSOLE_ASSETS/PHONE/RAW';
const tab7RawDir = 'd:/ess card/PLAY_CONSOLE_ASSETS/TABLET_7_INCH/RAW';
const tab10RawDir = 'd:/ess card/PLAY_CONSOLE_ASSETS/TABLET_10_INCH/RAW';

[phoneRawDir, tab7RawDir, tab10RawDir].forEach(d => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

async function processRawScreenshots() {
  // Scale Phone captures to exact Google Play 1080x1920 (no frames, full bleed)
  const phoneFiles = [
    { src: '01_phone_home.png', dest: '01-phone-home.png' },
    { src: '02_phone_explore.png', dest: '02-phone-explore.png' },
    { src: '03_phone_wedding_udaipur.png', dest: '03-phone-wedding-templates.png' },
    { src: '04_phone_wedding_navy.png', dest: '04-phone-wedding-navy.png' },
    { src: '05_phone_valentine.png', dest: '05-phone-romantic-experiences.png' },
    { src: '06_phone_dateplanner.png', dest: '06-phone-dateplanner.png' }
  ];

  for (const pf of phoneFiles) {
    const s = path.join(srcDir, pf.src);
    const d = path.join(phoneRawDir, pf.dest);
    if (fs.existsSync(s)) {
      await sharp(s)
        .resize(1080, 1920, { fit: 'cover' })
        .png()
        .toFile(d);
      console.log('Processed Phone Raw:', pf.dest);
    }
  }

  // 7-inch Tablet (1200 x 1920)
  const tab7Files = [
    { src: 'tablet_7inch_home.png', dest: '01-tablet-home.png' },
    { src: 'tablet_7inch_udaipur.png', dest: '02-tablet-template-browser.png' },
    { src: 'tablet_7inch_dateplanner.png', dest: '03-tablet-invitation-preview.png' }
  ];
  for (const tf of tab7Files) {
    const s = path.join(srcDir, tf.src);
    const d = path.join(tab7RawDir, tf.dest);
    if (fs.existsSync(s)) {
      await sharp(s)
        .resize(1200, 1920, { fit: 'cover' })
        .png()
        .toFile(d);
      console.log('Processed Tablet 7inch Raw:', tf.dest);
    }
  }

  // 10-inch Tablet (1600 x 2560)
  const tab10Files = [
    { src: 'tablet_10inch_home.png', dest: '01-tablet-home.png' },
    { src: 'tablet_10inch_udaipur.png', dest: '02-tablet-template-browser.png' }
  ];
  for (const tf of tab10Files) {
    const s = path.join(srcDir, tf.src);
    const d = path.join(tab10RawDir, tf.dest);
    if (fs.existsSync(s)) {
      await sharp(s)
        .resize(1600, 2560, { fit: 'cover' })
        .png()
        .toFile(d);
      console.log('Processed Tablet 10inch Raw:', tf.dest);
    }
  }
}

processRawScreenshots().catch(console.error);
