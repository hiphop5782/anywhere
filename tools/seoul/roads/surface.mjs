// 도로망 → 노면 높이·겹침 판정 (build_meshes / snap_traffic 이 같이 씀)
import fs from 'node:fs';
import { Ground } from './ground.mjs';

export const LIFT = 0.34;
export const RANK = { motorway: 6, trunk: 5, primary: 4, secondary: 3, tertiary: 2, unclassified: 1, residential: 1, living_street: 1 };
const G = 24;
const gk = (i, j) => i * 100003 + j;

export class Surface {
  constructor(netPath, groundDir) {
    this.ground = new Ground(groundDir);
    this.net = JSON.parse(fs.readFileSync(netPath, 'utf8'));
    this.sc = new Map();
    this.roads = this.net.roads;
    for (const r of this.roads) {
      const n = r.p.length;
      r.rank = RANK[r.c] || 1;
      r.t = r.p.map((_, k) => {
        const a = r.p[Math.max(0, k - 1)], b = r.p[Math.min(n - 1, k + 1)];
        const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
        return [(b[0] - a[0]) / l, (b[2] - a[2]) / l];
      });
      r.s = [0];
      for (let k = 1; k < n; k++) r.s.push(r.s[k - 1] + Math.hypot(r.p[k][0] - r.p[k - 1][0], r.p[k][2] - r.p[k - 1][2]));
      // 들린 정도: 0 이면 땅에 붙음, 1 이면 평평한 상판
      r.up = r.p.map((q, k) => {
        if (r.han[k] >= 0) return 1;
        const f = this.field(q[0], q[2]);
        return Math.max(0, Math.min(1, (q[1] - f - 0.5) / 2.5));
      });
    }
    this.grid = new Map();
    for (const r of this.roads) for (let k = 1; k < r.p.length; k++) {
      const q = this.quad(r, k);
      const xs = [q[0], q[2], q[4], q[6]], zs = [q[1], q[3], q[5], q[7]];
      const i0 = Math.floor(Math.min(...xs) / G), i1 = Math.floor(Math.max(...xs) / G), j0 = Math.floor(Math.min(...zs) / G), j1 = Math.floor(Math.max(...zs) / G);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = gk(i, j); let l = this.grid.get(c); if (!l) this.grid.set(c, (l = [])); l.push([r, k, q]); }
    }
    if (!this.net.settled) this.mergeRamps(); // settle.mjs 를 거친 도로망은 이미 맞춰져 있음
  }
  T(x, z) { const h = this.ground.height(x, z); return h === null ? this.ground.demHeight(x, z) ?? -26 : h; }
  // 울퉁불퉁함을 고른 땅 높이 + 여유. 자리만으로 정해지므로 겹치는 길끼리 늘 같은 높이
  smooth(x, z) {
    const C = 6, fx = x / C, fz = z / C, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    return (this.cell(i, j) * (1 - u) + this.cell(i + 1, j) * u) * (1 - v) + (this.cell(i, j + 1) * (1 - u) + this.cell(i + 1, j + 1) * u) * v;
  }
  cell(i, j) {
    const c = gk(i, j);
    let h = this.sc.get(c);
    if (h === undefined) {
      let s = 0, n = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const w = a || b ? 1 : 2; s += w * this.T(i * 6 + a * 8, j * 6 + b * 8); n += w; }
      h = s / n;
      this.sc.set(c, h);
    }
    return h;
  }
  field(x, z) { return Math.max(this.smooth(x, z), this.T(x, z)) + LIFT; }
  at(r, k, o) { const [tx, tz] = r.t[k]; return [r.p[k][0] - tz * o, r.p[k][2] + tx * o]; }
  // 노면 높이: 점 k, 중심에서 오른쪽으로 o m
  y(r, k, o) {
    const u = r.up[k];
    if (u >= 1) return r.p[k][1];
    const [x, z] = this.at(r, k, o);
    const p = r.p[k][1], lim = 0.2 + Math.abs(o) * 0.05;
    const f = Math.max(p - lim, Math.min(p + lim, this.field(x, z))); // 가로 경사 5% 안쪽
    return u <= 0 ? f : f * (1 - u) + p * u;
  }
  // 도로 조각(k→k+1)의 t 자리, 왼쪽으로 lateral m 인 곳의 실제 노면 높이
  segY(r, k, t, lateral) { return this.y(r, k, -lateral) * (1 - t) + this.y(r, k + 1, -lateral) * t; }
  quad(r, k) {
    const a = this.at(r, k - 1, -r.hl[k - 1]), b = this.at(r, k, -r.hl[k]), c = this.at(r, k, r.hr[k]), d = this.at(r, k - 1, r.hr[k - 1]);
    return [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]];
  }
  // (x,z) 를 덮는 다른 길. y 가 있으면 높이 차 3m 안쪽만. sh = 안쪽으로 줄일 폭
  hit(x, z, y, self, sh = 0, test = null) {
    const l = this.grid.get(gk(Math.floor(x / G), Math.floor(z / G)));
    if (!l) return null;
    for (const [r, k, q] of l) {
      if (r === self) continue;
      let ok = true;
      for (let e = 0; e < 4 && ok; e++) {
        const ax = q[e * 2], az = q[e * 2 + 1], bx = q[((e + 1) % 4) * 2], bz = q[((e + 1) % 4) * 2 + 1];
        const L = Math.hypot(bx - ax, bz - az);
        if (L < 1e-6) continue;
        const d = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / L; // 안쪽이 +
        if (d < (e % 2 === 0 ? sh : 0) - 1e-6) ok = false;
      }
      if (!ok) continue;
      if (y !== null && Math.abs((r.p[k][1] + r.p[k - 1][1]) / 2 - y) > 3) continue;
      if (test && !test(r, k)) continue;
      return [r, k];
    }
    return null;
  }
  // 고가에서 본선과 겹친 램프 구간은 본선 높이로 맞추고, 그 앞뒤는 천천히 잇기
  mergeRamps() {
    for (const r of this.roads) {
      const n = r.p.length, tgt = new Array(n).fill(null);
      let any = false;
      for (let k = 0; k < n; k++) {
        if (r.up[k] <= 0 || r.han[k] >= 0) continue;
        const h = this.hit(r.p[k][0], r.p[k][2], r.p[k][1], r, 0, (s) => s.rank > r.rank || (s.rank === r.rank && (s.link < r.link || (s.link === r.link && s.i < r.i))));
        if (h) { tgt[k] = (h[0].p[h[1]][1] + h[0].p[h[1] - 1][1]) / 2; any = true; }
      }
      if (!any) continue;
      const d = tgt.map((t, k) => (t === null ? null : t - r.p[k][1]));
      for (let k = 0; k < n; k++) {
        let dv = d[k];
        if (dv === null) {
          let bw = 0, sv = 0;
          for (let m = 1; m <= 10; m++) for (const q of [k - m, k + m]) if (q >= 0 && q < n && d[q] !== null) { const w = 1 - m / 11; if (w > bw) { bw = w; sv = d[q]; } }
          dv = sv * bw;
        }
        r.p[k] = [r.p[k][0], r.p[k][1] + dv, r.p[k][2]];
      }
    }
  }
}
