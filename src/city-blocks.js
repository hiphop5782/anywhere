// 도로·건물 구획 정리: 차도를 침범한 건물을 길 밖으로 물림 (GLB 파일은 건드리지 않고 불러온 사본만)
//   ① 길 반대쪽으로 최대 8m 밀기 → ② 조금 줄이기(최대 25%) → ③ 길 한가운데 선 작은 건물과, 길을 덮은 고가도로 상자는 제거
//   길이 큰 건물을 관통하는 곳(쇼핑몰·주차장·역사)은 덜 겹치는 자리까지만 옮기고 건물 속 차도를 잘라냄
import * as THREE from 'three';

const GAP = 0.6; // 차도 끝과 벽 사이 여유 (m, 칸 중심 판정에 더해짐)
const DIRS = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]);
const SHIFTS = [1, 2, 3, 4, 6, 8];

function readVerts(mesh, inv, rel, v) {
  const P = mesh.geometry.attributes.position;
  rel.multiplyMatrices(inv, mesh.matrixWorld);
  const V = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(rel);
    V[i * 3] = v.x; V[i * 3 + 1] = v.y; V[i * 3 + 2] = v.z;
  }
  return V;
}

/**
 * @returns {{moved:number, shrunk:number, removed:number, left:number, cutRoad:number, inBuilding:(x,z,y0,y1)=>boolean}}
 */
