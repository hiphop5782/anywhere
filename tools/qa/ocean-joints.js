// 바다 생물 이음매 점검: 지느러미·다리·꼬리가 움직이는 동안에도 몸에 박혀 있는지 잼
//   http://localhost:<port>/tools/qa/ocean-joints.html           → 전 생물 표 (window.audit)
//   …/ocean-joints.html?show=manatee&t=1.2&view=side|top|front|low&zoom=1  → 한 마리 크게 보기
// 모델을 '이어진 덩어리'(같은 자리 꼭짓점끼리 묶음)로 나누고, 덩어리마다 다른 덩어리 속에 들어간 꼭짓점이 있는지 셈.
import * as THREE from 'three';
const src = await (await fetch('/src/ocean.js')).text();
const v = src.match(/ocean-models\.js(\?v=\d+)/)[1];
const M = await import(`/src/ocean-models.js${v}`);
const log = document.getElementById('log');
const q = new URLSearchParams(location.search);
const ids = Object.keys(M.CREATURE_BUILDERS);
await M.loadCreatureModels();
await M.loadSiteModels(ids);

const fakeMotion = () => ({ beat: { value: 0 }, effort: { value: 1 }, bend: { value: 0 } });
function make(id) {
  const model = M.CREATURE_BUILDERS[id]();
  model.motion = fakeMotion();
  return model;
}
// ocean-models.js 셰이더의 헤엄 물결(기본 방식)과 같은 식
function swim(p, fx, t, bend) {
  if (!fx?.swim) return;
  const phase = fx.phase || 0;
  const L = fx.swimLen || 1;
  const z = p.z;
  const k = Math.min(1.05, Math.max(0, z / L + 0.5));
  const w = Math.sin(t * (fx.swimFreq || 8) * 0.78 - k * 4.8 + phase) * fx.swim * (0.07 - 0.32 * k + 0.95 * k * k);
  p.x -= (0.5 * bend * z * z) / L;
  if (fx.swimAxis === 'y') p.y += w;
  else p.x += w;
}
// 메시마다 이어진 덩어리로 나눔 (재질이 달라 메시가 갈라져도 같은 부모면 합침)
function islands(root) {
  const byParent = new Map();
  root.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    if (!byParent.has(o.parent)) byParent.set(o.parent, []);
    byParent.get(o.parent).push(o);
  });
  const out = [];
  for (const [parent, meshes] of byParent) {
    const key = new Map();
    const up = [];
    const find = (a) => {
      while (up[a] !== a) a = up[a] = up[up[a]];
      return a;
    };
    const verts = [];
    const tris = [];
    for (const m of meshes) {
      const pos = m.geometry.attributes.position;
      const map = [];
      for (let i = 0; i < pos.count; i++) {
        const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((x) => Math.round(x * 5000)).join();
        if (!key.has(k)) {
          key.set(k, verts.length);
          up.push(verts.length);
          verts.push({ m, i });
        }
        map.push(key.get(k));
      }
      const ix = m.geometry.index;
      const n = ix ? ix.count : pos.count;
      for (let i = 0; i < n; i += 3) {
        const t = [0, 1, 2].map((j) => map[ix ? ix.getX(i + j) : i + j]);
        if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
        up[find(t[0])] = find(t[1]);
        up[find(t[1])] = find(t[2]);
        tris.push([t, m.material.name]);
      }
    }
    const groups = new Map();
    for (const [t, mat] of tris) {
      const r = find(t[0]);
      if (!groups.has(r)) groups.set(r, { parent: parent.name, mats: new Set(), v: new Map(), tri: [] });
      const g = groups.get(r);
      g.mats.add(mat);
      g.tri.push(...t.map((a) => (g.v.has(a) ? g.v.get(a) : (g.v.set(a, g.v.size), g.v.size - 1))));
    }
    for (const g of groups.values()) out.push({ parent: g.parent, mat: [...g.mats].join('+'), src: [...g.v.keys()].map((a) => verts[a]), tri: g.tri });
  }
  return out;
}
const p = new THREE.Vector3();
function pose(isl, t, bend) {
  isl.P = new Float64Array(isl.src.length * 3);
  isl.src.forEach(({ m, i }, k) => {
    p.fromBufferAttribute(m.geometry.attributes.position, i);
    swim(p, m.userData.fx, t, bend);
    p.applyMatrix4(m.matrixWorld).toArray(isl.P, k * 3);
  });
  const b = (isl.box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  for (let i = 0; i < isl.P.length; i++) {
    b[i % 3] = Math.min(b[i % 3], isl.P[i]);
    b[(i % 3) + 3] = Math.max(b[(i % 3) + 3], isl.P[i]);
  }
}
// 점이 덩어리 속인가: 비스듬한 광선이 면을 지난 횟수가 홀수
const D = [0.8017, 0.5345, 0.2673];
function inside(isl, x, y, z) {
  const b = isl.box;
  if (x < b[0] || y < b[1] || z < b[2] || x > b[3] || y > b[4] || z > b[5]) return false;
  const { P, tri } = isl;
  let n = 0;
  for (let i = 0; i < tri.length; i += 3) {
    const a = tri[i] * 3, c = tri[i + 1] * 3, d = tri[i + 2] * 3;
    const e1 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const e2 = [P[d] - P[a], P[d + 1] - P[a + 1], P[d + 2] - P[a + 2]];
    const h = [D[1] * e2[2] - D[2] * e2[1], D[2] * e2[0] - D[0] * e2[2], D[0] * e2[1] - D[1] * e2[0]];
    const det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
    if (Math.abs(det) < 1e-14) continue;
    const s = [x - P[a], y - P[a + 1], z - P[a + 2]];
    const u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det;
    if (u < 0 || u > 1) continue;
    const r = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
    const w = (D[0] * r[0] + D[1] * r[1] + D[2] * r[2]) / det;
    if (w < 0 || u + w > 1) continue;
    if ((e2[0] * r[0] + e2[1] * r[1] + e2[2] * r[2]) / det > 0) n++;
  }
  return n % 2 === 1;
}
function gap(a, b) {
  let g = Infinity;
  for (let i = 0; i < a.P.length; i += 3)
    for (let j = 0; j < b.P.length; j += 3) g = Math.min(g, (a.P[i] - b.P[j]) ** 2 + (a.P[i + 1] - b.P[j + 1]) ** 2 + (a.P[i + 2] - b.P[j + 2]) ** 2);
  return Math.sqrt(g);
}
function audit(id, times = [0, 0.6, 1.3, 2.1, 3.2, 4.4], bends = [0]) {
  const model = make(id);
  // 무리로 다니는 친구는 첫 마리만
  const isl = islands(model.group);
  const rows = new Map();
  for (const t of times)
    for (const bend of bends) {
      model.motion.beat.value = t;
      model.motion.bend.value = bend;
      model.animate(t);
      model.group.updateMatrixWorld(true);
      for (const s of isl) pose(s, t, bend);
      const big = isl.reduce((a, b) => (Math.hypot(...[0, 1, 2].map((i) => a.box[i + 3] - a.box[i])) > Math.hypot(...[0, 1, 2].map((i) => b.box[i + 3] - b.box[i])) ? a : b));
      const len = Math.max(...[0, 1, 2].map((i) => big.box[i + 3] - big.box[i]));
      isl.forEach((s, k) => {
        const size = Math.max(...[0, 1, 2].map((i) => s.box[i + 3] - s.box[i]));
        if (s === big || size < len * 0.03 || /iris|pupil|lid|whisker/.test(s.mat)) return;
        let c = 0;
        const n = s.P.length / 3;
        for (let i = 0; i < s.P.length; i += 3) if (isl.some((o) => o !== s && inside(o, s.P[i], s.P[i + 1], s.P[i + 2]))) c++;
        const r = rows.get(k) || { part: `${s.parent || '-'}/${s.mat}`, at: [0, 1, 2].map((i) => +((s.box[i] + s.box[i + 3]) / 2).toFixed(2)).join(), size: +size.toFixed(3), verts: n, min: 1, gap: 0 };
        r.min = Math.min(r.min, c / n);
        if (!c) r.gap = Math.max(r.gap, Math.min(...isl.filter((o) => o !== s && o.P.length > 60).map((o) => gap(s, o))));
        rows.set(k, r);
      });
    }
  M.disposeObject(model.group);
  return [...rows.values()].map((r) => ({ ...r, min: +(r.min * 100).toFixed(1), gap: +(r.gap * 1000).toFixed(1) }));
}
window.audit = audit;
window.ids = ids;
window.auditAll = async (list = ids) => {
  const out = {};
  for (const id of list) {
    log.textContent = id;
    await new Promise((r) => setTimeout(r));
    try {
      out[id] = audit(id);
    } catch (e) {
      out[id] = String(e);
    }
  }
  log.textContent = 'done';
  return (window.result = out);
};

// ---------- 눈으로 보기 ----------
let renderer;
const VIEWS = { side: [1, 0.05, 0], top: [0, 1, 0.001], front: [0.25, 0.1, -1], low: [0.75, -0.55, -0.6], high: [0.75, 0.6, -0.6], back: [0.6, 0.3, 1] };
function draw(id, t, view, zoom, W, H, target, bend = 0) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#5d93ab');
  scene.add(new THREE.HemisphereLight('#ffffff', '#7a93a0', 2.2));
  const sun = new THREE.DirectionalLight('#fff', 2);
  sun.position.set(2, 5, -1);
  scene.add(sun);
  const model = make(id);
  model.motion.beat.value = t;
  model.motion.bend.value = bend;
  model.animate(t);
  const shared = { uTime: { value: t }, uCaustic: { value: 0 } };
  model.group.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) M.patchOceanMaterial(m, shared, { ...o.userData.fx, motion: model.motion });
  });
  scene.add(model.group);
  model.group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model.group);
  const c = target ? new THREE.Vector3(...target) : box.getCenter(new THREE.Vector3());
  const r = box.getSize(new THREE.Vector3()).length() / 2 / zoom;
  const cam = new THREE.PerspectiveCamera(30, W / H, r * 0.02, r * 60);
  cam.position.copy(c).addScaledVector(new THREE.Vector3(...VIEWS[view]).normalize(), (r / Math.sin(0.26)) * 0.9);
  cam.lookAt(c);
  renderer.render(scene, cam);
  M.disposeObject(model.group);
}
// 여러 마리를 한 장에: sheet([['manatee', 1.2, 'low', 2, [x,y,z]], …], 열 수)
window.sheet = (list, cols = 4, W = 320, H = 240) => {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    document.body.appendChild(renderer.domElement);
  }
  log.style.display = 'none';
  const rows = Math.ceil(list.length / cols);
  renderer.setPixelRatio(1);
  renderer.setSize(W * cols, H * rows);
  renderer.setScissorTest(true);
  document.querySelectorAll('.cap').forEach((e) => e.remove());
  list.forEach(([id, t = 0, view = 'low', zoom = 1, target, bend], i) => {
    const x = (i % cols) * W;
    const y = Math.floor(i / cols) * H;
    renderer.setViewport(x, H * (rows - 1) - y, W, H);
    renderer.setScissor(x, H * (rows - 1) - y, W, H);
    draw(id, t, view, zoom, W, H, target, bend);
    const cap = document.createElement('div');
    cap.className = 'cap';
    cap.textContent = `${id} ${view} t=${t}`;
    cap.style.cssText = `position:absolute;left:${x + 4}px;top:${y + 2}px;font:12px sans-serif`;
    document.body.appendChild(cap);
  });
};
window.ready = true;
log.textContent = `${ids.length} ready`;
if (q.get('show')) window.sheet([[q.get('show'), +(q.get('t') || 0), q.get('view') || 'low', +(q.get('zoom') || 1)]], 1, innerWidth, innerHeight);
