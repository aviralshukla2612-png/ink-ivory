const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const base = 'http://localhost:3000';

const targetDir = 'd:/ess card/real_app_captures';
if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

const screens = [
  // 1. Phone Captures (Pixel 7 Pro viewport: 412 x 915 -> scaled to 1080 x 1920 or native)
  { id: '01_phone_home', url: `${base}`, width: 412, height: 915 },
  { id: '02_phone_explore', url: `${base}/#templates`, width: 412, height: 915 },
  { id: '03_phone_wedding_udaipur', url: `${base}/template-04`, width: 412, height: 915 },
  { id: '04_phone_wedding_navy', url: `${base}/template-01`, width: 412, height: 915 },
  { id: '05_phone_valentine', url: `${base}/valentine`, width: 412, height: 915 },
  { id: '06_phone_dateplanner', url: `${base}/date-planner`, width: 412, height: 915 },

  // 2. 7-inch Tablet (800 x 1280)
  { id: 'tablet_7inch_home', url: `${base}`, width: 800, height: 1280 },
  { id: 'tablet_7inch_udaipur', url: `${base}/template-04`, width: 800, height: 1280 },
  { id: 'tablet_7inch_dateplanner', url: `${base}/date-planner`, width: 800, height: 1280 },

  // 3. 10-inch Tablet (1200 x 1920)
  { id: 'tablet_10inch_home', url: `${base}`, width: 1200, height: 1920 },
  { id: 'tablet_10inch_udaipur', url: `${base}/template-04`, width: 1200, height: 1920 },

  // 4. Desktop / Chromebook (1920 x 1080)
  { id: 'desktop_home_wide', url: `${base}`, width: 1920, height: 1080 },
  { id: 'desktop_udaipur_wide', url: `${base}/template-04`, width: 1920, height: 1080 },
  { id: 'desktop_valentine_wide', url: `${base}/valentine`, width: 1920, height: 1080 },
];

screens.forEach(s => {
  const file = path.join(targetDir, `${s.id}.png`);
  const cmd = `"${chrome}" --headless --disable-gpu --window-size=${s.width},${s.height} --screenshot="${file}" ${s.url}`;
  try {
    execSync(cmd, { stdio: 'inherit' });
    console.log(`[CAPTURED] ${s.id} (${s.width}x${s.height}): ${fs.statSync(file).size} bytes`);
  } catch (e) {
    console.error(`[ERROR] Failed capturing ${s.id}:`, e.message);
  }
});

console.log('Capture script finished.');