export function resolveBuildingRoadConflicts(model, roadMeshes, bldgMeshes, roofMeshes = []) {
  const stats = { moved: 0, shrunk: 0, removed: 0, left: 0, cutRoad: 0, inBuilding: () => false };
  bldgMeshes = bldgMeshes.filter((m) => m.geometry?.attributes?.position && !m.isInstancedMesh);
  if (!bldgMeshes.length) return stats;
  model.updateMatrixWorld(true);
  const inv = model.matrixWorld.clone().invert();
  const rel = new THREE.Matrix4();
  const v = new THREE.Vector3();

  // 1) 꼭짓점 모으기 + 범위
  const meshes = [...bldgMeshes, ...roofMeshes.filter((m) => m.geometry?.attributes?.position)];
  const sets = [];
  let total = 0;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, yMin = Infinity;
  for (const m of meshes) {
    const V = readVerts(m, inv, rel, v);
    sets.push({ m, V, off: total });
    total += V.length / 3;
    for (let i = 0; i < V.length; i += 3) {
      if (V[i] < x0) x0 = V[i]; if (V[i] > x1) x1 = V[i];
      if (V[i + 1] < yMin) yMin = V[i + 1];
      if (V[i + 2] < z0) z0 = V[i + 2]; if (V[i + 2] > z1) z1 = V[i + 2];
    }
  }
  x0 -= 12; z0 -= 12; x1 += 12; z1 += 12;
  const nx = Math.ceil(x1 - x0) + 1, nz = Math.ceil(z1 - z0) + 1;
  if (!(nx * nz < 4e7)) return stats;

  // 2) 차도 높이 (1m 칸, 겹친 길은 가장 낮은·높은 두 겹)
  const lo = new Float32Array(nx * nz).fill(NaN), hi = new Float32Array(nx * nz).fill(NaN);
  for (const m of roadMeshes) {
    if (!m.visible || !m.geometry?.attributes?.position) continue;
    const V = readVerts(m, inv, rel, v), ix = m.geometry.index;
    const n = ix ? ix.count : V.length / 3;
    for (let t = 0; t + 2 < n; t += 3) {
      const a = (ix ? ix.getX(t) : t) * 3, b = (ix ? ix.getX(t + 1) : t + 1) * 3, c = (ix ? ix.getX(t + 2) : t + 2) * 3;
      const ax = V[a] - x0, az = V[a + 2] - z0, bx = V[b] - x0, bz = V[b + 2] - z0, cx = V[c] - x0, cz = V[c + 2] - z0;
      const den = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (Math.abs(den) < 1e-5) continue;
      const e = GAP / Math.sqrt(Math.abs(den)); // 가장자리 여유
      const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5 - GAP)), i1 = Math.min(nx - 1, Math.floor(Math.max(ax, bx, cx) - 0.5 + GAP));
      const j0 = Math.max(0, Math.ceil(Math.min(az, bz, cz) - 0.5 - GAP)), j1 = Math.min(nz - 1, Math.floor(Math.max(az, bz, cz) - 0.5 + GAP));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = i + 0.5, pz = j + 0.5;
        const w0 = ((bx - px) * (cz - pz) - (cx - px) * (bz - pz)) / den;
        const w1 = ((cx - px) * (az - pz) - (ax - px) * (cz - pz)) / den;
        const w2 = 1 - w0 - w1;
        if (w0 < -e || w1 < -e || w2 < -e) continue;
        const y = V[a + 1] * w0 + V[b + 1] * w1 + V[c + 1] * w2, k = j * nx + i;
        if (lo[k] !== lo[k]) lo[k] = hi[k] = y;
        else { if (y < lo[k]) lo[k] = y; if (y > hi[k]) hi[k] = y; }
      }
    }
  }

  // 3) 건물 덩어리 (꼭짓점을 0.1m 로 붙인 연결 성분, 재질별로 쪼개진 메시를 넘나듦)
  const par = new Int32Array(total);
  for (let i = 0; i < total; i++) par[i] = i;
  const find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  const join = (a, b) => { a = find(a); b = find(b); if (a !== b) par[Math.max(a, b)] = Math.min(a, b); };
  const seen = new Map();
  for (const { m, V, off } of sets) {
    for (let i = 0; i < V.length / 3; i++) {
      const key = (Math.round((V[i * 3] - x0) * 10) * 131072 + Math.round((V[i * 3 + 2] - z0) * 10)) * 32768 + Math.round((V[i * 3 + 1] - yMin) * 10);
      const s = seen.get(key);
      if (s === undefined) seen.set(key, off + i); else join(s, off + i);
    }
    const ix = m.geometry.index, n = ix ? ix.count : V.length / 3;
    for (let t = 0; t + 2 < n; t += 3) {
      const a = off + (ix ? ix.getX(t) : t);
      join(a, off + (ix ? ix.getX(t + 1) : t + 1));
      join(a, off + (ix ? ix.getX(t + 2) : t + 2));
    }
  }
  const comps = new Map();
  for (const { V, off } of sets) for (let i = 0; i < V.length / 3; i++) {
    const r = find(off + i);
    let c = comps.get(r);
    if (!c) comps.set(r, (c = { y0: Infinity, y1: -Infinity, sx: 0, sz: 0, n: 0, rows: new Map(), cells: null }));
    const y = V[i * 3 + 1];
    if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
    c.sx += V[i * 3]; c.sz += V[i * 3 + 2]; c.n++;
  }

  // 4) 바닥 단면: 중간 높이로 자른 선분을 짝수-홀수 규칙으로 채움
  for (const { m, V, off } of sets) {
    const ix = m.geometry.index, n = ix ? ix.count : V.length / 3;
    const T = [0, 0, 0];
    for (let t = 0; t + 2 < n; t += 3) {
      T[0] = ix ? ix.getX(t) : t; T[1] = ix ? ix.getX(t + 1) : t + 1; T[2] = ix ? ix.getX(t + 2) : t + 2;
      const c = comps.get(find(off + T[0]));
      if (c.y1 - c.y0 < 2) continue;
      const ys = (c.y0 + c.y1) / 2 + 0.0137;
      let q = 0, xa = 0, za = 0, xb = 0, zb = 0;
      for (let k = 0; k < 3; k++) {
        const a = T[k] * 3, b = T[(k + 1) % 3] * 3;
        if ((V[a + 1] > ys) === (V[b + 1] > ys)) continue;
        const f = (ys - V[a + 1]) / (V[b + 1] - V[a + 1]);
        const px = V[a] + (V[b] - V[a]) * f - x0, pz = V[a + 2] + (V[b + 2] - V[a + 2]) * f - z0;
        if (q++ === 0) { xa = px; za = pz; } else { xb = px; zb = pz; }
      }
      if (q !== 2) continue;
      if (za > zb) { let s = xa; xa = xb; xb = s; s = za; za = zb; zb = s; }
      for (let j = Math.ceil(za - 0.5); j + 0.5 < zb; j++) {
        let r = c.rows.get(j);
        if (!r) c.rows.set(j, (r = []));
        r.push(xa + ((xb - xa) * (j + 0.5 - za)) / (zb - za));
      }
    }
  }
  const owner = new Int32Array(nx * nz); // 0 = 빈 칸, 그 밖엔 건물 번호
  const list = [null];
  const loose = []; // 단면이 없는 조각 (지붕 판·옥상 설비)
  for (const c of comps.values()) {
    const cells = [];
    for (const [j, r] of c.rows) {
      r.sort((a, b) => a - b);
      for (let q = 0; q + 1 < r.length; q += 2) for (let i = Math.ceil(r[q] - 0.5); i + 0.5 < r[q + 1]; i++) cells.push(i, j);
    }
    c.rows = null;
    if (!cells.length) { loose.push(c); continue; }
    c.cells = cells;
    c.id = list.length;
    list.push(c);
    for (let k = 0; k < cells.length; k += 2) owner[cells[k + 1] * nx + cells[k]] = c.id;
  }
  // 지붕 조각·옥상 설비는 밑에 있는 건물을 따라감
  const riders = (c) => {
    const i = Math.floor(c.sx / c.n - x0), j = Math.floor(c.sz / c.n - z0);
    const o = i >= 0 && j >= 0 && i < nx && j < nz ? list[owner[j * nx + i]] : null;
    if (o && o !== c && c.y0 > o.y1 - 2.5) c.host = o;
  };
  loose.forEach(riders);
  for (let k = 1; k < list.length; k++) riders(list[k]);

  // 5) 겹치는 건물마다 가장 작은 이동을 찾음
  const roadHit = (k, c) => {
    const a = lo[k], b = hi[k];
    return a === a && ((c.y0 <= a + 2 && c.y1 >= a + 1.5) || (c.y0 <= b + 2 && c.y1 >= b + 1.5));
  };
  const cost = (c, s, dx, dz, limit) => {
    const C = c.cells;
    let over = 0, clash = 0;
    for (let q = 0; q < C.length; q += 2) {
      const i = Math.floor(c.cx + (C[q] + 0.5 - c.cx) * s + dx), j = Math.floor(c.cz + (C[q + 1] + 0.5 - c.cz) * s + dz);
      if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
      const k = j * nx + i;
      if (roadHit(k, c) && ++over > limit) return null;
      const o = owner[k];
      if (o && o !== c.id && !list[o].gone) clash++;
    }
    return { over, clash };
  };
  for (let n = 1; n < list.length; n++) {
    const c = list[n];
    if (c.host) continue;
    const foot = c.cells.length / 2;
    let sx = 0, sz = 0, bi0 = Infinity, bi1 = -Infinity, bj0 = Infinity, bj1 = -Infinity;
    for (let q = 0; q < c.cells.length; q += 2) {
      const i = c.cells[q], j = c.cells[q + 1];
      sx += i + 0.5; sz += j + 0.5;
      if (i < bi0) bi0 = i; if (i > bi1) bi1 = i; if (j < bj0) bj0 = j; if (j > bj1) bj1 = j;
    }
    c.cx = sx / foot; c.cz = sz / foot;
    const base = cost(c, 1, 0, 0, Infinity);
    if (base.over < 2) continue;
    // 고가도로·다리 상판이 '건물'로 들어온 것: 바닥이 거의 길과 같은 모양 → 길을 덮은 상자라 지움
    let onRoad = 0;
    for (let q = 0; q < c.cells.length; q += 2) if (lo[c.cells[q + 1] * nx + c.cells[q]] === lo[c.cells[q + 1] * nx + c.cells[q]]) onRoad++;
    if (base.over > foot * 0.55 || (onRoad > foot * 0.6 && base.over > foot * 0.25)) {
      c.gone = true;
      stats.removed++;
      continue;
    }
    const clashOk = base.clash + Math.max(2, foot * 0.04);
    let best = null;
    const small = foot < 2500;
    {
      const maxShift = Math.min(8, Math.max(2, Math.min(bi1 - bi0, bj1 - bj0) * 0.5));
      search: for (const s of [1, 0.93, 0.86, 0.75]) {
        if (s < 1) {
          const r = cost(c, s, 0, 0, 0);
          if (r && r.clash <= clashOk) { best = { s, dx: 0, dz: 0, over: 0 }; break; }
        }
        for (const d of SHIFTS) {
          if (d > maxShift) break;
          let pick = null;
          for (const [ux, uz] of DIRS) {
            const r = cost(c, s, ux * d, uz * d, 0);
            if (r && r.clash <= clashOk && (!pick || r.clash < pick.clash)) pick = { s, dx: ux * d, dz: uz * d, over: 0, clash: r.clash };
          }
          if (pick) { best = pick; break search; }
        }
      }
    }
    if (!best && small && base.over > foot * 0.25) {
      c.gone = true;
      stats.removed++;
      continue;
    }
    if (!best) {
      // 다 못 피하면 가장 덜 겹치는 자리
      let bo = base.over * 0.7;
      for (const s of [1, 0.9, 0.8]) for (const d of [0, 2, 4, 8]) for (const [ux, uz] of d ? DIRS : [[0, 0]]) {
        const r = cost(c, s, ux * d, uz * d, bo);
        if (r && r.over < bo && r.clash <= clashOk) { bo = r.over; best = { s, dx: ux * d, dz: uz * d, over: r.over }; }
      }
      stats.left++;
      c.cut = true;
    }
    if (!best) continue;
    if (best.s < 1) stats.shrunk++; else stats.moved++;
    c.fix = best;
    for (let q = 0; q < c.cells.length; q += 2) {
      const k = c.cells[q + 1] * nx + c.cells[q];
      if (owner[k] === c.id) owner[k] = 0;
    }
    for (let q = 0; q < c.cells.length; q += 2) {
      const i = Math.floor(c.cx + (c.cells[q] + 0.5 - c.cx) * best.s + best.dx), j = Math.floor(c.cz + (c.cells[q + 1] + 0.5 - c.cz) * best.s + best.dz);
      if (i >= 0 && j >= 0 && i < nx && j < nz) owner[j * nx + i] = c.id;
    }
  }

  // 6) 꼭짓점에 적용, 지운 건물의 삼각형은 뺌
  const target = (c) => { let k = 0; while (c.host && k++ < 4) c = c.host; return c; };
  const toLocal = new THREE.Matrix4();
  for (const { m, V, off } of sets) {
    const P = m.geometry.attributes.position, ix = m.geometry.index;
    toLocal.copy(m.matrixWorld).invert().multiply(model.matrixWorld);
    let dirty = false, dropped = false;
    const goneV = new Uint8Array(P.count);
    for (let i = 0; i < P.count; i++) {
      const c = target(comps.get(find(off + i)));
      if (c.gone) { goneV[i] = 1; dropped = true; continue; }
      if (!c.fix) continue;
      const { s, dx, dz } = c.fix, ox = c.cx + x0, oz = c.cz + z0;
      v.set(ox + (V[i * 3] - ox) * s + dx, V[i * 3 + 1], oz + (V[i * 3 + 2] - oz) * s + dz).applyMatrix4(toLocal);
      P.setXYZ(i, v.x, v.y, v.z);
      dirty = true;
    }
    if (dropped) {
      const n = ix ? ix.count : P.count, keep = [], groups = m.geometry.groups.length ? m.geometry.groups.slice() : null, ng = [];
      const run = (from, to) => { for (let t = from; t + 2 < to; t += 3) { const a = ix ? ix.getX(t) : t; if (!goneV[a]) keep.push(a, ix ? ix.getX(t + 1) : t + 1, ix ? ix.getX(t + 2) : t + 2); } };
      if (groups) for (const g of groups) { const st = keep.length; run(g.start, Math.min(n, g.start + g.count)); ng.push([st, keep.length - st, g.materialIndex]); }
      else run(0, n);
      if (keep.length) {
        m.geometry.setIndex(keep);
        if (groups) { m.geometry.clearGroups(); for (const g of ng) m.geometry.addGroup(...g); }
      } else m.visible = false;
    }
    if (dirty) P.needsUpdate = true;
    if (dirty || dropped) { m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); }
  }
  // 7) 못 옮긴 큰 건물(쇼핑몰·주차장·역사) 속으로 들어간 차도 조각은 잘라냄: 벽을 뚫는 길과 차가 안 보이게
  if (stats.left) for (const m of roadMeshes) {
    if (!m.visible || !m.geometry?.attributes?.position) continue;
    const V = readVerts(m, inv, rel, v), ix = m.geometry.index, n = ix ? ix.count : V.length / 3;
    const inside = (x, y, z) => {
      const i = Math.floor(x - x0), j = Math.floor(z - z0);
      const c = i >= 0 && j >= 0 && i < nx && j < nz ? list[owner[j * nx + i]] : null;
      return !!c && !!c.cut && !c.gone && c.y0 <= y + 2 && c.y1 >= y + 1.5;
    };
    const flag = new Uint8Array(Math.floor(n / 3));
    let cut = 0;
    for (let t = 0; t < flag.length; t++) {
      const a = (ix ? ix.getX(t * 3) : t * 3) * 3, b = (ix ? ix.getX(t * 3 + 1) : t * 3 + 1) * 3, c = (ix ? ix.getX(t * 3 + 2) : t * 3 + 2) * 3;
      if (inside(V[a], V[a + 1], V[a + 2]) && inside(V[b], V[b + 1], V[b + 2]) && inside(V[c], V[c + 1], V[c + 2]) &&
        inside((V[a] + V[b] + V[c]) / 3, (V[a + 1] + V[b + 1] + V[c + 1]) / 3, (V[a + 2] + V[b + 2] + V[c + 2]) / 3)) { flag[t] = 1; cut++; }
    }
    if (!cut) continue;
    stats.cutRoad += cut;
    const groups = m.geometry.groups.length ? m.geometry.groups.slice() : [{ start: 0, count: n, materialIndex: 0 }];
    const keep = [], ng = [];
    for (const g of groups) {
      const st = keep.length;
      for (let t = Math.floor(g.start / 3); t < Math.min(flag.length, Math.floor((g.start + g.count) / 3)); t++) {
        if (!flag[t]) for (let k = 0; k < 3; k++) keep.push(ix ? ix.getX(t * 3 + k) : t * 3 + k);
      }
      ng.push([st, keep.length - st, g.materialIndex]);
    }
    if (!keep.length) { m.visible = false; continue; }
    const grouped = m.geometry.groups.length > 0;
    m.geometry.setIndex(keep);
    m.geometry.clearGroups();
    if (grouped) for (const g of ng) m.geometry.addGroup(...g);
  }
  stats.inBuilding = (x, z, y0, y1) => {
    const i = Math.floor(x - x0), j = Math.floor(z - z0);
    if (i < 0 || j < 0 || i >= nx || j >= nz) return false;
    const c = list[owner[j * nx + i]];
    return !!c && !c.gone && y1 >= c.y0 && y0 <= c.y1;
  };
  return stats;
}

