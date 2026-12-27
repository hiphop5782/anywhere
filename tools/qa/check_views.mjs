// 서울 명소 시점 검사: 카메라에서 볼 곳까지 건물·산이 가리는지, 도착 후 한 바퀴 도는 동안은 어떤지
// node tools/qa/check_views.mjs <groundDir> [--fix]   --fix 면 가려진 곳의 더 나은 자리를 찾아 알려 줌
import { issue } from './issue.mjs';
import fs from 'node:fs';
import path from 'node:path';
const [, , dir, FIX] = process.argv, C = 4;
const src = fs.readFileSync(new URL('../../src/city.js', import.meta.url), 'utf8');
const block = src.slice(src.indexOf("  'seoul-tower': [\n".replace('\n', src.includes('\r\n') ? '\r\n' : '\n')), src.indexOf("  'kr-busan-haeundae': [", src.indexOf('const CITY_FAST_SPOTS')));
const spots = [...block.matchAll(/\{ id: '([\w-]+)', label: '([^']+)'[^\n]*?ox: ([-\d.]+), oy: ([-\d.]+), oz: ([-\d.]+),.*?tx: ([-\d.]+), ty: ([-\d.]+), tz: ([-\d.]+)([^\n]*)/g)].map((m) => ({ id: m[1], label: m[2], o: [+m[3], +m[4], +m[5]], t: [+m[6], +m[7], +m[8]], street: /streetLevel: true/.test(m[9]) }));
const fixes = JSON.parse(fs.readFileSync(new URL('../../src/assets/roads/building-fixes.json', import.meta.url)));
const g = new Map(), key = (x, z) => Math.floor(x / C) * 100003 + Math.floor(z / C);
const near = (x, z) => spots.some((s) => Math.abs(x - s.t[0]) < 900 && Math.abs(z - s.t[2]) < 900);
const inH = (h, x, z) => { for (let i = 0; i < h.length; i += 2) { const j = (i + 2) % h.length, dx = h[j] - h[i], dz = h[j + 1] - h[i + 1], L = Math.hypot(dx, dz) || 1; if ((dx * (z - h[i + 1]) - dz * (x - h[i])) / L < -0.4) return false; } return true; };
for (const f of fs.readdirSync(dir)) {
  const m = f.match(/^(.*)\.(terrain|bldgs|landmarks)\.f32$/); if (!m) continue;
  const b = fs.readFileSync(path.join(dir, f)), T = new Float32Array(b.buffer, b.byteOffset, b.length / 4), F = (fixes[m[1]] || []).filter((q) => q.k === (m[2] === 'bldgs' ? 'b' : 'l') && m[2] !== 'terrain').map((q) => ({ ...q, x0: Math.min(...q.hull.filter((_, i) => !(i % 2))), x1: Math.max(...q.hull.filter((_, i) => !(i % 2))), z0: Math.min(...q.hull.filter((_, i) => i % 2)), z1: Math.max(...q.hull.filter((_, i) => i % 2)) }));
  for (let t = 0; t < T.length; t += 9) {
    let ax = T[t], az = T[t + 2]; if (!near(ax, az)) continue;
    let ox = 0, oz = 0; const mx = (ax + T[t + 3] + T[t + 6]) / 3, mz = (az + T[t + 5] + T[t + 8]) / 3, q = F.find((q) => mx > q.x0 - 1 && mx < q.x1 + 1 && mz > q.z0 - 1 && mz < q.z1 + 1 && inH(q.hull, mx, mz));
    if (q?.op === 'cut') continue; if (q?.op === 'move') { ox = q.d[0]; oz = q.d[2]; }
    const n = Math.max(1, Math.ceil(Math.max(Math.hypot(T[t + 3] - ax, T[t + 5] - az), Math.hypot(T[t + 6] - ax, T[t + 8] - az)) / C));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, y = T[t + 1] + (T[t + 4] - T[t + 1]) * u + (T[t + 7] - T[t + 1]) * v, k = key(ax + (T[t + 3] - ax) * u + (T[t + 6] - ax) * v + ox, az + (T[t + 5] - az) * u + (T[t + 8] - az) * v + oz), o = g.get(k); if (o === undefined || o < y) g.set(k, y); }
  }
}
const H = (x, z) => g.get(key(x, z)) ?? -50;
// 처음 부딪히는 거리(없으면 볼 곳까지 거리). 볼 곳 둘레는 볼 대상 자체이니 뺌
export const hit = (o, t) => { const D = Math.hypot(t[0] - o[0], t[1] - o[1], t[2] - o[2]), end = D - Math.min(D * 0.3, 90); for (let s = 4; s < end; s += 2.5) { const f = s / D; if (H(o[0] + (t[0] - o[0]) * f, o[2] + (t[2] - o[2]) * f) > o[1] + (t[1] - o[1]) * f) return [s, D]; } return [D, D]; };
const orbit = (o, t) => { let n = 0; const dx = o[0] - t[0], dz = o[2] - t[2]; for (let a = 0; a < 36; a++) { const c = Math.cos(a / 36 * 6.2832), s = Math.sin(a / 36 * 6.2832), p = [t[0] + dx * c - dz * s, o[1], t[2] + dx * s + dz * c], [h, D] = hit(p, t); if (h < D || H(p[0], p[2]) > o[1] - 2) n++; } return n / 36; };
let bad = 0;
for (const s of spots) {
  if (s.street) continue;
  const [h, D] = hit(s.o, s.t), r = orbit(s.o, s.t), inside = H(s.o[0], s.o[2]) > s.o[1] - 3;
  const ng = h < D || inside || r > 0.5; if (ng) { bad++; issue('seoul-tower', '', h < D ? '명소가 가려짐' : inside ? '카메라가 건물 속' : '도는 동안 가려짐', s.t[0], s.t[2], h < D ? `${h.toFixed(0)}/${D.toFixed(0)}m` : `${(r * 100).toFixed(0)}%`, h < D || inside ? 'P0' : 'P1', s.id); }
  console.log(ng ? 'NG' : 'ok', s.id, s.label, h < D ? `막힘 ${h.toFixed(0)}/${D.toFixed(0)}m` : `트임 ${D.toFixed(0)}m`, `한 바퀴 중 가림 ${(r * 100).toFixed(0)}%`, inside ? '카메라가 건물 속' : '');
  if (ng && FIX) {
    const dx = s.o[0] - s.t[0], dz = s.o[2] - s.t[2], R = Math.hypot(dx, dz); let best = null;
    for (const k of [1, 0.85, 1.15, 0.7]) for (const up of [0, 25, 50, 80, 120, 170]) for (let a = -180; a < 180; a += 15) { const c = Math.cos(a / 57.3), q = Math.sin(a / 57.3), o = [s.t[0] + (dx * c - dz * q) * k, s.o[1] + up, s.t[2] + (dx * q + dz * c) * k], [h2, D2] = hit(o, s.t); if (h2 < D2 || H(o[0], o[2]) > o[1] - 12) continue; const ob = orbit(o, s.t), sc = Math.abs(a) / 90 + up / 90 + Math.abs(k - 1) * 1.5 + ob * 2.5; if (!best || sc < best.sc) best = { sc, a, up, k, ob, o: o.map(Math.round) }; }
    console.log('   →', JSON.stringify(best));
  }
}
console.log('가려진 명소', bad, '/', spots.length);
