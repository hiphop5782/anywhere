// 그려지는 노면 검사: 길 중심의 급한 턱, 같은 마디를 쓰는 길끼리의 높이 차
// node check_surface.mjs <network.json> <groundDir>
import { issue } from '../../qa/issue.mjs';
import { Surface } from './surface.mjs';
const S = new Surface(process.argv[2], process.argv[3]);
const st = [], ends = new Map(); let n = 0;
for (const r of S.roads) {
  for (let k = 1; k < r.p.length; k++) {
    const L = r.s[k] - r.s[k - 1]; if (L < 0.5) continue; n++;
    const h = Math.abs(S.y(r, k, 0) - S.y(r, k - 1, 0));
    if (h > 0.6 && h / L > 0.2) st.push([h, L, r.i, k, r.c, r.link, r.up[k].toFixed(2), Math.round(r.p[k][0]), Math.round(r.p[k][2])]);
  }
  for (const [id, k] of [[r.a, 0], [r.b, r.p.length - 1]]) { if (!ends.has(id)) ends.set(id, []); ends.get(id).push([S.y(r, k, 0), r.i, r.p[k]]); }
}
st.sort((a, b) => b[0] - a[0]);
const gap = [];
for (const l of ends.values()) { const y = l.map((e) => e[0]), d = Math.max(...y) - Math.min(...y); if (d > 0.3) gap.push([d, l.map((e) => e[1]).join('/'), l[0][2].map(Math.round).join(',')]); }
gap.sort((a, b) => b[0] - a[0]);
for (const x of st) issue('seoul-tower', '', '노면 급한 턱', x[7], x[8], `${x[0].toFixed(1)}m`, x[0] > 1.5 ? 'P0' : 'P2', x[4]);
for (const x of gap) issue('seoul-tower', '', '길 이음매 높이 차', +x[2].split(',')[0], +x[2].split(',')[2], `${x[0].toFixed(1)}m`, 'P0');
console.log('조각', n, '급한 턱(20% 넘음)', st.length); st.slice(0, 8).forEach((x) => console.log('  ', x.map((v) => typeof v === 'number' ? +v.toFixed(2) : v).join(' ')));
console.log('마디', ends.size, '0.3m 넘게 어긋난 마디', gap.length); gap.slice(0, 8).forEach((x) => console.log('  ', x[0].toFixed(2), x[1], x[2]));
// 위아래로 겹친 길 사이 여유가 어정쩡한(1~3.8m) 곳
let low = 0, ok = 0; const ex = [];
for (const r of S.roads) for (let k = 2; k < r.p.length - 2; k++) S.hit(r.p[k][0], r.p[k][2], null, r, 0, (q, j) => {
  if (q.i < r.i || [q.a, q.b].some((e) => e === r.a || e === r.b)) return false;
  const d = Math.abs((q.p[j][1] + q.p[j - 1][1]) / 2 - r.p[k][1]);
  if (d >= 3.8) ok++; else if (d > 1) { low++; issue('seoul-tower', r.own[k], '입체 교차 여유 부족', r.p[k][0], r.p[k][2], `${d.toFixed(1)}m`, 'P2', r.n || r.c); if (ex.length < 6) ex.push(`${r.i}/${q.i} ${r.p[k].map(Math.round)} ${d.toFixed(1)}`); }
  return false;
});
console.log('입체로 겹친 점', ok, '여유 부족', low, ex.join(' | '));
