// 시부야의 움직임: 보행 신호가 켜지면 사방에서 한꺼번에 건너는 인파, 신호를 지키는 차(좌측통행), 야마노테선·긴자선 열차
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, canvasTex, boxAt } from './gwanghwamun-gate.js?v=341';
import { groundY, occ, resample, offsetLine, SCR } from './shibuya-site.js?v=341';
import { SHIBUYA as D } from './data/shibuya.js?v=341';

const CYCLE = 42, CAR_EW = 10, CAR_NS = 19, WALK0 = 20, WALK1 = 40;
// 기다리는 모퉁이 [x, z, 가로, 세로]
const CORNERS = [[-22, -23.5, 11, 6], [19, -21, 5, 6], [17, 24, 17, 12], [-30, 21, 9, 9], [-37, -17, 10, 5]];

function paintGeo(g, r, gr, b) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set([r, gr, b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}
function track(q, ys) {
  const cum = [0];
  for (let i = 1; i < q.length; i++) cum.push(cum[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const L = cum[cum.length - 1];
  return { L, cum, q, ys, at(s, o) {
    s = Math.min(L - 0.01, Math.max(0, s));
    let a = 0, b = cum.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (cum[m] <= s) a = m; else b = m; }
    const k = (s - cum[a]) / (cum[b] - cum[a] || 1);
    o.x = q[a][0] + (q[b][0] - q[a][0]) * k; o.z = q[a][1] + (q[b][1] - q[a][1]) * k; o.y = ys[a] + (ys[b] - ys[a]) * k;
    o.yaw = Math.atan2(q[b][0] - q[a][0], q[b][1] - q[a][1]);
    o.pitch = -Math.atan2(ys[b] - ys[a], cum[b] - cum[a] || 1);
    return o;
  } };
}

export function buildShibuyaLife({ jr, ginza, ginzaY, expy, roads, signals, small }) {
  const root = new THREE.Group(), r = rng(404), O = new THREE.Object3D(), P = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, col = new THREE.Color();
  root.name = 'ShibuyaLife';
  const inst = (geo, mat, n, name, shadow = false) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
    m.name = name;
    m.frustumCulled = false;
    m.castShadow = shadow;
    m.count = n;
    m.userData.noCollision = true;
    root.add(m);
    return m;
  };

  // ── 사람
  const man = mergeGeometries([
    paintGeo(boxAt(0.15, 0.8, 0.17, -0.1, 0.4, 0.07), 0.16, 0.17, 0.21), paintGeo(boxAt(0.15, 0.8, 0.17, 0.1, 0.4, -0.07), 0.16, 0.17, 0.21),
    paintGeo(new THREE.CylinderGeometry(0.2, 0.17, 0.66, 7).scale(1.12, 1, 0.72).translate(0, 1.1, 0), 1, 1, 1),
    paintGeo(boxAt(0.1, 0.56, 0.12, -0.27, 1.12, -0.05), 0.92, 0.92, 0.92), paintGeo(boxAt(0.1, 0.56, 0.12, 0.27, 1.12, 0.05), 0.92, 0.92, 0.92),
    paintGeo(new THREE.SphereGeometry(0.125, 7, 5).translate(0, 1.56, 0.01), 0.95, 0.72, 0.58), paintGeo(new THREE.SphereGeometry(0.138, 7, 5).translate(0, 1.6, -0.025), 0.1, 0.08, 0.07)
  ]);
  const CL = ['#f2efe8', '#2b2f38', '#40506b', '#a03c3c', '#c9b28a', '#6b7a5a', '#8a8f98', '#d9a7b5', '#20242c', '#e0dfdb', '#5a4636', '#38618c'];
  const manMat = new THREE.MeshStandardMaterial({ name: 'SbyPeople', vertexColors: true, roughness: 0.85 });
  const NX = small ? 260 : 720, NS = small ? 160 : 520;
  const people = inst(man, manMat, NX + NS, 'ShibuyaPeople', !small);
  const spot = (c) => {
    for (let k = 0; k < 12; k++) { const x = c[0] + (r() - 0.5) * c[2], z = c[1] + (r() - 0.5) * c[3]; if (!occ(x, z)) return [x, z]; }
    return [c[0], c[1]];
  };
  const pick = (not) => { let k; do { const v = r(); k = v < 0.24 ? 0 : v < 0.42 ? 1 : v < 0.74 ? 2 : v < 0.9 ? 3 : 4; } while (k === not); return k; };
  const cross = Array.from({ length: NX }, () => { const c = pick(-1), a = spot(CORNERS[c]); return { c, a, b: a, d: 0, v: 1.3, k: 0.9 + r() * 0.16, f: r() * 6 }; });
  // 보도·센터가이를 오가는 사람
  const walks = [];
  for (const rd of roads) {
    const lines = rd.cls === 1 ? [offsetLine(resample(rd.q, 3), rd.w / 2 + 2.6), offsetLine(resample(rd.q, 3), -rd.w / 2 - 2.6)] : rd.cls === 3 || rd.cls === 2 ? [offsetLine(resample(rd.q, 3), 1.2), offsetLine(resample(rd.q, 3), -1.2)] : [];
    for (const l of lines) {
      let run = [];
      for (const p of [...l, null]) {
        const ok = p && Math.hypot(p[0], p[1]) < 270 && (rd.cls === 1 ? occ(p[0], p[1]) === 0 : occ(p[0], p[1]) !== 1) && Math.hypot(p[0] - SCR.x, p[1] - SCR.z) > 24;
        if (ok) run.push(p);
        else { if (run.length > 7) { const t = track(run, run.map(([x, z]) => groundY(x, z))); t.w = t.L * (rd.cls === 3 ? 5 : rd.cls === 1 ? 1.6 : 0.35) * (Math.hypot(run[0][0], run[0][1]) < 130 ? 2.4 : 1); walks.push(t); } run = []; }
      }
    }
  }
  const tw = walks.reduce((s, t) => s + t.w, 0);
  const stroll = walks.length ? Array.from({ length: NS }, () => { let v = r() * tw, i = 0; while ((v -= walks[i].w) > 0 && i < walks.length - 1) i++; return { t: walks[i], s: r() * walks[i].L, v: (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.6), o: (r() - 0.5) * 2.2, k: 0.9 + r() * 0.16, f: r() * 6 }; }) : [];
  for (let i = 0; i < NX + NS; i++) people.setColorAt(i, col.set(CL[Math.floor(r() * CL.length)]));

  // ── 차: 큰길 그래프를 따라가는 길 여러 개
  const nodes = new Map(), key = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  const node = (p) => { const k = key(p); if (!nodes.has(k)) nodes.set(k, { p, out: [] }); return nodes.get(k); };
  for (const rd of roads) if (rd.cls === 1) for (let i = 1; i < rd.q.length; i++) { const a = node(rd.q[i - 1]), b = node(rd.q[i]); a.out.push([b, rd]); if (!rd.one) b.out.push([a, rd]); }
  const [CX, CZ, R] = D.c, far = (n) => Math.hypot(n.p[0] - CX, n.p[1] - CZ) > R - 25;
  const routes = [], starts = [...nodes.values()].filter((n) => far(n) && n.out.length);
  for (let tr = 0; tr < 260 && routes.length < (small ? 9 : 18); tr++) {
    let n = starts[Math.floor(r() * starts.length)], dir = null;
    const line = [], seen = new Set();
    for (let g = 0; g < 160; g++) {
      seen.add(n);
      const c = n.out.map(([m, rd]) => { const L = Math.hypot(m.p[0] - n.p[0], m.p[1] - n.p[1]) || 1, d = [(m.p[0] - n.p[0]) / L, (m.p[1] - n.p[1]) / L]; return { m, rd, d, c: dir ? d[0] * dir[0] + d[1] * dir[1] : -(d[0] * (n.p[0] - CX) + d[1] * (n.p[1] - CZ)) / R }; }).filter((e) => !seen.has(e.m) && e.c > (dir ? 0.1 : 0.2)).sort((a, b) => b.c - a.c);
      if (!c.length) break;
      const e = c.length > 1 && r() < 0.4 ? c[1] : c[0], lane = e.rd.one ? (((tr % e.rd.lanes) + 0.5) / e.rd.lanes - 0.5) * (e.rd.w - 1.2) : -e.rd.w * 0.25;
      for (const q of [n.p, e.m.p]) line.push([q[0] + e.d[1] * lane * -1, q[1] + e.d[0] * lane]);
      dir = e.d;
      n = e.m;
      if (far(n) && line.length > 8) break;
    }
    if (line.length < 8) continue;
    let q = resample(line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 0.05), 3);
    for (let k = 0; k < 2; k++) q = q.map((p, i) => (i && i < q.length - 1 ? [(q[i - 1][0] + p[0] + q[i + 1][0]) / 3, (q[i - 1][1] + p[1] + q[i + 1][1]) / 3] : p));
    const t = track(q, q.map(([x, z]) => groundY(x, z) + 0.04));
    if (t.L < 230 || routes.some((o) => Math.hypot(o.q[0][0] - q[0][0], o.q[0][1] - q[0][1]) < 4 && Math.hypot(o.q.at(-1)[0] - q.at(-1)[0], o.q.at(-1)[1] - q.at(-1)[1]) < 4)) continue;
    t.stop = -1;
    for (let i = 1; i < q.length; i++) if (Math.hypot(q[i][0] - SCR.x, q[i][1] - SCR.z) < 25 && Math.hypot(q[i - 1][0] - SCR.x, q[i - 1][1] - SCR.z) >= 25) { t.stop = t.cum[i] - 4; t.ew = Math.abs(q[i][0] - q[i - 1][0]) > Math.abs(q[i][1] - q[i - 1][1]); break; }
    routes.push(t);
  }
  const sky = expy.slice(0, 4).map(({ q, ys }) => { const t = track(q, ys.map((y) => y + 0.05)); t.stop = -1; t.sky = true; return t; });
  const cars = [];
  for (const t of [...routes, ...sky]) for (let s = r() * 30; s < t.L - 10; s += (t.sky ? 60 : 38) + r() * 45) cars.push({ t, s, v: 6, max: t.sky ? 17 + r() * 3 : 8.5 + r() * 2.5, x: 0, z: 0, dx: 0, dz: 1 });
  const carGeo = mergeGeometries([paintGeo(boxAt(1.72, 0.62, 4.3, 0, 0.62, 0), 1, 1, 1), paintGeo(boxAt(1.5, 0.5, 2.2, 0, 1.16, -0.15), 0.13, 0.16, 0.19), paintGeo(boxAt(1.42, 0.06, 1.9, 0, 1.43, -0.15), 1, 1, 1), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => paintGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10).rotateZ(Math.PI / 2).translate(a * 0.78, 0.32, b * 1.35), 0.05, 0.05, 0.05)))]);
  const carMesh = inst(carGeo, new THREE.MeshStandardMaterial({ name: 'SbyCars', vertexColors: true, roughness: 0.35, metalness: 0.3 }), cars.length, 'ShibuyaCars', !small);
  const CC = ['#e9eaec', '#e9eaec', '#17191c', '#9ba1a8', '#1f2a5c', '#1c2140', '#8e1b1b', '#d9a51e', '#2d5d47'];
  cars.forEach((_, i) => carMesh.setColorAt(i, col.set(CC[Math.floor(r() * CC.length)])));
  const lampGeo = mergeGeometries([...[-0.6, 0.6].map((x) => paintGeo(boxAt(0.34, 0.16, 0.06, x, 0.72, 2.17), 1, 0.95, 0.82)), ...[-0.62, 0.62].map((x) => paintGeo(boxAt(0.3, 0.14, 0.06, x, 0.78, -2.17), 1, 0.06, 0.03))]);
  const lampMat = new THREE.MeshBasicMaterial({ name: 'SbyCarLight', vertexColors: true });
  const lamps = inst(lampGeo, lampMat, cars.length, 'ShibuyaCarLights');

  // ── 열차
  const trainTex = (a, b, emi) => canvasTex(1024, 128, (g) => {
    g.fillStyle = emi ? '#000' : '#cfd3d6'; g.fillRect(0, 0, 1024, 128);
    if (!emi) { g.fillStyle = a; g.fillRect(0, 12, 900, 12); if (b) { g.fillStyle = b; g.fillRect(0, 26, 900, 7); } g.fillStyle = '#5b6166'; g.fillRect(0, 116, 1024, 12); }
    for (let d = 0; d < 4; d++) {
      const x = 90 + d * 225;
      if (!emi) { g.fillStyle = a; g.fillRect(x - 6, 36, 62, 78); g.fillStyle = '#e4e7e9'; g.fillRect(x - 2, 38, 54, 76); }
      g.fillStyle = emi ? '#ffeccb' : '#26323b';
      g.fillRect(x + 3, 42, 20, 38); g.fillRect(x + 27, 42, 20, 38);
      if (d < 3) g.fillRect(x + 72, 42, 136, 36);
    }
    g.fillStyle = emi ? '#fff3dc' : a; g.fillRect(900, 0, 124, 128); // 앞뒤 얼굴
    if (!emi) { g.fillStyle = '#11171c'; g.fillRect(908, 26, 108, 62); } else { g.fillStyle = '#000'; g.fillRect(900, 0, 124, 92); g.fillRect(925, 92, 74, 36); }
  });
  const carBody = (len, w, h) => {
    const g = new THREE.BoxGeometry(w, h, len).toNonIndexed().translate(0, h / 2 + 0.45, 0), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const v = (p.getY(i) - 0.45) / h;
      if (Math.abs(n.getX(i)) > 0.5) u.setXY(i, (p.getZ(i) / len + 0.5) * 0.878, v);
      else if (Math.abs(n.getZ(i)) > 0.5) u.setXY(i, 0.88 + (p.getX(i) / w + 0.5) * 0.12, v);
      else u.setXY(i, 0.01, 0.98);
    }
    return g;
  };
  const trainMats = [];
  const fleet = (name, a, b, len, w, h, n) => { const m = new THREE.MeshStandardMaterial({ name: 'SbyTrain' + name, map: trainTex(a, b, false), emissive: '#ffffff', emissiveMap: trainTex(a, b, true), emissiveIntensity: 0, roughness: 0.4, metalness: 0.35 }); trainMats.push(m); return inst(carBody(len, w, h), m, n, 'ShibuyaTrain' + name, !small); };
  const lines = jr.map(({ q, ys }) => ({ q, ys, x: q.reduce((b, p) => (Math.abs(p[1] + 100) < Math.abs(b[1] + 100) ? p : b))[0] })).filter((l) => l.q.some((p) => Math.abs(p[1] + 100) < 20)).sort((a, b) => a.x - b.x);
  const trains = [];
  lines.forEach((l, i) => {
    const flip = i % 2 === 0, q = flip ? [...l.q].reverse() : l.q, ys = flip ? [...l.ys].reverse() : l.ys, t = track(q, ys);
    let st = 0, bd = 1e9;
    q.forEach((p, k) => { const d = Math.hypot(p[0] - 75, p[1] - 100); if (d < bd) { bd = d; st = t.cum[k]; } });
    trains.push({ t, st: st + 105, green: i < 2, n: 10, len: 20.2, s: t.L * (0.15 + 0.23 * i), v: 12, wait: 0, max: 17 });
  });
  const gt = [-2, 2].map((s) => { const q = offsetLine(ginza, s); return track(s > 0 ? q : [...q].reverse(), q.map(() => ginzaY)); });
  gt.forEach((t, i) => trains.push({ t, st: i ? 0.62 * t.L : 0.62 * t.L, ginza: true, n: 6, len: 16.2, s: t.L * (0.1 + 0.5 * i), v: 6, wait: 0, max: 10 }));
  const cnt = (f) => trains.filter(f).reduce((s, t) => s + t.n, 0);
  const fl = [fleet('Yamanote', '#7fc31c', null, 19.7, 2.9, 3.3, cnt((t) => t.green)), fleet('Saikyo', '#f08300', '#00a650', 19.7, 2.9, 3.3, cnt((t) => !t.green && !t.ginza)), fleet('Ginza', '#f6a800', null, 15.8, 2.5, 3.1, cnt((t) => t.ginza))];

  // ── 신호등 불빛
  const sigGeo = new THREE.SphereGeometry(0.17, 8, 6), sigMat = new THREE.MeshBasicMaterial({ name: 'SbySignalLight' });
  const sig = inst(sigGeo, sigMat, signals.car.length + signals.walk.length, 'ShibuyaSignals');
  [...signals.car, ...signals.walk].forEach((p, i) => { O.position.copy(p); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); sig.setMatrixAt(i, O.matrix); sig.setColorAt(i, col.set('#222')); });

  let clock = 10, phase = -1, night = 0, frameN = 0;
  const ST = 0.0001;
  function tick(dt) {
    dt = Math.min(dt, 0.08);
    clock = (clock + dt) % CYCLE;
    const walk = clock >= WALK0 && clock < WALK1, ew = clock < CAR_EW - 2, ns = clock >= CAR_EW && clock < CAR_NS - 2;
    const ph = walk ? 2 : ew ? 0 : ns ? 1 : 3;
    if (ph !== phase) {
      if (ph === 2) for (const p of cross) { p.a = p.b; p.c0 = p.c; p.c = pick(p.c); p.b = spot(CORNERS[p.c]); p.d = Math.pow(r(), 1.6) * 5; p.v = 1.7 + r() * 0.7; }
      phase = ph;
      const n = signals.car.length;
      for (let i = 0; i < n; i++) sig.setColorAt(i, col.set(i % 2 ? (ew || ns ? '#241010' : '#ff2a1c') : ew || ns ? '#27e08a' : '#0f2018'));
      for (let i = 0; i < signals.walk.length; i++) sig.setColorAt(n + i, col.set(i % 2 ? (walk ? '#27e08a' : '#0f2018') : walk ? '#241010' : '#ff2a1c'));
      sig.instanceColor.needsUpdate = true;
    }
    frameN++;
    // 사람
    const e = clock - WALK0;
    for (let i = 0; i < NX; i++) {
      const p = cross[i], dx = p.b[0] - p.a[0], dz = p.b[1] - p.a[1], L = Math.hypot(dx, dz) || 1, m = walk ? Math.max(0, (e - p.d) * p.v) : phase === 3 && clock >= WALK1 ? 99 : 99, k = Math.min(1, m / L), go = walk && k > 0 && k < 1;
      const x = p.a[0] + dx * k, z = p.a[1] + dz * k, sw = go ? Math.sin(m * 4.2 + p.f) : 0;
      O.position.set(x - (dz / L) * Math.sin(k * 3.14) * Math.sin(p.f) * 2, groundY(x, z) + Math.abs(sw) * 0.05, z + (dx / L) * Math.sin(k * 3.14) * Math.sin(p.f) * 2);
      O.rotation.set(0, go || k > 0 ? Math.atan2(dx, dz) + (k >= 1 ? Math.sin(p.f) * 2 : 0) : p.f, sw * 0.05);
      O.scale.setScalar(p.k);
      O.updateMatrix();
      people.setMatrixAt(i, O.matrix);
    }
    for (let i = 0; i < stroll.length; i++) {
      const p = stroll[i];
      p.s += p.v * dt;
      if (p.s < 0 || p.s > p.t.L) { p.v *= -1; p.s = Math.min(p.t.L, Math.max(0, p.s)); }
      p.t.at(p.s, P);
      const sw = Math.sin(p.s * 4.2 + p.f);
      O.position.set(P.x + Math.cos(P.yaw) * p.o, P.y + Math.abs(sw) * 0.05, P.z - Math.sin(P.yaw) * p.o);
      O.rotation.set(0, P.yaw + (p.v < 0 ? Math.PI : 0), sw * 0.05);
      O.scale.setScalar(p.k);
      O.updateMatrix();
      people.setMatrixAt(NX + i, O.matrix);
    }
    people.instanceMatrix.needsUpdate = true;
    // 차
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      let gap = 60;
      if (c.t.stop >= 0) { const g = c.t.stop - c.s; if (g > -1 && g < 45 && !(c.t.ew ? ew : ns)) gap = Math.max(0, g); }
      for (let j = 0; j < cars.length; j++) {
        if (j === i) continue;
        const o = cars[j], dx = o.x - c.x, dz = o.z - c.z;
        if (dx > 30 || dx < -30 || dz > 30 || dz < -30 || !!o.t.sky !== !!c.t.sky) continue;
        const f = dx * c.dx + dz * c.dz;
        if (f <= 0 || Math.abs(dx * c.dz - dz * c.dx) > 1.7 || o.dx * c.dx + o.dz * c.dz < 0.5 || (f < 0.5 && j > i)) continue;
        gap = Math.min(gap, Math.max(0, f - 6.2));
      }
      const want = Math.min(c.max, gap * 0.75);
      c.v += THREE.MathUtils.clamp(want - c.v, -9 * dt, 3 * dt);
      if (gap < 0.3) c.v = 0;
      c.s += c.v * dt;
      if (c.s > c.t.L - 1) c.s = 0;
      c.t.at(c.s, P);
      c.x = P.x; c.z = P.z; c.dx = Math.sin(P.yaw); c.dz = Math.cos(P.yaw);
      const ed = Math.min(1, c.s / 6, (c.t.L - c.s) / 6);
      O.position.set(P.x, P.y, P.z);
      O.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
      O.scale.setScalar(Math.max(ST, ed));
      O.updateMatrix();
      carMesh.setMatrixAt(i, O.matrix);
      lamps.setMatrixAt(i, O.matrix);
    }
    O.rotation.order = 'XYZ';
    carMesh.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true;
    // 열차: 역에 서서히 멈췄다가 다시 출발
    const at = [0, 0, 0];
    for (const t of trains) {
      if (t.wait > 0) t.wait -= dt;
      else {
        const d = t.st - t.s, lim = d > 0 ? Math.sqrt(1.6 * d) + 0.4 : t.max;
        t.v = Math.min(t.max, lim, t.v + 1.1 * dt);
        const s = t.s + t.v * dt;
        if (d > 0 && s >= t.st) { t.wait = 9; t.v = 0; t.s = t.st + 0.01; } else t.s = s;
        if (t.s > t.t.L + t.n * t.len + 60) t.s = 0;
      }
      const m = t.ginza ? 2 : t.green ? 0 : 1;
      for (let k = 0; k < t.n; k++) {
        const s = t.s - k * t.len;
        t.t.at(s, P);
        O.position.set(P.x, P.y, P.z);
        O.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
        O.scale.setScalar(s < 2 || s > t.t.L - 2 ? ST : 1);
        O.updateMatrix();
        fl[m].setMatrixAt(at[m]++, O.matrix);
      }
    }
    O.rotation.order = 'XYZ';
    for (const f of fl) f.instanceMatrix.needsUpdate = true;
  }
  tick(0.016);
  return { root, tick, setNight(b) {
    night = b;
    for (const m of trainMats) m.emissiveIntensity = 0.95 * THREE.MathUtils.smoothstep(b, 0.2, 0.8);
    manMat.color.setScalar(1 + 2.6 * THREE.MathUtils.smoothstep(b, 0.2, 0.8)); // 전광판·가게 빛을 받는 만큼 밝게 (옷 색은 유지)
    lampMat.color.setScalar(0.35 + 0.65 * night);
  } };
}
