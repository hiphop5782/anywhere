import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import * as DECOR from '/src/ocean-decor.js';
import { createSaturnTexture, createSaturnRingTexture } from '/src/textures.js';

const loader = new GLTFLoader();
const draco = new DRACOLoader();
draco.setDecoderPath('/src/assets/draco/');
loader.setDRACOLoader(draco);
const load = async (n) => (await loader.loadAsync(`/src/assets/models/${n}.glb`)).scene;

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const span = (a, b) => a + rnd() * (b - a);
const pick = (list) => list[Math.floor(rnd() * list.length)];

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setClearColor(0, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// 두 배로 그린 뒤 줄여서 가는 철골도 매끈하게
function shoot(scene, camera, w, h, q = 0.86) {
  renderer.setPixelRatio(1);
  renderer.setSize(w * 2, h * 2);
  renderer.render(scene, camera);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(renderer.domElement, 0, 0, w, h);
  return c.toDataURL('image/webp', q);
}

function light(scene, { sun, sunI, sky, ground, hemi, from }) {
  const d = new THREE.DirectionalLight(sun, sunI);
  d.position.set(...from);
  d.castShadow = true;
  d.shadow.mapSize.set(4096, 4096);
  Object.assign(d.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.1, far: 60 });
  d.shadow.normalBias = 0.02;
  const h = new THREE.HemisphereLight(sky, ground, hemi);
  scene.add(d, h);
  return () => scene.remove(d, h);
}

