// 메인페이지 그림 굽기: 저장소 폴더에서 node tools/home/render.mjs  → home/*.webp
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const TYPES = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(ROOT)) return r.writeHead(403).end();
  fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).slice(1)] || 'application/octet-stream' }).end(d)));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const port = 9600 + Math.floor(Math.random() * 180);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'home-render-'));
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  let tab;
  for (let i = 0; i < 60 && !tab; i++) {
    await sleep(250);
    try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {}
  }
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const wait = new Map();
  ws.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.id) wait.get(d.id)(d.result);
    else if (d.method === 'Runtime.exceptionThrown') console.error(d.params.exceptionDetails.exception?.description);
  };
  const cmd = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cmd('Runtime.enable');
  await cmd('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/tools/home/render.html` });
  const ev = (expression) => cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  for (let i = 0; i < 80 && !(await ev('window.ready'))?.result?.value; i++) await sleep(250);
  const res = await ev('bake()');
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description);
  for (const [name, url] of Object.entries(res.result.value)) {
    const buf = Buffer.from(url.split(',')[1], 'base64');
    fs.writeFileSync(path.join(ROOT, 'home', `${name}.webp`), buf);
    console.log(name, Math.round(buf.length / 1024) + 'KB');
  }
  ws.close();
} finally {
  chrome.kill();
  server.close();
  await sleep(500);
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
}
