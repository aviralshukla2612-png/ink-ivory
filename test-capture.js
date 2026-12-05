const { execSync } = require('child_process');
const fs = require('fs');

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const out = 'd:\\ess card\\test_capture.png';
const cmd = `"${chrome}" --headless --disable-gpu --window-size=1080,1920 --screenshot="${out}" http://localhost:3000`;
console.log('Capturing...');
execSync(cmd);
console.log('Success:', fs.existsSync(out), fs.statSync(out).size);
