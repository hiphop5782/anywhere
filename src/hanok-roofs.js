// 한옥 (클로드): 청크의 한옥 건물은 8m 높이 벽에 평평한 뚜껑만 덮여 있어 창고처럼 보였음.
// 불러온 사본에서만: 벽을 한 층(처마 3.4m)으로 낮추고, ㄱ·ㄷ자 평면을 채(긴 네모)로 나눠
// 채마다 휜 팔작 기와지붕 + 용마루 + 깊은 처마, 벽에는 나무 기둥, 집 둘레에는 기와 얹은 담장을 세움.
import * as THREE from 'three';

const EAVE = 1.15; // 처마 내민 길이
let woodMat = null, wallMat = null, plasterMat = null;

function polygons(mesh) {
  // 지붕 삼각형을 이어진 덩어리로 묶음
  const pos = mesh.geometry.getAttribute('position'), ix = mesh.geometry.getIndex();
  const n = ix.count / 3, par = Array.from({ length: n }, (_, i) => i), at = new Map();
  const find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  const tri = [];
  for (let t = 0; t < n; t++) {
    const T = [];
    for (let v = 0; v < 3; v++) {
      const i = ix.getX(t * 3 + v), p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      T.push(p);
      const k = `${Math.round(p[0] * 10)},${Math.round(p[2] * 10)}`, o = at.get(k);
      if (o === undefined) at.set(k, t); else par[find(t)] = find(o);
    }
    tri.push(T);
  }
  const G = new Map();
  tri.forEach((T, t) => { const k = find(t); if (!G.has(k)) G.set(k, []); G.get(k).push(T); });
  return [...G.values()];
}

// 평면을 겹쳐도 되는 큰 네모들로 덮음
function wings(tris) {
  let best = 0, ang = 0;
  const sum = new Map(); // 가장 긴 벽 방향
  for (const T of tris) for (let e = 0; e < 3; e++) {
    const a = T[e], b = T[(e + 1) % 3], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (L < 1) continue;
    const k = Math.round((((Math.atan2(b[2] - a[2], b[0] - a[0]) * 180) / Math.PI + 360) % 90) / 3) % 30, q = sum.get(k) || [0, 0, 0];
    q[0] += L;
    if (L > q[1]) { q[1] = L; q[2] = Math.atan2(b[2] - a[2], b[0] - a[0]); }
    sum.set(k, q);
    if (q[0] > best) { best = q[0]; ang = q[2]; }
  }
  const c = Math.cos(ang), s = Math.sin(ang);
  const P = tris.map((T) => T.map((p) => [p[0] * c + p[2] * s, -p[0] * s + p[2] * c]));
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const T of P) for (const [x, z] of T) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const C = Math.max(0.6, Math.max(x1 - x0, z1 - z0) / 36), W = Math.max(1, Math.round((x1 - x0) / C)), H = Math.max(1, Math.round((z1 - z0) / C));
  const cx = (x1 - x0) / W, cz = (z1 - z0) / H, M = new Uint8Array(W * H);
  let fill = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const px = x0 + (i + 0.5) * cx, pz = z0 + (j + 0.5) * cz;
    for (const [a, b, q] of P) {
      const d1 = (b[0] - a[0]) * (pz - a[1]) - (b[1] - a[1]) * (px - a[0]), d2 = (q[0] - b[0]) * (pz - b[1]) - (q[1] - b[1]) * (px - b[0]), d3 = (a[0] - q[0]) * (pz - q[1]) - (a[1] - q[1]) * (px - q[0]);
      if ((d1 >= 0 && d2 >= 0 && d3 >= 0) || (d1 <= 0 && d2 <= 0 && d3 <= 0)) { M[j * W + i] = 1; fill++; break; }
    }
  }
  const out = [], left = Uint8Array.from(M);
  let rest = fill;
  for (let n = 0; n < 5 && rest > fill * 0.07; n++) {
    let bs = 0, br = null;
    for (let j0 = 0; j0 < H; j0++) {
      const ok = new Uint8Array(W).fill(1), gain = new Int32Array(W);
      for (let j1 = j0; j1 < H; j1++) {
        let run = 0, g = 0;
        for (let i = 0; i < W; i++) {
          ok[i] &= M[j1 * W + i]; gain[i] += left[j1 * W + i];
          if (ok[i]) { run++; g += gain[i]; if (g > bs) { bs = g; br = [i - run + 1, i, j0, j1]; } } else { run = 0; g = 0; }
        }
      }
    }
    if (!br) break;
    const [i0, i1, j0, j1] = br;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (left[j * W + i]) { left[j * W + i] = 0; rest--; }
    const w = (i1 - i0 + 1) * cx, h = (j1 - j0 + 1) * cz;
    if (Math.min(w, h) < 1.6) continue;
    const mx = x0 + ((i0 + i1 + 1) / 2) * cx, mz = z0 + ((j0 + j1 + 1) / 2) * cz, long = w >= h, a = ang + (long ? 0 : Math.PI / 2);
    out.push({ x: mx * c - mz * s, z: mx * s + mz * c, a, L: Math.max(w, h) / 2, W: Math.min(w, h) / 2 });
  }
  return { list: out, area: fill * cx * cz };
}

