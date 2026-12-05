const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');

async function testFullLogin() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chromeProc = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--remote-debugging-port=9228',
    '--window-size=1080,1920',
  ]);

  let target = null;
  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 300));
    try {
      const data = await new Promise((res, rej) => {
        http.get('http://127.0.0.1:9228/json/list', r => {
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
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: 'http://localhost:8081/login' });
  await new Promise(r => setTimeout(r, 2000));

  // 1. Enter phone number
  await send('Runtime.evaluate', {
    expression: `(() => {
      const input = document.querySelector('input');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(input, '9876543210');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`
  });
  await new Promise(r => setTimeout(r, 500));

  // Click Get Verification Code
  await send('Runtime.evaluate', {
    expression: `(() => {
      const buttons = document.querySelectorAll('div[role="button"], button');
      for (const b of buttons) {
        if (b.innerText && b.innerText.includes('Get Verification Code')) {
          b.click();
          break;
        }
      }
    })()`
  });
  await new Promise(r => setTimeout(r, 2000));

  // 2. Enter OTP '1234'
  await send('Runtime.evaluate', {
    expression: `(() => {
      const input = document.querySelector('input');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(input, '1234');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`
  });
  await new Promise(r => setTimeout(r, 500));

  // Click Verify & Enter
  await send('Runtime.evaluate', {
    expression: `(() => {
      const buttons = document.querySelectorAll('div[role="button"], button');
      for (const b of buttons) {
        if (b.innerText && b.innerText.includes('Verify & Enter')) {
          b.click();
          break;
        }
      }
    })()`
  });
  await new Promise(r => setTimeout(r, 2500));

  const urlRes = await send('Runtime.evaluate', { expression: 'window.location.href' });
  console.log('Final URL after login:', urlRes.result.value);

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/Aviral Shukla/.gemini/antigravity/brain/0e60cdcb-b6c9-4942-99e7-df69bfa539b7/after_verify_screen.png', Buffer.from(shot.result.data, 'base64'));

  ws.close();
  chromeProc.kill();
}
testFullLogin();
