// 이웃 청크 경계에서 땅 높이가 어긋난 곳, 그 자리를 지나는 도로의 높이 차
// node check_seams.mjs <network.json> <groundDir>
import { issue } from '../../qa/issue.mjs';
import { Surface } from './surface.mjs';
const S = new Surface(process.argv[2], process.argv[3]), C = S.ground.chunks, H = (c, x, z) => S.ground.height(x, z, c.id);
const rows = [];
for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
  const a = C[i], b = C[j], x0 = Math.max(a.x0, b.x0), x1 = Math.min(a.x1, b.x1), z0 = Math.max(a.z0, b.z0), z1 = Math.min(a.z1, b.z1);
  if (x1 - x0 < -3 || z1 - z0 < -3) continue;
  const ov = x1 - x0 > 3 && z1 - z0 > 3; // 넓게 겹침
  let n = 0, big = 0, mx = 0, at = null;
  // 겹친 구역은 한쪽을 15m 내려 숨겨 둠
  const test = (x, z, dx, dz) => { const p = H(a, x - dx, z - dz) ?? H(a, x + dx, z + dz), q = H(b, x + dx, z + dz) ?? H(b, x - dx, z - dz); if (p === null || q === null) return; if (ov && q < p - 10) return; n++; const d = Math.abs(p - q); if (d > 1.5) big++; if (d > mx) { mx = d; at = [Math.round(x), Math.round(z), +p.toFixed(1), +q.toFixed(1)]; } };
  if (ov) for (let x = x0 + 5; x < x1; x += 25) for (let z = z0 + 5; z < z1; z += 25) test(x, z, 0, 0);
  else if (x1 - x0 <= 3) for (let z = z0; z < z1; z += 10) test((x0 + x1) / 2, z, 0.8, 0);
  else for (let x = x0; x < x1; x += 10) test(x, (z0 + z1) / 2, 0, 0.8);
  if (n) rows.push({ a: a.id, b: b.id, ov: ov ? `${Math.round(x1 - x0)}x${Math.round(z1 - z0)}` : '맞닿음', n, big, mx: +mx.toFixed(1), at });
}
rows.sort((p, q) => q.big - p.big);
for (const r of rows) if (r.big) issue('seoul-tower', r.a, '청크 경계 땅 높이 차', r.at[0], r.at[1], `${r.mx}m`, r.mx > 6 && r.big > 5 ? 'P1' : 'P2', `${r.b} 와 ${r.big}곳`);
console.log('맞닿은 쌍', rows.length, '1.5m 넘게 어긋난 쌍', rows.filter((r) => r.big).length);
for (const r of rows.slice(0, 40)) console.log(' ', r.a, r.b, r.ov, '표본', r.n, '어긋남', r.big, '최대', r.mx, r.at?.join());
// 도로가 경계를 넘을 때
let jump = 0; const ex = [];
for (const r of S.roads) for (let k = 1; k < r.p.length; k++) if (r.own[k] !== r.own[k - 1]) { const d = Math.abs(S.y(r, k, 0) - S.y(r, k - 1, 0)), L = r.s[k] - r.s[k - 1]; if (d > 0.6 && d / L > 0.12) { jump++; issue('seoul-tower', r.own[k], '경계에서 턱진 도로', r.p[k][0], r.p[k][2], `${d.toFixed(1)}m`, d > 1.5 ? 'P0' : 'P2', r.n || r.c); if (ex.length < 8) ex.push(`${r.n || r.c} ${r.p[k].map(Math.round)} ${d.toFixed(1)}m`); } }
console.log('경계에서 턱진 도로', jump, ex.join(' | '));