class Buf {
  constructor() { this.P = []; this.N = []; this.U = []; }
  tri(a, b, c, ua, ub, uc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    this.P.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.N.push(nx, ny, nz);
    this.U.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, u0 = 0, u1 = 1, v0 = 0, v1 = 1) { this.tri(a, b, c, [u0, v0], [u1, v0], [u1, v1]); this.tri(a, c, d, [u0, v0], [u1, v1], [u0, v1]); }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    // 색 속성이 있어야 하는 재질(정점색)에서도 검게 안 나오게 흰색을 채움
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(this.P.length).fill(1), 3));
    g.setIndex([...Array(this.P.length / 3).keys()]);
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

function roof(tile, gable, r, y, rise) {
  const c = Math.cos(r.a), s = Math.sin(r.a), L = r.L + EAVE, W = r.W + EAVE, g = Math.min(W * 0.5, L * 0.35), top = Math.max(0.05, L - g);
  const f = (d) => rise * Math.pow(Math.min(1, d / W), 1.28); // 처마 쪽은 완만하고 용마루 쪽은 가파름
  const up = (x, z, d) => 0.42 * Math.pow(Math.min(1, Math.abs(x) / L), 5) * Math.pow(Math.min(1, Math.abs(z) / W), 3) * (1 - Math.min(1, d / g)); // 추녀 끝 들림
  const at = (x, z, d) => [r.x + x * c - z * s, y + f(d) + up(x, z, d), r.z + x * s + z * c];
  const rows = [0, g * 0.5, g, g + (W - g) * 0.5, W];
  const N = Math.max(4, Math.ceil(L / 2.5));
  for (const sd of [1, -1]) {
    for (let k = 0; k < 4; k++) {
      const d0 = rows[k], d1 = rows[k + 1], X0 = L - Math.min(d0, g), X1 = L - Math.min(d1, g);
      for (let i = 0; i < N; i++) {
        const u = (i / N) * 2 - 1, v = ((i + 1) / N) * 2 - 1, a = at(u * X0, sd * (W - d0), d0), b = at(v * X0, sd * (W - d0), d0), e = at(v * X1, sd * (W - d1), d1), h = at(u * X1, sd * (W - d1), d1);
        const U = [u * X0, v * X0].map((q) => q / 3), V = [d0 / 3, d1 / 3];
        if (sd > 0) tile.quad(a, b, e, h, U[0], U[1], V[0], V[1]); else tile.quad(b, a, h, e, U[1], U[0], V[0], V[1]);
      }
    }
    for (let k = 0; k < 2; k++) { // 옆 지붕
      const d0 = rows[k], d1 = rows[k + 1], M = 4;
      for (let i = 0; i < M; i++) {
        const u = (i / M) * 2 - 1, v = ((i + 1) / M) * 2 - 1, a = at(sd * (L - d0), u * (W - d0), d0), b = at(sd * (L - d0), v * (W - d0), d0), e = at(sd * (L - d1), v * (W - d1), d1), h = at(sd * (L - d1), u * (W - d1), d1);
        if (sd > 0) tile.quad(b, a, h, e, v * 1.5, u * 1.5, d0 / 3, d1 / 3); else tile.quad(a, b, e, h, u * 1.5, v * 1.5, d0 / 3, d1 / 3);
      }
    }
    // 합각(옆 세모 벽)
    const p = [at(sd * top, W - g, g), at(sd * top, (W - g) / 2, g + (W - g) / 2), at(sd * top, 0, W), at(sd * top, -(W - g) / 2, g + (W - g) / 2), at(sd * top, -(W - g), g)];
    for (let i = 1; i < 4; i++) sd > 0 ? gable.tri(p[0], p[i], p[i + 1], [0, 0], [0, 0], [0, 0]) : gable.tri(p[0], p[i + 1], p[i], [0, 0], [0, 0], [0, 0]);
  }
  // 처마 밑
  gable.quad(at(-L, -W, 0), at(L, -W, 0), at(L, W, 0), at(-L, W, 0));
  // 용마루
  const rh = 0.42, rw = 0.2, b = (x, z, h) => { const q = at(x, z, W); q[1] = y + rise + h; return q; };
  for (const sd of [1, -1]) sd > 0 ? tile.quad(b(-top, rw, -0.15), b(top, rw, -0.15), b(top, rw, rh), b(-top, rw, rh), 0, top, 0, 0.1) : tile.quad(b(top, -rw, -0.15), b(-top, -rw, -0.15), b(-top, -rw, rh), b(top, -rw, rh), 0, top, 0, 0.1);
  tile.quad(b(-top, rw, rh), b(top, rw, rh), b(top, -rw, rh), b(-top, -rw, rh), 0, top, 0, 0.1);
  tile.quad(b(top, rw, -0.15), b(top, -rw, -0.15), b(top, -rw, rh), b(top, rw, rh));
  tile.quad(b(-top, -rw, -0.15), b(-top, rw, -0.15), b(-top, rw, rh), b(-top, -rw, rh));
}

