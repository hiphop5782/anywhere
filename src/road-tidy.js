// 길 정리 (클로드): 모든 도시에 공통으로
//  1) 지도 산책로·골목 선을 그대로 옮긴 베이지색 띠(_Trails)를 뺌
//  2) 노면 위에 뿌리내린 나무는 길가로 옮기고, 옮길 데가 없으면 뺌
//  3) 노면 위에 멈춰 서 있는 차·버스를 뺌 (주차장 차는 그대로. 달리는 차는 city.js 의 교통이 맡음)
//  5) 서울 밖 도시: 폭 5.4m 가 안 되는 진입로·뒷골목 아스팔트를 뺌 (서울은 도로망을 새로 구울 때 이미 뺐음)
//  4) 길 한가운데 선으로 뽑힌 차량 경로를 상·하행 차로 두 줄로 나눔
// 원본 GLB 는 그대로 두고 불러온 사본만 고침.
import * as THREE from 'three';

const ROAD_MAT = /^(RoadAsphalt|RoadAsphalt_Pave|BridgeDeck)$/;
const TRAIL_MAT = /^(TrailPath|TrailDirt)$/;
const matNames = (o) => (Array.isArray(o.material) ? o.material : [o.material]).map((m) => m?.name || '');
const isTree = (o) => o.isInstancedMesh && /UpgradedTrees|Tree|Zelkova|Ginkgo|Oaks?\b|Pines?\b/i.test(o.name || '');

// 길 메시를 칸 지도로 칠함. 고가와 그 아래 길을 나눠 보도록 칸마다 맨 아래·맨 위 높이를 둠
function rasterRoads(model, C) {
  const inv = new THREE.Matrix4().copy(model.matrixWorld).invert(), rel = new THREE.Matrix4(), v = new THREE.Vector3(), sets = [];
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  model.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry?.getAttribute('position') || !(matNames(o).some((n) => ROAD_MAT.test(n)) || /^BusanCore_Roads/.test(o.name))) return;
    const pos = o.geometry.getAttribute('position'), idx = o.geometry.getIndex(), P = new Float32Array(pos.count * 3);
    rel.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(rel);
      P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
      if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.z < z0) z0 = v.z; if (v.z > z1) z1 = v.z;
    }
    sets.push([P, idx ? idx.array : null, idx ? idx.count : pos.count]);
  });
  if (!sets.length) return null;
  while (((x1 - x0) / C) * ((z1 - z0) / C) > 9e6) C *= 1.25;
  const W = Math.ceil((x1 - x0) / C) + 2, H = Math.ceil((z1 - z0) / C) + 2, lo = new Float32Array(W * H).fill(1e6), hi = new Float32Array(W * H).fill(-1e6);
  for (const [P, I, n] of sets) {
    for (let t = 0; t + 2 < n; t += 3) {
      const a = (I ? I[t] : t) * 3, b = (I ? I[t + 1] : t + 1) * 3, c = (I ? I[t + 2] : t + 2) * 3;
      const ax = (P[a] - x0) / C, az = (P[a + 2] - z0) / C, bx = (P[b] - x0) / C, bz = (P[b + 2] - z0) / C, cx = (P[c] - x0) / C, cz = (P[c + 2] - z0) / C;
      const D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (Math.abs(D) < 1e-6) continue;
      const i0 = Math.floor(Math.min(ax, bx, cx)), i1 = Math.floor(Math.max(ax, bx, cx)), j0 = Math.floor(Math.min(az, bz, cz)), j1 = Math.floor(Math.max(az, bz, cz));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const u = ((i + 0.5 - ax) * (cz - az) - (cx - ax) * (j + 0.5 - az)) / D, w = ((bx - ax) * (j + 0.5 - az) - (i + 0.5 - ax) * (bz - az)) / D;
        if (u < -0.02 || w < -0.02 || u + w > 1.02) continue;
        const y = P[a + 1] + u * (P[b + 1] - P[a + 1]) + w * (P[c + 1] - P[a + 1]), k = j * W + i;
        if (y < lo[k]) lo[k] = y;
        if (y > hi[k]) hi[k] = y;
      }
    }
  }
  const cell = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); return i >= 0 && j >= 0 && i < W && j < H ? j * W + i : -1; };
  return {
    box: { W, H, C, x0, z0 },
    // 칸에서 길 끝까지의 거리(칸 수). 두 번 훑는 근사
    width() {
      const D = new Float32Array(W * H);
      for (let k = 0; k < D.length; k++) if (hi[k] > -1e5) D[k] = 1e6;
      for (const s of [1, -1]) for (let q = 1; q < H - 1; q++) for (let p = 1; p < W - 1; p++) {
        const k = s > 0 ? q * W + p : (H - 1 - q) * W + W - 1 - p;
        if (D[k]) D[k] = Math.min(D[k], D[k - s] + 1, D[k - s * W] + 1, D[k - s * W - s] + 1.41, D[k - s * W + s] + 1.41);
      }
      return { D, W, H, C };
    },
    // y 와 dy 안쪽 높이에 노면이 있나
    on(x, z, y, dy = 3) { const k = cell(x, z); return k >= 0 && hi[k] > -1e5 && (Math.abs(lo[k] - y) < dy || Math.abs(hi[k] - y) < dy); },
    y(x, z, near) { const k = cell(x, z); return k < 0 || hi[k] < -1e5 ? null : Math.abs(lo[k] - near) < Math.abs(hi[k] - near) ? lo[k] : hi[k]; }
  };
}

