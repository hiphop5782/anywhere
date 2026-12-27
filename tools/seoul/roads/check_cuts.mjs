// 도로 자리를 깎은 뒤(앱에서 실제로 보이는 땅) 이웃 구역과 벌어진 틈 찾기
// node check_cuts.mjs <groundDir> [--write]   --write: 그 둘레를 잘게 나눌 자리로 fine.json 에 보탬 → build_seams 부터 다시
import fs from 'node:fs';
import { issue } from '../../qa/issue.mjs';
import { Ground } from './ground.mjs';
const G = new Ground(process.argv[2]), D = new URL('../../../src/assets/roads/', import.meta.url), FINE = new URL('./fine.json', import.meta.url), PAD = 170;
const sample = () => {
  const o = [], put = (p, q, x, z, X, Z) => o.push([p.id, q.id, x, z, G.height(x, z, p.id), G.height(X, Z, q.id)]);
  for (const p of G.chunks) for (const q of G.chunks) {
    if (p === q) continue;
    if (Math.abs(p.x1 - q.x0) < 3) for (let z = Math.max(p.z0, q.z0) + 1; z < Math.min(p.z1, q.z1); z += 10) put(p, q, p.x1 - 0.3, z, q.x0 + 0.3, z);
    if (Math.abs(p.z1 - q.z0) < 3) for (let x = Math.max(p.x0, q.x0) + 1; x < Math.min(p.x1, q.x1); x += 10) put(p, q, x, p.z1 - 0.3, x, q.z0 + 0.3);
  }
  return o;
};
const A = sample();
for (const c of G.chunks) {
  const f = new URL(`${c.id}.bin`, D); if (!fs.existsSync(f)) continue;
  const b = fs.readFileSync(f), hl = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + hl)); if (!h.cut) continue;
  const I = new Int16Array(b.buffer.slice(b.byteOffset + 4 + hl, b.byteOffset + 4 + hl + ((b.length - 4 - hl) & ~1))), l = [0, 0, 0], M = new Map(), key = (x, z) => `${Math.round(x * 20)},${Math.round(z * 20)}`;
  let q = h.cut[0]; const e = q + h.cut[1];
  while (q < e) for (let n = I[q++] * I[q++]; n > 0; n--) { for (let a = 0; a < 3; a++) { let d = I[q++]; if (d === -32768) { d = (I[q] << 16) | (I[q + 1] & 0xffff); q += 2; } l[a] += d; } M.set(key(l[0] / 100, l[2] / 100), l[1] / 100); }
  for (let i = 0; i < c.T.length; i += 3) { const y = M.get(key(c.T[i], c.T[i + 2])); if (y !== undefined && c.T[i + 1] > y) c.T[i + 1] = y; }
}
const R = new Map(), pts = []; let n = 0;
sample().forEach((b, i) => {
  if ([b[4], b[5], A[i][4], A[i][5]].includes(null)) return;
  const g = Math.abs(b[4] - b[5]); if (g < 1.5 || g < Math.abs(A[i][4] - A[i][5]) + 1) return;
  n++; pts.push(b);
  const k = `${b[0]}|${b[1]}`, r = R.get(k) || { n: 0, m: 0 }; r.n++; if (g > r.m) { r.m = g; r.at = [Math.round(b[2]), Math.round(b[3])]; } R.set(k, r);
});
console.log('경계점', A.length, '깎아서 벌어진 점', n, '쌍', R.size);
for (const [k, r] of [...R].sort((a, b) => b[1].m - a[1].m)) { const [a, b] = k.split('|'); issue('seoul-tower', a, '도로를 깎아 벌어진 경계', ...r.at, `${r.m.toFixed(1)}m`, r.m > 6 ? 'P1' : 'P2', `${b} 와 ${r.n * 10}m`); if (r.m > 2.5) console.log(' ', a, b, `${r.n * 10}m`, '최대', r.m.toFixed(1), r.at.join()); }
if (process.argv.includes('--write')) {
  const F = fs.existsSync(FINE) ? JSON.parse(fs.readFileSync(FINE, 'utf8')) : {};
  for (const [a, b, x, z] of pts) for (const id of [a, b]) {
    const L = (F[id] ||= []); let B = [x - PAD, x + PAD, z - PAD, z + PAD].map(Math.round);
    for (let i = 0; i < L.length; i++) { const q = L[i]; if (B[0] <= q[1] && B[1] >= q[0] && B[2] <= q[3] && B[3] >= q[2]) { B = [Math.min(B[0], q[0]), Math.max(B[1], q[1]), Math.min(B[2], q[2]), Math.max(B[3], q[3])]; L.splice(i, 1); i = -1; } }
    L.push(B);
  }
  fs.writeFileSync(FINE, JSON.stringify(F));
  console.log('잘게 나눌 자리', Object.values(F).flat().length);
}
