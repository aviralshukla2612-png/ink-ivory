const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');

async function captureOtpStep() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chromeProc = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--remote-debugging-port=9224',
    '--window-size=1080,1920',
  ]);

  let target = null;
  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 300));
    try {
      const data = await new Promise((res, rej) => {
        http.get('http://127.0.0.1:9224/json/list', r => {
          let d = '';
          r.on('data', c => d += c);
          r.on('end', () => res(JSON.parse(d)));
        }).on('error', rej);
      });
      if (Array.isArray(data) && data[0]?.webSocketDebuggerUrl) {
        target = data[0];
        break;
      }
    } catch (e) { }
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

  await send('Runtime.evaluate', {
    expression: `(() => {
      const input = document.querySelector('input');
      if (input) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, '9876543210');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      setTimeout(() => {
        const buttons = document.querySelectorAll('div[role="button"], button');
        for (const b of buttons) {
          if (b.innerText && b.innerText.includes('Get Verification Code')) {
            b.click();
            break;
          }
        }
      }, 300);
    })()`
  });

  await new Promise(r => setTimeout(r, 2500));

  const result = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/Aviral Shukla/.gemini/antigravity/brain/0e60cdcb-b6c9-4942-99e7-df69bfa539b7/real_otp_step_screen.png', Buffer.from(result.result.data, 'base64'));
  console.log('OTP screen captured successfully');

  ws.close();
  chromeProc.kill();
}
captureOtpStep();
