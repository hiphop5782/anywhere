// 유튜브용 바다 녹화: 한 바다를 '바다 여행 모드'로 돌면서 친구를 다 만나면(화면이 어두워지는 순간) 녹화를 멈춤.
//   node tools/record/record-ocean.mjs dokdo [--display=2] [--fps=60] [--max=1500]
// 크롬을 따로(빈 프로필) 띄우고, 페이지 안에서 탭 화면+소리를 MediaRecorder 로 녹화해 recordings/ 에 저장.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

function findFfmpeg() {
  if (spawnSync('ffmpeg', ['-version']).status === 0) return 'ffmpeg';
  const base = path.join(os.homedir(), 'AppData/Local/Microsoft/WinGet/Packages');
  try {
    for (const d of fs.readdirSync(base).filter((n) => n.startsWith('Gyan.FFmpeg')))
      for (const v of fs.readdirSync(path.join(base, d))) {
        const f = path.join(base, d, v, 'bin/ffmpeg.exe');
        if (fs.existsSync(f)) return f;
      }
  } catch {}
  return null;
}
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const siteId = args.find((a) => !a.startsWith('--')) || 'dokdo';
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const FPS = Number(opt('fps', 60));
const MAX_SEC = Number(opt('max', 1500)); // 안전장치: 25분 넘으면 그냥 멈춤
const DISPLAY = opt('display', '2'); // 1 = 왼쪽 2560x1080, 2 = 오른쪽 1920x1080
const WIN = DISPLAY === '1' ? { x: 0, y: 0 } : { x: 2560, y: 0 };
const PORT = 8790;
const CDP_PORT = 9339;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const outDir = path.join(ROOT, 'recordings');
fs.mkdirSync(outDir, { recursive: true });
const d0 = new Date();
const stamp = `${d0.getFullYear()}${String(d0.getMonth() + 1).padStart(2, '0')}${String(d0.getDate()).padStart(2, '0')}-${String(d0.getHours()).padStart(2, '0')}${String(d0.getMinutes()).padStart(2, '0')}`;
let outFile = null; // 확장자는 브라우저가 고른 형식(mp4/webm)에 맞춰 정함
let out = null;

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.webm': 'video/webm', '.gltf': 'model/gltf+json', '.txt': 'text/plain' };