function dropTrails(model) {
  const L = [];
  model.traverse((o) => { if (o.isMesh && !o.userData.overlay && (/_Trails\b|_Trails_/.test(`${o.name} `) || matNames(o).every((n) => TRAIL_MAT.test(n)))) L.push(o); });
  for (const o of L) { o.removeFromParent(); o.geometry.dispose(); }
  return L.length;
}

function moveTrees(model, road) {
  const inv = new THREE.Matrix4().copy(model.matrixWorld).invert(), rel = new THREE.Matrix4(), back = new THREE.Matrix4(), M = new THREE.Matrix4(), p = new THREE.Vector3(), c = new THREE.Color(), L = [];
  model.traverse((o) => { if (isTree(o)) L.push(o); });
  const bad = (x, y, z) => road.on(x, z, y, 3.5) || road.on(x + 0.9, z, y, 3.5) || road.on(x - 0.9, z, y, 3.5) || road.on(x, z + 0.9, y, 3.5) || road.on(x, z - 0.9, y, 3.5);
  let moved = 0, gone = 0;
  for (const o of L) {
    rel.multiplyMatrices(inv, o.matrixWorld);
    back.copy(rel).invert();
    let n = o.count, touched = false;
    for (let i = 0; i < n; i++) {
      o.getMatrixAt(i, M);
      p.setFromMatrixPosition(M).applyMatrix4(rel);
      if (!bad(p.x, p.y, p.z)) continue;
      touched = true;
      let ok = false;
      for (let r = 1.5; r <= 7.5 && !ok; r += 1) for (let a = 0; a < 16 && !ok; a++) {
        const x = p.x + Math.cos((a * Math.PI) / 8) * r, z = p.z + Math.sin((a * Math.PI) / 8) * r;
        if (bad(x, p.y, z)) continue;
        p.set(x, p.y, z).applyMatrix4(back);
        M.setPosition(p);
        o.setMatrixAt(i, M);
        ok = true;
      }
      if (ok) { moved++; continue; }
      gone++;
      n--;
      o.getMatrixAt(n, M);
      o.setMatrixAt(i, M);
      if (o.instanceColor) { o.getColorAt(n, c); o.setColorAt(i, c); }
      i--;
    }
    if (!touched) continue;
    o.count = n;
    o.instanceMatrix.needsUpdate = true;
    if (o.instanceColor) o.instanceColor.needsUpdate = true;
    o.boundingSphere = null; o.boundingBox = null;
    if (!n) o.visible = false;
  }
  return [moved, gone];
}

