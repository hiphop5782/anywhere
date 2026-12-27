// 철교(han-bridges.json 의 rail)를 열차 노선 모양에 맞춤: 옆으로 밀 양(off)과 레일 자리(tracks)
// node tools/seoul/roads/rail_bridge.mjs  (build_network.mjs 다음에)
import fs from 'node:fs';
import { SEOUL_TRAIN_ROUTES } from '../../../src/data/seoul-traffic.js';
const F = new URL('./han-bridges.json', import.meta.url), D = JSON.parse(fs.readFileSync(F, 'utf8'));
for (const h of D.bridges) {
  if (!h.rail) continue;
  const dx = h.b[0] - h.a[0], dz = h.b[1] - h.a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, lines = [];
  for (const r of SEOUL_TRAIN_ROUTES) {
    const q = (r.pts || r).map((p) => [(p[0] - h.a[0]) * ux + (p[2] - h.a[1]) * uz, -(p[0] - h.a[0]) * uz + (p[2] - h.a[1]) * ux, p[1]])
      .filter(([s, o, y]) => s > -60 && s < L + 60 && Math.abs(o) < 45 && Math.abs(y - h.y) < 0.35).sort((a, b) => a[0] - b[0]);
    if (q.length > 20) lines.push(q);
  }
  const at = (q, s) => { let i = 1; while (i < q.length - 1 && q[i][0] < s) i++; const t = (s - q[i - 1][0]) / (q[i][0] - q[i - 1][0]); return q[i - 1][1] + (q[i][1] - q[i - 1][1]) * t; };
  h.s0 = 0; h.s1 = Math.min(L, ...lines.map((q) => q[q.length - 1][0]));
  h.off = Array.from({ length: Math.ceil(L / 10) + 1 }, (_, i) => { const s = Math.min(i * 10, h.s1); return +(lines.reduce((v, q) => v + at(q, s), 0) / lines.length).toFixed(2); });
  h.tracks = lines.map((q) => { const o = []; for (let s = 0; s <= h.s1; s += 20) { const v = at(q, s); o.push([+(h.a[0] + ux * s - uz * v).toFixed(2), +(h.a[1] + uz * s + ux * v).toFixed(2)]); } return o; });
  console.log('철교 노선', lines.length, '구간', h.s0, Math.round(h.s1), '휨', Math.min(...h.off), Math.max(...h.off));
}
const out = JSON.stringify(D);
fs.writeFileSync(F, out);
fs.writeFileSync(new URL('../../../src/assets/roads/han-bridges.json', import.meta.url), out);
