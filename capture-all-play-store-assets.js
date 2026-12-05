const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const sharp = require('sharp');

const distDir = path.join(__dirname, 'you-are-mine-mobile', 'dist');
const packageDir = path.join(__dirname, 'play_store_package');

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// 1. Mobile App Static Web Server
const appServer = http.createServer((req, res) => {
  let urlPath = req.url.split('?')[0];
  let filePath = path.join(distDir, urlPath);

  if (urlPath === '/' || !path.extname(urlPath)) {
    filePath = path.join(distDir, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    filePath = path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[ext] || 'application/octet-stream';

  try {
    const content = fs.readFileSync(filePath);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-cache',
    });
    res.end(content);
  } catch (e) {
    res.writeHead(404);
    res.end('Not found');
  }
});

function httpGet(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(data));
        }
      });
    }).on('error', reject);
  });
}

// 8 Pure Template First Pages
const TEMPLATE_FIRST_PAGES = [
  { file: '01-royal-navy-palace-cover.png', route: '/preview/tpl-wedding-navy-01?pure=true', title: 'Royal Navy Palace First Page' },
  { file: '02-lake-palace-heritage-cover.png', route: '/preview/tpl-wedding-lake-palace-02?pure=true', title: 'Lake Palace Heritage First Page' },
  { file: '03-traditional-thirumanam-cover.png', route: '/preview/tpl-wedding-thirumanam-03?pure=true', title: 'Traditional Thirumanam First Page' },
  { file: '04-udaipur-paper-palace-cover.png', route: '/preview/tpl-wedding-paper-palace-04?pure=true', title: 'Udaipur Paper Palace First Page' },
  { file: '05-royal-tanjore-heritage-cover.png', route: '/preview/tpl-wedding-tanjore-05?pure=true', title: 'Royal Tanjore Heritage First Page' },
  { file: '06-sealed-love-letter-cover.png', route: '/preview/tpl-valentine-love-letter-06?pure=true', title: 'Sealed Love Letter First Page' },
  { file: '07-birthday-celebration-cover.png', route: '/preview/tpl-birthday-celebration-07?pure=true', title: 'Birthday Celebration First Page' },
  { file: '08-romantic-date-planner-cover.png', route: '/preview/tpl-romantic-date-planner-08?pure=true', title: 'Date Planner First Page' },
];

// Phone Screenshots for Store Listing (1080 x 1920)
const PHONE_SCREENS = [
  { file: '01-phone-home.png', route: '/(tabs)/home', title: 'Royal Home Experience' },
  { file: '02-phone-explore.png', route: '/(tabs)/explore', title: 'Browse Bespoke Templates' },
  { file: '03-phone-royal-navy-first-page.png', route: '/preview/tpl-wedding-navy-01?pure=true', title: 'Royal Navy Palace Invitation Cover' },
  { file: '04-phone-udaipur-paper-palace-first-page.png', route: '/preview/tpl-wedding-paper-palace-04?pure=true', title: 'Udaipur Paper Palace Invitation Cover' },
  { file: '05-phone-traditional-thirumanam-first-page.png', route: '/preview/tpl-wedding-thirumanam-03?pure=true', title: 'Traditional Thirumanam Sacred Cover' },
  { file: '06-phone-sealed-love-letter-first-page.png', route: '/preview/tpl-valentine-love-letter-06?pure=true', title: 'Sealed Romantic Love Letter Cover' },
  { file: '07-phone-royal-soundtracks.png', route: '/(tabs)/music', title: 'Curated Soundtrack Library (116+ Songs)' },
  { file: '08-phone-customization-editor.png', route: '/editor/tpl-wedding-navy-01', title: 'Interactive Customization Studio' },
];

const TABLET_7_SCREENS = [
  { file: '01-tablet-7-home.png', route: '/(tabs)/home', title: '7" Tablet Home' },
  { file: '02-tablet-7-explore.png', route: '/(tabs)/explore', title: '7" Tablet Catalog' },
  { file: '03-tablet-7-udaipur-first-page.png', route: '/preview/tpl-wedding-paper-palace-04?pure=true', title: '7" Tablet Palace Cover' },
  { file: '04-tablet-7-editor.png', route: '/editor/tpl-wedding-navy-01', title: '7" Tablet Editor' },
];

const TABLET_10_SCREENS = [
  { file: '01-tablet-10-home.png', route: '/(tabs)/home', title: '10" Tablet Home' },
  { file: '02-tablet-10-explore.png', route: '/(tabs)/explore', title: '10" Tablet Catalog' },
  { file: '03-tablet-10-navy-first-page.png', route: '/preview/tpl-wedding-navy-01?pure=true', title: '10" Tablet Palace Cover' },
  { file: '04-tablet-10-editor.png', route: '/editor/tpl-wedding-navy-01', title: '10" Tablet Editor' },
];

const DESKTOP_SCREENS = [
  { file: '01-desktop-home.png', route: '/(tabs)/home', title: 'Desktop Home' },
  { file: '02-desktop-explore.png', route: '/(tabs)/explore', title: 'Desktop Catalog' },
  { file: '03-desktop-palace-first-page.png', route: '/preview/tpl-wedding-paper-palace-04?pure=true', title: 'Desktop Palace Cover' },
  { file: '04-desktop-editor.png', route: '/editor/tpl-wedding-navy-01', title: 'Desktop Editor' },
];

