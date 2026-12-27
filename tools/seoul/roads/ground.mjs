// extract_ground.cjs 가 뽑은 청크 지형에서 높이 찾기
import fs from 'node:fs';
import path from 'node:path';
const CELL = 20;
export class Ground {
  constructor(dir) {
    const man = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    this.chunks = [];
    // 바탕 지형(청크 밖)
    this.dem = JSON.parse(fs.readFileSync(path.join(dir, 'dem.json'), 'utf8'));
    const db = fs.readFileSync(path.join(dir, 'dem.f32'));
    this.demH = new Float32Array(db.buffer, db.byteOffset, db.length / 4);
    for (const id of Object.keys(man)) {
      if (!man[id].terrain) continue;
      const b = fs.readFileSync(path.join(dir, `${id}.terrain.f32`));
      const T = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < T.length; i += 3) { if (T[i] < x0) x0 = T[i]; if (T[i] > x1) x1 = T[i]; if (T[i + 2] < z0) z0 = T[i + 2]; if (T[i + 2] > z1) z1 = T[i + 2]; }
      const W = Math.floor((x1 - x0) / CELL) + 1, H = Math.floor((z1 - z0) / CELL) + 1;
      const B = Array.from({ length: W * H }, () => []);
      for (let t = 0; t < T.length; t += 9) {
        const i0 = Math.floor((Math.min(T[t], T[t + 3], T[t + 6]) - x0) / CELL), i1 = Math.floor((Math.max(T[t], T[t + 3], T[t + 6]) - x0) / CELL);
        const j0 = Math.floor((Math.min(T[t + 2], T[t + 5], T[t + 8]) - z0) / CELL), j1 = Math.floor((Math.max(T[t + 2], T[t + 5], T[t + 8]) - z0) / CELL);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) B[j * W + i].push(t);
      }
      this.chunks.push({ id, T, B, W, H, x0, z0, x1, z1 });
    }
  }
  rectAt(x, z) {
    for (const c of this.chunks) if (x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1) return c.id;
    return null;
  }
  demHeight(x, z) {
    const d = this.dem, fx = (x - d.x0) / d.cell, fz = (z - d.z0) / d.cell, i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= d.w - 1 || j >= d.h - 1) return null;
    const u = fx - i, v = fz - j, H = this.demH, a = j * d.w + i;
    return (H[a] * (1 - u) + H[a + 1] * u) * (1 - v) + (H[a + d.w] * (1 - u) + H[a + d.w + 1] * u) * v;
  }
  // (x,z) 의 땅이 y 보다 높으면 그 삼각형 꼭짓점을 y 까지 내림. 꼭짓점은 자리(1cm)로 묶어 함께 움직임
  lower(x, z, y) {
    let n = 0;
    for (const c of this.chunks) {
      if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) continue;
      if (!c.vk) { c.vk = new Map(); c.edit = new Map(); for (let i = 0; i < c.T.length; i += 3) { const k = `${Math.round(c.T[i] * 20)},${Math.round(c.T[i + 2] * 20)}`; let l = c.vk.get(k); if (!l) c.vk.set(k, (l = [])); l.push(i); } }
      const T = c.T;
      for (const t of c.B[Math.floor((z - c.z0) / CELL) * c.W + Math.floor((x - c.x0) / CELL)]) {
        const ax = T[t], az = T[t + 2], bx = T[t + 3], bz = T[t + 5], cx = T[t + 6], cz = T[t + 8];
        const D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
        if (Math.abs(D) < 1e-6) continue;
        const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / D, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / D;
        if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
        if (T[t + 1] + u * (T[t + 4] - T[t + 1]) + v * (T[t + 7] - T[t + 1]) <= y) continue;
        for (let q = 0; q < 3; q++) { const i = t + q * 3; if (T[i + 1] <= y) continue; const k = `${Math.round(T[i] * 20)},${Math.round(T[i + 2] * 20)}`; for (const w of c.vk.get(k)) if (T[w + 1] > y) T[w + 1] = y; c.edit.set(k, Math.min(y, c.edit.get(k) ?? 1e9)); }
        n++;
      }
    }
    return n;
  }
  // 그 자리 지형 가운데 가장 높은 면 (id 를 주면 그 청크만)
  height(x, z, id = null) {
    let best = null;
    for (const c of this.chunks) {
      if (id && c.id !== id) continue;
      if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) continue;
      const T = c.T;
      for (const t of c.B[Math.floor((z - c.z0) / CELL) * c.W + Math.floor((x - c.x0) / CELL)]) {
        const ax = T[t], az = T[t + 2], bx = T[t + 3], bz = T[t + 5], cx = T[t + 6], cz = T[t + 8];
        const D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
        if (Math.abs(D) < 1e-6) continue;
        const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / D, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / D;
        if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
        const y = T[t + 1] + u * (T[t + 4] - T[t + 1]) + v * (T[t + 7] - T[t + 1]);
        if (best === null || y > best) best = y;
      }
    }
    return best;
  }
}
