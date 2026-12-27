// 1.5단계: 램프 합류부를 본선 높이로 맞춘 결과를 도로망에 되돌려 씀 (노면과 차량이 같은 높이를 쓰도록)
import fs from 'node:fs';
import { Surface } from './surface.mjs';
const [, , NET, GDIR] = process.argv;
const S = new Surface(NET, GDIR);
// 같은 마디를 쓰는 끝점은 한 높이로 묶고, 급한 턱(12% 넘는 경사)은 앞뒤로 풀어 줌. 한강 다리는 고정
const V = [], ends = new Map(), E = [];
for (const r of S.roads) {
  r.v = r.p.map((p, k) => {
    const id = k === 0 ? r.a : k === r.p.length - 1 ? r.b : null;
    let v = id === null ? null : ends.get(id);
    if (!v) { v = { s: 0, n: 0, fix: null }; V.push(v); if (id !== null) ends.set(id, v); }
    v.s += p[1]; v.n++;
    if (r.han[k] >= 0) v.fix = p[1];
    return v;
  });
  for (let k = 1; k < r.p.length; k++) E.push([r.v[k - 1], r.v[k], Math.max(0.3, r.s[k] - r.s[k - 1])]);
}
for (const v of V) v.y = v.fix ?? v.s / v.n;
let it = 0, bad = 1;
for (; it < 3000 && bad; it++) {
  bad = 0;
  for (const [a, b, L] of E) {
    const d = b.y - a.y, m = 0.12 * L, x = Math.abs(d) - m;
    if (x < 0.01) continue;
    const wa = a.fix === null ? 1 : 0, wb = b.fix === null ? 1 : 0;
    if (!(wa + wb)) continue;
    bad++;
    const q = (Math.sign(d) * x) / (wa + wb);
    a.y += q * wa; b.y -= q * wb;
  }
}
console.log('경사 풀기', it, '번, 남은 턱', bad);
for (const r of S.roads) r.p = r.p.map((p, k) => [p[0], r.v[k].y, p[2]]);
S.net.settled = true;
const KEEP = ['i', 'c', 'link', 'ow', 'ln', 'ly', 'rb', 'n', 'a', 'b', 'p', 'hl', 'hr', 'med', 'el', 'han', 'own'];
S.net.roads = S.net.roads.map((r) => Object.fromEntries(KEEP.map((k) => [k, k === 'p' ? r.p.map((q) => [q[0], Math.round(q[1] * 100) / 100, q[2]]) : r[k]])));
fs.writeFileSync(NET, JSON.stringify(S.net));