const matNames = (o) => [o.material].flat().map((m) => m?.name || '');

/** 도시 모델에서 차도·건물·지붕 메시를 골라 구획을 정리함. 골목을 뺀 뒤(tidyStreets), 빈 블록을 채우기 전에 한 번 부름 */
export function settleBuildings(model) {
  if (!model || model.userData.blocksSettled) return null;
  model.userData.blocksSettled = true;
  try {
    const roads = [], bldgs = [], roofs = [];
    model.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry?.getAttribute('position')) return;
      for (let p = o; p && p !== model.parent; p = p.parent) if (!p.visible) return;
      // 재질이 여럿인 건물 메시는 GLTFLoader 가 '_Bldgs_Mesh_3' 처럼 쪼갬 → '_Bldgs\b' 로는 못 잡음
      if (/_Bldgs?(?![a-z])/i.test(o.name)) bldgs.push(o);
      else if (/_Roofs(?![a-z])/i.test(o.name)) roofs.push(o);
      else if (matNames(o).some((n) => /^(RoadAsphalt|RoadAsphalt_Pave|BridgeDeck)$/.test(n)) || /^BusanCore(Local)?_Roads|OuterRoads/.test(o.name)) roads.push(o);
    });
    const { inBuilding, ...stats } = resolveBuildingRoadConflicts(model, roads, bldgs, roofs);
    return (model.userData.blocks = stats);
  } catch (e) {
    console.warn('[city-blocks]', e);
    return null;
  }
}