const { DIVE_SITES, SEA_CREATURES } = await import(pathToFileURL(path.join(ROOT, 'src/data/ocean.js')));
const meets = []; // 녹화 중 만난 친구 (영상 시각) → 업로드 키트의 챕터에 씀
let done;
const finished = new Promise((r) => (done = r));
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (req.method === 'POST' && url.pathname === '/__rec/start') {
    const ext = url.searchParams.get('ext') === 'mp4' ? 'mp4' : 'webm';
    outFile = path.join(outDir, `ocean-${siteId}-${stamp}.${ext}`);
    out = fs.createWriteStream(outFile);
    console.log(`● 녹화 시작 (${url.searchParams.get('mime')}) → ${outFile}`);
    req.resume();
    return req.on('end', () => res.end('ok'));
  }
  if (req.method === 'POST' && url.pathname === '/__rec/chunk') {
    req.on('data', (b) => out.write(b));
    return req.on('end', () => res.end('ok'));
  }
  if (req.method === 'POST' && url.pathname === '/__rec/frame') {
    const bufs = [];
    req.on('data', (b) => bufs.push(b));
    return req.on('end', () => {
      const f = path.join(outDir, `ocean-${siteId}-${stamp}-check-${url.searchParams.get('t')}.png`);
      fs.writeFileSync(f, Buffer.concat(bufs));
      console.log('  · 확인용 화면:', f);
      res.end('ok');
    });
  }
  if (req.method === 'POST' && url.pathname === '/__rec/log') {
    let s = '';
    req.on('data', (b) => (s += b));
    return req.on('end', () => {
      console.log('  ·', s);
      res.end('ok');
    });
  }
  if (req.method === 'POST' && url.pathname === '/__rec/meet') {
    let b = '';
    req.on('data', (c) => (b += c));
    return req.on('end', () => {
      const { slots, t } = JSON.parse(b);
      const site = DIVE_SITES.find((x) => x.id === siteId);
      for (const i of slots) {
        const id = site.creatures[i].id;
        meets.push({ t: Math.round(t * 10) / 10, id, name: SEA_CREATURES[id].name, emoji: SEA_CREATURES[id].emoji });
        console.log(`  · 만남: ${SEA_CREATURES[id].emoji} ${SEA_CREATURES[id].name} (영상 ${t.toFixed(1)}초)`);
      }
      res.end('ok');
    });
  }
  if (req.method === 'POST' && url.pathname === '/__rec/done') {
    req.resume();
    return req.on('end', () => {
      res.end('ok');
      out.end(() => done());
    });
  }
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT)) return res.writeHead(403).end();
  fs.readFile(file, (err, data) => {
    if (err) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ocean-rec-'));
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${CDP_PORT}`,
  `--user-data-dir=${profile}`,
  `--window-position=${WIN.x},${WIN.y}`,
  '--kiosk',
  '--no-first-run',
  '--no-default-browser-check',
  '--auto-accept-this-tab-capture',
  '--autoplay-policy=no-user-gesture-required',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows',
  '--hide-crash-restore-bubble',
  'about:blank'
], { stdio: 'ignore' });

// --- 아주 작은 CDP 클라이언트 ---
let tab;
for (let i = 0; i < 50 && !tab; i++) {
  await new Promise((r) => setTimeout(r, 300));
  try {
    tab = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((t) => t.type === 'page');
  } catch {}
}
if (!tab) throw new Error('크롬 연결 실패');
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let seq = 0;
const pending = new Map();
const listeners = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  } else if (m.method) listeners.forEach((f) => f(m));
});
const send = (method, params = {}) =>
  new Promise((r) => {
    const id = ++seq;
    pending.set(id, r);
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, userGesture: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
};

await send('Page.enable');
await send('Runtime.enable');
listeners.push((m) => {
  if (m.method === 'Runtime.exceptionThrown') console.log('  ! 페이지 오류:', m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') console.log('  ! console.error:', m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200));
});
const loaded = new Promise((r) => listeners.push((m) => m.method === 'Page.loadEventFired' && r()));
// 처음엔 바다 여행 모드 없이 들어가서, 녹화가 시작된 다음에 켬 (제목 카드부터 담으려고)
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/app.html?m=o&id=${siteId}` });
await loaded;
console.log('페이지 열림, 바다 모델 기다리는 중…');

// 모델이 다 뜰 때까지(바다 이름이 보이고 3초 더)
let ready = false;
for (let i = 0; i < 120 && !ready; i++) {
  ready = await evaluate(`document.body.classList.contains('ocean-diving')`).catch(() => false);
  if (ready) break;
  await new Promise((r) => setTimeout(r, 500));
}
if (!ready) console.log('  ! 바다에 못 들어감 — 그래도 녹화는 시도');
await new Promise((r) => setTimeout(r, 6000));