// ---------- 섬 ----------
const wob = (a, y) => 1 + Math.sin(a * 3 + 1.2) * 0.05 + Math.sin(a * 5 + y * 1.3) * 0.045 + Math.sin(a * 11 - y * 2.1) * 0.03 + Math.sin(a * 23 + y * 5) * 0.012;
const RX = 5.5;
const RZ = 2.5;
const topY = (k) => 0.62 * (1 - k ** 2.6) + 0.04; // k: 가운데 0 → 물가 1
function groundY(x, z) {
  const k = Math.min(1, Math.hypot(x / RX, z / RZ));
  return topY(k) + 0.75 * Math.exp(-(((x - 2.05) / 0.75) ** 2) - ((z + 0.4) / 0.9) ** 2); // 남산
}
function island() {
  const A = 220;
  const rows = [];
  for (let i = 0; i <= 26; i++) rows.push({ k: i / 26, y: null });
  for (let i = 1; i <= 60; i++) {
    const t = i / 60;
    rows.push({ k: (1.02 + 0.1 * Math.sin(t * 9)) * (1 - t ** 1.7 * 0.8), y: 0.04 - t * 4.3 });
  }
  const pos = [];
  const col = [];
  const idx = [];
  const c = new THREE.Color();
  rows.forEach((r, i) => {
    for (let j = 0; j <= A; j++) {
      const a = (j / A) * Math.PI * 2;
      const w = wob(a, r.y ?? 0) * (r.y === null ? 1 : 1 + (Math.sin(a * 37 + r.y * 13) * 0.012 + Math.sin(a * 17 - r.y * 9) * 0.02));
      const x = Math.cos(a) * r.k * RX * w;
      const z = Math.sin(a) * r.k * RZ * w;
      const y = r.y ?? groundY(Math.cos(a) * r.k * RX, Math.sin(a) * r.k * RZ);
      pos.push(x, y, z);
      if (r.y !== null) c.set(r.y > -0.45 ? '#d9c49a' : '#9c8f7c').offsetHSL(0, 0, Math.sin(a * 29 + r.y * 7) * 0.03);
      else c.set(r.k > 0.93 ? '#ecd9ab' : '#6d9c4a').offsetHSL(0, 0, Math.sin(a * 13 + r.k * 20) * 0.015);
      col.push(c.r, c.g, c.b);
      if (i && j) {
        const p = i * (A + 1) + j;
        idx.push(p - A - 2, p, p - 1, p - A - 2, p - A - 1, p);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  m.receiveShadow = m.castShadow = true;
  return m;
}

// 도시 모형에서 랜드마크만 꺼내 h 높이로 세움
async function landmark(name, keep, h, x, z, ry = 0, sink = 0) {
  const src = await load(name);
  src.updateMatrixWorld(true);
  const g = new THREE.Group();
  src.traverse((o) => {
    if (!o.isMesh) return;
    let hit = false;
    for (let p = o; p; p = p.parent) hit ||= keep.test(p.name);
    if (!hit) return;
    const m = new THREE.Mesh(o.geometry, o.material);
    m.applyMatrix4(o.matrixWorld);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  });
  const box = new THREE.Box3().setFromObject(g);
  const s = h / (box.max.y - box.min.y);
  const mid = box.getCenter(new THREE.Vector3());
  g.children.forEach((m) => m.position.sub(new THREE.Vector3(mid.x, box.min.y, mid.z)));
  const holder = new THREE.Group();
  holder.add(g);
  holder.scale.setScalar(s);
  holder.rotation.y = ry;
  holder.position.set(x, groundY(x, z) - 0.03 - sink, z);
  return holder;
}

// 에펠탑: 모형의 통짜 기둥 대신 철골을 하나하나 엮음
function eiffel(h, x, z, ry) {
  const mat = new THREE.MeshStandardMaterial({ color: '#c58a4e', roughness: 0.6 });
  const up = new THREE.Vector3(0, 1, 0);
  const g = new THREE.Group();
  const bar = (a, b, r) => {
    const d = b.clone().sub(a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(up, d.normalize());
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  const half = (t) => 0.021 + 0.18 * Math.exp(-t * 4.1) - 0.003 * t; // 바깥 반폭 (높이 1 기준)
  const inner = (t) => (t < 0.36 ? half(t) * (0.42 - t * 0.35) : 0); // 다리 안쪽 (0 이면 한 몸)
  const N = 26;
  for (let q = 0; q < 4; q++) {
    const sx = q & 1 ? 1 : -1;
    const sz = q & 2 ? 1 : -1;
    const at = (i, a, b) => {
      const t = (i / N) * 0.9;
      const o = half(t);
      const n = inner(t);
      return new THREE.Vector3(sx * (a ? o : n), t, sz * (b ? o : n)).multiplyScalar(h);
    };
    for (let i = 0; i < N; i++) {
      const legs = i < 10;
      const ring = legs ? [[1, 1], [1, 0], [0, 0], [0, 1]] : [[0, 1], [1, 1], [1, 0]];
      const thick = (0.0036 - 0.0016 * (i / N)) * h;
      ring.forEach(([a, b], k) => {
        if (legs || (a && b)) bar(at(i, a, b), at(i + 1, a, b), thick);
        const nx = ring[(k + 1) % ring.length];
        if (!legs && k === ring.length - 1) return;
        bar(at(i, a, b), at(i + 1, ...nx), thick * 0.5);
        bar(at(i, ...nx), at(i + 1, a, b), thick * 0.5);
        bar(at(i + 1, a, b), at(i + 1, ...nx), thick * 0.5);
      });
    }
  }
  const deck = (t, w, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w * h, d * h, w * h), new THREE.MeshStandardMaterial({ color: '#e0ab68', roughness: 0.6 }));
    m.position.y = t * h;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  deck(0.19, 0.2, 0.016);
  deck(0.37, 0.115, 0.014);
  deck(0.9, 0.056, 0.02);
  bar(new THREE.Vector3(0, 0.9 * h, 0), new THREE.Vector3(0, h, 0), 0.004 * h);
  for (let s = 0; s < 4; s++) {
    const R = 0.115; // 다리 사이 아치
    for (let k = 0; k < 14; k++) {
      const p = [k, k + 1].map((v) => {
        const a = (v / 14) * Math.PI;
        return new THREE.Vector3(Math.cos(a) * R, 0.055 + Math.sin(a) * 0.105, 0.145 - Math.sin(a) * 0.035).multiplyScalar(h).applyAxisAngle(up, (s * Math.PI) / 2);
      });
      bar(...p, 0.0026 * h);
    }
  }
  g.rotation.y = ry;
  g.position.set(x, groundY(x, z) - 0.03, z);
  return g;
}

function town(scene) {
  const add = (geo, color, x, y, z, extra = {}) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra }));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const taken = [[0, 0, 0.75], [-1.95, -0.3, 0.55], [2.05, -0.4, 0.45], [-3.75, 0.2, 0.8], [4.25, 0.3, 0.4], [-2.95, 0.1, 0.25], [3.15, -0.1, 0.3]];
  const free = (x, z, r) => Math.hypot(x / RX, z / RZ) < 0.86 && taken.every(([a, b, c]) => Math.hypot(x - a, z - b) > c + r);
  for (let i = 0, n = 0; i < 900 && n < 62; i++) {
    const x = span(-4.9, 4.9);
    const z = span(-1.9, 1.7);
    if (!free(x, z, 0.16)) continue;
    n++;
    taken.push([x, z, 0.15]);
    const w = span(0.2, 0.32);
    const h = z < -0.4 ? span(0.45, 1.15) : span(0.18, 0.42);
    const y = groundY(x, z) - 0.05;
    const color = pick(['#f4e8d4', '#f2c9a5', '#e9a58c', '#cfdbe6', '#f7f3ea', '#b9cfd6']);
    add(new THREE.BoxGeometry(w, h, w * 0.9), color, x, y + h / 2, z);
    if (h < 0.45) {
      const roof = add(new THREE.ConeGeometry(w * 0.76, 0.13, 4), pick(['#c2553d', '#a8483a', '#3f6d8c']), x, y + h + 0.065, z);
      roof.rotation.y = Math.PI / 4;
    }
    const lamp = new THREE.MeshBasicMaterial({ color: '#ffdc8f' });
    for (let fy = y + 0.12; fy < y + h - 0.06; fy += 0.11)
      for (const fx of [-0.3, 0, 0.3]) {
        if (rnd() < 0.3) continue;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.17, 0.052), lamp);
        win.position.set(x + fx * w, fy, z + w * 0.45 + 0.003);
        scene.add(win);
      }
  }
  for (let i = 0, n = 0; i < 1500 && n < 130; i++) {
    const x = span(-5.2, 5.2);
    const z = span(-2, 2.2);
    if (!free(x, z, 0.02)) continue;
    n++;
    const s = span(0.08, 0.15);
    const y = groundY(x, z);
    add(new THREE.CylinderGeometry(0.014, 0.02, 0.12, 6), '#7a5a3c', x, y + 0.05, z);
    add(new THREE.IcosahedronGeometry(s, 2), pick(['#4f8a3c', '#649c42', '#3f7a42']), x, y + 0.1 + s * 0.8, z).scale.y = 1.2;
  }
}