async function captureScreen(send, route, width, height, isMobile, delayMs = 3500) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: width,
    height: height,
    deviceScaleFactor: 1,
    mobile: isMobile,
  });

  await send('Page.navigate', { url: `http://localhost:8081${route}` });
  await new Promise((r) => setTimeout(r, delayMs));

  const result = await send('Page.captureScreenshot', { format: 'png' });
  return Buffer.from(result.result.data, 'base64');
}

async function main() {
  console.log('=== STARTING CAPTURE: ALL TEMPLATE FIRST PAGES & APP SCREENS ===');

  const phoneDir = path.join(packageDir, '03_phone_screenshots');
  const tab7Dir = path.join(packageDir, '04_tablet_7_inch_screenshots');
  const tab10Dir = path.join(packageDir, '05_tablet_10_inch_screenshots');
  const deskDir = path.join(packageDir, '06_desktop_chromebook_screenshots');
  const iconDir = path.join(packageDir, '01_app_icon_512x512');
  const fgDir = path.join(packageDir, '02_feature_graphic_1024x500');
  const tplCoversDir = path.join(packageDir, '08_all_8_template_first_pages');

  [phoneDir, tab7Dir, tab10Dir, deskDir, iconDir, fgDir, tplCoversDir].forEach((d) => {
    fs.mkdirSync(d, { recursive: true });
  });

  await new Promise((r) => appServer.listen(8081, r));
  console.log('[1/6] Mobile server running at http://localhost:8081');

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chromeProc = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--remote-debugging-port=9222',
    '--window-size=1080,1920',
  ]);

  let target = null;
  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 300));
    try {
      const list = await httpGet('http://127.0.0.1:9222/json/list');
      if (Array.isArray(list) && list.length > 0 && list[0].webSocketDebuggerUrl) {
        target = list[0];
        break;
      }
    } catch (e) {}
  }

  if (!target) {
    console.error('Failed to connect to Chrome debugging port.');
    chromeProc.kill();
    appServer.close();
    process.exit(1);
  }

  console.log('[2/6] Connected to Chrome via CDP');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 1;
  const callbacks = new Map();

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && callbacks.has(msg.id)) {
      callbacks.get(msg.id)(msg);
      callbacks.delete(msg.id);
    }
  };

  const send = (method, params = {}) => {
    return new Promise((resolve) => {
      const msgId = id++;
      callbacks.set(msgId, resolve);
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  };

  await new Promise((r) => (ws.onopen = r));
  await send('Page.enable');

  console.log('[3/6] Capturing ALL 8 TEMPLATE FIRST PAGES (1080x1920)...');
  for (const item of TEMPLATE_FIRST_PAGES) {
    console.log(`  -> First Page: ${item.title}...`);
    const buf = await captureScreen(send, item.route, 1080, 1920, true, 3500);
    const processed = await sharp(buf)
      .resize(1080, 1920, { fit: 'cover' })
      .removeAlpha()
      .png()
      .toBuffer();
    fs.writeFileSync(path.join(tplCoversDir, item.file), processed);
  }

  console.log('[4/6] Capturing 8 Phone Store Screenshots (1080x1920)...');
  for (const item of PHONE_SCREENS) {
    console.log(`  -> Phone Screen: ${item.title}...`);
    const buf = await captureScreen(send, item.route, 1080, 1920, true, 3500);
    const processed = await sharp(buf)
      .resize(1080, 1920, { fit: 'cover' })
      .removeAlpha()
      .png()
      .toBuffer();
    fs.writeFileSync(path.join(phoneDir, item.file), processed);
  }

  console.log('[5/6] Capturing Tablet & Desktop Screenshots...');
  for (const item of TABLET_7_SCREENS) {
    const buf = await captureScreen(send, item.route, 1200, 1920, true, 3000);
    const processed = await sharp(buf).resize(1200, 1920, { fit: 'cover' }).removeAlpha().png().toBuffer();
    fs.writeFileSync(path.join(tab7Dir, item.file), processed);
  }

  for (const item of TABLET_10_SCREENS) {
    const buf = await captureScreen(send, item.route, 1600, 2560, true, 3000);
    const processed = await sharp(buf).resize(1600, 2560, { fit: 'cover' }).removeAlpha().png().toBuffer();
    fs.writeFileSync(path.join(tab10Dir, item.file), processed);
  }

  for (const item of DESKTOP_SCREENS) {
    const buf = await captureScreen(send, item.route, 1920, 1080, false, 3000);
    const processed = await sharp(buf).resize(1920, 1080, { fit: 'cover' }).removeAlpha().png().toBuffer();
    fs.writeFileSync(path.join(deskDir, item.file), processed);
  }

  ws.close();
  chromeProc.kill();
  appServer.close();

  console.log('[6/6] Packaging complete assets...');
  fs.copyFileSync(
    path.join(__dirname, 'app_store_assets', '03_logo_icon_512.png'),
    path.join(iconDir, 'icon_512x512.png')
  );
  fs.copyFileSync(
    path.join(__dirname, 'app_store_assets', '06_feature_graphic_store_banner.png'),
    path.join(fgDir, 'feature_graphic_1024x500.png')
  );

  console.log('=== ALL SCREENSHOTS AND FIRST PAGES CAPTURED SUCCESSFULLY ===');
}

main().catch(console.error);