// 노면 위에 멈춘 차: 맞닿은 삼각형 덩어리(차체·유리)마다 가운데가 노면이면 접어 없앰. 유리는 가까운 차체를 따라감
function dropStuckCars(model, road) {
  const inv = new THREE.Matrix4().copy(model.matrixWorld).invert(), rel = new THREE.Matrix4(), v = new THREE.Vector3(), bodies = [], glass = [];
  model.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.overlay || !/Vehicles/.test(`${o.name} ${o.parent?.name || ''}`)) return;
    const pos = o.geometry.getAttribute('position');
    if (!pos) return;
    if (!o.geometry.getIndex()) o.geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(pos.count).map((_, i) => i), 1));
    const idx = o.geometry.getIndex();
    rel.multiplyMatrices(inv, o.matrixWorld);
    const par = new Int32Array(pos.count).map((_, i) => i), at = new Map(), P = new Float32Array(pos.count * 3);
    const find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(rel);
      P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
      const k = `${Math.round(v.x * 50)},${Math.round(v.y * 50)},${Math.round(v.z * 50)}`, q = at.get(k);
      if (q === undefined) at.set(k, i); else par[find(i)] = find(q);
    }
    for (let t = 0; t < idx.count; t += 3) { const a = find(idx.getX(t)); par[find(idx.getX(t + 1))] = a; par[find(idx.getX(t + 2))] = a; }
    const C = new Map();
    for (let t = 0; t < idx.count; t += 3) {
      const r = find(idx.getX(t));
      let q = C.get(r);
      if (!q) C.set(r, (q = { o, idx, t: [], b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }));
      q.t.push(t);
      for (let e = 0; e < 3; e++) { const i = idx.getX(t + e) * 3; for (let a = 0; a < 3; a++) { q.b[a] = Math.min(q.b[a], P[i + a]); q.b[a + 3] = Math.max(q.b[a + 3], P[i + a]); } }
    }
    const list = matNames(o).some((n) => /Glass|Window/i.test(n)) ? glass : bodies;
    for (const q of C.values()) { q.x = (q.b[0] + q.b[3]) / 2; q.z = (q.b[2] + q.b[5]) / 2; list.push(q); }
  });
  const key = (x, z) => `${Math.floor(x / 6)},${Math.floor(z / 6)}`, G = new Map();
  let n = 0;
  const kill = (q) => { for (const t of q.t) { const a = q.idx.getX(t); q.idx.setX(t + 1, a); q.idx.setX(t + 2, a); } q.idx.needsUpdate = true; };
  for (const q of bodies) {
    q.off = road.on(q.x, q.z, q.b[1], 2);
    if (q.off) { kill(q); n++; }
    const k = key(q.x, q.z); if (!G.has(k)) G.set(k, []); G.get(k).push(q);
  }
  for (const q of glass) {
    let best = null, d = 7;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const w of G.get(key(q.x + a * 6, q.z + b * 6)) || []) { const e = Math.hypot(w.x - q.x, w.z - q.z); if (e < d) { d = e; best = w; } }
    if (best ? best.off : road.on(q.x, q.z, q.b[1], 3)) kill(q);
  }
  return n;
}

