const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

function getAllFiles(dirPath, arrayOfFiles) {
  const files = fs.readdirSync(dirPath);
  arrayOfFiles = arrayOfFiles || [];

  files.forEach(function(file) {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
    } else {
      arrayOfFiles.push(fullPath);
    }
  });

  return arrayOfFiles;
}

async function fixPngs() {
  const targetDir = path.join(__dirname, 'you-are-mine-mobile', 'assets');
  const allFiles = getAllFiles(targetDir);
  const pngFiles = allFiles.filter(f => f.endsWith('.png'));

  console.log(`Checking ${pngFiles.length} png files...`);
  let fixedCount = 0;

  for (const file of pngFiles) {
    const buffer = fs.readFileSync(file);
    // PNG signature is 89 50 4E 47 0D 0A 1A 0A
    const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
    if (!isPng) {
      console.log(`Fixing non-PNG: ${file} (first bytes: ${buffer.slice(0, 4).toString('hex')})`);
      try {
        const converted = await sharp(buffer).png().toBuffer();
        fs.writeFileSync(file, converted);
        fixedCount++;
        console.log(`  -> Converted to real PNG successfully!`);
      } catch (err) {
        console.error(`  -> Error converting ${file}:`, err.message);
      }
    }
  }

  console.log(`Finished. Fixed ${fixedCount} files.`);
}

fixPngs();
