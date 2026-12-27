// 서울 도로망 (클로드): tools/seoul/roads 에서 지도 중심선으로 구운 노면·차선·연석·인도·고가를 청크에 끼워 넣음.
// 원본 GLB 의 도로 띠는 (1) 청크 경계선을 따라 가짜 직선 도로가 생기고 (2) 골목·진입로까지 다 있고 (3) 상하행·교차로가 겹쳐
// 차선이 어긋났음 → 불러온 사본에서 도로 메시의 모양만 새것으로 바꿈. GLB 파일은 그대로.
import * as THREE from 'three';
import { cutTriangles } from './landmark-overlays.js?v=320';

const DIR = './src/assets/roads/';
const VER = 6;
const LITE = typeof location !== 'undefined' && /(?:\?|&)lite=1/.test(location.search);
const cache = new Map();

function load(id) {
  if (!cache.has(id)) {
    const p = fetch(`${DIR}${id}.bin?v=${VER}`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status}`))))
      .catch((e) => {
        cache.delete(id);
        console.warn('[seoul-roads]', id, e);
        return null;
      });
    cache.set(id, p);
  }
  return cache.get(id);
}

// 띠 묶음 → BufferGeometry (좌표는 1cm 정수 차분)
function decode(buf) {
  const hl = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  const D = new Int16Array(buf, 4 + hl);
  const out = {};
  for (const [g, [off, len, nv, ni]] of Object.entries(head)) {
    const P = new Float32Array(nv * 3);
    const I = new Uint32Array(ni);
    let q = off, v = 0, w = 0;
    const last = [0, 0, 0];
    const end = off + len;
    while (q < end) {
      const cols = D[q++], rows = D[q++], base = v;
      for (let k = cols * rows; k > 0; k--, v++) {
        for (let a = 0; a < 3; a++) {
          let d = D[q++];
          if (d === -32768) {
            d = (D[q] << 16) | (D[q + 1] & 0xffff);
            q += 2;
          }
          last[a] += d;
          P[v * 3 + a] = last[a] / 100;
        }
      }
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const a = base + r * cols + c, b = a + cols;
          I[w++] = a; I[w++] = a + 1; I[w++] = b + 1;
          I[w++] = a; I[w++] = b + 1; I[w++] = b;
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setIndex(new THREE.BufferAttribute(I, 1));
    geo.computeVertexNormals();
    out[g] = geo;
  }
  return out;
}

let M = null;
function mats() {
  if (M) return M;
  const std = (name, color, roughness, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
    m.name = name;
    return m;
  };
  const paint = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 };
  M = {
    line: std('RoadLineDetail', 0xb9bbb5, 0.78, paint),
    yellow: std('RoadCenterLineDetail', 0xc79a30, 0.78, paint),
    curb: std('RoadCurbDetail', 0x7d7f82, 0.94, { flatShading: true }),
    walk: std('RoadSidewalkDetail', 0x968f83, 0.95, { flatShading: true }),
    deck: std('RoadDeckConcrete', 0x86867f, 0.9, { flatShading: true })
  };
  return M;
}

function details(geos) {
  const g = [];
  for (const k of ['line', 'yellow', 'curb', 'walk', 'deck']) {
    if (!geos[k] || (LITE && (k === 'curb' || k === 'walk'))) continue;
    const m = new THREE.Mesh(geos[k], mats()[k]);
    m.name = `SeoulRoad_${k}`;
    m.receiveShadow = true;
    m.castShadow = k === 'deck' && !LITE;
    g.push(m);
  }
  return g;
}

// 도로·인도가 덮은 자리 (1.5m 칸, 높이 포함). 고가 아래 산책로는 남도록 높이도 봄
function cover(geos, box) {
  const C = 1.5, x0 = box.min.x, z0 = box.min.z;
  const W = Math.ceil((box.max.x - x0) / C) + 1, H = Math.ceil((box.max.z - z0) / C) + 1;
  const G = new Float32Array(W * H).fill(1e6);
  for (const g of geos) {
    if (!g) continue;
    const P = g.getAttribute('position').array, I = g.getIndex().array;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ax = (P[a] - x0) / C, az = (P[a + 2] - z0) / C, bx = (P[b] - x0) / C, bz = (P[b + 2] - z0) / C, cx = (P[c] - x0) / C, cz = (P[c + 2] - z0) / C;
      const D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (Math.abs(D) < 1e-6) continue;
      const i0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), i1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx)));
      const j0 = Math.max(0, Math.floor(Math.min(az, bz, cz))), j1 = Math.min(H - 1, Math.floor(Math.max(az, bz, cz)));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = i + 0.5, pz = j + 0.5;
        const u = ((px - ax) * (cz - az) - (cx - ax) * (pz - az)) / D, v = ((bx - ax) * (pz - az) - (px - ax) * (bz - az)) / D;
        if (u < -0.05 || v < -0.05 || u + v > 1.05) continue;
        G[j * W + i] = P[a + 1] + u * (P[b + 1] - P[a + 1]) + v * (P[c + 1] - P[a + 1]);
      }
    }
  }
  return (x, y, z) => {
    const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C);
    return i >= 0 && j >= 0 && i < W && j < H && Math.abs(G[j * W + i] - y) < 3;
  };
}

// 노면을 뚫고 나온 땅: 구울 때 정해 둔 지형 꼭짓점을 노면 아래로 내림
function lowerTerrain(model, cut) {
  const P = cut.getAttribute('position').array;
  const map = new Map();
  const key = (x, z) => Math.round(x * 20) * 4194304 + Math.round(z * 20);
  for (let i = 0; i < P.length; i += 3) map.set(key(P[i], P[i + 2]), P[i + 1]);
  model.traverse((o) => {
    if (!o.isMesh || !/Terrain/.test(o.name || '')) return;
    const pos = o.geometry.getAttribute('position');
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      const y = map.get(key(pos.getX(i), pos.getZ(i)));
      if (y !== undefined && pos.getY(i) > y) {
        pos.setY(i, y);
        n++;
      }
    }
    if (!n) return;
    pos.needsUpdate = true;
    o.geometry.computeVertexNormals();
  });
}

const matName = (o) => (Array.isArray(o.material) ? o.material[0] : o.material)?.name || '';

function apply(model, buf) {
  const geos = decode(buf);
  if (geos.cut) lowerTerrain(model, geos.cut);
  const roads = [];
  const bridges = [];
  const trails = [];
  const box = new THREE.Box3();
  model.traverse((o) => {
    if (!o.isMesh) return;
    const nm = o.name || '';
    if (/Road/.test(nm) && matName(o) === 'RoadAsphalt') roads.push(o);
    else if (/Bridges/.test(nm) && matName(o) === 'BridgeDeck') bridges.push(o);
    else if (/Trail/.test(nm)) trails.push(o);
    else if (/Terrain/.test(nm)) {
      o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox);
    }
  });
  const host = roads[0];
  if (!host || !geos.road) return;
  for (const o of roads) o.geometry.dispose();
  host.geometry = geos.road;
  host.castShadow = false;
  for (const o of roads.slice(1)) o.removeFromParent();
  const parts = details(geos);
  for (const m of parts) host.add(m);
  for (const [i, o] of bridges.entries()) {
    o.geometry.dispose();
    if (i === 0 && geos.bridge) o.geometry = geos.bridge;
    else o.removeFromParent();
  }
  // 산책로·주차장 띠: 청크 경계선에 붙어 버린 가짜 줄, 차도·인도 위로 올라온 조각을 지움
  if (trails.length && !box.isEmpty()) {
    const edge = (x, z) => Math.min(x - box.min.x, box.max.x - x, z - box.min.z, box.max.z - z);
    const over = cover([geos.road, geos.walk], box);
    cutTriangles(model, /Trail|_Parking$|ParkingLines|ParkLines/, (x, y, z) => edge(x, z) < 1.4 || over(x, y, z));
  }
  // 옛 가짜 다리가 남긴 교각 상자(_Landmarks 화강석)
  if (geos.pier) {
    const P = geos.pier.getAttribute('position').array;
    cutTriangles(model, /_Landmarks/, (x, y, z) => {
      for (let i = 0; i < P.length; i += 3) if (Math.abs(x - P[i]) < 3.1 && Math.abs(z - P[i + 2]) < 3.1 && y < P[i + 1] + 0.1) return true;
      return false;
    });
  }
  model.userData.roadDetail = true; // 옛 차선 덧그리기(seoul-road-detail) 생략
  // 광화문·숭례문처럼 직접 다시 그리는 구역에서는 차선·연석을 뺌 (덧씌우기가 끝난 뒤)
  setTimeout(() => {
    const lane = host.userData.noLaneZone, det = host.userData.noDetailZone;
    if ((!lane && !det) || !model.parent) return;
    const has = (f, x, z) => !!f && f(x, z);
    cutTriangles(model, /SeoulRoad_(line|yellow)/, (x, _y, z) => has(lane, x, z) || has(det, x, z));
    cutTriangles(model, /SeoulRoad_(curb|walk)|_Trails$/, (x, _y, z) => has(det, x, z));
  }, 300);
}

/** 청크 GLB 를 받는 콜백을 감쌈: 도로 자료를 먼저 끼워 넣은 뒤 원래 일을 함 */
export function withSeoulRoads(id, onLoad) {
  const p = load(id);
  return (gltf) => {
    p.then((buf) => {
      cache.delete(id);
      if (buf) {
        try {
          apply(gltf.scene, buf);
        } catch (e) {
          console.warn('[seoul-roads]', id, e);
        }
      }
      onLoad(gltf);
    });
  };
}

// ── 전용 한강 다리 GLB: 곧은 상판을 실제 길 모양으로 옆으로 밀고, 길과 안 이어지는 양끝·옛 차선을 지움.
//    다리 노면과 강 위 고가는 청크와 상관없이 늘 보이게 han.bin 으로 따로 둠 (청크가 안 떠도 차가 물 위를 달리지 않게)
export function withHanBridges(onLoad) {
  const p = load('han');
  const q = fetch(`${DIR}han-bridges.json?v=${VER}`).then((r) => r.json()).catch(() => null);
  return (gltf) => {
    Promise.all([p, q]).then(([buf, meta]) => {
      if (buf && meta) {
        try {
          warp(gltf.scene, meta.bridges);
          const geos = decode(buf);
          const mat = new THREE.MeshStandardMaterial({ color: 0x3b3d41, roughness: 0.8, metalness: 0 });
          mat.name = 'RoadAsphalt';
          const road = new THREE.Mesh(geos.road, mat);
          road.name = 'SeoulRiver_Roads';
          for (const m of details(geos)) road.add(m);
          gltf.scene.add(road);
        } catch (e) {
          console.warn('[seoul-roads] han', e);
        }
      }
      onLoad(gltf);
    });
  };
}

// 양 끝 점만 있는 긴 판은 휘지 않으므로 20m 아래로 쪼갬. 가장 긴 변의 가운데를 나누니 맞닿은 면끼리 틈이 안 생김
function subdivide(geo, need) {
  const names = Object.keys(geo.attributes);
  const src = names.map((n) => geo.attributes[n]);
  const data = src.map((a) => {
    const out = [];
    for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) out.push(a.getComponent(i, c));
    return out;
  });
  const pi = names.indexOf('position'), P = data[pi];
  const idx = geo.getIndex(), out = [], mids = new Map();
  let count = src[pi].count;
  const len2 = (a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2;
  const mid = (a, b) => {
    const k = a < b ? a * 16777216 + b : b * 16777216 + a;
    let m = mids.get(k);
    if (m === undefined) {
      m = count++;
      src.forEach((at, q) => { for (let c = 0; c < at.itemSize; c++) data[q].push((data[q][a * at.itemSize + c] + data[q][b * at.itemSize + c]) / 2); });
      mids.set(k, m);
    }
    return m;
  };
  const stack = [];
  for (let i = 0; i < idx.count; i += 3) {
    const t = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)];
    if (!need(P[t[0] * 3], P[t[0] * 3 + 2])) { out.push(...t); continue; }
    stack.push(t);
    while (stack.length) {
      const [a, b, c] = stack.pop();
      const ab = len2(a, b), bc = len2(b, c), ca = len2(c, a), m = Math.max(ab, bc, ca);
      if (m <= 400) { out.push(a, b, c); continue; }
      if (m === ab) { const d = mid(a, b); stack.push([a, d, c], [d, b, c]); }
      else if (m === bc) { const d = mid(b, c); stack.push([a, b, d], [a, d, c]); }
      else { const d = mid(c, a); stack.push([a, b, d], [d, b, c]); }
    }
  }
  names.forEach((n, q) => geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array(data[q]), src[q].itemSize)));
  geo.setIndex(out);
}

function warp(scene, bridges) {
  const B = bridges.map((h) => {
    const dx = h.b[0] - h.a[0], dz = h.b[1] - h.a[1], L = Math.hypot(dx, dz);
    return { ...h, L, ux: dx / L, uz: dz / L, bend: h.off ? Math.max(...h.off) - Math.min(...h.off) : 0 };
  });
  // 잠수교(낮은 상판)는 바로 위 반포대교와 같은 모양으로
  const at = (x, y, z) => {
    let best = null, bd = 140;
    for (const h of B) {
      const s = (x - h.a[0]) * h.ux + (z - h.a[1]) * h.uz, o = -(x - h.a[0]) * h.uz + (z - h.a[1]) * h.ux;
      const over = Math.max(0, -s, s - h.L);
      const d = Math.max(0, Math.abs(o) - h.half) + over + (h.off ? 0 : 6);
      if (d < bd) {
        bd = d;
        best = { h, s };
      }
    }
    return best;
  };
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.geometry.getAttribute('position') || !o.geometry.getIndex()) return;
    // 도로가 1.5m 넘게 휘는 다리만 쪼갬
    subdivide(o.geometry, (x, z) => { const f = at(x, 0, z); return f?.h.off && f.h.bend > 1.5; });
    const pos = o.geometry.getAttribute('position');
    const idx = o.geometry.getIndex();
    const paint = /BridgeAsphalt|BridgeMarking/.test(matName(o));
    const P = new Float32Array(pos.count * 3);
    const bad = new Uint8Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
      const f = at(x, y, z);
      if (!f || !f.h.off) continue;
      const { h, s } = f;
      const u = Math.max(0, Math.min(h.off.length - 1.001, s / 10)), k = Math.floor(u);
      const d = h.off[k] + (h.off[k + 1] - h.off[k]) * (u - k);
      P[i * 3] = x - h.uz * d;
      P[i * 3 + 2] = z + h.ux * d;
      if (s < h.s0 - 4 || s > h.s1 + 4) bad[i] = 1;
      if (paint) bad[i] = 1;
    }
    const keep = [];
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
      if (bad[a] + bad[b] + bad[c] < 2) keep.push(a, b, c);
    }
    o.geometry.setAttribute('position', new THREE.BufferAttribute(P, 3));
    o.geometry.setIndex(keep);
    o.geometry.computeBoundingSphere();
    o.geometry.computeBoundingBox();
  });
}