// 좁은 샛길: 칸마다 길 끝까지의 거리를 재서, 둘레 3m 안에서 가장 넓은 폭도 5.4m 가 안 되면 그 삼각형을 접어 없앰
const KEEP_ALLEYS = /^kr-(jeonju-hanok|andong-hahoe|gyeongju-bulguksa|hapcheon-haeinsa)$/;
function dropAlleys(model, road) {
  const { D, W, H, C } = road.width(), R = Math.ceil(3 / C);
  let n = foldRoads(model, road, (i, j) => {
    let m = 0;
    for (let q = Math.max(0, j - R); q <= Math.min(H - 1, j + R); q++) for (let p = Math.max(0, i - R); p <= Math.min(W - 1, i + R); p++) if (D[q * W + p] > m) m = D[q * W + p];
    return m > 0 && m * 2 * C - C < 5.4;
  });
  // 샛길을 빼고 남은 갈림목 조각: 이어진 넓이가 1,500㎡ 가 안 되면 같이 뺌
  const left = n ? rasterRoads(model, 1) : null;
  if (!left) return n;
  const w = left.width(), id = new Int32Array(w.D.length), size = [0], st = [];
  for (let k = 0; k < id.length; k++) {
    if (!w.D[k] || id[k]) continue;
    const c = size.push(0) - 1;
    id[k] = c; st.push(k);
    while (st.length) { const q = st.pop(); size[c]++; for (const e of [q - 1, q + 1, q - w.W, q + w.W, q - w.W - 1, q - w.W + 1, q + w.W - 1, q + w.W + 1]) if (e >= 0 && e < id.length && w.D[e] && !id[e]) { id[e] = c; st.push(e); } }
  }
  n += foldRoads(model, left, (i, j) => { const c = id[j * w.W + i]; return c > 0 && size[c] * w.C * w.C < 1500; });
  return n;
}
// 가운데 칸이 test 에 걸린 노면 삼각형을 접어 없앰
function foldRoads(model, road, test) {
  const { W, H, C, x0, z0 } = road.box, inv = new THREE.Matrix4().copy(model.matrixWorld).invert(), rel = new THREE.Matrix4(), v = new THREE.Vector3();
  let n = 0;
  model.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !matNames(o).every((m) => /^RoadAsphalt(_Pave)?$/.test(m))) return;
    const pos = o.geometry.getAttribute('position');
    if (!pos) return;
    if (!o.geometry.getIndex()) o.geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(pos.count).map((_, i) => i), 1));
    const idx = o.geometry.getIndex();
    rel.multiplyMatrices(inv, o.matrixWorld);
    const P = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(rel); P[i * 2] = v.x; P[i * 2 + 1] = v.z; }
    let hit = false;
    for (let t = 0; t < idx.count; t += 3) {
      const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
      if (a === b) continue;
      const i = Math.floor(((P[a * 2] + P[b * 2] + P[c * 2]) / 3 - x0) / C), j = Math.floor(((P[a * 2 + 1] + P[b * 2 + 1] + P[c * 2 + 1]) / 3 - z0) / C);
      if (i < 0 || j < 0 || i >= W || j >= H || !test(i, j)) continue;
      idx.setX(t + 1, a); idx.setX(t + 2, a);
      hit = true; n++;
    }
    if (hit) idx.needsUpdate = true;
  });
  return n;
}

/** 도시·청크를 불러와 덧씌우기와 나무 바꾸기가 끝난 뒤 한 번 부름 */
export function tidyStreets(model, cityId = '') {
  if (!model || model.userData.streetsTidied) return null;
  model.userData.streetsTidied = true;
  try {
    model.updateMatrixWorld(true);
    const trails = dropTrails(model);
    let alleys = 0, road = null;
    if (cityId && !KEEP_ALLEYS.test(cityId)) { // 서울 밖
      road = rasterRoads(model, 0.7);
      if (road) alleys = dropAlleys(model, road);
    }
    road = rasterRoads(model, 1.1);
    if (!road) return (model.userData.tidy = { trails, alleys });
    const [moved, gone] = moveTrees(model, road), cars = dropStuckCars(model, road);
    return (model.userData.tidy = { trails, alleys, moved, gone, cars });
  } catch (e) {
    console.warn('[road-tidy]', e);
    return null;
  }
}

// 왼쪽으로 달리는 나라
export const drivesLeft = (id) => /^(jp-|tokyo|london|hk-|hongkong|sydney|singapore|sg-|agra|uk-|au-|in-)/.test(id || '');

/**
 * 길 가운데 선 → 차로 두 줄(가는 길·오는 길). 차선을 긋는 셈(seoul-road-detail.js)과 똑같이 폭을 재서 차로 한가운데에 놓음
 * @param {number[][][]} routes 모델 좌표 [x,y,z] 점열
 */
