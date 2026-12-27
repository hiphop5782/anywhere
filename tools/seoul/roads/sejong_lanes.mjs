// 4단계: 광화문광장 옆 세종대로는 gwanghwamun-site.js 가 따로 그린 길(하행 3·상행 4차로)이라 도로망 중심선과 어긋남.
// 도로망에서 온 상행 경로를 맨 바깥 차로 가운데로 옮기고, 상행 2개·하행 2개 차로 경로를 더함. snap_traffic 뒤에 한 번 실행
// node tools/seoul/roads/sejong_lanes.mjs <seoul-traffic.js>     (sejong-lanes.json: 장면에서 잰 차로 [x, 노면 높이, z])
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const FILE = path.resolve(process.argv[2]);
const L = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'sejong-lanes.json'), 'utf8'));
const { SEOUL_TRAFFIC_ROUTES: old } = await import(pathToFileURL(FILE).href);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const near = (p) => p[0] > -1000 && p[0] < -935 && p[2] < -2040 && p[2] > -2690;
if (old.some((r) => r.length > 60 && r.every(near))) throw new Error('이미 적용됨');
// 이음매 턱을 고르게: 앞뒤 8m 평균, 노면 아래로는 안 내려감
const smooth = (P) => P.map((p, i) => { const w = P.slice(Math.max(0, i - 2), i + 3); return [r1(p[0]), r2(Math.max(p[1], w.reduce((s, q) => s + q[1], 0) / w.length)), p[2]]; });
const lane = (k, from) => smooth(L[k].filter((p) => p[2] <= from)); // z 오름차순(북→남)
let moved = 0;
const routes = old.map((r) => {
  const i = r.findIndex((p) => near(p) && p[2] < -2064);
  const last = r[r.length - 1];
  if (i < 0 || !near(last) || last[2] > -2600) return r; // 북쪽 끝까지 가는 상행만
  moved++;
  const x = (z) => { const a = L.n4.reduce((m, p) => (Math.abs(p[2] - z) < Math.abs(m[2] - z) ? p : m)); return a[0]; };
  const south = r.slice(i).filter((p) => p[2] > -2130).map((p) => [r1(x(p[2])), p[1], p[2]]);
  return [...r.slice(0, i), ...south, ...lane('n4', -2132).reverse()];
});
if (moved !== 1) throw new Error(`상행 경로 ${moved}개`);
routes.push(lane('n3', -2048).reverse(), lane('n2', -2048).reverse(), lane('s1', -2096), lane('s2', -2096));
const src = fs.readFileSync(FILE, 'utf8');
fs.writeFileSync(FILE, src.replace(/(export const SEOUL_TRAFFIC_ROUTES\s*=\s*)[\s\S]*?;(?=\s*(?:\n|$))/, (_, h) => `${h}${JSON.stringify(routes)};`));
console.log('경로', old.length, '→', routes.length);