function reef(scene, rock) {
  const ray = new THREE.Raycaster();
  rock.updateMatrixWorld(true);
  const kinds = [
    [DECOR.staghornGeo(), ['#ff8a66', '#b794f4', '#6ea8fe', '#ffce6b', '#f472b6'], [0.35, 0.6]],
    [DECOR.tableGeo(), ['#a7d4a0', '#e5b98a', '#8fc8d9', '#cda7e8'], [0.25, 0.42]],
    [DECOR.brainGeo(), ['#e4c36a', '#9bd27a', '#f8a87c'], [0.2, 0.34]],
    [DECOR.softCoralGeo(), ['#ff6f91', '#ff9671', '#d65db1'], [0.35, 0.6]],
    [DECOR.spongeGeo(), ['#ff6b4a', '#a06bff', '#ffd23f'], [0.25, 0.45]],
    [DECOR.fanGeo(), ['#e03bd6', '#ff4d6d', '#ff9f1c'], [0.35, 0.6], DECOR.fanTexture()]
  ];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 520; i++) {
    const t = rnd();
    ray.set(new THREE.Vector3(span(-5.4, 5.4) * (1 - t * 0.5), -0.75 - t * 3.4, 20), new THREE.Vector3(0, 0, -1));
    const hit = ray.intersectObject(rock)[0];
    if (!hit) continue;
    const [geo, colors, size, map] = pick(kinds);
    const mat = new THREE.MeshStandardMaterial({ color: pick(colors), vertexColors: !!geo.attributes.color, roughness: 0.75, side: THREE.DoubleSide, map: map || null, alphaTest: map ? 0.4 : 0 });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(hit.point).addScaledVector(hit.face.normal, -0.04);
    const n = hit.face.normal.clone();
    m.quaternion.setFromUnitVectors(up, n.multiplyScalar(1.5).add(up).normalize());
    m.rotateY(map ? span(-0.6, 0.6) : rnd() * 6.28);
    m.scale.setScalar(span(...size));
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
}

