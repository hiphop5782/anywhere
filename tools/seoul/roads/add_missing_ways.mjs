// 구역별로 받은 OSM 자료의 구역 사이 빈틈에서 빠진 큰길을 extra-ways.json 에 보탬
// node tools/seoul/roads/add_missing_ways.mjs <seoul_ways.json> <groundDir> <overpass 응답.json>
import fs from 'node:fs';
import { Ground } from './ground.mjs';
const [, , WAYS, GROUND, NEW] = process.argv;
const LAT0 = 37.55117, LON0 = 126.98823, COS = Math.cos((LAT0 * Math.PI) / 180);
const F = new URL('./extra-ways.json', import.meta.url), extra = JSON.parse(fs.readFileSync(F, 'utf8')), ground = new Ground(GROUND);
const have = JSON.parse(fs.readFileSync(WAYS, 'utf8')).concat(extra), ids = new Set(have.map((w) => w.id));
const key = (g) => `${g.lat.toFixed(6)},${g.lon.toFixed(6)}`, segs = new Set();
for (const w of have) w.geometry.forEach((g, i) => { if (i) { segs.add(key(w.geometry[i - 1]) + key(g)); segs.add(key(g) + key(w.geometry[i - 1])); } });
const at = (g) => [(g.lon - LON0) * 111320 * COS, -(g.lat - LAT0) * 111320];
const memo = new Map();
const hole = (x, z) => { // 양옆이나 위아래 1.2km 안이 모두 구역
  const k = `${Math.round(x / 25)},${Math.round(z / 25)}`;
  if (!memo.has(k)) {
    const side = (dx, dz) => { for (let d = 25; d <= 1200; d += 25) if (ground.rectAt(x + dx * d, z + dz * d) !== null) return true; return false; };
    memo.set(k, ground.rectAt(x, z) !== null || (side(1, 0) && side(-1, 0)) || (side(0, 1) && side(0, -1)));
  }
  return memo.get(k);
};
let n = 0, dup = 0, len = 0;
for (const w of JSON.parse(fs.readFileSync(NEW, 'utf8')).elements) {
  if (w.type !== 'way' || ids.has(w.id) || !w.geometry) continue;
  if (!w.geometry.some((g) => hole(...at(g)))) continue;
  let L = 0, old = 0;
  w.geometry.forEach((g, i) => { if (!i) return; const [a, b] = at(g), [c, d] = at(w.geometry[i - 1]), l = Math.hypot(a - c, b - d); L += l; if (segs.has(key(w.geometry[i - 1]) + key(g))) old += l; });
  if (old > L / 2) { dup++; continue; } // 번호만 바뀐 같은 길
  extra.push({ type: 'way', id: w.id, tags: w.tags, geometry: w.geometry }); n++; len += L;
}
fs.writeFileSync(F, JSON.stringify(extra));
console.log('더한 길', n, Math.round(len / 1000), 'km / 같은 길이라 뺌', dup);