const recorder = `(async () => {
  const log = (s) => fetch('/__rec/log', { method: 'POST', body: String(s) });
  // 시작할 때 화면을 검게 가렸다가 바다 여행 모드를 켠 뒤 서서히 걷음
  const cover = document.createElement('div');
  cover.style.cssText = 'position:fixed;inset:0;background:#000;z-index:2147483647;transition:opacity 1.2s;pointer-events:none';
  document.body.append(cover);
  // 영상엔 오른쪽 위 ⛶·👀 버튼도 안 보이게
  const hide = document.createElement('style');
  hide.textContent = '.ocean-keep{display:none!important}';
  document.head.append(hide);
  await new Promise((r) => setTimeout(r, 300));
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { cursor: 'never', frameRate: ${FPS}, width: { ideal: screen.width * devicePixelRatio }, height: { ideal: screen.height * devicePixelRatio } },
    audio: { suppressLocalAudioPlayback: false },
    preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude', systemAudio: 'include'
  });
  await new Promise((r) => setTimeout(r, 1500)); // 화면 크기가 다 바뀐 다음에 녹화 시작
  if (innerHeight !== screen.height || innerWidth !== screen.width) {
    log('! 창 ' + innerWidth + 'x' + innerHeight + ' 가 모니터 ' + screen.width + 'x' + screen.height + ' 를 다 못 채움');
    throw new Error('창 크기가 모니터와 다름 — 녹화 취소');
  }
  const v = stream.getVideoTracks()[0].getSettings();
  log('화면 ' + v.width + 'x' + v.height + ' @' + v.frameRate + 'fps, 소리 트랙 ' + stream.getAudioTracks().length);
  const mime = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
  await fetch('/__rec/start?ext=' + (mime.startsWith('video/mp4') ? 'mp4' : 'webm') + '&mime=' + encodeURIComponent(mime), { method: 'POST' });
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 20e6, audioBitsPerSecond: 192e3 });
  let chain = Promise.resolve();
  rec.ondataavailable = (e) => { if (e.data.size) { const b = e.data; chain = chain.then(() => fetch('/__rec/chunk', { method: 'POST', body: b })); } };
  rec.onstop = () => chain.then(() => fetch('/__rec/done', { method: 'POST' }));
  rec.start(2000);
  const recT0 = performance.now();
  const sound = document.getElementById('btn-ocean-sound');
  if (sound && /끄|🔇/.test(sound.textContent)) sound.click();
  document.getElementById('btn-ocean-tv').click();
  await new Promise((r) => setTimeout(r, 400));
  cover.style.opacity = '0';
  const t0 = performance.now();
  // 녹화되는 화면 그대로 한 장씩 떠서 확인용으로 저장 (5초, 60초 뒤)
  const grab = async (t) => {
    const f = await new ImageCapture(stream.getVideoTracks()[0]).grabFrame();
    const c = document.createElement('canvas');
    c.width = f.width; c.height = f.height;
    c.getContext('2d').drawImage(f, 0, 0);
    const b = await new Promise((r) => c.toBlob(r, 'image/png'));
    fetch('/__rec/frame?t=' + t, { method: 'POST', body: b });
    log('상태: ' + document.body.className + ' / 도감줄 "' + (document.getElementById('ocean-tour')?.textContent || '') + '"');
  };
  setTimeout(() => grab(5), 5000);
  setTimeout(() => grab(60), 60000);
  // 끊김 진단: 10초마다 페이지 fps 와 캡처 트랙이 버린 프레임
  let frames = 0;
  const tick = () => { frames++; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const track = stream.getVideoTracks()[0];
  let last = { t: performance.now(), d: 0, x: 0 };
  setInterval(() => {
    const now = performance.now();
    const st = track.stats || {};
    const dt = (now - last.t) / 1000;
    log('fps 페이지 ' + (frames / dt).toFixed(1) + ' / 캡처 전달 ' + (((st.deliveredFrames || 0) - last.d) / dt).toFixed(1) + ' 버림 ' + (((st.discardedFrames || 0) - last.x) / dt).toFixed(1) + ' (총 ' + (st.totalFrames || '?') + ')');
    frames = 0;
    last = { t: now, d: st.deliveredFrames || 0, x: st.discardedFrames || 0 };
  }, 10000);
  let metSlots = new Set();
  setInterval(() => {
    const now = [...document.querySelectorAll('#ocean-tour span')].map((e, i) => (e.classList.contains('met') ? i : -1)).filter((i) => i >= 0);
    const fresh = now.filter((i) => !metSlots.has(i));
    if (!fresh.length) return;
    fresh.forEach((i) => metSlots.add(i));
    fetch('/__rec/meet', { method: 'POST', body: JSON.stringify({ slots: fresh, t: (performance.now() - recT0) / 1000 }) });
  }, 100);
  let lastCount = '';
  const timer = setInterval(() => {
    const count = document.querySelector('#ocean-tour b')?.textContent || '';
    if (count !== lastCount) { lastCount = count; log('만난 친구 ' + count + ' (' + Math.round((performance.now() - t0) / 1000) + '초)'); }
    const fading = document.getElementById('ocean-fade').classList.contains('on');
    if (fading || performance.now() - t0 > ${MAX_SEC} * 1000) {
      clearInterval(timer);
      log(fading ? '다 만남 → 화면 어두워짐, 정지' : '최대 시간 도달, 정지');
      setTimeout(() => rec.stop(), fading ? 1400 : 0);
    }
  }, 200);
  return mime;
})()`;
// 페이지 전체화면을 먼저 켜야 '탭 공유 중' 알림줄이 안 생김 (생기면 화면이 56px 줄고 맨 아래에 찌꺼기 띠가 녹화됨)
await send('Page.bringToFront');
for (let i = 0; i < 6; i++) {
  const fs1 = await evaluate("document.fullscreenElement ? 'ok' : document.documentElement.requestFullscreen().then(() => 'ok', (e) => String(e))");
  if (fs1 === 'ok') break;
  console.log('  · 전체화면 다시 시도:', fs1);
  await new Promise((r) => setTimeout(r, 1000));
}
await new Promise((r) => setTimeout(r, 1000));
try {
  console.log('녹화 형식:', await evaluate(recorder));
} catch (e) {
  console.log('! 녹화 실패:', e.message.slice(0, 300));
  chrome.kill();
  process.exit(1);
}
await finished;
const mb = (fs.statSync(outFile).size / 1e6).toFixed(1);
const orderFile = path.join(outDir, 'logs/meet-order-final.json');
fs.mkdirSync(path.dirname(orderFile), { recursive: true });
const allOrder = fs.existsSync(orderFile) ? JSON.parse(fs.readFileSync(orderFile, 'utf8')) : {};
const total = DIVE_SITES.find((x) => x.id === siteId).creatures.length;
if (meets.length === total) {
  allOrder[siteId] = { video: path.basename(outFile).replace(/\.(mp4|webm)$/, '-youtube.mp4'), meets };
  fs.writeFileSync(orderFile, JSON.stringify(allOrder, null, 1));
  console.log(`만난 친구 ${meets.length}마리 기록 → ${orderFile}`);
} else console.log(`만난 친구 ${meets.length}/${total} — 다 못 만난 녹화라 업로드 키트 기록은 그대로 둠`);
console.log(`■ 녹화 끝: ${outFile} (${mb} MB)`);
chrome.kill();
// 브라우저가 만든 mp4 는 프레임 간격이 들쭉날쭉(가변 fps·조각 mp4)이라 플레이어에서 툭툭 끊겨 보임 → 고른 60fps 일반 mp4 로 다시 만듦
const ffmpeg = findFfmpeg();
if (ffmpeg) {
  const yt = outFile.replace(/\.(mp4|webm)$/, '-youtube.mp4');
  console.log('고른 60fps 로 다시 인코딩 중…');
  const enc = (codec) => spawnSync(ffmpeg, ['-v', 'error', '-y', '-i', outFile, '-vf', 'fps=60', ...codec, '-pix_fmt', 'yuv420p', '-g', '120', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', yt], { stdio: 'inherit' }).status === 0;
  const ok = enc(['-c:v', 'h264_nvenc', '-preset', 'p6', '-tune', 'hq', '-rc', 'vbr', '-cq', '19', '-b:v', '16M', '-maxrate', '24M', '-bufsize', '32M', '-profile:v', 'high']) || enc(['-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-profile:v', 'high']);
  console.log(ok ? `▶ 유튜브용: ${yt} (${(fs.statSync(yt).size / 1e6).toFixed(1)} MB)` : '! 다시 인코딩 실패 — 원본만 있음');
} else console.log('! ffmpeg 가 없어서 원본만 저장 (winget install Gyan.FFmpeg)');
server.close();
ws.close();
setTimeout(() => {
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  process.exit(0);
}, 1500);
