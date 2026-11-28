// Fliprock Isles - Freebuff build 2026-11-28
// A tiny screenshot tool over the Chrome DevTools Protocol: launch headless Chrome, open a URL,
// collect console errors, wait for window.__fliprockReady, then save a viewport JPEG.
// Usage: node tools/shoot.mjs <url> <out.jpg> [waitMs]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

const url = process.argv[2] ?? 'http://127.0.0.1:8080/';
const out = process.argv[3] ?? '/tmp/fliprock.jpg';
const extraWait = Number(process.argv[4] ?? 900);
const rawScript = process.argv[5] ?? '';
const script = rawScript.startsWith('@') ? readFileSync(rawScript.slice(1), 'utf8') : rawScript;
const port = 9333;

const chrome = spawn('google-chrome', [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  '--user-data-dir=/tmp/fliprock-chrome-profile',
  '--window-size=1280,720',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows',
  '--disable-features=CalculateNativeWinOcclusion',
  '--no-first-run',
  '--no-default-browser-check',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function findWs() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return (await response.json()).webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(150);
  }
  throw new Error('Chrome did not open its debugging port');
}

const versionWs = await findWs();
const target = await (await fetch(`http://127.0.0.1:${port}/json/new?url=${encodeURIComponent('about:blank')}`, { method: 'PUT' })).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let sequence = 0;
const pending = new Map();
const errors = [];
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
    return;
  }
  if (message.method === 'Runtime.exceptionThrown') {
    const details = message.params.exceptionDetails;
    errors.push(details.exception?.description ?? details.text);
  }
  if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) {
    errors.push(`${message.params.type}: ${message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ')}`);
  }
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
    errors.push(message.params.entry.text);
  }
});

function send(method, params = {}) {
  sequence += 1;
  const id = sequence;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
const started = Date.now();
let ready = false;
while (Date.now() - started < 25000) {
  await sleep(250);
  try {
    const check = await send('Runtime.evaluate', { expression: 'window.__fliprockReady === true && document.readyState', returnByValue: true });
    if (check.result?.value) {
      ready = true;
      break;
    }
  } catch {
    // Navigation resets the execution context; just try again.
  }
}
if (script) {
  const raced = await send('Runtime.evaluate', { expression: script, returnByValue: true, awaitPromise: true });
  if (raced.result?.value !== undefined) console.log('script:', JSON.stringify(raced.result.value));
  if (raced.exceptionDetails) errors.push(raced.exceptionDetails.text + ' ' + (raced.exceptionDetails.exception?.description ?? ''));
}
await sleep(extraWait);
const metrics = await send('Runtime.evaluate', {
  expression: `JSON.stringify({ w: innerWidth, h: innerHeight, shards: document.getElementById('shard-count')?.textContent, mode: window.__fliprock?.run.mode, pos: window.__fliprock ? [__fliprock.player.state.pos.x, __fliprock.player.state.pos.y, __fliprock.player.state.pos.z].map(n => +n.toFixed(2)) : null, gravity: window.__fliprock?.player.state.g, grounded: window.__fliprock?.player.state.grounded, shardPositions: window.__fliprock?.shards.shards.slice(0, 3).map(s => [s.mesh.position.x, s.mesh.position.y, s.mesh.position.z]) })`,
  returnByValue: true,
});
const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86, captureBeyondViewport: false });
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.from(shot.data, 'base64'));
console.log(JSON.stringify({ ready, metrics: metrics.result?.value, errors: errors.slice(0, 20), out }, null, 2));

socket.close();
chrome.kill('SIGTERM');
process.exit(0);
