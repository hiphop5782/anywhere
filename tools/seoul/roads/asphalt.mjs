// 구운 도로 묶음(src/assets/roads/*.bin)을 앱과 똑같이 풀어 실제 노면·차선 자리를 칸으로 돌려줌
import fs from 'node:fs';
import path from 'node:path';
const DIR = path.resolve(import.meta.dirname, '../../../src/assets/roads');
export function decode(file) {
  const b = fs.readFileSync(file), hl = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + hl).toString());
  const D = new Int16Array(b.buffer.slice(b.byteOffset + 4 + hl, b.byteOffset + b.length)), out = {};
  for (const [g, [off, len, nv, ni]] of Object.entries(head)) {
    const P = new Float32Array(nv * 3), I = new Uint32Array(ni), last = [0, 0, 0]; let q = off, v = 0, w = 0;
    while (q < off + len) {
      const cols = D[q++], rows = D[q++], base = v;
      for (let k = cols * rows; k > 0; k--, v++) for (let a = 0; a < 3; a++) { let d = D[q++]; if (d === -32768) { d = (D[q] << 16) | (D[q + 1] & 0xffff); q += 2; } last[a] += d; P[v * 3 + a] = last[a] / 100; }
      for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const a = base + r * cols + c, e = a + cols; I[w++] = a; I[w++] = a + 1; I[w++] = e + 1; I[w++] = a; I[w++] = e + 1; I[w++] = e; }
    }
    out[g] = { P, I };
  }
  return out;
}
export const raster = (P, I, C, f) => {
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = P[a] / C, az = P[a + 2] / C, bx = P[b] / C, bz = P[b + 2] / C, cx = P[c] / C, cz = P[c + 2] / C, D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(D) < 1e-6) continue;
    for (let j = Math.floor(Math.min(az, bz, cz)); j <= Math.max(az, bz, cz); j++) for (let i = Math.floor(Math.min(ax, bx, cx)); i <= Math.max(ax, bx, cx); i++) {
      const u = ((i + 0.5 - ax) * (cz - az) - (cx - ax) * (j + 0.5 - az)) / D, v = ((bx - ax) * (j + 0.5 - az) - (i + 0.5 - ax) * (bz - az)) / D;
      if (u >= 0 && v >= 0 && u + v <= 1) f(i, j, P[a + 1] + u * (P[b + 1] - P[a + 1]) + v * (P[c + 1] - P[a + 1]));
    }
  }
};
// kinds 를 칠한 칸 지도 (128칸 타일). get(x,z) → 그 자리 높이 목록 또는 null
export function mask(kinds = ['road', 'bridge'], C = 1, ids = null) {
  const T = new Map(), more = new Map(), K = (a, b) => (a + 1e6) * 4e6 + b + 1e6; let size = 0;
  const put = (i, j, y) => {
    const k = K(i >> 7, j >> 7); let t = T.get(k); if (!t) T.set(k, (t = new Float32Array(16384).fill(1e6)));
    const n = (j & 127) * 128 + (i & 127); if (t[n] > 9e5) { t[n] = y; size++; return; }
    if (Math.abs(t[n] - y) < 2) return;
    const m = more.get(K(i, j)); if (!m) more.set(K(i, j), [y]); else if (m.every((e) => Math.abs(e - y) > 2)) m.push(y);
  };
  for (const f of fs.readdirSync(DIR)) {
    if (!f.endsWith('.bin') || (ids && !ids.includes(f.slice(0, -4)))) continue;
    const g = decode(path.join(DIR, f)); for (const k of kinds) if (g[k]) raster(g[k].P, g[k].I, C, put);
  }
  return { get size() { return size; }, get(x, z) {
    const i = Math.floor(x / C), j = Math.floor(z / C), t = T.get(K(i >> 7, j >> 7)); if (!t) return null;
    const y = t[(j & 127) * 128 + (i & 127)]; if (y > 9e5) return null; const m = more.get(K(i, j)); return m ? [y, ...m] : [y];
  } };
}
