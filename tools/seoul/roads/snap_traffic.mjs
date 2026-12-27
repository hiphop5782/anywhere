// 3단계 뒤: 차량 경로·가로등 높이를 실제 노면(가로 경사 포함)에 맞춤
// node tools/seoul/roads/snap_traffic.mjs <network.json> <groundDir> <seoul-traffic.js>
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { Surface } from './surface.mjs';
import { buildRoadIndex, roadMatchesAt } from './build_traffic.mjs';
import { mask } from './asphalt.mjs';
const [, , NET, GDIR, FILE] = process.argv;
const S = new Surface(NET, GDIR);
const mod = await import(pathToFileURL(path.resolve(FILE)).href);
const index = buildRoadIndex(S.net), paved = mask(['road', 'bridge'], 1);
// 원래 높이에 가장 가까운 길(같은 높이면 진행 방향이 맞는 길)의 노면 높이
const road = (x, z, y, dx = 0, dz = 0) => {
  const l = roadMatchesAt(index, [x, y, z], 0.3, 4);
  if (!l.length) return null;
  const m0 = Math.min(...l.map((m) => m.heightDiff));
  const near = l.filter((m) => m.heightDiff <= m0 + 0.12);
  const m = near.find((q) => !q.segment.road.ow || dx * q.segment.dx + dz * q.segment.dz >= 0) || near[0];
  return S.segY(m.segment.road, m.segment.i, m.t, m.lateral);
};
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
let miss = 0, moved = 0;
const routes = mod.SEOUL_TRAFFIC_ROUTES.map((pts) => {
  const P = [];
  for (let i = 0; i < pts.length; i++) {
    if (i) { const a = pts[i - 1], b = pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2); for (let k = 1; k < n; k++) P.push([0, 1, 2].map((q) => a[q] + ((b[q] - a[q]) * k) / n)); }
    P.push(pts[i].slice());
  }
  for (let i = 0; i < P.length; i++) { const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], y = road(p[0], p[2], p[1], b[0] - a[0], b[2] - a[2]); if (y === null) miss++; else { moved = Math.max(moved, Math.abs(y - p[1])); p[1] = y; } }
  // 마지막으로 실제 깔린 노면에 앉힘 (교차로 안은 길 토막 높이와 다를 수 있음). 층이 바뀌지 않게 가까운 높이만
  for (const p of P) { const q = paved.get(p[0], p[2])?.reduce((m, y) => (Math.abs(y - p[1]) < Math.abs(m - p[1]) ? y : m)); if (q !== undefined && Math.abs(q - p[1]) < 2.2) p[1] = q; }
  // 높이 튐 없이 살짝 고르고 점 솎기
  const Y = P.map((p) => p[1]);
  P.forEach((p, i) => { if (i && i < P.length - 1) p[1] = Math.max(Y[i], (Y[i - 1] + Y[i + 1]) / 2); });
  const out = [P[0]];
  for (let a = 0; a < P.length - 1; ) {
    let b = a + 1;
    for (; b < P.length - 1 && b - a < 40; b++) {
      const A = P[a], B = P[b + 1]; let ok = true;
      for (let k = a + 1; k <= b && ok; k++) { const t = (k - a) / (b + 1 - a); if (Math.abs(A[1] + (B[1] - A[1]) * t - P[k][1]) > 0.05 || Math.hypot(A[0] + (B[0] - A[0]) * t - P[k][0], A[2] + (B[2] - A[2]) * t - P[k][2]) > 0.25) ok = false; }
      if (!ok) break;
    }
    out.push(P[b]); a = b;
  }
  return out.map((p) => [r1(p[0]), r2(p[1]), r1(p[2])]);
});
// 등 기둥은 인도 위: 가장 가까운 차도 끝 높이. 차도 위거나 7m 등주가 위쪽 차도를 뚫는 자리는 뺌
const lights = mod.SEOUL_STREETLIGHTS.map(([x, y, z, w]) => {
  let h = null;
  for (let a = 0; a < 8 && h === null; a++) h = road(x + Math.cos((a * Math.PI) / 4) * 1.3, z + Math.sin((a * Math.PI) / 4) * 1.3, y);
  return [x, h === null ? y : r2(h + 0.1), z, w];
}).filter(([x, y, z]) => !roadMatchesAt(index, [x, y, z], 0.05, 20).some((m) => { const d = S.segY(m.segment.road, m.segment.i, m.t, m.lateral) - y; return d > -2.5 && d < 9; }));
let src = fs.readFileSync(FILE, 'utf8');
const put = (name, v) => { const re = new RegExp(`(export const ${name}\\s*=\\s*)[\\s\\S]*?;(?=\\s*(?:\\n|$))`); if (!re.test(src)) throw new Error(name); src = src.replace(re, (_, h) => `${h}${JSON.stringify(v)};`); };
put('SEOUL_TRAFFIC_ROUTES', routes); put('SEOUL_STREETLIGHTS', lights);
fs.writeFileSync(FILE, src);
console.log('경로', routes.length, '가로등', lights.length, '못 찾은 점', miss, '가장 많이 옮긴 높이', moved.toFixed(2), 'MB', (src.length / 1e6).toFixed(2));
