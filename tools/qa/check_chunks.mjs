// 어느 도시든 GLB 원본 검사: 도로가 묻힘·뜸, 건물이 묻힘·뜸, 건물이 도로를 덮음, 이웃 청크 높이 차, 물 위 도로, 다리 끝 이어짐
// node tools/qa/check_chunks.mjs <groundDir> [id 정규식]      (groundDir 은 extract_ground.cjs 출력)
//   앱이 불러온 뒤 덧씌우는 보정(landmark-overlays 등)은 반영되지 않은 원본 기준임
import fs from 'node:fs';
import path from 'node:path';
import { parts } from '../seoul/roads/parts.mjs';
import { issue } from './issue.mjs';
const [, , DIR, RE = '.'] = process.argv, C = 4;
const ids = [...new Set(fs.readdirSync(DIR).filter((f) => f.endsWith('.f32')).map((f) => f.split('.')[0]))].filter((i) => new RegExp(RE).test(i));
const load = (id, k) => { const f = path.join(DIR, `${id}.${k}.f32`); if (!fs.existsSync(f)) return new Float32Array(0); const b = fs.readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const key = (x, z) => (Math.floor(x / C) + 5e4) * 1e5 + Math.floor(z / C) + 5e4;
function raster(T, cb) { // 삼각형이 덮는 칸 가운데마다 cb(칸, y, x, z)
  for (let t = 0; t < T.length; t += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = T.subarray(t, t + 9), D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(D) < 1e-6) continue;
    for (let i = Math.floor(Math.min(ax, bx, cx) / C); i <= Math.floor(Math.max(ax, bx, cx) / C); i++) for (let j = Math.floor(Math.min(az, bz, cz) / C); j <= Math.floor(Math.max(az, bz, cz) / C); j++) {
      const x = (i + 0.5) * C, z = (j + 0.5) * C, u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / D, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / D;
      if (u >= -1e-4 && v >= -1e-4 && u + v <= 1.0002) cb(key(x, z), ay + u * (by - ay) + v * (cy - ay), x, z, t);
    }
  }
}
const sum = {}, chunks = [];
const add = (id, type, list, sevOf, unit) => { // 60m 안쪽은 한 건으로 묶음
  const g = new Map();
  for (const [x, z, v, n] of list) { const k = `${Math.round(x / 60)},${Math.round(z / 60)}`, o = g.get(k); if (!o || Math.abs(v) > Math.abs(o[2])) g.set(k, [x, z, v, n]); }
  for (const [x, z, v, n] of g.values()) issue(city(id), id, type, x, z, `${v.toFixed(1)}${unit}`, sevOf(Math.abs(v)), n || '');
  (sum[id] ||= {})[type] = g.size;
};
const city = (id) => (/^kr-busan-(hae|gwa|dal)/.test(id) ? 'kr-busan-haeundae' : /^(city|namsan|seoul)/.test(id) ? 'seoul-tower' : id);
for (const id of ids) {
  const ter = load(id, 'terrain'), H = new Map();
  if (!ter.length) continue;
  raster(ter, (k, y) => { const o = H.get(k); if (o === undefined || y > o) H.set(k, y); });
  let b = [1e9, -1e9, 1e9, -1e9];
  for (let i = 0; i < ter.length; i += 3) b = [Math.min(b[0], ter[i]), Math.max(b[1], ter[i]), Math.min(b[2], ter[i + 2]), Math.max(b[3], ter[i + 2])];
  chunks.push({ id, b, H });
  const wat = load(id, 'water'), W = new Map(), R = new Map(), B = new Map();
  raster(wat, (k, y) => W.set(k, Math.max(W.get(k) ?? -1e9, y)));
  const deep = [], high = [], sea = [];
  raster(load(id, 'bridges'), (k, y) => B.set(k, y));
  raster(load(id, 'roads'), (k, y, x, z) => {
    if ((R.get(k) ?? -1e9) < y) R.set(k, y);
    const g = H.get(k), w = W.get(k);
    if (g === undefined) return;
    if (w !== undefined && w > g + 0.2) { if (!B.has(k)) sea.push([x, z, w - g]); return; }
    if (y < g - 0.3) deep.push([x, z, y - g]); else if (y > g + 3 && !B.has(k)) high.push([x, z, y - g]);
  });
  add(id, '도로가 땅에 묻힘', deep, (v) => (v > 1.5 ? 'P0' : 'P1'), 'm');
  add(id, '도로가 땅에서 뜸', high, (v) => (v > 8 ? 'P0' : 'P1'), 'm');
  add(id, '다리 없이 물 위를 지나는 도로', sea, () => 'P0', 'm');
  // 다리 끝: 다리 칸 옆에 도로도 다리도 없이 끊기고 땅과 높이가 벌어진 곳
  const bl = load(id, 'bldgs'), up = [], under = [], over = [], stack = new Map();
  for (const p of bl.length ? parts(bl) : []) {
    let y0 = 1e9, y1 = -1e9, gm = 1e9, gx = -1e9, X = 0, Z = 0, n = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const t of p) for (let v = 0; v < 9; v += 3) { const x = bl[t * 9 + v], y = bl[t * 9 + v + 1], z = bl[t * 9 + v + 2]; y0 = Math.min(y0, y); y1 = Math.max(y1, y); X += x; Z += z; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); const g = H.get(key(x, z)); if (g !== undefined) { gm = Math.min(gm, g); gx = Math.max(gx, g); } }
    if (gm > 1e8 || (x1 - x0) * (z1 - z0) < 20 || y1 - y0 < 2.5) continue; // 지붕 판·간판은 뺌
    X /= n; Z /= n;
    if (y1 < gx - 0.5) under.push([X, Z, y1 - gx]);
    let c = 0; const seen = new Set();
    const F = new Float32Array(p.length * 9); p.forEach((t, i) => F.set(bl.subarray(t * 9, t * 9 + 9), i * 9));
    raster(F, (k) => { if (seen.has(k)) return; seen.add(k); if (!stack.has(k)) stack.set(k, []); stack.get(k).push(y0, y1); const r = R.get(k); if (r !== undefined && r > y0 - 1 && r < y1 - 1) c++; });
    if (y0 > gx + 1.5) up.push([X, Z, y0 - gx, '', y0, [...seen]]);
    if (c * C * C >= 48) over.push([X, Z, c * C * C]);
  }
  // 다른 조각(저층부·벽) 위에 얹혔거나 옆에 붙은 것은 뜬 게 아님
  const free = up.filter(([, , , , y0, cells]) => cells.length && !cells.some((k) => { for (const q of [k, k + 1, k - 1, k + 1e5, k - 1e5]) { const l = stack.get(q); if (l) for (let i = 0; i < l.length; i += 2) if (l[i] < y0 - 0.5 && l[i + 1] > y0 - 1.5) return true; } return false; }));
  add(id, '건물이 땅에서 뜸', free, (v) => (v > 3 ? 'P1' : 'P2'), 'm');
  add(id, '건물이 땅에 묻힘', under, () => 'P2', 'm');
  add(id, '건물이 도로를 덮음', over, (v) => (v > 200 ? 'P0' : 'P1'), '㎡');
  const end = [];
  for (const [k, y] of B) { const i = Math.floor(k / 1e5) - 5e4, j = (k % 1e5) - 5e4; let nb = 0, road = false; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const q = key((i + a + 0.5) * C, (j + c + 0.5) * C); if (B.has(q)) nb++; const r = R.get(q); if (r !== undefined && Math.abs(r - y) < 2) road = true; } const g = H.get(k); const x = (i + 0.5) * C, z = (j + 0.5) * C; if (nb <= 6 && !road && g !== undefined && y - g > 3 && x > b[0] + 12 && x < b[1] - 12 && z > b[2] + 12 && z < b[3] - 12) end.push([x, z, y - g]); }
  add(id, '다리 끝이 도로와 안 이어짐', end, () => 'P1', 'm');
}
// 같은 도시 이웃 모형끼리 맞닿은 선의 높이 차
for (let i = 0; i < chunks.length; i++) for (let j = i + 1; j < chunks.length; j++) {
  const a = chunks[i], c = chunks[j];
  if (city(a.id) !== city(c.id)) continue;
  const list = [];
  for (const [p, q, s] of [[a.b[1], c.b[0], 1], [c.b[1], a.b[0], -1]]) if (Math.abs(p - q) < 3) { const [l, r] = s > 0 ? [a, c] : [c, a]; for (let z = Math.max(a.b[2], c.b[2]) + 4; z < Math.min(a.b[3], c.b[3]) - 4; z += 8) { const u = l.H.get(key(p - 3, z)), v = r.H.get(key(q + 3, z)); if (u !== undefined && v !== undefined && Math.abs(u - v) > 1.5) list.push([p, z, u - v]); } }
  for (const [p, q, s] of [[a.b[3], c.b[2], 1], [c.b[3], a.b[2], -1]]) if (Math.abs(p - q) < 3) { const [l, r] = s > 0 ? [a, c] : [c, a]; for (let x = Math.max(a.b[0], c.b[0]) + 4; x < Math.min(a.b[1], c.b[1]) - 4; x += 8) { const u = l.H.get(key(x, p - 3)), v = r.H.get(key(x, q + 3)); if (u !== undefined && v !== undefined && Math.abs(u - v) > 1.5) list.push([x, p, u - v]); } }
  if (list.length) add(`${a.id}+${c.id}`, '이웃 모형 경계 높이 차', list, (v) => (v > 5 ? 'P0' : 'P1'), 'm');
}
for (const [id, o] of Object.entries(sum)) { const t = Object.entries(o).filter((e) => e[1]).map((e) => e.join(' ')); if (t.length) console.log(id, '|', t.join(' · ')); }
