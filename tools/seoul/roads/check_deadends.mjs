// 큰길·나들목이 까닭 없이 끊긴 끝 찾기: 지도 가장자리·터널 입구가 아닌데 이어지는 길이 없는 마디
// node check_deadends.mjs <network.json> <groundDir> <seoul_ways.json> [out.json]
import { issue } from '../../qa/issue.mjs';
import fs from 'node:fs';
import { Ground } from './ground.mjs';
const [, , NET, GDIR, WAYS, OUT] = process.argv;
const net = JSON.parse(fs.readFileSync(NET, 'utf8')), G = new Ground(GDIR);
const extra = JSON.parse(fs.readFileSync(new URL('./extra-ways.json', import.meta.url), 'utf8'));
const LAT0 = 37.55117, LON0 = 126.98823, COS = Math.cos((LAT0 * Math.PI) / 180);
const at = (g) => [(g.lon - LON0) * 111320 * COS, -(g.lat - LAT0) * 111320];
const RANK = { motorway: 6, trunk: 5, primary: 4, secondary: 3, tertiary: 2 };
const ends = new Map(), portals = net.portals || [];
for (const r of net.roads) for (const [e, k] of [[r.a, 0], [r.b, r.p.length - 1]]) { if (!ends.has(e)) ends.set(e, []); ends.get(e).push([r, k]); }
const raw = new Map();
for (const w of JSON.parse(fs.readFileSync(WAYS, 'utf8')).concat(extra)) for (const g of w.geometry) { const [x, z] = at(g), k = `${Math.round(x / 3)},${Math.round(z / 3)}`; if (!raw.has(k)) raw.set(k, new Set()); raw.get(k).add(w); }
const inside = (x, z) => [[150, 0], [-150, 0], [0, 150], [0, -150]].every(([a, b]) => G.rectAt(x + a, z + b));
const out = [];
for (const l of ends.values()) {
  if (l.length !== 1) continue;
  const [r, k] = l[0], [x, , z] = r.p[k], rank = RANK[r.c] || 1;
  if (!(rank >= 3 || r.link) || !inside(x, z)) continue;
  if (portals.some((p) => Math.hypot(p.x - x, p.z - z) < 12)) continue;
  // 다른 길 위에서 끝나면 이어진 것으로 봄
  if (net.roads.some((q) => q !== r && q.p.some((p) => Math.abs(p[0] - x) < 9 && Math.abs(p[2] - z) < 9))) continue;
  const ws = new Set();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const w of raw.get(`${Math.round(x / 3) + i},${Math.round(z / 3) + j}`) || []) ws.add(w);
  const why = [...ws].map((w) => `${w.tags.highway}${w.tags.tunnel ? '/터널' : ''}${w.tags.access ? '/' + w.tags.access : ''}`).join(' ');
  out.push({ x: Math.round(x), z: Math.round(z), road: r.n || '-', c: r.c, link: !!r.link, chunk: G.rectAt(x, z), why });
}
for (const o of out) issue('seoul-tower', o.chunk, '끊긴 도로', o.x, o.z, '1곳', 'P1', `${o.road || o.c} ${o.why}`);
console.log('끊긴 끝', out.length, '터널 옆', out.filter((o) => /터널/.test(o.why)).length);
for (const o of out.slice(0, +process.env.TOP || 25)) console.log(' ', o.chunk, o.x, o.z, o.road, o.c + (o.link ? '_link' : ''), '|', o.why);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(out));