const U = 150; // 한 칸 = 150px
async function bakeIsland() {
  const scene = new THREE.Scene();
  const rock = island();
  scene.add(rock);
  scene.add(
    eiffel(4.3, 0, 0, 0.35),
    await landmark('tokyo-tower', /^(FootTown|Leg|MainDeck|Mid|TopDeck|Ant)/, 3.2, -1.95, -0.3, 0.4),
    await landmark('seoul-tower', /^(Shaft|Deck|Mullion|Mast|Truss|Side|Antenna|TopBeacon)/, 2.75, 2.05, -0.4),
    await landmark('tw-taipei-101', /_Landmarks/, 3.3, 3.15, -0.1, 0.5),
    await landmark('london-bigben', /^(BigBen|Belfry|Clock)/, 1.9, -2.95, 0.1, 0.35),
    await landmark('sydney-opera', /^(BennelongDeck|Shell)/, 0.85, -3.75, 0.2, 1.15, 0.1),
    await landmark('ny-liberty', /^(StarFort|Ped|Robe|Torso|Head|Crown|Tablet|RaisedArm|Torch)/, 1.75, 4.25, 0.3)
  );
  town(scene);
  reef(scene, rock);
  // 카메라를 수면 높이에 두면 물이 딱 한 줄로 보임
  const cam = new THREE.PerspectiveCamera(2 * THREE.MathUtils.radToDeg(Math.atan(5.4 / 40)), 13 / 10.8, 1, 100);
  cam.position.set(0, 0, 40);
  const W = 13 * U;
  const half = 5.4 * U;
  const out = {};
  let off = light(scene, { sun: '#ffd2a1', sunI: 3.6, sky: '#b9c8ff', ground: '#c99a86', hemi: 1.5, from: [9, 8, 14] });
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
  cam.setViewOffset(W * 2, half * 4, 0, 0, W * 2, half * 2);
  out.town = shoot(scene, cam, W, half);
  off();
  off = light(scene, { sun: '#fff8e8', sunI: 3.4, sky: '#dff6f4', ground: '#8fb6b8', hemi: 1.7, from: [3, 9, 14] });
  scene.fog = new THREE.Fog('#2fb4cf', 36, 50);
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)];
  cam.setViewOffset(W * 2, half * 4, 0, half * 2, W * 2, half * 2);
  out.reef = shoot(scene, cam, W, half);
  renderer.clippingPlanes = [];
  return out;
}

async function bakeSaturn() {
  const scene = new THREE.Scene();
  const g = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.MeshStandardMaterial({ map: createSaturnTexture(), roughness: 1 }));
  const rg = new THREE.RingGeometry(1.25, 2.25, 256, 1);
  const p = rg.attributes.position;
  for (let i = 0; i < p.count; i++) rg.attributes.uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - 1.25) / 1, 0.5);
  const ring = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: createSaturnRingTexture(), side: THREE.DoubleSide, transparent: true, roughness: 1, emissive: '#8a7350', emissiveIntensity: 0.25 }));
  ring.rotation.x = -Math.PI / 2;
  ball.castShadow = ball.receiveShadow = ring.receiveShadow = ring.castShadow = true;
  g.add(ball, ring);
  g.rotation.set(0.36, 0, -0.38);
  scene.add(g);
  light(scene, { sun: '#fff1d8', sunI: 3.8, sky: '#7f8fd8', ground: '#3a2f5c', hemi: 0.7, from: [5, 3.4, 7] });
  const cam = new THREE.PerspectiveCamera(14, 1.5, 1, 60);
  cam.position.z = 13.6;
  return shoot(scene, cam, 1050, 700);
}

async function bakeCreature(name, w, h, yaw, pitch, roll = 0, tweak) {
  const scene = new THREE.Scene();
  const m = await load('ocean/' + name);
  tweak?.(m);
  m.traverse((o) => (o.castShadow = o.receiveShadow = !!o.isMesh));
  const g = new THREE.Group();
  g.add(m);
  g.rotation.set(pitch, yaw, roll, 'ZXY');
  g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g, true);
  const s = box.getSize(new THREE.Vector3());
  const k = Math.min((w / h) / s.x, 1 / s.y) * 0.96;
  g.scale.setScalar(k);
  g.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-k);
  scene.add(g);
  light(scene, { sun: '#f2fff8', sunI: 3.4, sky: '#b8f4ff', ground: '#4aa3b8', hemi: 2.2, from: [2, 8, 6] });
  const cam = new THREE.OrthographicCamera(-w / h / 2, w / h / 2, 0.5, -0.5, 0.1, 50);
  cam.position.z = 20;
  return shoot(scene, cam, w, h);
}

window.bake = async () => ({
  ...(await bakeIsland()),
  saturn: await bakeSaturn(),
  manta: await bakeCreature('manta', 700, 460, 0.9, 0.6, 0.1),
  turtle: await bakeCreature('turtle', 900, 675, -0.95, 0.5, 0.12),
  clownfish: await bakeCreature('clownfish', 200, 130, 1.35, 0),
  bluetang: await bakeCreature('bluetang', 200, 140, 1.35, 0)
});
window.ready = true;
