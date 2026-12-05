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

const server = http.createServer((req, res) => {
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

server.listen(8089, () => {
  console.log('Server started on port 8089');
  
  const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const outPath = path.join(__dirname, 'test_mobile_render.png');

  const proc = spawn(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--window-size=1080,1920',
    '--virtual-time-budget=4000',
    `--screenshot=${outPath}`,
    'http://localhost:8089',
  ]);

  proc.on('close', (code) => {
    console.log(`Chrome exited with code ${code}`);
    console.log('File created:', fs.existsSync(outPath));
    if (fs.existsSync(outPath)) {
      console.log('File size:', fs.statSync(outPath).size);
    }
    server.close();
  });

  proc.on('error', (err) => {
    console.error('Chrome spawn error:', err);
    server.close();
  });
});
