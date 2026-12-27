// 이웃 청크 경계의 땅 높이를 맞추는 보정표를 만들고, 뽑아 둔 삼각형에도 적용
// node build_seams.mjs <groundDir> <보정된 groundDir> [out=src/assets/roads/seams.json]
// 보정: 경계에서 두 땅이 만날 높이를 정하고, 안쪽으로 40~160m 에 걸쳐 차이를 서서히 풂. 앱은 같은 표로 청크의 모든 것(건물·나무 포함)을 위아래로 옮김
import fs from 'node:fs';
import path from 'node:path';
import { Ground } from './ground.mjs';
import { parts } from './parts.mjs';
const [, , IN, OUTD, OUT = new URL('../../../src/assets/roads/seams.json', import.meta.url)] = process.argv;
const G = new Ground(IN), C = G.chunks, CELL = 25;
// 새 명소 모델이 정해진 높이에 놓이는 청크는 그대로 두고 이웃이 맞춤
const FIX = /gwanghwamun|gyeongbokgung|seoul-cityhall|sungnyemun|seoul-station|^seoul-tower|museum-ichon/;
const FINE = JSON.parse(fs.readFileSync(new URL('./fine.json', import.meta.url), 'utf8'));
const out = {}, S = new Map(C.map((c) => [c.id, []]));
const clipOf = (c) => C.slice(0, C.indexOf(c)).filter((a) => Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0) > 30 && Math.min(a.z1, c.z1) - Math.max(a.z0, c.z0) > 30).map((a) => [a.x0, a.x1, a.z0, a.z1]);
// 원본 땅이 아예 틀린 구역은 실제 지형 자료(DEM) 높이로 다시 씀 [x0,x1,z0,z1]
//   안국동: 도심 한가운데 76m 흙더미 / 옥수·한남: 언덕이 강바닥 / 난지 하늘공원: 언덕이 강바닥
const REDO = { 'city-anguk-bukchon': [-640, -200, -2920, -2600], 'city-sinsa-apgujeong': [860, 2320, 2100, 3260], 'city-gangseo-magok': [-10940, -9500, -3000, -1700] };
const RC = 20, SEA = -24.2, redo = new Map(), pin = (c, x, z) => [Math.max(c.x0 + 0.05, Math.min(c.x1 - 0.05, x)), Math.max(c.z0 + 0.05, Math.min(c.z1 - 0.05, z))];
const bil = (A, w, h, fx, fz) => { fx = Math.max(0, Math.min(w - 1.001, fx)); fz = Math.max(0, Math.min(h - 1.001, fz)); const i = Math.floor(fx), j = Math.floor(fz), p = fx - i, q = fz - j, a = j * w + i; return (A[a] * (1 - p) + A[a + 1] * p) * (1 - q) + (A[a + w] * (1 - p) + A[a + w + 1] * p) * q; };
for (const [id, R] of Object.entries(REDO)) {
  const c = C.find((q) => q.id === id), w = Math.round((R[1] - R[0]) / RC) + 1, h = Math.round((R[3] - R[2]) / RC) + 1, T = new Float32Array(w * h), W = new Float32Array(w * h), B = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [x, z] = pin(c, R[0] + i * RC, R[2] + j * RC), k = j * w + i, y = G.height(x, z, id) ?? -29.6, d = G.demHeight(x, z);
    // 물가는 원본 모양을 지키고, 청크 안쪽으로 난 구역 끝은 120m 에 걸쳐 풂
    let e = 1e9; if (R[0] > c.x0 + 5) e = Math.min(e, x - R[0]); if (R[1] < c.x1 - 5) e = Math.min(e, R[1] - x); if (R[2] > c.z0 + 5) e = Math.min(e, z - R[2]); if (R[3] < c.z1 - 5) e = Math.min(e, R[3] - z);
    W[k] = Math.max(0, Math.min(1, e / 120)) * Math.max(0, Math.min(1, (d - SEA) / 1.5)); T[k] = d;
    // 난지천 건너 모서리: 원본만 33m 솟아 있어 이웃 구역과 벼랑이 짐 → 솟은 땅만 실제 높이로 깎음
    if (id === 'city-gangseo-magok' && x > -9900 && z < -2600) W[k] = Math.max(W[k], Math.max(0, Math.min(1, (y - d - 2) / 5)));
    B[k] = (d - y) * W[k];
  }
  redo.set(id, { x: R[0], z: R[2], w, h, T, W, B });
}
const inR = (r, x, z) => r && x >= r.x - 3 && z >= r.z - 3 && x <= r.x + (r.w - 1) * RC + 3 && z <= r.z + (r.h - 1) * RC + 3;
const at = (r, A, x, z) => bil(A, r.w, r.h, (x - r.x) / RC, (z - r.z) / RC);
const redoY = (id, x, z, y) => { const r = redo.get(id); if (!inR(r, x, z)) return y; const w = at(r, r.W, x, z); return y * (1 - w) + at(r, r.T, x, z) * w; };
const H = (c, x, z) => { [x, z] = pin(c, x, z); const y = G.height(x, z, c.id); return y === null ? null : redoY(c.id, x, z, y); };
// 먼 배경 지형(seoul-terrain.js, 90m 격자 삼각형)의 높이. 이웃 청크가 없는 바깥 테두리는 여기에 맞춤
const meta = JSON.parse(fs.readFileSync(new URL('../../../src/assets/terrain/seoul-terrain.json', import.meta.url)));
const backH = (x, z) => {
  const st = 3 * meta.heightCell, fx = (x - meta.xMin) / st, fz = (z + meta.yMax) / st, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const q = (a, b) => G.demHeight(meta.xMin + (i + a) * st, -meta.yMax + (j + b) * st), a = q(0, 0), b = q(1, 0), c = q(0, 1), d = q(1, 1);
  if (a === null || b === null || c === null || d === null) return null;
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
};
// 경계점: 각 청크 네 변을 10m 마다. 그 점에 닿은 청크들이 만날 높이
const has = (c, x, z) => x > c.x0 - 2 && x < c.x1 + 2 && z > c.z0 - 2 && z < c.z1 + 2;
let pts = 0, skipped = 0, outer = 0;
const seen = new Set();
for (const c of C) {
  const edge = [];
  for (let x = c.x0; x <= c.x1; x += 10) edge.push([x, c.z0], [x, c.z1]);
  for (let z = c.z0; z <= c.z1; z += 10) edge.push([c.x0, z], [c.x1, z]);
  for (const [x, z] of edge) {
    const k = `${Math.round(x / 5)},${Math.round(z / 5)}`; if (seen.has(k)) continue; seen.add(k);
    // 겹친 구역 속에 묻힌(잘려 나갈) 변은 이기는 쪽 땅이 덮으므로 진 쪽만 맞춤
    let L = C.filter((q) => has(q, x, z)).map((q) => ({ q, y: H(q, x, z) })).filter((e) => e.y !== null);
    if (L.length === 1) {
      const y = L[0].y, t = backH(x, z); if (t === null) continue;
      if (Math.min(y, t) < -24 || Math.abs(t - y) > 45) { skipped++; continue; }
      S.get(L[0].q.id).push([x, z, t - y]); outer++; continue;
    }
    if (L.length < 2) continue;
    const y = L.map((e) => e.y), lo = Math.min(...y), hi = Math.max(...y);
    if (hi - lo < 0.15) { for (const e of L) S.get(e.q.id).push([x, z, 0]); continue; }
    const re = L.some((e) => e.q.id === 'city-gangseo-magok' && inR(redo.get(e.q.id), x, z)); // 실제 높이로 다시 쓴 자리는 차이가 커도 맞춤
    if ((lo < -24 && hi > -22) || (hi - lo > (re ? 32 : 14) && lo < 60)) { skipped++; continue; } // 강가 벼랑·한쪽이 강바닥
    const f = L.filter((e) => FIX.test(e.q.id)), base = f.length ? f : L, t = base.reduce((s, e) => s + e.y, 0) / base.length;
    for (const e of L) S.get(e.q.id).push([x, z, t - e.y]);
    pts++;
  }
}
const warp = new Map();
let maxd = 0;
for (const c of C) {
  const P = S.get(c.id).filter((p) => p[2] !== undefined), W = Math.ceil((c.x1 - c.x0) / CELL) + 1, Hh = Math.ceil((c.z1 - c.z0) / CELL) + 1, D = new Float32Array(W * Hh);
  if (P.some((p) => Math.abs(p[2]) > 0.1)) {
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
      const x = c.x0 + i * CELL, z = c.z0 + j * CELL;
      if (Math.min(i, W - 1 - i, j, Hh - 1 - j) * CELL > 175 && !clipOf(c).length) continue;
      let sw = 0, sv = 0, near = 1e9;
      for (const [px, pz, d] of P) { const r = Math.hypot(px - x, pz - z); if (r > 190) continue; near = Math.min(near, r); const w = 1 / (r * r + 9) ; sw += w; sv += w * d; }
      if (!sw) continue;
      const d = sv / sw, band = Math.max(40, Math.min(160, Math.abs(d) * 14)), u = Math.min(1, near / band), g = 1 - u * u * (3 - 2 * u);
      D[j * W + i] = d * g; maxd = Math.max(maxd, Math.abs(d * g));
    }
  }
  const clip = clipOf(c), rle = [];
  let z = 0;
  for (const v of D) { const q = Math.round(v * 20); if (q === 0) { z++; continue; } if (z) { rle.push(`z${z}`); z = 0; } rle.push(q); }
  const o = { x: +c.x0.toFixed(2), z: +c.z0.toFixed(2), w: W, h: Hh, d: rle.join(' ') };
  if (clip.length) o.clip = clip.map((r) => r.map((v) => +v.toFixed(1)));
  const r = redo.get(c.id);
  if (r) o.redo = { ...(c.id === 'city-gangseo-magok' ? { grass: 1 } : {}), x: r.x, z: r.z, w: r.w, h: r.h, cell: RC, T: Array.from(r.T, (v) => Math.round(v * 10)).join(' '), W: Array.from(r.W, (v) => Math.round(v * 50)).join(' '), B: Array.from(r.B, (v) => Math.round(v * 10)).join(' ') };
  if (FINE[c.id]) o.fine = FINE[c.id];
  if (rle.length || clip.length || r || o.fine) out[c.id] = o;
  warp.set(c.id, { c, W, Hh, D, clip });
}
// 뽑아 둔 삼각형에 적용
fs.mkdirSync(OUTD, { recursive: true });
const split = (T, r) => { // 앱의 subdivide() 와 같은 규칙: 20m 넘는 변을 반으로
  const o = [];
  for (let t = 0; t < T.length; t += 9) {
    const S = [T.slice(t, t + 9)];
    if (!inR(r, T[t], T[t + 2])) { o.push(...S[0]); continue; }
    while (S.length) {
      const q = S.pop(), A = [...q.slice(0, 3)], B = [...q.slice(3, 6)], K = [...q.slice(6, 9)], l = (a, b) => (a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2, m = (a, b) => a.map((v, i) => (v + b[i]) / 2), ab = l(A, B), bc = l(B, K), ca = l(K, A), M = Math.max(ab, bc, ca);
      if (M <= 400) { o.push(...A, ...B, ...K); continue; }
      if (M === ab) { const d = m(A, B); S.push([...A, ...d, ...K], [...d, ...B, ...K]); } else if (M === bc) { const d = m(B, K); S.push([...A, ...B, ...d], [...A, ...d, ...K]); } else { const d = m(K, A); S.push([...A, ...B, ...d], [...d, ...B, ...K]); }
    }
  }
  return new Float32Array(o);
};
// 깎을 때 큰 삼각형이 통째로 끌려가지 않게 정한 자리(fine.json)만 잘게: 변마다 따로 판정하므로 맞붙은 삼각형끼리 틈이 안 생김. 앱의 refine() 과 같은 규칙
const refine = (T, F) => {
  const o = [], len = (a, b) => (a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2, mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const E = (a, b) => { const l = len(a, b), x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2; return l > 400 && F.some((f) => x > f[0] && x < f[1] && z > f[2] && z < f[3]) ? l : 0; };
  for (let t = 0; t < T.length; t += 9) {
    const S = [[[...T.subarray(t, t + 3)], [...T.subarray(t + 3, t + 6)], [...T.subarray(t + 6, t + 9)]]];
    while (S.length) {
      const [a, b, c] = S.pop(), ab = E(a, b), bc = E(b, c), ca = E(c, a), m = Math.max(ab, bc, ca);
      if (!m) { o.push(...a, ...b, ...c); continue; }
      if (m === ab) { const d = mid(a, b); S.push([a, d, c], [d, b, c]); } else if (m === bc) { const d = mid(b, c); S.push([a, b, d], [a, d, c]); } else { const d = mid(c, a); S.push([a, b, d], [d, b, c]); }
    }
  }
  return new Float32Array(o);
};
const hull = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (L) => { const h = []; for (const q of L) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return half(p).concat(half(p.reverse())); };
for (const f of fs.readdirSync(IN)) {
  const m = f.match(/^(.*)\.(terrain|roads|bldgs|granite|landmarks)\.f32$/), w = m && warp.get(m[1]);
  if (!w) { fs.copyFileSync(path.join(IN, f), path.join(OUTD, f)); continue; }
  const b = fs.readFileSync(path.join(IN, f)), r = redo.get(m[1]), { c, W, Hh, D, clip } = w;
  let T = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  if (r && m[2] === 'terrain') T = split(T, r);
  if (FINE[m[1]] && m[2] === 'terrain') T = refine(T, FINE[m[1]]);
  let rigid = null;
  if (r && m[1] === 'city-anguk-bukchon' && m[2] === 'bldgs') { // 비탈이 급히 바뀌니 건물은 통째로 내림
    rigid = new Float32Array(T.length / 9); const list = [];
    for (const ts of parts(T)) {
      const P = ts.flatMap((t) => [0, 3, 6].map((v) => [T[t * 9 + v], T[t * 9 + v + 2]])), y = ts.flatMap((t) => [T[t * 9 + 1], T[t * 9 + 4], T[t * 9 + 7]]), y0 = Math.min(...y), y1 = Math.max(...y), h = hull(P);
      const cx = h.reduce((q, p) => q + p[0], 0) / h.length, cz = h.reduce((q, p) => q + p[1], 0) / h.length;
      const near = P.map(([x, z]) => redoY(c.id, x, z, G.height(...pin(c, x, z), c.id) ?? 0) + bil(D, W, Hh, (x - c.x0) / CELL, (z - c.z0) / CELL)), dy = Math.min(...near) - y0 - 0.2;
      for (const t of ts) rigid[t] = dy;
      if (h.length > 2) list.push({ k: 'b', op: 'move', d: [0, +dy.toFixed(2), 0], y0: +(y0 - 0.3).toFixed(2), y1: +(y1 + 6).toFixed(2), hull: h.flatMap((p) => p.map((v) => +v.toFixed(2))) });
    }
    out[c.id].rigid = list;
  }
  let n = 0;
  for (let t = 0; t < T.length; t += 9) {
    if (m[2] !== 'terrain' && clip.some(([x0, x1, z0, z1]) => [0, 3, 6].every((v) => T[t + v] >= x0 - 0.5 && T[t + v] <= x1 + 0.5 && T[t + v + 2] >= z0 - 0.5 && T[t + v + 2] <= z1 + 0.5))) continue;
    for (let v = 0; v < 9; v++) T[n + v] = T[t + v];
    for (let v = 0; v < 9; v += 3) {
      const x = T[n + v], z = T[n + v + 2]; let y = T[n + v + 1];
      if (rigid) { T[n + v + 1] = y + rigid[t / 9]; continue; }
      if (inR(r, x, z) && !/granite|landmarks/.test(m[2])) y = m[2] === 'terrain' ? redoY(c.id, x, z, y) : y + at(r, r.B, x, z);
      if (y > -25) y += bil(D, W, Hh, (x - c.x0) / CELL, (z - c.z0) / CELL);
      if (m[2] === 'terrain' && clip.some(([x0, x1, z0, z1]) => x > x0 + 4 && x < x1 - 4 && z > z0 + 4 && z < z1 - 4)) y -= 15; // 이웃 청크 밑으로
      T[n + v + 1] = y;
    }
    n += 9;
  }
  fs.writeFileSync(path.join(OUTD, f), Buffer.from(T.buffer, 0, n * 4));
}
fs.writeFileSync(OUT, JSON.stringify({ cell: CELL, chunks: out }));
console.log('맞춘 경계점', pts, '바깥 테두리', outer, '강가라 둔 점', skipped, '가장 큰 보정', maxd.toFixed(1), 'm / 겹친 구역을 자른 청크', Object.values(out).filter((o) => o.clip).length);
