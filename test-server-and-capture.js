const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const distDir = path.join(__dirname, 'you-are-mine-mobile', 'dist');

// MIME types
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function startServer(port = 8081) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let safePath = req.url.split('?')[0];
      
      // If path has no extension or is root, serve index.html for SPA client-side routing
      const hasExt = path.extname(safePath) !== '';
      let targetFile = hasExt ? path.join(distDir, safePath) : path.join(distDir, 'index.html');

      if (!fs.existsSync(targetFile)) {
        targetFile = path.join(distDir, 'index.html');
      }

      const ext = path.extname(targetFile).toLowerCase();
      const contentType = mimeTypes[ext] || 'application/octet-stream';

      fs.readFile(targetFile, (err, data) => {
        if (err) {
          res.writeHead(500);
          res.end('Error loading file');
          return;
        }
        res.writeHead(200, {
          'Content-Type': contentType,
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-cache',
        });
        res.end(data);
      });
    });

    server.listen(port, () => {
      console.log(`Mobile App Server running at http://localhost:${port}`);
      resolve(server);
    });

    server.on('error', (err) => {
      reject(err);
    });
  });
}

async function run() {
  const server = await startServer(8081);

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const outPath = path.join(__dirname, 'test_mobile_home.png');

  console.log('Capturing mobile home screen...');
  const cmd = `"${chromePath}" --headless=new --disable-gpu --window-size=1080,1920 --force-device-scale-factor=1 --virtual-time-budget=6000 --screenshot="${outPath}" "http://localhost:8081"`;
  
  try {
    execSync(cmd, { stdio: 'inherit' });
    console.log('Screenshot saved to', outPath);
  } catch (e) {
    console.error('Capture error:', e);
  }

  server.close();
}

run();
