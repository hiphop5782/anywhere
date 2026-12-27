// 바로가기 비행 검사: 모든 명소 짝을 실제 비행 계산(src/spot-flight.js)으로 60분의 1초마다 재 봄
// node tools/qa/check_flights.mjs [groundDir(서울 지형·건물 삼각형)]
//   재는 것: 화면이 도는 빠르기, 옮겨 가는 빠르기, 높이가 튀는 정도, 땅·건물에 파묻힘, 바라보는 점 위로 넘어가는지
import { issue } from './issue.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { planFlight, FLIGHT_MAX_DIST } from '../../src/spot-flight.js';
const src = fs.readFileSync(new URL('../../src/city.js', import.meta.url), 'utf8');
const cities = {};
{ // city.js 의 명소 표에서 좌표만 읽음
  const re = /^ {2}'?([\w-]+)'?: \[|\{ id: '([\w-]+)',[^\n]*?ox: ([-\d.]+), oy: ([-\d.]+), oz: ([-\d.]+), tx: ([-\d.]+), ty: ([-\d.]+), tz: ([-\d.]+)([^\n]*)/gm;
  let cur = null, m;
  while ((m = re.exec(src))) { if (m[1]) cur = m[1]; else if (cur) (cities[cur] ||= []).push({ id: m[2], p: m.slice(3, 9).map(Number), street: /streetLevel: true/.test(m[9]) }); }
}
class V { constructor(a = 0, b = 0, c = 0) { this.x = a; this.y = b; this.z = c; } set(a, b, c) { this.x = a; this.y = b; this.z = c; } copy(o) { this.set(o.x, o.y, o.z); } }
let heightSeoul = () => -50;
if (process.argv[2]) { // 땅 + 건물 높이표 (8m)
  const dir = process.argv[2], g = new Map(), C = 8;
  for (const f of fs.readdirSync(dir)) {
    if (!/\.(terrain|bldgs|landmarks)\.f32$/.test(f)) continue;
    const b = fs.readFileSync(path.join(dir, f)), T = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
    for (let t = 0; t < T.length; t += 9) {
      const y = Math.max(T[t + 1], T[t + 4], T[t + 7]);
      const n = Math.max(1, Math.ceil(Math.max(Math.hypot(T[t + 3] - T[t], T[t + 5] - T[t + 2]), Math.hypot(T[t + 6] - T[t], T[t + 8] - T[t + 2])) / C));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, x = T[t] + (T[t + 3] - T[t]) * u + (T[t + 6] - T[t]) * v, z = T[t + 2] + (T[t + 5] - T[t + 2]) * u + (T[t + 8] - T[t + 2]) * v, k = Math.floor(x / C) * 100003 + Math.floor(z / C), o = g.get(k); if (o === undefined || o < y) g.set(k, n > 1 ? Math.max(o ?? -1e9, T[t + 1] + (T[t + 4] - T[t + 1]) * u + (T[t + 7] - T[t + 1]) * v) : y); }
    }
  }
  const at = (x, z) => g.get(Math.floor(x / C) * 100003 + Math.floor(z / C)) ?? -50;
  heightSeoul = (x, z, p = 0) => (p > 1 ? Math.max(at(x, z), at(x + p, z), at(x - p, z), at(x, z + p), at(x, z - p)) : at(x, z));
}
const deg = 180 / Math.PI, bad = [], all = { n: 0, fade: 0, yaw: 0, pitch: 0, speed: 0, vy: 0, sec: 0, hit: 0 };
for (const [city, L] of Object.entries(cities)) for (const a of L) for (const b of L) {
  if (a === b) continue;
  const A = new V(...a.p), At = new V(...a.p.slice(3)), B = new V(...b.p), T = new V(...b.p.slice(3));
  const dist = Math.max(Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z), Math.hypot(At.x - T.x, At.y - T.y, At.z - T.z));
  if (dist < 4) continue;
  all.n++;
  if (dist > FLIGHT_MAX_DIST) { all.fade++; continue; }
  const h = city === 'seoul-tower' ? heightSeoul : () => -50;
  const f = planFlight({ fromPos: A, fromTarget: At, toPos: B, toTarget: T, heightAt: h, clearance: b.street ? 6 : 24 });
  if (f.rough) { all.fade++; continue; }
  const p = new V(), t = new V(); let pr = null; const r = { yaw: 0, pitch: 0, speed: 0, vy: 0, hit: 0 };
  for (let s = 0; s <= f.duration + 0.02; s += 1 / 60) {
    f.sample(s, p, t);
    const y = Math.atan2(t.x - p.x, t.z - p.z), q = Math.atan2(t.y - p.y, Math.hypot(t.x - p.x, t.z - p.z)), u = s / f.duration;
    if (pr) { const d = y - pr.y; r.yaw = Math.max(r.yaw, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * deg * 60); r.pitch = Math.max(r.pitch, Math.abs(q - pr.q) * deg * 60); r.speed = Math.max(r.speed, Math.hypot(p.x - pr.p[0], p.z - pr.p[2]) * 60); r.vy = Math.max(r.vy, Math.abs(p.y - pr.p[1]) * 60); }
    pr = { y, q, p: [p.x, p.y, p.z] };
    if (u > 0.12 && u < 0.88) r.hit = Math.max(r.hit, h(p.x, p.z, 0) - p.y);
  }
  for (const k of ['yaw', 'pitch', 'speed', 'vy', 'hit']) all[k] = Math.max(all[k], r[k]);
  all.sec = Math.max(all.sec, f.duration);
  if (r.yaw > 60 || r.pitch > 45 || r.hit > 0.5 || r.vy > 180) issue(city, '', r.hit > 0.5 ? '비행 중 파묻힘' : r.yaw > 60 || r.pitch > 45 ? '비행 중 급회전' : '비행 중 급한 오르내림', b.p[3], b.p[5], r.hit > 0.5 ? `${r.hit.toFixed(1)}m` : r.yaw > 60 || r.pitch > 45 ? `${Math.max(r.yaw, r.pitch).toFixed(0)}도/초` : `${r.vy.toFixed(0)}m/초`, 'P0', `${a.id}→${b.id}`), bad.push({ city, a: a.id, b: b.id, dist: Math.round(dist), sec: +f.duration.toFixed(1), ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.round(v)])) });
}
console.log('도시', Object.keys(cities).length, '비행', all.n - all.fade, '화면 전환으로 바꾼 것', all.fade);
console.log(`가장 빠른 회전 ${all.yaw.toFixed(0)}도/초, 끄덕임 ${all.pitch.toFixed(0)}도/초, 이동 ${all.speed.toFixed(0)}m/초, 오르내림 ${all.vy.toFixed(0)}m/초, 가장 긴 비행 ${all.sec.toFixed(1)}초, 파묻힘 ${all.hit.toFixed(1)}m`);
bad.sort((x, y) => y.hit - x.hit || y.vy - x.vy); console.log('기준 넘은 비행', bad.length); for (const b of bad.slice(0, 15)) console.log('  ', JSON.stringify(b));
process.exitCode = bad.length ? 1 : 0;
