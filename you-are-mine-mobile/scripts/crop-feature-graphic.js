const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const userRefPath = 'C:/Users/Aviral Shukla/.gemini/antigravity/brain/0e60cdcb-b6c9-4942-99e7-df69bfa539b7/.user_uploaded/media_1795756361786_52aa8043.jpg';
const outDir = 'd:/ess card/play_store_package/02_feature_graphic_1024x500';

async function generateExactPlayStoreFeatureGraphic() {
  // Target: Exact Play Console Feature Graphic dimensions: 1024 x 500 px (no alpha channel)
  const destJpg = path.join(outDir, 'feature_graphic_1024x500.jpg');
  const destPng = path.join(outDir, 'feature_graphic_1024x500.png');

  // Center crop / resize to 1024x500 preserving crisp typography and gold medal badge
  await sharp(userRefPath)
    .resize(1024, 500, {
      fit: 'cover',
      position: 'center'
    })
    .removeAlpha()
    .jpeg({ quality: 98 })
    .toFile(destJpg);

  await sharp(userRefPath)
    .resize(1024, 500, {
      fit: 'cover',
      position: 'center'
    })
    .removeAlpha()
    .png({ progressive: false })
    .toFile(destPng);

  console.log('Successfully generated feature graphic to 1024x500 Play Console specs');
  const metaJpg = await sharp(destJpg).metadata();
  console.log('JPEG:', metaJpg.width, 'x', metaJpg.height, 'hasAlpha:', metaJpg.hasAlpha);
  const metaPng = await sharp(destPng).metadata();
  console.log('PNG:', metaPng.width, 'x', metaPng.height, 'hasAlpha:', metaPng.hasAlpha);
}

generateExactPlayStoreFeatureGraphic().catch(console.error);