function box(buf, x, z, a, hl, hw, y0, y1, lid = false) {
  const c = Math.cos(a), s = Math.sin(a), p = [[-hl, hw], [hl, hw], [hl, -hw], [-hl, -hw]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]);
  for (let i = 0; i < 4; i++) { const q = p[i], r = p[(i + 1) % 4]; buf.quad([q[0], y0, q[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [q[0], y1, q[1]]); }
  if (lid) buf.quad(...p.map((q) => [q[0], y1, q[1]]));
}

/** 불러온 서울 청크에 한옥 모습을 입힘 */
export function dressHanok(model, { lite = false } = {}) {
  const roofs = [], walls = [];
  model.traverse((o) => {
    if (!o.isMesh || !o.geometry.getIndex()) return;
    if (o.material?.name === 'CityBuildingHanokRoof') roofs.push(o);
    else if (o.material?.name === 'CityBuildingHanok') walls.push(o);
  });
  if (!roofs.length || !walls.length) return;
  const houses = [];
  for (const m of roofs) for (const tris of polygons(m)) {
    let y = -1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const T of tris) for (const p of T) { y = Math.max(y, p[1]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
    const w = wings(tris);
    if (w.list.length) houses.push({ y, x0, x1, z0, z1, w, base: 1e9 });
  }
  // 비탈에 선 집은 높은 쪽 땅을 바닥으로
  const cell = new Map();
  houses.forEach((h) => { h.gnd = -1e9; h.pts = [[(h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2], [h.x0, h.z0], [h.x1, h.z0], [h.x0, h.z1], [h.x1, h.z1]]; for (const p of h.pts) { const k = `${Math.floor(p[0] / 40)},${Math.floor(p[1] / 40)}`; if (!cell.has(k)) cell.set(k, []); cell.get(k).push([h, p]); } });
  model.traverse((o) => {
    if (!o.isMesh || !/Terrain/.test(o.name) || !o.geometry.getIndex()) return;
    const p = o.geometry.getAttribute('position'), ix = o.geometry.getIndex();
    for (let t = 0; t < ix.count; t += 3) {
      const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2), ax = p.getX(a), az = p.getZ(a), bx = p.getX(b), bz = p.getZ(b), cx = p.getX(c), cz = p.getZ(c);
      const D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (Math.abs(D) < 1e-6) continue;
      for (let i = Math.floor(Math.min(ax, bx, cx) / 40); i <= Math.floor(Math.max(ax, bx, cx) / 40); i++) for (let j = Math.floor(Math.min(az, bz, cz) / 40); j <= Math.floor(Math.max(az, bz, cz) / 40); j++) for (const [h, [x, z]] of cell.get(`${i},${j}`) || []) {
        const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / D, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / D;
        if (u >= -1e-3 && v >= -1e-3 && u + v <= 1.002) h.gnd = Math.max(h.gnd, p.getY(a) + u * (p.getY(b) - p.getY(a)) + v * (p.getY(c) - p.getY(a)));
      }
    }
  });
  // 벽 꼭짓점을 집에 붙여 바닥 높이를 찾고 한 층으로 낮춤
  for (const m of walls) {
    const pos = m.geometry.getAttribute('position'), own = new Int32Array(pos.count).fill(-1);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
      let bd = 0.7;
      houses.forEach((h, q) => {
        const d = Math.max(h.x0 - x, x - h.x1, h.z0 - z, z - h.z1, 0);
        if (d < bd && y < h.y + 0.8 && y > h.y - 25) { bd = d + 1e-3; own[i] = q; h.base = Math.min(h.base, y); }
      });
    }
    for (const h of houses) { const t = h.y - h.base; if (h.gnd < h.base) h.gnd = h.base; const wall = h.w.area > 420 ? 4.8 : 3.4; h.top = t > 4.5 && t < 16 ? Math.min(h.gnd + wall, h.y) : h.y; h.gnd = Math.max(h.base, Math.min(h.gnd, h.top - wall)); } // 기단이 원래 지붕보다 높아지지 않게
    for (let i = 0; i < pos.count; i++) { const h = houses[own[i]]; if (h && h.base < 1e8) pos.setY(i, pos.getY(i) > h.base + 3 ? h.top : Math.max(pos.getY(i), Math.min(h.gnd - 0.1, h.top - 2.5))); }
    pos.needsUpdate = true;
  }
  const tile = new Buf(), gable = new Buf(), wood = new Buf(), fence = new Buf();
  for (const h of houses) {
    if (h.base > 1e8) continue;
    h.w.list.forEach((r, i) => {
      roof(tile, gable, r, h.top - 0.12, Math.min(5.5, 0.55 + (r.W + EAVE) * 0.62) - i * 0.06);
      if (h.gnd - h.base > 0.9) box(fence, r.x, r.z, r.a, r.L + 0.7, r.W + 0.7, h.base - 0.5, h.gnd + 0.05, true); // 비탈: 돌 기단
      if (lite) return;
      const c = Math.cos(r.a), s = Math.sin(r.a), n = Math.max(1, Math.round((r.L * 2) / 2.7)), k = Math.max(1, Math.round((r.W * 2) / 2.7));
      const put = (u, v) => box(wood, r.x + u * c - v * s, r.z + u * s + v * c, r.a, 0.15, 0.15, h.gnd - 0.3, h.top);
      for (let q = 0; q <= n; q++) for (const sd of [1, -1]) put(-r.L + (q / n) * 2 * r.L, sd * (r.W + 0.05));
      for (let q = 1; q < k; q++) for (const sd of [1, -1]) put(sd * (r.L + 0.05), -r.W + (q / k) * 2 * r.W);
      for (const sd of [1, -1]) box(wood, r.x - sd * (r.W + 0.06) * s, r.z + sd * (r.W + 0.06) * c, r.a, r.L, 0.09, h.top - 0.42, h.top - 0.1); // 도리
    });
    // 담장: 옆집에 닿지 않는 변만
    if (lite || h.w.area > 420) continue;
    const r = h.w.list[0], c = Math.cos(r.a), s = Math.sin(r.a);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const q of h.w.list) { const cc = Math.cos(q.a), ss = Math.sin(q.a); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = q.x + a * q.L * cc - b * q.W * ss, z = q.z + a * q.L * ss + b * q.W * cc, u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } }
    const m = 2.7, sides = [[(u0 + u1) / 2, v0 - m, (u1 - u0) / 2 + m, 0], [(u0 + u1) / 2, v1 + m, (u1 - u0) / 2 + m, 0], [u0 - m, (v0 + v1) / 2, (v1 - v0) / 2 + m, 1], [u1 + m, (v0 + v1) / 2, (v1 - v0) / 2 + m, 1]];
    sides.forEach(([u, v, half, turn], i) => {
      const parts = i === 1 ? [[-half, -1.3], [1.3, half]] : [[-half, half]]; // 한쪽은 대문 자리
      for (const [a, b] of parts) {
        if (b - a < 1) continue;
        const mid = (a + b) / 2, U = u + (turn ? 0 : mid), V = v + (turn ? mid : 0), x = U * c - V * s, z = U * s + V * c, hl = (b - a) / 2, ang = r.a + (turn ? Math.PI / 2 : 0), ca = Math.cos(ang), sa = Math.sin(ang);
        let hit = false;
        for (let t = -hl; t <= hl + 0.01 && !hit; t += Math.max(0.8, hl / 8)) { const px = x + t * ca, pz = z + t * sa; hit = houses.some((o) => o !== h && px > o.x0 - 1.6 && px < o.x1 + 1.6 && pz > o.z0 - 1.6 && pz < o.z1 + 1.6); }
        if (hit) continue;
        box(fence, x, z, ang, hl, 0.18, h.base - 1.2, h.gnd + 1.3);
        box(tile, x, z, ang, hl + 0.1, 0.36, h.gnd + 1.25, h.gnd + 1.47, true);
      }
    });
  }
  woodMat ||= Object.assign(new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 0.85 }), { name: 'HanokWood' });
  wallMat ||= Object.assign(new THREE.MeshStandardMaterial({ color: 0xa79c8a, roughness: 0.95 }), { name: 'HanokFence' });
  plasterMat ||= Object.assign(new THREE.MeshStandardMaterial({ color: 0x7a6a58, roughness: 0.95, side: THREE.DoubleSide }), { name: 'HanokGable' });
  const g = new THREE.Group();
  g.name = 'Hanok_Bldgs';
  g.add(tile.mesh(roofs[0].material, 'Hanok_Bldgs_Tile'), gable.mesh(plasterMat, 'Hanok_Bldgs_Gable'));
  if (wood.P.length) g.add(wood.mesh(woodMat, 'Hanok_Bldgs_Wood'));
  if (fence.P.length) g.add(fence.mesh(wallMat, 'Hanok_Bldgs_Fence'));
  for (const m of roofs) m.geometry.setIndex([]);
  model.add(g);
}
