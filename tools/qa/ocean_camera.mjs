// 바다 여행 모드 카메라의 매끄러움 재기 (가상 시간: 프레임을 1/60초씩 넘김)
//   node tools/qa/ocean_camera.mjs <바다,바다,…> [--sec=90] [--out=폴더] [--shots=초,초] [--opt=&lite=1] [--seed=7] [--manual]
// --manual: 직접 조종. 1초 W, 3~5초 W+오른쪽 화살표, 7초에 손 떼기
// 지표: 회전 빠르기(도/초)·회전 가속(도/초²)·이동 가속(m/s²)의 95%·최댓값, 가속이 확 튄 횟수, 친구를 화면 안에 담은 비율, 바위에 파묻힌 프레임
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find((q) => q.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const sites = (args.find((a) => !a.startsWith('--')) || 'reef').split(',');
const SEC = +opt('sec', 90), OUT = opt('out', ''), SHOTS = opt('shots', '').split(',').filter(Boolean).map(Number), SEED = +opt('seed', 7), MANUAL = args.includes('--manual');
const sleep = (t) => new Promise((r) => setTimeout(r, t));
if (OUT) fs.mkdirSync(OUT, { recursive: true });
// 작은 정적 서버 (python http.server 는 동시 접속이 몰리면 거절해서 직접 띄움)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wasm: 'application/wasm' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u); if (!f.startsWith(ROOT)) return r.writeHead(403).end(); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': MIME[path.extname(f).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(d))); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
const inject = `(()=>{let s=${SEED};const R=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};Math.random=R;
const raf=window.requestAnimationFrame.bind(window),now=performance.now.bind(performance);let q=[],virt=null,n=0;
window.requestAnimationFrame=(f)=>{if(virt===null)return raf((t)=>virt===null?f(t):q.push([++n,f]));q.push([++n,f]);return n};
performance.now=()=>virt===null?now():virt;
window.__step=(dt)=>{if(virt===null)virt=now();virt+=dt*1000;const c=q;q=[];for(const[,f]of c)f(virt)};window.__reseed=()=>{s=${SEED}}})()`;
async function run(site, i) {
  const port = 9400 + i + Math.floor(Math.random() * 300), dir = path.join(os.tmpdir(), `ocam-slot${opt('slot', '')}${i ? 1 : 0}`);
  const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--window-size=1280,720', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  try {
    let tab; for (let k = 0; k < 60 && !tab; k++) { await sleep(250); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
    const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
    let id = 0; const w = new Map(), errs = [];
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { w.get(d.id)?.(d.result || d); w.delete(d.id); } else if (d.method === 'Network.loadingFailed' && !d.params.canceled) errs.push('네트워크 ' + d.params.errorText); else if (d.method === 'Network.responseReceived' && d.params.response.status >= 400) errs.push(d.params.response.status + ' ' + d.params.response.url); else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description?.slice(0, 300)); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push(d.params.args.map((a) => a.value || a.description).join(' ').slice(0, 300)); };
    const cmd = (method, params = {}) => new Promise((r) => { w.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async (expression) => { const r = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) { errs.push('eval ' + r.exceptionDetails.exception?.description); return null; } return r.result?.value; };
    await cmd('Network.enable'); await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Page.addScriptToEvaluateOnNewDocument', { source: inject });
    await cmd('Page.navigate', { url: `http://127.0.0.1:${PORT}/app.html?m=o&id=${site}${MANUAL ? '' : '&as=1'}${opt('opt', '')}` });
    for (let k = 0; k < 10 && !(await ev('!!window.__cam')); k++) {
      await sleep(1500);
      // 렌더러가 매 프레임 부르는 함수에 끼어들어 바다 카메라를 잡음
      await ev(`document.body?.classList.contains('ocean-diving')&&!window.__T?import('three').then(T=>{window.__T=T;const P=T.PerspectiveCamera.prototype,f=T.Camera.prototype.updateMatrixWorld;P.updateMatrixWorld=function(...a){if(this.rotation.order==='YXZ'&&this.fov>40)window.__cam=this;return f.apply(this,a)}}):0`);
    }
    if (!(await ev('!!window.__cam'))) return { site, errs: [...errs, '카메라를 못 찾음: ' + (await ev('document.body.className+" "+document.readyState'))] };
    await sleep(+opt('load', 5000)); // 생물 모델(GLB)까지 받을 시간
    await ev(MANUAL ? '__reseed();1' : `__reseed();document.getElementById('btn-ocean-tv').click();1`); // 바다를 고정하려고 주소 대신 단추로 여행 모드를 켬
    const rows = []; const t0 = Date.now(); const N = SEC * 60, B = 60; const shots = new Set(SHOTS);
    for (let f = 0; f < N; f += B) {
      const key = MANUAL && { 1: ['keydown', 'KeyW'], 3: ['keydown', 'ArrowRight'], 5: ['keyup', 'ArrowRight'], 7: ['keyup', 'KeyW'] }[f / 60];
      if (key) await ev(`window.dispatchEvent(new KeyboardEvent('${key[0]}',{code:'${key[1]}',key:'${key[1]}',bubbles:true}));1`);
      const r = await ev(`(async()=>{const o=[];for(let i=0;i<${B};i++){__step(1/60);const c=__cam;o.push([c.position.x,c.position.y,c.position.z,c.rotation.x,c.rotation.y,c.rotation.z,...(window.__oceanProbe?window.__oceanProbe():[])]);if(i%15===14){const g=document.querySelector('canvas').getContext('webgl2');g&&g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4))}if(i%15===14)await new Promise(r=>setTimeout(r,0))}return o})()`);
      if (!r) break; rows.push(...r);
      const t = f / 60 + 1;
      if (shots.has(t)) { const s = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 85 }); fs.writeFileSync(`${OUT}/${site}_${t}.jpg`, Buffer.from(s.data, 'base64')); }
    }
    if (OUT) fs.writeFileSync(`${OUT}/${site}.json`, JSON.stringify(rows));
    const ms = +((Date.now() - t0) / Math.max(rows.length, 1)).toFixed(1);
    return { site, msPerFrame: ms, errs: [...new Set(errs)], ...(rows.length > 60 ? stats(rows) : {}) };
  } finally { ch.kill(); await sleep(700); } // 프로필은 남겨 둠(three.js 캐시)
}
function stats(R0) {
  const R = R0.slice(20).filter((r, i, R0) => !i || r.slice(0, 6).some((v, k) => v !== R0[i - 1][k])); // 화면을 찍느라 멈춘 프레임은 뺌
  const D = 180 / Math.PI, dt = 1 / 60, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // 3프레임 창으로 살짝 고른 뒤 미분
  const vel = [], acc = [], lin = [], lacc = [];
  for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i]; vel.push([wrap(b[4] - a[4]) * Math.cos(b[3]) * D / dt, (b[3] - a[3]) * D / dt]); lin.push([0, 1, 2].map((k) => (b[k] - a[k]) / dt)); }
  const W = 6; // 0.1초 간격의 가속
  for (let i = W; i < vel.length; i++) { acc.push(Math.hypot(vel[i][0] - vel[i - W][0], vel[i][1] - vel[i - W][1]) / (W * dt)); lacc.push(Math.hypot(...[0, 1, 2].map((k) => lin[i][k] - lin[i - W][k])) / (W * dt)); }
  const pc = (a, p) => +[...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * p)].toFixed(2);
  const sp = vel.map((v) => Math.hypot(...v)); let kicks = 0; for (let i = 1; i < acc.length; i++) if (acc[i] > 25 && acc[i - 1] <= 25) kicks++;
  let bumps = 0; for (let i = 1; i < lacc.length; i++) if (lacc[i] > 1.5 && lacc[i - 1] <= 1.5) bumps++;
  let flips = 0, last = 0; for (const v of vel) { const s = v[0] > 1.5 ? 1 : v[0] < -1.5 ? -1 : 0; if (s && last && s !== last) flips++; if (s) last = s; }
  return { frames: R.length, turn95: pc(sp, .95), turnMax: pc(sp, 1), turnAcc95: pc(acc, .95), turnAccMax: pc(acc, 1), kicks, flips, moveAcc95: pc(lacc, .95), moveAccMax: pc(lacc, 1), bumps, speedMax: pc(lin.map((v) => Math.hypot(...v)), 1) };
}
const res = []; for (let i = 0; i < sites.length; i += 2) res.push(...(await Promise.all(sites.slice(i, i + 2).map((s, k) => run(s, k * 310)))));
console.table(res.map(({ errs, ...r }) => r)); for (const r of res) if (r.errs.length) console.log(r.site, r.errs);
server.close(); process.exit(0);
