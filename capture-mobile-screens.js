const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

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

function createServer(port) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let urlPath = req.url.split('?')[0];
      let filePath = path.join(distDir, urlPath);

      // If it's a directory or has no extension, try index.html
      if (urlPath === '/' || !path.extname(urlPath)) {
        filePath = path.join(distDir, 'index.html');
      }

      if (!fs.existsSync(filePath)) {
        // SPA fallback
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

    server.listen(port, () => {
      console.log(`Server listening on port ${port}`);
      resolve(server);
    });
  });
}

async function main() {
  const server = await createServer(8088);
  const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const outPath = path.join(__dirname, 'test_mobile_render.png');

  // Wait 1 sec for server to be ready
  await new Promise((r) => setTimeout(r, 1000));

  const cmd = `"${chrome}" --headless --disable-gpu --window-size=1080,1920 --screenshot="${outPath}" http://localhost:8088`;
  console.log('Running capture...');
  try {
    execSync(cmd, { timeout: 15000 });
    console.log('Capture finished. File exists:', fs.existsSync(outPath));
    if (fs.existsSync(outPath)) {
      console.log('File size:', fs.statSync(outPath).size);
    }
  } catch (err) {
    console.error('Error during capture:', err.message);
  }

  server.close();
}

main();
