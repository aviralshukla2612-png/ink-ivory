const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const artifactsDir = 'C:/Users/Aviral Shukla/.gemini/antigravity/brain/0e60cdcb-b6c9-4942-99e7-df69bfa539b7';
const playStorePkgDir = path.join(__dirname, 'play_store_package', '05_tablet_10_inch_screenshots');
fs.mkdirSync(playStorePkgDir, { recursive: true });

async function captureTabletScreens() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chromeProc = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--remote-debugging-port=9231',
    '--window-size=1920,1080',
  ]);

  let target = null;
  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 300));
    try {
      const data = await new Promise((res, rej) => {
        http.get('http://127.0.0.1:9231/json/list', r => {
          let d = '';
          r.on('data', c => d += c);
          r.on('end', () => res(JSON.parse(d)));
        }).on('error', rej);
      });
      if (Array.isArray(data) && data[0]?.webSocketDebuggerUrl) {
        target = data[0];
        break;
      }
    } catch(e){}
  }

  if (!target) {
    console.error('Failed to connect to Chrome CDP');
    chromeProc.kill();
    return;
  }

  const WebSocket = require('D:/ess card/you-are-mine-mobile/node_modules/ws');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => ws.on('open', r));

  let id = 1;
  const send = (method, params = {}) => new Promise(res => {
    const curId = id++;
    const handler = msg => {
      const parsed = JSON.parse(msg);
      if (parsed.id === curId) {
        ws.off('message', handler);
        res(parsed);
      }
    };
    ws.on('message', handler);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const screensToCapture = [
    {
      name: '01-tablet-landscape-template-details.png',
      url: 'http://localhost:8081/template/tpl-wedding-navy-01',
      delay: 3500,
    },
    {
      name: '02-tablet-landscape-home.png',
      url: 'http://localhost:8081/(tabs)/home',
      delay: 3000,
    },
    {
      name: '03-tablet-landscape-explore.png',
      url: 'http://localhost:8081/(tabs)/explore',
      delay: 3000,
    },
    {
      name: '04-tablet-landscape-udaipur-paper-palace.png',
      url: 'http://localhost:8081/preview/tpl-wedding-paper-palace-04?pure=true',
      delay: 3500,
    },
    {
      name: '05-tablet-landscape-editor.png',
      url: 'http://localhost:8081/editor/tpl-wedding-navy-01',
      delay: 3500,
    },
  ];

  for (const s of screensToCapture) {
    console.log(`Navigating to ${s.url}...`);
    await send('Page.navigate', { url: s.url });
    await new Promise(r => setTimeout(r, s.delay));

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(shot.result.data, 'base64');

    // Resize to exact 1920x1080 and save
    const processedBuf = await sharp(buf)
      .resize(1920, 1080, { fit: 'cover' })
      .png()
      .toBuffer();

    const artifactPath = path.join(artifactsDir, s.name);
    const pkgPath = path.join(playStorePkgDir, s.name);

    fs.writeFileSync(artifactPath, processedBuf);
    fs.writeFileSync(pkgPath, processedBuf);
    console.log(`Saved: ${s.name} (1920x1080)`);
  }

  ws.close();
  chromeProc.kill();
  console.log('=== All Tablet Screenshots Captured Successfully ===');
}

captureTabletScreens();