export function toLanes(routes, model, id) {
  const road = rasterRoads(model, 0.8);
  if (!road) return routes;
  const sgn = drivesLeft(id) ? -1 : 1, out = [], STEP = 6, MAX = 28;
  const med = (A, i, k) => { const a = []; for (let j = Math.max(0, i - k); j <= Math.min(A.length - 1, i + k); j++) if (A[j] !== null) a.push(A[j]); return a.length ? a.sort((p, q) => p - q)[a.length >> 1] : null; };
  for (const r of routes) {
    let P = [r[0].slice()];
    for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / STEP)); for (let k = 1; k <= n; k++) P.push([0, 1, 2].map((q) => a[q] + ((b[q] - a[q]) * k) / n)); }
    let half = [], T = [];
    for (let pass = 0; pass < 3; pass++) { // 폭의 한가운데로 두 번 다시 맞추고, 마지막에 폭을 잼
      const n = P.length;
      T = P.map((_, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / L, (b[2] - a[2]) / L]; });
      const mid = [], wide = [];
      P.forEach((p, i) => {
        const [tx, tz] = T[i], e = [0, 0];
        for (const s of [1, -1]) { let d = 0, miss = 0; while (d < MAX && miss < 2) { d += 0.4; if (road.on(p[0] - tz * s * d, p[2] + tx * s * d, p[1], 1.6)) miss = 0; else miss++; } e[s > 0 ? 0 : 1] = d - miss * 0.4; }
        const cap = e[0] > MAX - 1 || e[1] > MAX - 1; // 교차로: 옆길까지 이어져 잴 수 없음
        mid.push(cap ? null : (e[0] - e[1]) / 2); wide.push(cap ? null : (e[0] + e[1]) / 2);
      });
      half = wide.map((_, i) => med(wide, i, 5) ?? med(wide, i, 40) ?? 0);
      if (pass === 2) break;
      const m = mid.map((_, i) => THREE.MathUtils.clamp(med(mid, i, 4) ?? 0, -9, 9)), sm = m.map((_, i) => { let s = 0, k = 0; for (let j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) { s += m[j]; k++; } return s / k; });
      const Q = P.map((p, i) => [p[0] - T[i][1] * sm[i], p[1], p[2] + T[i][0] * sm[i]]);
      P = Q.map((p, i) => { if (!i || i === n - 1) return p; const a = Q[i - 1], b = Q[i + 1]; return [p[0] / 2 + (a[0] + b[0]) / 4, p[1], p[2] / 2 + (a[2] + b[2]) / 4]; });
    }
    if (P.length < 4) continue;
    const typical = half.slice().sort((a, b) => a - b)[half.length >> 1];
    const lane = (from) => half.map((h) => { const w = Math.min(h, typical * 1.25); if (w < 3.75) return w * 0.5; const n = Math.max(1, Math.floor((w - 0.6) / 3.3)), L = (w - 0.6) / n; return w - 0.6 - L * (Math.min(from, n - 1) + 0.5); });
    const build = (dir, from) => {
      const o = lane(from), so = o.map((_, i) => { let s = 0, k = 0; for (let j = Math.max(0, i - 4); j <= Math.min(o.length - 1, i + 4); j++) { s += o[j]; k++; } return s / k; });
      const L = P.map((p, i) => { const d = so[i] * dir * sgn, x = p[0] - T[i][1] * d, z = p[2] + T[i][0] * d; return [x, (road.y(x, z, p[1]) ?? p[1] - 0.14) + 0.14, z]; });
      for (let i = 1; i < L.length; i++) if (Math.abs(L[i][1] - P[i][1]) > 1.6) L[i][1] = P[i][1];
      return dir > 0 ? L : L.reverse();
    };
    if (typical < 2.1) { out.push(build(0, 0)); continue; } // 차 두 대가 못 비키는 골목은 한 방향만
    out.push(build(1, out.length % 2), build(-1, out.length % 2));
  }
  return out;
}
