const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const outDir = 'd:/ess card/play_store_package';
const featDir = path.join(outDir, '02_feature_graphic_1024x500');
if (!fs.existsSync(featDir)) fs.mkdirSync(featDir, { recursive: true });

async function createPremiumFeatureGraphics() {
  const width = 1024;
  const height = 500;

  // 1. Prepare Logo: Crisp gold brand logo centered with subtitle
  const logoSrc = 'd:/ess card/public/logo-dark-bg.png';
  const logoBuffer = await sharp(logoSrc)
    .resize(560, null, { fit: 'inside' })
    .png()
    .toBuffer();

  // Subtle luxury badge text overlay: "ROYAL DIGITAL INVITATIONS"
  const svgBadge = Buffer.from(`
    <svg width="${width}" height="${height}">
      <defs>
        <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#C5A059" stop-opacity="0.2" />
          <stop offset="50%" stop-color="#EED59B" stop-opacity="0.9" />
          <stop offset="100%" stop-color="#C5A059" stop-opacity="0.2" />
        </linearGradient>
        <radialGradient id="vignette" cx="50%" cy="50%" r="50%">
          <stop offset="40%" stop-color="#000000" stop-opacity="0.1" />
          <stop offset="100%" stop-color="#000000" stop-opacity="0.65" />
        </radialGradient>
      </defs>
      <!-- Luxury Gold Framing Border -->
      <rect x="24" y="24" width="${width - 48}" height="${height - 48}" fill="none" stroke="url(#goldGrad)" stroke-width="2" rx="16" />
      <rect x="30" y="30" width="${width - 60}" height="${height - 60}" fill="none" stroke="#C5A059" stroke-width="0.75" stroke-opacity="0.4" rx="12" />
      <!-- Vignette Overlay -->
      <rect x="0" y="0" width="${width}" height="${height}" fill="url(#vignette)" />
      <!-- Subtitle Tagline -->
      <text x="50%" y="380" text-anchor="middle" font-family="serif" font-size="20" font-weight="600" fill="#FBF3DE" letter-spacing="4">
        ROYAL DIGITAL INVITATIONS &amp; CELEBRATIONS
      </text>
      <!-- Small feature highlights -->
      <text x="50%" y="420" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="500" fill="#D7B875" letter-spacing="2">
        3D MOVING GATES  •  ROYAL SOUNDTRACKS  •  MULTI-SLIDE TIMELINE
      </text>
    </svg>
  `);

  // --- VARIANT 1 (Primary): 3D Grand Palace Gate Royal Edition ---
  const gateSrc = 'd:/ess card/public/02_grand_entrance_closed_gate.png';
  await sharp(gateSrc)
    .resize(width, height, { fit: 'cover', position: 'center' })
    .composite([
      { input: svgBadge, top: 0, left: 0 },
      { input: logoBuffer, top: 120, left: Math.floor((width - 560) / 2) }
    ])
    .flatten({ background: '#1D0810' }) // Ensure strictly NO alpha channel (Play Store rule)
    .jpeg({ quality: 96 })
    .toFile(path.join(featDir, 'feature_graphic_1024x500.jpg'));

  // Also export 24-bit PNG with no alpha
  await sharp(gateSrc)
    .resize(width, height, { fit: 'cover', position: 'center' })
    .composite([
      { input: svgBadge, top: 0, left: 0 },
      { input: logoBuffer, top: 120, left: Math.floor((width - 560) / 2) }
    ])
    .flatten({ background: '#1D0810' })
    .png({ progressive: false })
    .toFile(path.join(featDir, 'feature_graphic_1024x500.png'));

  console.log('Successfully created Premium Feature Graphics (JPEG & 24-bit PNG without alpha)');

  // Verify Play Store compliance
  const metaJpg = await sharp(path.join(featDir, 'feature_graphic_1024x500.jpg')).metadata();
  console.log('Play Store JPEG Spec:', metaJpg.width, 'x', metaJpg.height, 'hasAlpha:', metaJpg.hasAlpha);
  const metaPng = await sharp(path.join(featDir, 'feature_graphic_1024x500.png')).metadata();
  console.log('Play Store PNG Spec:', metaPng.width, 'x', metaPng.height, 'hasAlpha:', metaPng.hasAlpha);
}

createPremiumFeatureGraphics().catch(console.error);
