const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const distDir = path.join(__dirname, 'you-are-mine-mobile', 'dist');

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

// 1. Static Web Server for mobile app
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

function httpPut(url) {
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'PUT' }, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(data));
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function capture() {
  await new Promise((r) => appServer.listen(8081, r));
  console.log('Mobile server listening on 8081');

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chromeProc = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--remote-debugging-port=9222',
    '--window-size=1080,1920',
  ]);

  // Wait for Chrome remote debugging to be ready
  let target = null;
  for (let i = 0; i < 20; i++) {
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
    console.error('Failed to connect to Chrome debugging port');
    chromeProc.kill();
    appServer.close();
    return;
  }

  console.log('Connected to target:', target.title, target.webSocketDebuggerUrl);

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
  console.log('WebSocket open. Navigating and waiting for React mount...');

  // Set device metrics
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1080,
    height: 1920,
    deviceScaleFactor: 1,
    mobile: true,
  });

  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8081' });

  // Wait 4 seconds for full React hydration and data load
  await new Promise((r) => setTimeout(r, 4000));

  console.log('Capturing screenshot...');
  const result = await send('Page.captureScreenshot', { format: 'png' });
  const buffer = Buffer.from(result.result.data, 'base64');

  const outPath = path.join(__dirname, 'real_app_home_captured.png');
  fs.writeFileSync(outPath, buffer);
  console.log('Screenshot written to:', outPath, 'Size:', buffer.length);

  ws.close();
  chromeProc.kill();
  appServer.close();
}

capture();
